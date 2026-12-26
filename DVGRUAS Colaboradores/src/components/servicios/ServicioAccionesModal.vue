<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import WorkerLogger from '@/components/workers/WorkerLogger.vue';
import { useModalClose } from '@/composables/useModalClose';
import { confirm } from '@/composables/useSwal';
import {
  cancelWorkerJob,
  getWorkerJob,
  resetWorkerJob,
  startWorkerJob,
} from '@/stores/workers';

const props = defineProps({
  filas: { type: Array, default: () => [] },
  permisos: { type: Object, required: true },
});

const emit = defineEmits(['close', 'done']);

const ejecutando = ref(false);
const cancelando = ref(false);
const accion = ref('');
const actual = ref(0);
const resultados = ref([]);
const error = ref('');

const registrosCerrados = ref('');
const slotActualId = ref(null);
const etiquetaActual = ref('');
const ultimoJob = ref(null);
const estadoProceso = ref('idle');
const inicioProceso = ref(null);
const finProceso = ref(null);
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

let intervaloEspera = null;
let secuenciaSlot = 0;
let canceladoSolicitado = false;

const TERMINAL = new Set([
  'completed',
  'error',
  'cancelled',
  'conflict',
]);

const total = computed(() => props.filas.length);
const puedeCalcular = computed(() => props.permisos.calcula === true);
const puedeTarificar = computed(() => props.permisos.tarifica === true);
const puedeResolver = computed(() => props.permisos.calcula === true);

/** Etiquetas y textos por acción. */
const ETIQUETAS_ACCION = {
  resolver: {
    boton: 'Resolver',
    gerundio: 'Resolviendo',
    confirmar: 'resolver',
  },
  calcular: {
    boton: 'Calcular',
    gerundio: 'Calculando',
    confirmar: 'calcular',
  },
  tarificar: {
    boton: 'Tarificar',
    gerundio: 'Tarificando',
    confirmar: 'tarificar',
  },
};

const porcentaje = computed(() =>
  total.value === 0 ? 0 : Math.round((actual.value / total.value) * 100),
);
const correctos = computed(
  () => resultados.value.filter((item) => item.ok).length,
);
const fallidos = computed(
  () => resultados.value.filter((item) => !item.ok).length,
);
const puedeCancelar = computed(() => {
  const slot = slotActualId.value
    ? getWorkerJob(slotActualId.value)
    : null;

  return Boolean(
    ejecutando.value && !cancelando.value && slot?.job?.id,
  );
});

/** Bloque con el mismo formato que usa el runner de workers. */
function formatearBloque(etiqueta, texto) {
  const cuerpo = String(texto ?? '').trim();

  if (!etiqueta) return cuerpo;

  return cuerpo ? `[${etiqueta}]\n${cuerpo}` : `[${etiqueta}]`;
}

function etiquetaBloque(tipo, fila, paso) {
  const varios = total.value > 1;
  const expediente = String(fila?.expediente || idDe(fila) || '');

  if (tipo === 'resolver') {
    const etiquetaPaso =
      paso === 'tipo' ? 'Tipo de vehículo' : 'Puntos de recorrido';

    return varios && expediente
      ? `${expediente} · ${etiquetaPaso}`
      : etiquetaPaso;
  }

  return varios && expediente ? expediente : '';
}

// WorkerLogger espera el mismo contrato que un job: estado + texto de logs.
const trabajoLog = computed(() => {
  const slot = slotActualId.value
    ? getWorkerJob(slotActualId.value)
    : null;
  const bloques = [];

  if (registrosCerrados.value) bloques.push(registrosCerrados.value);

  if (slot) {
    const bloque = formatearBloque(etiquetaActual.value, slot.logs || '');

    if (bloque) bloques.push(bloque);
  }

  return {
    status: slot?.status ?? estadoProceso.value,
    logs: bloques.join('\n\n'),
    error: slot?.error ?? '',
    startedAt: inicioProceso.value,
    finishedAt: slot ? null : finProceso.value,
    job: slot?.job ?? ultimoJob.value,
  };
});

function idDe(fila) {
  return fila?.id_servicio ?? fila?.id;
}

function nuevoSlotId() {
  secuenciaSlot += 1;
  return `accion-servicio-${accion.value}-${Date.now()}-${secuenciaSlot}`;
}

