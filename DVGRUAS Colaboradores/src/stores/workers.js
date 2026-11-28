import { reactive } from 'vue';
import { jobsService } from '@/services/api';

/**
 * Estado de ejecución de los workers.
 *
 * Cada worker tiene su propio "slot" con el job, los logs y la conexión SSE.
 * El SSE usa la cookie `dv_session`; si falla, se cae a polling con el token
 * Bearer para no depender de la cookie.
 */
const TERMINAL_STATUS = new Set([
  'completed',
  'error',
  'cancelled',
  'conflict',
]);

const ACTIVE_STATUS = new Set(['starting', 'running', 'cancelling']);

const STATUS_BY_ESTADO = {
  ejecutando: 'running',
  completado: 'completed',
  error: 'error',
  cancelado: 'cancelled',
  conflicto: 'conflict',
};

const store = reactive({
  jobs: {},
});

function createSlot(workerId) {
  return {
    workerId,
    job: null,
    logs: '',
    status: 'idle',
    error: '',
    startedAt: null,
    finishedAt: null,
    cancelling: false,
    stream: null,
    pollTimer: null,
    pollFailures: 0,
    disposed: false,
  };
}

export function getWorkerJob(workerId) {
  return store.jobs[workerId] ?? null;
}

export function isWorkerRunning(workerId) {
  return ACTIVE_STATUS.has(getWorkerJob(workerId)?.status);
}

function stopPolling(slot) {
  if (!slot?.pollTimer) return;

  clearInterval(slot.pollTimer);
  slot.pollTimer = null;
}

function closeStream(slot) {
  if (!slot?.stream) return;

  try {
    slot.stream.close();
  } catch {
    // La conexión ya estaba cerrada.
  }

  slot.stream = null;
}

function cleanup(slot) {
  closeStream(slot);
  stopPolling(slot);
}

function applyJob(slot, job) {
  if (!slot || !job) return;

  slot.job = { ...(slot.job || {}), ...job };

  if (typeof job.salida === 'string') {
    slot.logs = job.salida;
  }

  const status = STATUS_BY_ESTADO[job.estado];

  if (status) {
    slot.status =
      slot.cancelling && status === 'running' ? 'cancelling' : status;
  }

  if (job.estado === 'error') {
    slot.error = job.error || 'El worker terminó con error.';
  }

  if (job.estado === 'conflicto') {
    slot.error =
      job.salida || 'Otro proceso está usando el recurso de este worker.';
  }

  if (job.estado === 'cancelado') {
    slot.error = '';
  }

  if (TERMINAL_STATUS.has(slot.status)) {
    slot.cancelling = false;
    slot.finishedAt = Date.now();
    cleanup(slot);
  }
}

function startPolling(slot, id) {
  if (!slot || slot.pollTimer) return;

  const tick = async () => {
    if (slot.disposed) {
      stopPolling(slot);
      return;
    }

    try {
      const job = await jobsService.get(id);
      slot.pollFailures = 0;
      applyJob(slot, job);

      if (TERMINAL_STATUS.has(slot.status)) stopPolling(slot);
    } catch (error) {
      slot.pollFailures += 1;

      if (slot.pollFailures >= 5) {
        stopPolling(slot);
        if (!TERMINAL_STATUS.has(slot.status)) {
          slot.error =
            error?.message || 'No se pudo consultar el estado del worker.';
        }
      }
    }
  };

  tick();
  slot.pollTimer = setInterval(tick, 1500);
}

function beginStream(slot, id) {
  cleanup(slot);

  let received = false;
  let stream;

  try {
    stream = new EventSource(jobsService.streamUrl(id), {
      withCredentials: true,
    });
  } catch {
    startPolling(slot, id);
    return;
  }

  slot.stream = stream;

  // Si el SSE no entrega nada (cookie ausente o proxy sin flush), polling.
  const guard = setTimeout(() => {
    if (received || !slot.stream) return;

    closeStream(slot);
    startPolling(slot, id);
  }, 5000);

  stream.onmessage = (event) => {
    received = true;
    clearTimeout(guard);

    try {
      applyJob(slot, JSON.parse(event.data));
    } catch {
      // Mensaje SSE incompleto: se ignora y llega el siguiente.
    }
  };

  stream.onerror = () => {
    clearTimeout(guard);

    if (TERMINAL_STATUS.has(slot.status)) {
      closeStream(slot);
      return;
    }

    closeStream(slot);
    startPolling(slot, id);
  };
}

/**
 * Lanza un worker.
 * @param {string} workerId
 * @param {Object} payload
 * @returns {Promise<Object>} job creado
 */
export async function startWorkerJob(workerId, payload) {
  if (isWorkerRunning(workerId)) {
    throw new Error('Ya hay una ejecución en curso para este worker.');
  }

  // El slot debe ser reactivo desde el primer momento: las mutaciones de
  // estado/logs se hacen sobre esta referencia, no sobre el objeto original.
  const slot = reactive(createSlot(workerId));
  slot.status = 'starting';
  slot.startedAt = Date.now();
  store.jobs[workerId] = slot;

  try {
    const job = await jobsService.create(payload);

    slot.job = job;
    slot.status = 'running';

    // El cronómetro de la UI usa la hora del cliente: `job.inicio` viene del
    // servidor sin zona y podía desviarse por el offset horario.
    beginStream(slot, job.id);

    return job;
  } catch (error) {
    slot.status = 'error';
    slot.error = error?.message || 'No se pudo lanzar el worker.';
    slot.logs = slot.error;
    slot.finishedAt = Date.now();
    cleanup(slot);
    throw error;
  }
}

/**
 * Solicita la cancelación de un worker.
 * @param {string} workerId
 * @returns {Promise<boolean>}
 */
export async function cancelWorkerJob(workerId) {
  const slot = getWorkerJob(workerId);
  const id = slot?.job?.id;

  if (!slot || !id) return false;

  slot.cancelling = true;

  if (slot.status === 'running') slot.status = 'cancelling';

  try {
    await jobsService.cancel(id);
  } catch (error) {
    if (error?.status === 409) {
      // El job ya no estaba activo: refrescamos su estado real.
      try {
        applyJob(slot, await jobsService.get(id));
      } catch {
        // Sin estado disponible: se mantiene el último conocido.
      }
      slot.cancelling = false;
      return false;
    }

    slot.cancelling = false;
    if (slot.status === 'cancelling') slot.status = 'running';
    throw error;
  }

  if (!slot.stream && !slot.pollTimer) startPolling(slot, id);

  return true;
}

/**
 * Prepara el slot de un worker para una nueva ejecución.
 * No hace nada si hay un job activo.
 */
export function resetWorkerJob(workerId) {
  const slot = getWorkerJob(workerId);

  if (!slot) return;

  if (ACTIVE_STATUS.has(slot.status)) return;

  cleanup(slot);
  delete store.jobs[workerId];
}

/** Deja de escuchar sin borrar el estado (al salir de la pantalla). */
export function disconnectWorkerJob(workerId) {
  const slot = getWorkerJob(workerId);

  if (!slot) return;

  slot.disposed = true;
  cleanup(slot);
}

export function disconnectAllWorkerJobs() {
  Object.keys(store.jobs).forEach(disconnectWorkerJob);
}

export function useWorkerJobs() {
  return {
    jobs: store.jobs,
    getWorkerJob,
    isWorkerRunning,
    startWorkerJob,
    cancelWorkerJob,
    resetWorkerJob,
    disconnectWorkerJob,
    disconnectAllWorkerJobs,
  };
}
