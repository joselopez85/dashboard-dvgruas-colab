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
    streamTimer: null,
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
  if (slot?.streamTimer) {
    clearTimeout(slot.streamTimer);
    slot.streamTimer = null;
  }

  closeStream(slot);
  stopPolling(slot);
}

/**
 * Cierra el SSE con retardo cuando el job ya terminó.
 *
 * El servidor hace `res.end()` al llegar al estado terminal; si el cliente
 * aborta antes, el proxy de Vite registra `ECONNRESET`. Dejando que el servidor
 * cierre primero, el cierre es limpio.
 */
function cerrarStreamDiferido(slot, retardo = 1200) {
  if (!slot || slot.streamTimer) return;

  slot.streamTimer = setTimeout(() => {
    slot.streamTimer = null;
    closeStream(slot);
  }, retardo);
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
    stopPolling(slot);
    cerrarStreamDiferido(slot);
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
 * Lanza varios jobs en secuencia dentro de un único slot agregado.
 *
 * Cada paso usa su propio job y su propio lock (el backend reserva uno por
 * job). La salida se acumula en el slot agregado con un separador por paso.
 *
 * @param {string} workerId
 * @param {Array<{workerId: string, etiqueta: string, payload: Object}>} pasos
 * @returns {Promise<Object>} slot agregado
 */
export async function startWorkerSequence(workerId, pasos = []) {
  if (isWorkerRunning(workerId)) {
    throw new Error('Ya hay una ejecución en curso para este worker.');
  }

  if (!Array.isArray(pasos) || pasos.length === 0) {
    throw new Error('La secuencia no tiene pasos.');
  }

  const slot = reactive(createSlot(workerId));
  slot.status = 'starting';
  slot.startedAt = Date.now();
  slot.actual = 0;
  slot.logs = '';
  slot.logsCerrados = '';
  slot.pasos = pasos.map((paso) => ({
    workerId: paso.workerId,
    etiqueta: paso.etiqueta || paso.workerId,
    status: 'pending',
    logs: '',
  }));
  store.jobs[workerId] = slot;

  // No se espera: el modal consulta el estado del slot agregado.
  runSequence(slot, pasos).catch((error) => {
    slot.status = 'error';
    slot.error = error?.message || 'No se pudo ejecutar la secuencia.';
    slot.finishedAt = Date.now();
    cleanup(slot);
  });

  return slot;
}

/** Espera a que un job llegue a un estado terminal (polling del store). */
function esperarTerminal(workerId, onTick) {
  return new Promise((resolve) => {
    const temporizador = setInterval(() => {
      const sub = getWorkerJob(workerId);

      if (!sub) return;

      if (typeof onTick === 'function') onTick(sub);

      if (!TERMINAL_STATUS.has(sub.status)) return;

      clearInterval(temporizador);
      resolve(sub);
    }, 250);
  });
}

/** Bloque de salida de un paso con su etiqueta. */
function bloqueSecuencia(etiqueta, texto) {
  return [`[${etiqueta}]`, texto].filter(Boolean).join('\n');
}

/** Muestra en vivo la salida del paso en curso. */
function actualizarLogSecuencia(slot, meta, texto) {
  const actual = bloqueSecuencia(meta.etiqueta, texto);

  slot.logs = slot.logsCerrados
    ? `${slot.logsCerrados}\n\n${actual}`
    : actual;
}

/** Consolida la salida de un paso terminado. */
function consolidarLogSecuencia(slot, meta, texto) {
  const bloque = bloqueSecuencia(meta.etiqueta, texto);

  slot.logsCerrados = slot.logsCerrados
    ? `${slot.logsCerrados}\n\n${bloque}`
    : bloque;
  slot.logs = slot.logsCerrados;
}

/** Ejecuta los pasos en orden y actualiza el slot agregado. */
async function runSequence(slot, pasos) {
  slot.status = 'running';

  for (let indice = 0; indice < pasos.length; indice += 1) {
    if (slot.cancelling) break;

    slot.actual = indice;
    const paso = pasos[indice];
    const meta = slot.pasos[indice];
    meta.status = 'running';
    actualizarLogSecuencia(slot, meta, 'Iniciando...');

    try {
      await startWorkerJob(paso.workerId, paso.payload);
    } catch (error) {
      meta.status = 'error';
      meta.logs = error?.message || 'No se pudo lanzar el paso.';
      consolidarLogSecuencia(slot, meta, meta.logs);
      slot.status = 'error';
      slot.error = meta.logs;
      slot.finishedAt = Date.now();
      cleanup(slot);
      return;
    }

    const sub = await esperarTerminal(paso.workerId, (actual) => {
      actualizarLogSecuencia(slot, meta, actual.logs || 'Iniciando...');
    });
    meta.status = sub.status;
    meta.logs = sub.logs || '';
    consolidarLogSecuencia(slot, meta, meta.logs);

    if (sub.status === 'error' || sub.status === 'conflict') {
      slot.status = 'error';
      slot.error =
        sub.error || `El paso "${meta.etiqueta}" terminó con error.`;
      slot.finishedAt = Date.now();
      cleanup(slot);
      return;
    }

    if (sub.status === 'cancelled') {
      slot.status = 'cancelled';
      slot.finishedAt = Date.now();
      cleanup(slot);
      return;
    }
  }

  slot.status = slot.cancelling ? 'cancelled' : 'completed';
  slot.finishedAt = Date.now();
  cleanup(slot);
}

/**
 * Solicita la cancelación de un worker.
 * @param {string} workerId
 * @returns {Promise<boolean>}
 */
export async function cancelWorkerJob(workerId) {
  const slot = getWorkerJob(workerId);

  if (!slot) return false;

  // Secuencia (p. ej. Resolver): cancela el paso en curso.
  if (Array.isArray(slot.pasos)) {
    if (!ACTIVE_STATUS.has(slot.status)) return false;

    slot.cancelling = true;
    if (slot.status === 'running') slot.status = 'cancelling';

    const paso = slot.pasos[slot.actual];

    if (paso) {
      try {
        await cancelWorkerJob(paso.workerId);
      } catch {
        // El paso ya había terminado.
      }
    }

    return true;
  }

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

  // Una secuencia deja sus pasos en slots propios: se limpian también.
  if (Array.isArray(slot.pasos)) {
    slot.pasos.forEach((paso) => resetWorkerJob(paso.workerId));
  }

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
    startWorkerSequence,
    cancelWorkerJob,
    resetWorkerJob,
    disconnectWorkerJob,
    disconnectAllWorkerJobs,
  };
}