function cerrarBloque(etiqueta, texto) {
  const bloque = formatearBloque(etiqueta, texto);

  if (!bloque) return;

  registrosCerrados.value = registrosCerrados.value
    ? `${registrosCerrados.value}\n\n${bloque}`
    : bloque;
}

/** Espera a que el slot local del job llegue a un estado terminal. */
function esperarSlotTerminal(slotId) {
  return new Promise((resolve, reject) => {
    const limpiar = () => {
      if (intervaloEspera) {
        clearInterval(intervaloEspera);
        intervaloEspera = null;
      }
    };

    const revisar = () => {
      const slot = getWorkerJob(slotId);

      if (!slot) {
        limpiar();
        reject(new Error('El job desapareció del estado local.'));
        return;
      }

      if (!TERMINAL.has(slot.status)) return;

      limpiar();
      resolve({
        status: slot.status,
        error: slot.error || '',
        logs: slot.logs || '',
        job: slot.job ? { ...slot.job } : null,
      });
    };

    intervaloEspera = setInterval(revisar, 150);
    revisar();
  });
}

/** Lanza un job real y acumula su salida como bloque de log. */
async function lanzarJob(payload, etiqueta) {
  const slotId = nuevoSlotId();

  slotActualId.value = slotId;
  etiquetaActual.value = etiqueta;

  try {
    await startWorkerJob(slotId, payload);
  } catch (fallo) {
    const slot = getWorkerJob(slotId);

    cerrarBloque(etiqueta, slot?.logs || fallo?.message || '');
    slotActualId.value = null;
    etiquetaActual.value = '';
    resetWorkerJob(slotId);
    throw fallo;
  }

  let final;

  try {
    final = await esperarSlotTerminal(slotId);
  } catch (fallo) {
    cerrarBloque(etiqueta, getWorkerJob(slotId)?.logs || '');
    slotActualId.value = null;
    etiquetaActual.value = '';
    resetWorkerJob(slotId);
    throw fallo;
  }

  cerrarBloque(etiqueta, final.logs);
  ultimoJob.value = final.job;
  slotActualId.value = null;
  etiquetaActual.value = '';
  resetWorkerJob(slotId);

  return final;
}

function esLockOcupado(fallo) {
  const codigo = fallo?.code || fallo?.body?.code;

  return [
    'LOCK_OCUPADO',
    'CALCULO_EN_CURSO',
    'TARIFICACION_EN_CURSO',
    'RESOLUCION_EN_CURSO',
    'GEOGRAFIA_EN_CURSO',
  ].includes(codigo);
}

