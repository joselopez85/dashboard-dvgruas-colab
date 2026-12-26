<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageTitle from '@/components/ui/PageTitle.vue';
import WorkerLogger from '@/components/workers/WorkerLogger.vue';
import {
  alert as swalAlert,
  confirm,
  toastSuccess,
} from '@/composables/useSwal';
import { formatearFechaHoraUsuario } from '@/config/usuarios';
import { schedulerService } from '@/services/api';
import { useAuth } from '@/stores/auth';
import {
  cancelWorkerJob,
  getWorkerJob,
  resetWorkerJob,
  startWorkerJob,
} from '@/stores/workers';

const router = useRouter();
const { user, hasMenuAccess } = useAuth();

const MAX_SLOTS = 12;
const MAX_TAREAS = 30;
const TERMINAL_JOB = new Set([
  'completed',
  'error',
  'cancelled',
  'conflict',
]);

const JOB_OPCIONES = [
  { value: 'scheduler:dry-run', label: 'Scheduler · simulación (--dry-run)' },
  {
    value: 'scheduler:once',
    label: 'Scheduler · ejecutar tareas activas ahora (--once)',
  },
  { value: 'extractor:all', label: 'Extractor · todas las plataformas' },
  {
    value: 'resolver-tipo-vhc',
    label: 'Resolver · tipo de vehículo (todos)',
  },
  {
    value: 'resolver-puntos-recorrido',
    label: 'Resolver · puntos de recorrido (todos)',
  },
  { value: 'calculadora', label: 'Calculadora (todos / cliente vacío)' },
  { value: 'tarificador', label: 'Tarificador (todos)' },
];

const cargando = ref(true);
const errorCarga = ref('');
const estado = ref(null);
const accionEstado = ref('');
const guardando = ref(false);
const guardadoOk = ref(false);

const form = reactive({
  polling_segundos: 30,
  timeout_minutos: 30,
  tareas: [],
});

const definiciones = ref([]);
let secuenciaTarea = 0;

function nuevaClaveTarea() {
  secuenciaTarea += 1;
  return `tarea-local-${Date.now()}-${secuenciaTarea}`;
}

function comandosParaFormulario(tarea, listaDefiniciones) {
  const mapa = new Map(
    (listaDefiniciones ?? []).map((item) => [item.id, item]),
  );
  const incluidos = Array.isArray(tarea?.comandos) ? tarea.comandos : [];
  const resultado = [];
  const vistos = new Set();

  incluidos.forEach((item) => {
    const id = typeof item === 'string' ? item : item?.id;
    const meta = mapa.get(id);

    if (meta && !vistos.has(id)) {
      resultado.push({ ...meta, incluido: true });
      vistos.add(id);
    }
  });

  (listaDefiniciones ?? []).forEach((meta) => {
    if (!vistos.has(meta.id)) {
      resultado.push({ ...meta, incluido: false });
      vistos.add(meta.id);
    }
  });

  return resultado;
}

function nuevaTareaFormulario() {
  return {
    _key: nuevaClaveTarea(),
    id: '',
    nombre: 'Nueva tarea',
    activa: true,
    modo: 'intervalo',
    intervalo_minutos: 30,
    slots: ['12:00'],
    comandos: comandosParaFormulario(
      { comandos: (definiciones.value ?? []).map((item) => item.id) },
      definiciones.value,
    ),
    ultima_ejecucion: null,
    segundos_desde_ultima: null,
    ultimo_slot: null,
    ultimo_ciclo: null,
  };
}

