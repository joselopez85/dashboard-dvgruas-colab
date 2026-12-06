<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { loadScript } from '@/composables/useScript';

/**
 * Select con búsqueda basado en Select2 de la plantilla.
 *
 * Mantiene un `<select>` nativo como fuente de verdad (Vue sigue controlando
 * `modelValue` y las opciones) y añade el desplegable con buscador. Si Select2
 * no carga, el select nativo sigue funcionando.
 */
const props = defineProps({
  id: { type: String, required: true },
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const SELECT2_SCRIPT = '/assets/js/select2/select2.full.min.js';

const IDIOMA_ES = {
  errorLoading: () => 'No se pudieron cargar los resultados.',
  inputTooLong: (args) =>
    `Elimina ${args.input.length - args.maximum} caracteres.`,
  inputTooShort: (args) =>
    `Escribe ${args.minimum - args.input.length} caracteres más.`,
  loadingMore: () => 'Cargando más resultados…',
  maximumSelected: (args) =>
    `Solo puedes seleccionar ${args.maximum} elementos.`,
  noResults: () => 'Sin resultados',
  searching: () => 'Buscando…',
  removeAllItems: () => 'Quitar todos',
  removeItem: () => 'Quitar',
  search: () => 'Buscar',
};

// La carga se comparte entre todas las instancias del componente.
let loader = null;

function loadSelect2() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Sin DOM'));
  }

  if (!loader) {
    loader = loadScript(SELECT2_SCRIPT)
      .then(() => {
        const $ = window.jQuery;

        if (!$?.fn?.select2) {
          throw new Error('Select2 no está disponible.');
        }

        return $;
      })
      .catch((error) => {
        loader = null;
        throw error;
      });
  }

  return loader;
}

const selectEl = ref(null);
let $select = null;
let disposed = false;

function valorActual() {
  return selectEl.value?.value ?? '';
}

function aplicarValor(valor) {
  if (!$select) return;

  const texto = valor === undefined || valor === null ? '' : String(valor);

  if (valorActual() !== texto) {
    $select.val(texto);
  }

  // Refresca solo la capa visual de Select2; no dispara `change` de Vue.
  $select.trigger('change.select2');
}

function alCambiarNativo() {
  emit('update:modelValue', valorActual());
}

onMounted(async () => {
  if (!selectEl.value) return;

  try {
    const $ = await loadSelect2();

    if (disposed || !selectEl.value) return;

    $select = $(selectEl.value);

    $select.select2({
      width: '100%',
      placeholder: props.placeholder,
      allowClear: true,
      language: IDIOMA_ES,
    });

    $select.on('change.dvSelect2', alCambiarNativo);
    aplicarValor(props.modelValue);
  } catch {
    // Sin Select2 se mantiene el select nativo.
    $select = null;
  }
});

watch(
  () => props.modelValue,
  async (valor) => {
    await nextTick();
    aplicarValor(valor);
  },
);

watch(
  () => props.options,
  async () => {
    await nextTick();
    if (!$select) return;
    aplicarValor(props.modelValue);
  },
  { deep: true },
);

watch(
  () => props.disabled,
  (valor) => {
    if (!$select) return;
    $select.prop('disabled', valor);
    $select.trigger('change.select2');
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  disposed = true;

  if (!$select) return;

  try {
    $select.off('change.dvSelect2');
    $select.select2('destroy');
  } catch {
    // La instancia ya no existe.
  }

  $select = null;
});
</script>

<template>
  <select
    :id="id"
    ref="selectEl"
    class="form-select dv-select2"
    :value="modelValue"
    :disabled="disabled"
  >
    <option
      v-for="opcion in options"
      :key="opcion.value"
      :value="opcion.value"
      :disabled="opcion.disabled === true"
    >
      {{ opcion.label }}
    </option>
  </select>
</template>