async function ejecutar(tipo) {
  if (ejecutando.value || total.value === 0) return;
  if (tipo === 'resolver' && !puedeResolver.value) return;
  if (tipo === 'calcular' && !puedeCalcular.value) return;
  if (tipo === 'tarificar' && !puedeTarificar.value) return;

  const meta = ETIQUETAS_ACCION[tipo];
  const texto =
    tipo === 'resolver'
      ? 'Se ejecutarán los jobs de tipo de vehículo y puntos de recorrido de cada servicio, en orden. No calcula ni tarifica.'
      : 'Se ejecutará el job con forzar=true y se mostrará la salida real del worker.';
  const aceptado = await confirm({
    icon: 'question',
    title: `¿${meta.boton} ${total.value} servicio${
      total.value === 1 ? '' : 's'
    }?`,
    text: texto,
    confirmText: `Sí, ${meta.confirmar}`,
    cancelText: 'Cancelar',
  });

  if (!aceptado) return;

  ejecutando.value = true;
  cancelando.value = false;
  canceladoSolicitado = false;
  accion.value = tipo;
  actual.value = 0;
  resultados.value = [];
  error.value = '';
  registrosCerrados.value = '';
  slotActualId.value = null;
  etiquetaActual.value = '';
  ultimoJob.value = null;
  inicioProceso.value = Date.now();
  finProceso.value = null;
  estadoProceso.value = 'running';
  const idsCorrectos = [];
  let detenerBucle = false;

  for (const fila of props.filas) {
    if (detenerBucle || canceladoSolicitado) break;

    const id = idDe(fila);
    const nombre = fila.expediente || String(id);
    let resultadoServicio = null;

    try {
      if (tipo === 'resolver') {
        let falloPaso = null;

        for (const paso of [
          { clave: 'tipo', tipoJob: 'resolver-tipo-vhc' },
          { clave: 'puntos', tipoJob: 'resolver-puntos-recorrido' },
        ]) {
          if (canceladoSolicitado) {
            falloPaso = { status: 'cancelled', error: 'Cancelado.' };
            break;
          }

          const etiqueta = etiquetaBloque(tipo, fila, paso.clave);
          const final = await lanzarJob(
            { tipo: paso.tipoJob, id_servicio: id },
            etiqueta,
          );

          if (final.status !== 'completed') {
            falloPaso = {
              status: final.status,
              error:
                final.error ||
                (final.status === 'cancelled'
                  ? 'Cancelado.'
                  : `El job ${paso.tipoJob} terminó en estado ${final.status}.`),
            };
            break;
          }
        }

        if (canceladoSolicitado && !falloPaso) {
          falloPaso = { status: 'cancelled', error: 'Cancelado.' };
        }

        resultadoServicio = falloPaso
          ? { ok: false, mensaje: falloPaso.error || 'Cancelado.' }
          : { ok: true, mensaje: '' };
      } else {
        const payload =
          tipo === 'calcular'
            ? { tipo: 'calculadora', id_servicio: id, forzar: true }
            : { tipo: 'tarificador', id_servicio: id, forzar: true };
        const etiqueta = etiquetaBloque(tipo, fila, null);
        const final = await lanzarJob(payload, etiqueta);

        resultadoServicio =
          final.status === 'completed'
            ? { ok: true, mensaje: '' }
            : {
                ok: false,
                mensaje:
                  final.error ||
                  (final.status === 'cancelled'
                    ? 'Cancelado.'
                    : `El job terminó en estado ${final.status}.`),
              };
      }

      resultados.value.push({
        expediente: nombre,
        ok: resultadoServicio.ok,
        aviso: false,
        mensaje: resultadoServicio.mensaje,
      });

      if (resultadoServicio.ok) idsCorrectos.push(idDe(fila));
    } catch (fallo) {
      const mensaje =
        fallo?.body?.message ||
        fallo?.message ||
        'No se pudo procesar el servicio.';

      resultados.value.push({
        expediente: nombre,
        ok: false,
        aviso: false,
        mensaje,
      });

      // Los locks son globales: si el recurso está ocupado, el resto fallará.
      if (esLockOcupado(fallo)) {
        error.value =
          'Hay otro proceso en curso. Se detiene el bucle para no repetir errores.';
        detenerBucle = true;
        break;
      }
    } finally {
      actual.value += 1;
    }

    if (detenerBucle || canceladoSolicitado) break;
  }

  ejecutando.value = false;
  cancelando.value = false;
  finProceso.value = Date.now();
  estadoProceso.value = canceladoSolicitado
    ? 'cancelled'
    : fallidos.value > 0 || error.value
      ? 'error'
      : 'completed';

  emit('done', {
    accion: tipo,
    total: resultados.value.length,
    correctos: correctos.value,
    fallidos: fallidos.value,
    ids: idsCorrectos,
  });
}

async function cancelarEjecucion() {
  if (!ejecutando.value || cancelando.value) return;

  const slotId = slotActualId.value;
  const slot = slotId ? getWorkerJob(slotId) : null;

  if (!slot?.job?.id || !['starting', 'running'].includes(slot.status)) return;

  const aceptado = await confirm({
    icon: 'warning',
    title: '¿Cancelar la ejecución?',
    text:
      total.value > 1
        ? 'Se detendrá el job en curso y no se procesarán los siguientes servicios.'
        : 'Se detendrá el job en curso y no terminará el proceso.',
    confirmText: 'Sí, cancelar ejecución',
    cancelText: 'Seguir aquí',
    danger: true,
  });

  if (!aceptado) return;

  cancelando.value = true;

  try {
    const cancelado = await cancelWorkerJob(slotId);

    if (cancelado) canceladoSolicitado = true;
  } catch (fallo) {
    error.value =
      fallo?.body?.message ||
      fallo?.message ||
      'No se pudo cancelar la ejecución.';
  } finally {
    cancelando.value = false;
  }
}

function cerrar() {
  if (ejecutando.value) return;
  cerrarModal();
}

onBeforeUnmount(() => {
  if (intervaloEspera) {
    clearInterval(intervaloEspera);
    intervaloEspera = null;
  }

  const slotId = slotActualId.value;

  if (slotId) {
    cancelWorkerJob(slotId).catch(() => {});
  }
});
</script>

