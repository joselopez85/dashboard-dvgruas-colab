<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
} from 'vue';
import WorkerCalculadorForm from './WorkerCalculadorForm.vue';
import WorkerExtractorForm from './WorkerExtractorForm.vue';
import WorkerLogger from './WorkerLogger.vue';
import WorkerResolverForm from './WorkerResolverForm.vue';
import WorkerTarificadorForm from './WorkerTarificadorForm.vue';
import { compareDates, parseDate, todayValue } from '@/composables/useDatepicker';
import { alert as swalAlert, confirm, toastError, toastInfo } from '@/composables/useSwal';
import {
  buildJobPayload,
  buildWorkerSteps,
  defaultFilters,
} from '@/config/workers';
import {
  cancelWorkerJob,
  getWorkerJob,
  startWorkerJob,
  startWorkerSequence,
} from '@/stores/workers';

const props = defineProps({
  worker: { type: Object, required: true },
  clients: { type: Array, default: () => [] },
  clientsLoading: { type: Boolean, default: false },
  clientsError: { type: String, default: '' },
});

const emit = defineEmits(['close']);

const FORM_COMPONENTS = {
  extractor: WorkerExtractorForm,
  resolver: WorkerResolverForm,
  calculador: WorkerCalculadorForm,
  tarificador: WorkerTarificadorForm,
};

const titleId = `dv-worker-modal-${props.worker.id}`;
const modalRef = ref(null);
const validationError = ref('');
const fromError = ref(false);
const toError = ref(false);
const visible = ref(true);
let cerrando = false;
let temporizadorCierre = null;

const filters = reactive({
  ...defaultFilters(props.worker.id),
  ...(props.worker.id === 'extractor'
    ? { fini: todayValue(), ffin: todayValue() }
    : {}),
});

const formComponent = computed(
  () => FORM_COMPONENTS[props.worker.id] ?? null,
);

const formProps = computed(() => {
  if (props.worker.id === 'extractor') {
    return { fromError: fromError.value, toError: toError.value };
  }

  if (props.worker.id === 'calculador') {
    return {
      clients: props.clients,
      loadingClients: props.clientsLoading,
      clientsError: props.clientsError,
    };
  }

  return {};
});

const slot = computed(() => getWorkerJob(props.worker.id));
const status = computed(() => slot.value?.status ?? 'idle');
const isRunning = computed(() =>
  ['starting', 'running', 'cancelling'].includes(status.value),
);
const isCancelling = computed(() => status.value === 'cancelling');
const isStarting = computed(() => status.value === 'starting');
const isExecuting = computed(() =>
  ['starting', 'running'].includes(status.value),
);

const ESTADOS_PASO = {
  pending: 'Pendiente',
  starting: 'Iniciando',
  running: 'En ejecución',
  completed: 'Completado',
  error: 'Error',
  cancelled: 'Cancelado',
  conflict: 'Conflicto',
};

/** Paso en curso de una secuencia (p. ej. Resolver). */
const pasoActual = computed(() => {
  const pasos = slot.value?.pasos;

  if (!Array.isArray(pasos) || pasos.length === 0) return null;

  const indice = Math.min(
    Math.max(Number(slot.value?.actual) || 0, 0),
    pasos.length - 1,
  );
  const paso = pasos[indice] ?? {};

  return {
    numero: indice + 1,
    total: pasos.length,
    etiqueta: paso.etiqueta || '',
    estado: ESTADOS_PASO[paso.status] ?? paso.status ?? '',
  };
});

function validate() {
  validationError.value = '';
  fromError.value = false;
  toError.value = false;

  if (props.worker.id !== 'extractor') return true;

  if (!filters.plataforma) {
    validationError.value = 'Selecciona la plataforma de origen.';
    return false;
  }

  const from = parseDate(filters.fini);
  const to = parseDate(filters.ffin);

  if (!from || !to) {
    validationError.value = 'Introduce dos fechas válidas (dd-mm-yyyy).';
    fromError.value = !from;
    toError.value = !to;
    return false;
  }

  const diff = compareDates(filters.fini, filters.ffin);

  if (diff !== null && diff > 0) {
    validationError.value =
      'La fecha fin no puede ser anterior a la fecha inicio.';
    fromError.value = true;
    toError.value = true;
    return false;
  }

  return true;
}

async function execute() {
  if (isRunning.value) return;
  if (!validate()) return;

  try {
    const pasos = buildWorkerSteps(props.worker);

    if (pasos) {
      await startWorkerSequence(props.worker.id, pasos);
    } else {
      const payload = buildJobPayload(props.worker, filters);
      await startWorkerJob(props.worker.id, payload);
    }

    toastInfo('Worker lanzado', `${props.worker.title} se está ejecutando.`);
  } catch (error) {
    toastError(
      'No se pudo ejecutar',
      error?.message || 'Revisa la configuración del worker.',
    );
  }
}

async function cancelCurrentJob() {
  try {
    await cancelWorkerJob(props.worker.id);
  } catch (error) {
    toastError(
      'No se pudo cancelar',
      error?.message || 'El worker podría haber terminado ya.',
    );
  }
}