function aplicarConfigAlFormulario(config) {
  form.polling_segundos = Math.max(
    5,
    Math.round(Number(config?.polling_ms ?? 30000) / 1000),
  );
  form.timeout_minutos = Math.max(
    1,
    Math.round(Number(config?.timeout_comando_ms ?? 1800000) / 60000),
  );

  form.tareas = (Array.isArray(config?.tareas) ? config.tareas : []).map(
    (tarea) => ({
      _key: tarea.id || nuevaClaveTarea(),
      id: tarea.id || '',
      nombre: String(tarea.nombre ?? '').trim() || 'Tarea',
      activa: tarea.activa !== false,
      modo: tarea.modo === 'intervalo' ? 'intervalo' : 'slots',
      intervalo_minutos: Math.max(
        1,
        Number(tarea.intervalo_minutos ?? 30) || 30,
      ),
      slots:
        Array.isArray(tarea.slots) && tarea.slots.length > 0
          ? tarea.slots.map((slot) => String(slot ?? ''))
          : ['12:00'],
      comandos: comandosParaFormulario(tarea, definiciones.value),
      ultima_ejecucion: tarea.ultima_ejecucion ?? null,
      segundos_desde_ultima: tarea.segundos_desde_ultima ?? null,
      ultimo_slot: tarea.ultimo_slot ?? null,
      ultimo_ciclo: tarea.ultimo_ciclo ?? null,
    }),
  );

  if (form.tareas.length === 0) {
    form.tareas = [nuevaTareaFormulario()];
  }
}

// Ejecución manual de un job desde la vista.
const jobTipo = ref('scheduler:dry-run');
const jobForzar = ref(false);
const jobSlotId = ref(null);
const jobInicio = ref(null);
const jobFin = ref(null);
const jobError = ref('');
const cancelandoJob = ref(false);
const ultimoJob = ref(null);
let intervaloJob = null;
let temporizadorEstado = null;
let secuenciaJob = 0;

const puedeJobs = computed(
  () =>
    String(user.value?.role ?? '').toUpperCase() === 'ADMIN' ||
    hasMenuAccess('workers'),
);
const jobActual = computed(() =>
  jobSlotId.value ? getWorkerJob(jobSlotId.value) : null,
);
const jobActivo = computed(() => {
  const slot = jobActual.value;
  return Boolean(
    slot && ['starting', 'running', 'cancelling'].includes(slot.status),
  );
});
const puedeCancelarJob = computed(
  () =>
    jobActivo.value &&
    !cancelandoJob.value &&
    Boolean(jobActual.value?.job?.id),
);
const mostrarForzar = computed(() =>
  ['calculadora', 'tarificador'].includes(jobTipo.value),
);
const trabajoLog = computed(() => {
  const slot = jobActual.value;

  return {
    status: slot?.status ?? 'idle',
    logs: slot?.logs ?? '',
    error: slot?.error ?? jobError.value ?? '',
    startedAt: jobInicio.value,
    finishedAt: slot ? null : jobFin.value,
    job: slot?.job ?? ultimoJob.value,
  };
});

const puedeIniciar = computed(
  () => estado.value && !estado.value.en_marcha && !accionEstado.value,
);
const puedeDetener = computed(
  () => estado.value?.en_marcha && !accionEstado.value,
);
const puedeReiniciar = computed(
  () => estado.value?.en_marcha && !accionEstado.value,
);

const resumenUltimoCiclo = computed(() => {
  const ciclo = estado.value?.ultimo_ciclo;

  if (!ciclo || typeof ciclo !== 'object') return 'Sin ejecuciones';

  const estadoTexto = ciclo.ok
    ? 'Correcto'
    : ciclo.error
      ? `Error: ${ciclo.error}`
      : `${ciclo.fallos ?? 0} fallo(s)`;

  return `${ciclo.motivo ?? 'ciclo'} · ${estadoTexto} · ${
    formatearFechaHoraUsuario(ciclo.terminado_en) || '─'
  }`;
});

function resumenCicloTarea(tarea) {
  const ciclo = tarea?.ultimo_ciclo;

  if (!ciclo || typeof ciclo !== 'object') return 'Sin ejecuciones';

  const estadoTexto = ciclo.ok
    ? 'Correcto'
    : ciclo.error
      ? `Error: ${ciclo.error}`
      : `${ciclo.fallos ?? 0} fallo(s)`;

  return `${estadoTexto} · ${
    formatearFechaHoraUsuario(ciclo.terminado_en) || '─'
  }`;
}

function textoUltimaEjecucion(tarea) {
  if (!tarea?.ultima_ejecucion) return 'Sin ejecuciones';

  return formatearFechaHoraUsuario(tarea.ultima_ejecucion);
}