<template>
  <ModalShell
    ref="shell"
    title="Acciones sobre servicios"
    :subtitle="`${total} servicio${total === 1 ? '' : 's'} seleccionado${
      total === 1 ? '' : 's'
    }.`"
    size="lg"
    :busy="ejecutando"
    @close="emit('close')"
  >
    <div class="d-flex flex-wrap gap-2 mb-3">
      <button
        v-if="puedeResolver"
        class="btn btn-outline-secondary"
        type="button"
        :disabled="ejecutando || total === 0"
        @click="ejecutar('resolver')"
      >
        <i class="fa-solid fa-compass me-2" aria-hidden="true"></i>
        Resolver
      </button>
      <button
        v-if="puedeCalcular"
        class="btn btn-primary"
        type="button"
        :disabled="ejecutando || total === 0"
        @click="ejecutar('calcular')"
      >
        <i class="fa-solid fa-calculator me-2" aria-hidden="true"></i>
        Calcular
      </button>
      <button
        v-if="puedeTarificar"
        class="btn btn-outline-primary"
        type="button"
        :disabled="ejecutando || total === 0"
        @click="ejecutar('tarificar')"
      >
        <i class="fa-solid fa-coins me-2" aria-hidden="true"></i>
        Tarificar
      </button>
    </div>

    <p class="text-muted">
      El proceso se aplica servicio a servicio mediante los jobs de Workers.
      <b>Resolver</b> ejecuta primero el tipo de vehículo y después los puntos de
      recorrido. <b>Calcular</b> y <b>Tarificar</b> usan <code>forzar=true</code>.
      Si un job falla, el bucle continúa con el siguiente; los locks ocupados
      detienen el proceso.
    </p>

    <div v-if="ejecutando || resultados.length" class="mb-3">
      <div class="d-flex justify-content-between mb-1">
        <span class="f-w-600">
          {{
            ejecutando
              ? `${ETIQUETAS_ACCION[accion]?.gerundio ?? 'Procesando'} ${actual}/${total}`
              : 'Resultado'
          }}
        </span>
        <span class="text-muted">{{ porcentaje }}%</span>
      </div>
      <div class="progress dv-servicios-progress" role="progressbar" :aria-valuenow="porcentaje" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" :style="{ width: `${porcentaje}%` }"></div>
      </div>
    </div>

    <div v-if="error" class="alert alert-warning" role="alert">{{ error }}</div>

    <div v-if="resultados.length" class="table-responsive theme-scrollbar">
      <table class="table table-sm align-middle mb-0">
        <thead>
          <tr>
            <th>Expediente</th>
            <th>Resultado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(resultado, index) in resultados" :key="index">
            <td class="f-w-600">{{ resultado.expediente }}</td>
            <td>
              <span
                class="dv-status"
                :class="resultado.ok ? 'dv-status--success' : 'dv-status--danger'"
              >
                {{ resultado.ok ? 'OK' : 'Error' }}
              </span>
              <span
                v-if="resultado.aviso"
                class="dv-status dv-status--warning ms-1"
              >
                Aviso
              </span>
              <small
                v-if="resultado.mensaje"
                class="d-block text-muted"
              >{{ resultado.mensaje }}</small>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <WorkerLogger
      class="mt-4"
      :job="trabajoLog"
      title="Registros del proceso"
      aria-label="Salida de las acciones sobre servicios"
      idle-text="Aún no hay registros. Elige Resolver, Calcular o Tarificar para ver el proceso."
      active-text="Procesando servicios..."
    />

    <template #footer>
      <span v-if="resultados.length" class="text-muted me-auto">
        {{ correctos }} correcto{{ correctos === 1 ? '' : 's' }} ·
        {{ fallidos }} con error{{ fallidos === 1 ? '' : 'es' }}
      </span>
      <button
        v-if="ejecutando"
        class="btn btn-danger"
        type="button"
        :disabled="!puedeCancelar"
        @click="cancelarEjecucion"
      >
        <span
          v-if="cancelando"
          class="spinner-border spinner-border-sm me-2"
          role="status"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-ban me-2" aria-hidden="true"></i>
        {{ cancelando ? 'Cancelando...' : 'Cancelar ejecución' }}
      </button>
      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="ejecutando"
        @click="cerrar"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>
</template>
