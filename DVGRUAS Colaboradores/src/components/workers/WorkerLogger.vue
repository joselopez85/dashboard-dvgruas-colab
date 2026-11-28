<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps({
  job: { type: Object, default: null },
  title: { type: String, default: 'Registros' },
  idleText: {
    type: String,
    default: 'Aún no hay registros. Ejecuta el worker para ver su salida.',
  },
  activeText: {
    type: String,
    default: 'Esperando salida del worker...',
  },
  ariaLabel: { type: String, default: 'Salida del worker' },
});

const logEl = ref(null);
const stick = ref(true);
const now = ref(Date.now());

let timer = null;

const STATUS_META = {
  idle: { label: 'Sin ejecutar', className: 'dv-status--muted' },
  starting: { label: 'Iniciando', className: 'dv-status--info' },
  running: { label: 'En ejecución', className: 'dv-status--info' },
  cancelling: { label: 'Cancelando', className: 'dv-status--warning' },
  completed: { label: 'Completado', className: 'dv-status--success' },
  error: { label: 'Error', className: 'dv-status--danger' },
  cancelled: { label: 'Cancelado', className: 'dv-status--warning' },
  conflict: { label: 'Conflicto', className: 'dv-status--warning' },
};

const status = computed(() => props.job?.status ?? 'idle');
const statusMeta = computed(
  () => STATUS_META[status.value] ?? STATUS_META.idle,
);
const isActive = computed(() =>
  ['starting', 'running', 'cancelling'].includes(status.value),
);

// Ruido de `dotenv` en la salida del worker. No aporta nada al usuario.
const DOTENV_NOISE = /injected env .*from \.env/i;

const logs = computed(() => {
  const raw = props.job?.logs ?? '';
  if (!raw) return '';

  return raw
    .split(/\r?\n/)
    .filter((line) => !DOTENV_NOISE.test(line))
    .join('\n')
    .replace(/^\n+/, '')
    .trimEnd();
});
const error = computed(() => props.job?.error ?? '');

const elapsedLabel = computed(() => {
  const startedAt = props.job?.startedAt;
  if (!startedAt) return '';

  const end = props.job?.finishedAt ?? now.value;
  const seconds = Math.max(0, Math.floor((end - startedAt) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const pad = (value) => String(value).padStart(2, '0');

  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(rest)}`
    : `${pad(minutes)}:${pad(rest)}`;
});

const startedLabel = computed(() => {
  const startedAt = props.job?.startedAt;
  if (!startedAt) return '';
  return new Date(startedAt).toLocaleTimeString('es-ES');
});

const exitCode = computed(() => {
  const code = props.job?.job?.codigo_salida;

  if (code === null || code === undefined) return null;

  return code;
});

function scrollToBottom() {
  const el = logEl.value;
  if (!el) return;

  el.scrollTop = el.scrollHeight;
}

function onScroll() {
  const el = logEl.value;
  if (!el) return;

  stick.value = el.scrollHeight - el.scrollTop - el.clientHeight < 32;
}

watch(
  () => logs.value,
  async () => {
    if (!stick.value) return;
    await nextTick();
    scrollToBottom();
  },
);

watch(status, (value) => {
  if (['starting', 'running'].includes(value)) {
    stick.value = true;
  }
});

if (typeof window !== 'undefined') {
  timer = setInterval(() => {
    if (isActive.value) now.value = Date.now();
  }, 1000);
}

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <section class="dv-worker-logger" aria-live="polite">
    <header class="dv-worker-logger__header">
      <div class="d-flex align-items-center gap-2">
        <h6 class="mb-0">{{ title }}</h6>
        <span class="dv-status" :class="statusMeta.className">
          <span
            v-if="isActive"
            class="spinner-border spinner-border-sm"
            aria-hidden="true"
          ></span>
          {{ statusMeta.label }}
        </span>
      </div>

      <div class="dv-worker-logger__meta">
        <span v-if="startedLabel">Inicio: {{ startedLabel }}</span>
        <span v-if="elapsedLabel">Duración: {{ elapsedLabel }}</span>
        <span v-if="exitCode !== null">Salida: {{ exitCode }}</span>
      </div>
    </header>

    <p v-if="error" class="alert alert-danger py-2 px-3 mb-2" role="alert">
      {{ error }}
    </p>

    <div class="dv-worker-logger__frame">
      <pre
        ref="logEl"
        class="dv-worker-logger__output"
        tabindex="0"
        :aria-label="ariaLabel"
        @scroll="onScroll"
      >{{ logs || (isActive ? activeText : idleText) }}</pre>

      <button
        v-if="!stick && logs"
        class="btn btn-sm btn-primary dv-worker-logger__jump"
        type="button"
        @click="scrollToBottom"
      >
        Ir al final
      </button>
    </div>
  </section>
</template>