async function cargarEstado({ silencioso = false } = {}) {
  try {
    const datos = await schedulerService.estado();
    estado.value = datos;
  } catch (error) {
    if (!silencioso) {
      errorCarga.value =
        error?.body?.message ||
        error?.message ||
        'No se pudo cargar el estado del scheduler.';
    }
  }
}

async function cargarTodo() {
  cargando.value = true;
  errorCarga.value = '';

  try {
    const datos = await schedulerService.obtener();
    definiciones.value = Array.isArray(datos?.definiciones)
      ? datos.definiciones
      : [];
    estado.value = datos?.estado ?? null;
    aplicarConfigAlFormulario(datos?.config ?? {});
  } catch (error) {
    errorCarga.value =
      error?.body?.message ||
      error?.message ||
      'No se pudo cargar la configuración del scheduler.';
  } finally {
    cargando.value = false;
  }
}

function agregarTarea() {
  if (form.tareas.length >= MAX_TAREAS) return;
  form.tareas.push(nuevaTareaFormulario());
}

function quitarTarea(indice) {
  if (form.tareas.length <= 1) return;
  form.tareas.splice(indice, 1);
}

function moverTarea(indice, delta) {
  const destino = indice + delta;

  if (destino < 0 || destino >= form.tareas.length) return;

  const lista = [...form.tareas];
  const [item] = lista.splice(indice, 1);
  lista.splice(destino, 0, item);
  form.tareas = lista;
}

function agregarSlot(tarea) {
  if (tarea.slots.length >= MAX_SLOTS) return;
  tarea.slots.push('12:00');
}

function quitarSlot(tarea, indice) {
  if (tarea.slots.length <= 1) return;
  tarea.slots.splice(indice, 1);
}

function moverComando(tarea, indice, delta) {
  const destino = indice + delta;

  if (destino < 0 || destino >= tarea.comandos.length) return;

  const lista = [...tarea.comandos];
  const [item] = lista.splice(indice, 1);
  lista.splice(destino, 0, item);
  tarea.comandos = lista;
}

async function guardarConfig() {
  if (guardando.value) return;

  guardando.value = true;
  guardadoOk.value = false;

  try {
    const payload = {
      polling_ms: Number(form.polling_segundos) * 1000,
      timeout_comando_ms: Number(form.timeout_minutos) * 60_000,
      tareas: form.tareas.map((tarea) => ({
        ...(tarea.id ? { id: tarea.id } : {}),
        nombre: String(tarea.nombre ?? '').trim(),
        activa: tarea.activa === true,
        modo: tarea.modo === 'intervalo' ? 'intervalo' : 'slots',
        intervalo_minutos:
          tarea.modo === 'intervalo'
            ? Number(tarea.intervalo_minutos)
            : null,
        slots:
          tarea.modo === 'slots'
            ? tarea.slots.map((slot) => String(slot ?? '').trim())
            : [],
        comandos: tarea.comandos
          .filter((comando) => comando.incluido === true)
          .map((comando) => comando.id),
      })),
    };
    const respuesta = await schedulerService.guardarConfig(payload);

    if (respuesta?.config) {
      aplicarConfigAlFormulario(respuesta.config);
    }

    if (respuesta?.estado) estado.value = respuesta.estado;
    guardadoOk.value = true;
    toastSuccess(
      'Configuración guardada',
      'El scheduler aplicará los cambios en su siguiente vuelta.',
    );
  } catch (error) {
    await swalAlert(
      'error',
      'No se pudo guardar la configuración',
      error?.body?.message ||
        error?.message ||
        'Revisa los valores e inténtalo de nuevo.',
    );
  } finally {
    guardando.value = false;
  }
}