async function requestCancel() {
  if (isCancelling.value) return;

  const accepted = await confirm({
    icon: 'warning',
    title: '¿Cancelar la ejecución?',
    text: 'Se detendrá el worker en curso y no terminará el proceso.',
    confirmText: 'Sí, cancelar ejecución',
    cancelText: 'Seguir aquí',
    danger: true,
  });

  if (!accepted) return;

  await cancelCurrentJob();
}

function cerrarConAnimacion() {
  if (cerrando) return;

  cerrando = true;
  visible.value = false;

  temporizadorCierre = setTimeout(() => {
    temporizadorCierre = null;
    emit('close');
  }, 200);
}

async function requestClose() {
  if (isStarting.value) {
    await swalAlert(
      'info',
      'Lanzando worker',
      'Espera a que el worker arranque para poder cancelarlo.',
    );
    return;
  }

  if (isExecuting.value) {
    const accepted = await confirm({
      icon: 'warning',
      title: '¿Cerrar y cancelar?',
      text: 'El worker se está ejecutando. Si cierras ahora, se solicitará su cancelación.',
      confirmText: 'Sí, cancelar ejecución',
      cancelText: 'Seguir aquí',
      danger: true,
    });

    if (!accepted) return;

    await cancelCurrentJob();
  }

  cerrarConAnimacion();
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    requestClose();
  }
}

onMounted(() => {
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;

  if (scrollbar > 0) {
    document.body.style.paddingRight = `${scrollbar}px`;
  }

  document.body.classList.add('modal-open');
  document.addEventListener('keydown', onKeydown);

  nextTick(() => modalRef.value?.focus());
});

onBeforeUnmount(() => {
  document.body.classList.remove('modal-open');
  document.body.style.paddingRight = '';
  document.removeEventListener('keydown', onKeydown);

  if (temporizadorCierre) {
    clearTimeout(temporizadorCierre);
    temporizadorCierre = null;
  }
});

function iconUrl(icon) {
  return `/assets/svg/iconly-sprite.svg#${icon}`;
}
</script>

<template>
  <Teleport to="body">
    <Transition name="dv-modal-fade" appear>
      <div
        v-if="visible"
        class="modal fade show d-block dv-worker-modal"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
      <div
        ref="modalRef"
        class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
        tabindex="-1"
      >
        <div class="modal-content">
          <div class="modal-header">
            <div class="d-flex align-items-center gap-3">
              <span
                class="dv-round-icon"
                :class="`dv-worker-card__icon--${worker.accent}`"
              >
                <svg class="stroke-icon" aria-hidden="true">
                  <use :href="iconUrl(worker.icon)"></use>
                </svg>
              </span>
              <div>
                <h3 :id="titleId" class="modal-title fs-5 mb-0">
                  {{ worker.title }}
                </h3>
                <small class="text-muted">{{ worker.summary }}</small>
              </div>
            </div>
            <button
              class="btn-close"
              type="button"
              aria-label="Cerrar"
              @click="requestClose"
            ></button>
          </div>

          <div class="modal-body">
            <component
              :is="formComponent"
              v-if="formComponent"
              :filters="filters"
              :disabled="isRunning"
              v-bind="formProps"
            />

            <div
              v-if="validationError"
              class="alert alert-warning py-2 px-3 mt-3"
              role="alert"
            >
              {{ validationError }}
            </div>

            <div
              v-if="pasoActual"
              class="d-flex flex-wrap align-items-center gap-2 mt-4"
              role="status"
            >
              <span class="dv-status dv-status--info">
                Paso {{ pasoActual.numero }} de {{ pasoActual.total }}
              </span>
              <strong>{{ pasoActual.etiqueta }}</strong>
              <span class="text-muted">{{ pasoActual.estado }}</span>
            </div>

            <WorkerLogger class="mt-4" :job="slot" />
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-primary"
              type="button"
              @click="requestClose"
            >
              Cerrar
            </button>

            <button
              v-if="isStarting"
              class="btn btn-primary d-inline-flex align-items-center gap-2"
              type="button"
              disabled
            >
              <span
                class="spinner-border spinner-border-sm"
                aria-hidden="true"
              ></span>
              Iniciando...
            </button>

            <button
              v-else-if="!isRunning"
              class="btn btn-primary d-inline-flex align-items-center gap-2"
              type="button"
              @click="execute"
            >
              <span aria-hidden="true">►</span>
              Ejecutar
            </button>

            <button
              v-else
              class="btn btn-danger d-inline-flex align-items-center gap-2"
              type="button"
              :disabled="isCancelling"
              @click="requestCancel"
            >
              <span
                v-if="isCancelling"
                class="spinner-border spinner-border-sm"
                aria-hidden="true"
              ></span>
              {{ isCancelling ? 'Cancelando...' : 'Cancelar ejecución' }}
            </button>
          </div>
        </div>
      </div>
      </div>
    </Transition>

    <Transition name="dv-modal-fade" appear>
      <div
        v-if="visible"
        class="modal-backdrop fade show"
        @click="requestClose"
      ></div>
    </Transition>
  </Teleport>
</template>
