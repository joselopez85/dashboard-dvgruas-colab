<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { formatoImporte } from '@/config/servicios';
import { loadScript } from '@/composables/useScript';

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
  modelValue: { type: Array, default: null },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 3000 },
  step: { type: Number, default: 20 },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const RANGE_SCRIPT = '/assets/js/range/rangeslider.umd.min.js';

const sliderEl = ref(null);
const errorCarga = ref('');
const valores = ref(normalizar(rangoCompleto()));
let instancia = null;
let actualizando = false;
let desmontado = false;

function rangoCompleto() {
  return [Number(props.min) || 0, Number(props.max) || 0];
}

function normalizar(valor) {
  const minimo = Number(props.min) || 0;
  const maximo = Number(props.max) || 0;
  const lista = Array.isArray(valor) ? valor : rangoCompleto();
  const a = Math.max(minimo, Math.min(maximo, Number(lista[0]) || 0));
  const b = Math.max(minimo, Math.min(maximo, Number(lista[1]) || 0));

  return a <= b ? [a, b] : [b, a];
}

function valorActual() {
  if (
    Array.isArray(props.modelValue) &&
    props.modelValue.length === 2
  ) {
    return normalizar(props.modelValue);
  }

  return normalizar(rangoCompleto());
}

function esCompleto(valor = valores.value) {
  const [minimo, maximo] = rangoCompleto();
  const [a, b] = normalizar(valor);

  return a === minimo && b === maximo;
}

function emitir(valor) {
  const [a, b] = normalizar(valor);

  valores.value = [a, b];
  emit('update:modelValue', esCompleto([a, b]) ? null : [a, b]);
}

function alCambiarValor(valor) {
  if (actualizando) return;

  const lista = Array.isArray(valor)
    ? valor
    : valor && typeof valor === 'object'
      ? [valor.min, valor.max]
      : null;

  if (lista) emitir(lista);
}

function actualizarInstancia(valor) {
  if (!instancia) return;

  actualizando = true;

  try {
    instancia.value(normalizar(valor));
  } finally {
    actualizando = false;
  }
}

async function montar() {
  try {
    await loadScript(RANGE_SCRIPT);

    if (desmontado || !sliderEl.value) return;

    if (typeof window.rangeSlider !== 'function') {
      throw new Error('El range slider de la plantilla no está disponible.');
    }

    const inicial = valorActual();
    valores.value = inicial;
    instancia = window.rangeSlider(sliderEl.value, {
      min: Number(props.min),
      max: Number(props.max),
      step: Number(props.step),
      value: inicial,
      disabled: props.disabled,
      onInput: alCambiarValor,
    });
  } catch (error) {
    errorCarga.value =
      error?.message || 'No se pudo cargar el control de rango.';
  }
}

watch(
  () => props.modelValue,
  (valor) => {
    const destino = valorActual();
    const [a, b] = destino;

    if (valores.value[0] === a && valores.value[1] === b) return;

    valores.value = destino;
    actualizarInstancia(destino);
  },
);

watch(
  () => props.disabled,
  (valor) => {
    if (instancia) instancia.disabled(Boolean(valor));
  },
);

watch(
  () => [props.min, props.max, props.step],
  () => {
    const destino = valorActual();

    if (!instancia) {
      valores.value = destino;
      return;
    }

    actualizando = true;

    try {
      instancia.min(Number(props.min));
      instancia.max(Number(props.max));
      instancia.step(Number(props.step));
      instancia.value(destino);
    } finally {
      actualizando = false;
    }

    valores.value = destino;
  },
);

onMounted(montar);

onBeforeUnmount(() => {
  desmontado = true;

  try {
    instancia?.removeGlobalEventListeners?.();
  } catch {
    // La instancia ya no existe.
  }

  instancia = null;
});

const textoRango = computed(
  () =>
    `${formatoImporte(valores.value[0])} — ${formatoImporte(
      valores.value[1],
    )}`,
);

const esRangoCompleto = computed(() => esCompleto(valores.value));
</script>

<template>
  <div class="form-group dv-range-slider-field">
    <label class="col-form-label" :for="id">{{ label }}</label>
    <div
      class="dv-range-slider-wrap"
      :class="{ 'is-disabled': props.disabled }"
    >
      <div :id="id" ref="sliderEl" class="dv-range-slider"></div>
    </div>
    <div
      class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2"
    >
      <span class="dv-range-slider__values">{{ textoRango }}</span>
      <small v-if="esRangoCompleto" class="text-muted">
        Rango completo = sin filtro
      </small>
    </div>
    <small v-if="errorCarga" class="text-danger d-block mt-1">
      {{ errorCarga }}
    </small>
  </div>
</template>