async function ejecutarAccion(tipo) {
  if (accionEstado.value) return;

  const textos = {
    iniciar: {
      titulo: '¿Iniciar el scheduler?',
      aviso:
        'El scheduler quedará en marcha y ejecutará las tareas activas según su programación.',
      boton: 'Sí, iniciar',
    },
    detener: {
      titulo: '¿Detener el scheduler?',
      aviso:
        'Se cortará el ciclo actual inmediatamente y no se lanzarán más tareas hasta que lo vuelvas a iniciar.',
      boton: 'Sí, detener',
    },
    reiniciar: {
      titulo: '¿Reiniciar el scheduler?',
      aviso:
        'Se detendrá el proceso actual y se arrancará de nuevo con la configuración guardada.',
      boton: 'Sí, reiniciar',
    },
  };
  const texto = textos[tipo];
  const aceptado = await confirm({
    icon: tipo === 'detener' ? 'warning' : 'question',
    title: texto.titulo,
    text: texto.aviso,
    confirmText: texto.boton,
    cancelText: 'Cancelar',
    danger: tipo === 'detener',
  });

  if (!aceptado) return;

  accionEstado.value = tipo;

  try {
    const respuesta = await schedulerService[tipo]();

    if (respuesta?.estado) estado.value = respuesta.estado;

    toastSuccess(
      tipo === 'iniciar'
        ? 'Scheduler iniciado'
        : tipo === 'detener'
          ? 'Scheduler detenido'
          : 'Scheduler reiniciado',
      tipo === 'detener'
        ? 'El proceso se ha detenido.'
        : 'El estado se actualizará automáticamente.',
    );
  } catch (error) {
    await swalAlert(
      'error',
      'No se pudo completar la acción',
      error?.body?.message ||
        error?.message ||
        'Inténtalo de nuevo.',
    );
  } finally {
    accionEstado.value = '';
    await cargarEstado({ silencioso: true });
  }
}

function nuevoSlotJobId() {
  secuenciaJob += 1;
  return `scheduler-job-${Date.now()}-${secuenciaJob}`;
}

function esperarJobTerminal(slotId) {
  return new Promise((resolve, reject) => {
    const comprobar = () => {
      const slot = getWorkerJob(slotId);

      if (!slot) {
        limpiar();
        reject(new Error('El job desapareció del estado local.'));
        return;
      }

      if (!TERMINAL_JOB.has(slot.status)) return;

      limpiar();
      resolve({
        status: slot.status,
        error: slot.error || '',
        job: slot.job ? { ...slot.job } : null,
      });
    };
    const limpiar = () => {
      if (intervaloJob) {
        clearInterval(intervaloJob);
        intervaloJob = null;
      }
    };

    intervaloJob = setInterval(comprobar, 150);
    comprobar();
  });
}

async function lanzarJobManual() {
  if (!puedeJobs.value || jobActivo.value) return;

  const etiqueta =
    JOB_OPCIONES.find((item) => item.value === jobTipo.value)?.label ??
    jobTipo.value;
  const aceptado = await confirm({
    icon: 'question',
    title: '¿Lanzar el job?',
    text: `${etiqueta}. Los logs se mostrarán aquí abajo.`,
    confirmText: 'Sí, lanzar',
    cancelText: 'Cancelar',
  });

  if (!aceptado) return;

  const slotAnterior = jobSlotId.value;

  if (slotAnterior) resetWorkerJob(slotAnterior);

  jobError.value = '';
  jobFin.value = null;
  ultimoJob.value = null;
  jobInicio.value = Date.now();

  const payload = { tipo: jobTipo.value };

  if (mostrarForzar.value) payload.forzar = jobForzar.value;

  const slotId = nuevoSlotJobId();

  jobSlotId.value = slotId;

  try {
    await startWorkerJob(slotId, payload);
    const final = await esperarJobTerminal(slotId);

    ultimoJob.value = final.job;
    jobFin.value = Date.now();

    if (final.status === 'completed') {
      toastSuccess('Job completado', etiqueta);
    } else if (final.status !== 'cancelled') {
      jobError.value =
        final.error || `El job terminó en estado ${final.status}.`;
    }
  } catch (error) {
    jobError.value =
      error?.body?.message ||
      error?.message ||
      'No se pudo lanzar el job.';
    jobFin.value = Date.now();
    await swalAlert('error', 'No se pudo lanzar el job', jobError.value);
  } finally {
    if (intervaloJob) {
      clearInterval(intervaloJob);
      intervaloJob = null;
    }
  }
}

async function cancelarJobManual() {
  if (!jobActivo.value || cancelandoJob.value) return;

  const slotId = jobSlotId.value;
  const slot = slotId ? getWorkerJob(slotId) : null;

  if (!slot?.job?.id) return;

  const aceptado = await confirm({
    icon: 'warning',
    title: '¿Cancelar el job?',
    text: 'Se detendrá el job en curso.',
    confirmText: 'Sí, cancelar ejecución',
    cancelText: 'Seguir aquí',
    danger: true,
  });

  if (!aceptado) return;

  cancelandoJob.value = true;

  try {
    await cancelWorkerJob(slotId);
  } catch (error) {
    jobError.value =
      error?.body?.message ||
      error?.message ||
      'No se pudo cancelar el job.';
  } finally {
    cancelandoJob.value = false;
  }
}

onMounted(async () => {
  if (!hasMenuAccess('scheduler')) {
    router.replace({ name: 'dashboard' });
    return;
  }

  await cargarTodo();

  temporizadorEstado = setInterval(() => {
    cargarEstado({ silencioso: true });
  }, 5000);
});

onBeforeUnmount(() => {
  if (temporizadorEstado) {
    clearInterval(temporizadorEstado);
    temporizadorEstado = null;
  }

  if (intervaloJob) {
    clearInterval(intervaloJob);
    intervaloJob = null;
  }

  const slotId = jobSlotId.value;

  if (slotId) {
    const slot = getWorkerJob(slotId);

    if (slot && ['starting', 'running', 'cancelling'].includes(slot.status)) {
      cancelWorkerJob(slotId).catch(() => {});
    } else {
      resetWorkerJob(slotId);
    }
  }
});
</script>

<template>
  <PageTitle
    title="Scheduler"
    subtitle="Estado, configuración y ejecuciones manuales de las tareas automáticas."
    :breadcrumb="['Administración', 'Scheduler']"
  />

  <div class="container-fluid">
    <div v-if="errorCarga" class="alert alert-danger d-flex flex-wrap align-items-center gap-3" role="alert">
      <span class="flex-grow-1">{{ errorCarga }}</span>
      <button class="btn btn-sm btn-outline-danger" type="button" @click="cargarTodo">
        <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
        Reintentar
      </button>
    </div>

    <div v-if="cargando" class="text-center py-5" role="status">
      <span class="spinner-border text-primary" aria-hidden="true"></span>
      <span class="visually-hidden">Cargando scheduler</span>
    </div>

    <div v-else class="row g-3">
      <div class="col-12 col-xl-5">
        <div class="card h-100">
          <div class="card-header card-no-border pb-0">
            <div class="header-top d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h3 class="mb-0">Estado del scheduler</h3>
              <span
                class="dv-status"
                :class="estado?.en_marcha ? 'dv-status--success' : 'dv-status--muted'"
              >
                {{ estado?.en_marcha ? 'En marcha' : 'Detenido' }}
              </span>
            </div>
          </div>
          <div class="card-body pt-2">
            <dl class="row mb-3">
              <dt class="col-6 text-muted fw-normal">Driver</dt>
              <dd class="col-6 mb-2">{{ estado?.driver ?? '─' }} · {{ estado?.entorno ?? '─' }}</dd>
              <dt class="col-6 text-muted fw-normal">PID</dt>
              <dd class="col-6 mb-2">{{ estado?.pid ?? '─' }}</dd>
              <dt class="col-6 text-muted fw-normal">Iniciado</dt>
              <dd class="col-6 mb-2">{{ formatearFechaHoraUsuario(estado?.iniciado_en) }}</dd>
              <dt class="col-6 text-muted fw-normal">Último latido</dt>
              <dd class="col-6 mb-2">
                {{
                  estado?.ultimo_latido
                    ? `${formatearFechaHoraUsuario(estado.ultimo_latido)} (${estado.latido_hace_seg ?? '?'} s)`
                    : '─'
                }}
              </dd>
              <dt class="col-6 text-muted fw-normal">Última tarea</dt>
              <dd class="col-6 mb-2 text-break">{{ estado?.ultimo_slot ?? '─' }}</dd>
              <dt class="col-6 text-muted fw-normal">Último ciclo</dt>
              <dd class="col-6 mb-2 text-break">{{ resumenUltimoCiclo }}</dd>
            </dl>

            <div class="d-flex flex-wrap gap-2">
              <button
                class="btn btn-primary"
                type="button"
                :disabled="!puedeIniciar"
                @click="ejecutarAccion('iniciar')"
              >
                <span
                  v-if="accionEstado === 'iniciar'"
                  class="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                ></span>
                <i v-else class="fa-solid fa-play me-2" aria-hidden="true"></i>
                Iniciar
              </button>
              <button
                class="btn btn-danger"
                type="button"
                :disabled="!puedeDetener"
                @click="ejecutarAccion('detener')"
              >
                <span
                  v-if="accionEstado === 'detener'"
                  class="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                ></span>
                <i v-else class="fa-solid fa-stop me-2" aria-hidden="true"></i>
                Detener
              </button>
              <button
                class="btn btn-outline-primary"
                type="button"
                :disabled="!puedeReiniciar"
                @click="ejecutarAccion('reiniciar')"
              >
                <span
                  v-if="accionEstado === 'reiniciar'"
                  class="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                ></span>
                <i v-else class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
                Reiniciar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-xl-7">
        <div class="card h-100">
          <div class="card-header card-no-border pb-0">
            <div class="header-top">
              <h3 class="mb-0">Configuración</h3>
            </div>
          </div>
          <div class="card-body pt-2">
            <form @submit.prevent="guardarConfig">
              <div class="row g-3 mb-4">
                <div class="col-md-6">
                  <label class="col-form-label" for="dv-scheduler-polling">
                    Comprobación cada (segundos)
                  </label>
                  <input
                    id="dv-scheduler-polling"
                    v-model.number="form.polling_segundos"
                    class="form-control"
                    type="number"
                    min="5"
                    max="3600"
                    step="1"
                  />
                </div>
                <div class="col-md-6">
                  <label class="col-form-label" for="dv-scheduler-timeout">
                    Timeout por comando (minutos)
                  </label>
                  <input
                    id="dv-scheduler-timeout"
                    v-model.number="form.timeout_minutos"
                    class="form-control"
                    type="number"
                    min="1"
                    max="360"
                    step="1"
                  />
                </div>
              </div>

              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <label class="col-form-label mb-0">Tareas programadas</label>
                <button
                  class="btn btn-sm btn-outline-primary"
                  type="button"
                  :disabled="form.tareas.length >= MAX_TAREAS"
                  @click="agregarTarea"
                >
                  <i class="fa-solid fa-plus me-2" aria-hidden="true"></i>
                  Añadir tarea
                </button>
              </div>

              <div class="d-flex flex-column gap-3 mb-3">
                <div
                  v-for="(tarea, tIndice) in form.tareas"
                  :key="tarea._key"
                  class="border rounded p-3"
                >
                  <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
                    <input
                      v-model="tarea.nombre"
                      class="form-control flex-grow-1"
                      type="text"
                      maxlength="80"
                      :aria-label="`Nombre de la tarea ${tIndice + 1}`"
                      placeholder="Nombre de la tarea"
                    />
                    <div class="form-check form-switch mb-0">
                      <input
                        :id="`dv-scheduler-tarea-activa-${tarea._key}`"
                        v-model="tarea.activa"
                        class="form-check-input"
                        type="checkbox"
                      />
                      <label
                        class="form-check-label"
                        :for="`dv-scheduler-tarea-activa-${tarea._key}`"
                      >
                        Activa
                      </label>
                    </div>
                    <div class="btn-group">
                      <button
                        class="btn btn-sm btn-outline-secondary"
                        type="button"
                        title="Subir tarea"
                        aria-label="Subir tarea"
                        :disabled="tIndice === 0"
                        @click="moverTarea(tIndice, -1)"
                      >
                        <i class="fa-solid fa-arrow-up" aria-hidden="true"></i>
                      </button>
                      <button
                        class="btn btn-sm btn-outline-secondary"
                        type="button"
                        title="Bajar tarea"
                        aria-label="Bajar tarea"
                        :disabled="tIndice === form.tareas.length - 1"
                        @click="moverTarea(tIndice, 1)"
                      >
                        <i class="fa-solid fa-arrow-down" aria-hidden="true"></i>
                      </button>
                      <button
                        class="btn btn-sm btn-outline-danger"
                        type="button"
                        title="Quitar tarea"
                        aria-label="Quitar tarea"
                        :disabled="form.tareas.length <= 1"
                        @click="quitarTarea(tIndice)"
                      >
                        <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
                      </button>
                    </div>
                  </div>

                  <div class="row g-3 mb-3">
                    <div class="col-md-4">
                      <label class="col-form-label" :for="`dv-scheduler-modo-${tarea._key}`">
                        Programación
                      </label>
                      <select
                        :id="`dv-scheduler-modo-${tarea._key}`"
                        v-model="tarea.modo"
                        class="form-select"
                      >
                        <option value="intervalo">Cada X minutos</option>
                        <option value="slots">Slots diarios</option>
                      </select>
                    </div>

                    <div v-if="tarea.modo === 'intervalo'" class="col-md-4">
                      <label class="col-form-label" :for="`dv-scheduler-intervalo-${tarea._key}`">
                        Cada (minutos)
                      </label>
                      <input
                        :id="`dv-scheduler-intervalo-${tarea._key}`"
                        v-model.number="tarea.intervalo_minutos"
                        class="form-control"
                        type="number"
                        min="1"
                        max="1440"
                        step="1"
                      />
                    </div>

                    <div v-else class="col-md-8">
                      <label class="col-form-label">Slots diarios (hora de Madrid)</label>
                      <div class="d-flex flex-wrap align-items-center gap-2">
                        <div
                          v-for="(slot, sIndice) in tarea.slots"
                          :key="sIndice"
                          class="d-flex align-items-center gap-1"
                        >
                          <input
                            v-model="tarea.slots[sIndice]"
                            class="form-control"
                            type="time"
                            :aria-label="`Slot ${sIndice + 1} de ${tarea.nombre}`"
                          />
                          <button
                            class="btn btn-sm btn-outline-danger"
                            type="button"
                            title="Quitar slot"
                            :aria-label="`Quitar slot ${sIndice + 1} de ${tarea.nombre}`"
                            :disabled="tarea.slots.length <= 1"
                            @click="quitarSlot(tarea, sIndice)"
                          >
                            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                          </button>
                        </div>
                        <button
                          class="btn btn-sm btn-outline-primary"
                          type="button"
                          :disabled="tarea.slots.length >= MAX_SLOTS"
                          @click="agregarSlot(tarea)"
                        >
                          <i class="fa-solid fa-plus" aria-hidden="true"></i>
                          <span class="visually-hidden">Añadir slot</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label class="col-form-label mb-1">Comandos (orden de ejecución)</label>
                    <div class="list-group">
                      <div
                        v-for="(comando, cIndice) in tarea.comandos"
                        :key="comando.id"
                        class="list-group-item d-flex flex-wrap align-items-center gap-2 py-2"
                      >
                        <span class="badge bg-light text-dark">Fase {{ comando.fase }}</span>
                        <span class="flex-grow-1">
                          <span class="d-block f-w-600">{{ comando.nombre }}</span>
                          <small class="text-muted">{{ comando.id }}</small>
                        </span>
                        <div class="form-check form-switch mb-0">
                          <input
                            :id="`dv-scheduler-cmd-${tarea._key}-${comando.id}`"
                            v-model="comando.incluido"
                            class="form-check-input"
                            type="checkbox"
                          />
                          <label
                            class="form-check-label"
                            :for="`dv-scheduler-cmd-${tarea._key}-${comando.id}`"
                          >
                            Incluir
                          </label>
                        </div>
                        <div class="btn-group">
                          <button
                            class="btn btn-sm btn-outline-secondary"
                            type="button"
                            title="Subir comando"
                            aria-label="Subir comando"
                            :disabled="cIndice === 0"
                            @click="moverComando(tarea, cIndice, -1)"
                          >
                            <i class="fa-solid fa-arrow-up" aria-hidden="true"></i>
                          </button>
                          <button
                            class="btn btn-sm btn-outline-secondary"
                            type="button"
                            title="Bajar comando"
                            aria-label="Bajar comando"
                            :disabled="cIndice === tarea.comandos.length - 1"
                            @click="moverComando(tarea, cIndice, 1)"
                          >
                            <i class="fa-solid fa-arrow-down" aria-hidden="true"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <small
                    v-if="tarea.ultima_ejecucion || tarea.ultimo_ciclo"
                    class="form-text text-muted d-block mt-2"
                  >
                    Última ejecución: {{ textoUltimaEjecucion(tarea) }} ·
                    {{ resumenCicloTarea(tarea) }}
                  </small>
                </div>
              </div>

              <small class="form-text text-muted d-block mb-3">
                Los cambios se aplican en la siguiente vuelta del scheduler sin
                reiniciarlo. Las tareas de intervalo se ejecutan también al
                arrancar si nunca se han ejecutado.
              </small>

              <div class="d-flex align-items-center gap-2">
                <button
                  class="btn btn-primary"
                  type="submit"
                  :disabled="guardando"
                >
                  <span
                    v-if="guardando"
                    class="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  ></span>
                  <i v-else class="fa-solid fa-floppy-disk me-2" aria-hidden="true"></i>
                  Guardar configuración
                </button>
                <span v-if="guardadoOk" class="text-success small">
                  <i class="fa-solid fa-check me-1" aria-hidden="true"></i>
                  Guardado
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div class="col-12">
        <div class="card">
          <div class="card-header card-no-border pb-0">
            <div class="header-top">
              <h3 class="mb-0">Ejecuciones manuales</h3>
            </div>
          </div>
          <div class="card-body pt-2">
            <p v-if="!puedeJobs" class="text-muted mb-3">
              Para lanzar jobs desde aquí también necesitas acceso al menú
              Workers.
            </p>

            <div class="row g-3 align-items-end mb-3">
              <div class="col-md-6">
                <label class="col-form-label" for="dv-scheduler-job-tipo">
                  Job
                </label>
                <select
                  id="dv-scheduler-job-tipo"
                  v-model="jobTipo"
                  class="form-select"
                  :disabled="jobActivo"
                >
                  <option
                    v-for="opcion in JOB_OPCIONES"
                    :key="opcion.value"
                    :value="opcion.value"
                  >
                    {{ opcion.label }}
                  </option>
                </select>
              </div>
              <div v-if="mostrarForzar" class="col-md-3">
                <div class="form-check form-switch mb-2">
                  <input
                    id="dv-scheduler-job-forzar"
                    v-model="jobForzar"
                    class="form-check-input"
                    type="checkbox"
                    :disabled="jobActivo"
                  />
                  <label class="form-check-label" for="dv-scheduler-job-forzar">
                    Forzar
                  </label>
                </div>
              </div>
              <div class="col-md-3 d-flex gap-2">
                <button
                  class="btn btn-primary"
                  type="button"
                  :disabled="!puedeJobs || jobActivo"
                  @click="lanzarJobManual"
                >
                  <span
                    v-if="jobActivo && !jobActual?.job?.id"
                    class="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  ></span>
                  <i v-else class="fa-solid fa-play me-2" aria-hidden="true"></i>
                  Lanzar job
                </button>
                <button
                  v-if="jobActivo"
                  class="btn btn-danger"
                  type="button"
                  :disabled="!puedeCancelarJob"
                  @click="cancelarJobManual"
                >
                  <span
                    v-if="cancelandoJob"
                    class="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  ></span>
                  <i v-else class="fa-solid fa-ban me-2" aria-hidden="true"></i>
                  {{ cancelandoJob ? 'Cancelando...' : 'Cancelar' }}
                </button>
              </div>
            </div>

            <p class="text-muted small">
              Sin fechas, los jobs con rango usan ayer → hoy. El job queda
              registrado en Workers → Registros de jobs.
            </p>

            <WorkerLogger
              :job="trabajoLog"
              title="Registros del job"
              aria-label="Salida del job del scheduler"
              idle-text="Elige un job y pulsa Lanzar job para ver la salida."
              active-text="Esperando salida del job..."
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
