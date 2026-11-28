<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * Campo de texto con sugerencias.
 *
 * - Local: filtra `suggestions` por el texto escrito.
 * - Remoto: emite `search` y el padre actualiza `suggestions`.
 */
const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  id: { type: String, required: true },
  placeholder: { type: String, default: '' },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  error: { type: Boolean, default: false },
  hint: { type: String, default: '' },
  suggestions: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  remote: { type: Boolean, default: false },
  minChars: { type: Number, default: 2 },
  noResultsText: { type: String, default: 'Sin resultados' },
});

const emit = defineEmits(['update:modelValue', 'select', 'search', 'typing']);

const root = ref(null);
const open = ref(false);
const highlight = ref(-1);

const localSuggestions = computed(() => {
  if (props.remote) return props.suggestions;

  const texto = String(props.modelValue ?? '').trim().toLowerCase();
  const filas = texto
    ? props.suggestions.filter((item) =>
        String(item.label ?? item.value ?? '')
          .toLowerCase()
          .includes(texto),
      )
    : props.suggestions;

  return filas.slice(0, 50);
});

const mostrarLista = computed(
  () =>
    open.value &&
    !props.disabled &&
    (props.loading ||
      localSuggestions.value.length > 0 ||
      String(props.modelValue ?? '').trim().length >= props.minChars),
);

function onInput(event) {
  const valor = event.target.value;
  emit('update:modelValue', valor);
  emit('typing', valor);
  open.value = true;
  highlight.value = -1;

  if (props.remote) {
    emit('search', valor);
  }
}

function seleccionar(item) {
  emit('update:modelValue', item.value ?? item.label ?? '');
  emit('select', item);
  open.value = false;
  highlight.value = -1;
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    open.value = false;
    return;
  }

  if (!mostrarLista.value || localSuggestions.value.length === 0) return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    highlight.value =
      (highlight.value + 1) % localSuggestions.value.length;
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    highlight.value =
      (highlight.value - 1 + localSuggestions.value.length) %
      localSuggestions.value.length;
  } else if (event.key === 'Enter' && highlight.value >= 0) {
    event.preventDefault();
    seleccionar(localSuggestions.value[highlight.value]);
  }
}

function onFocus() {
  if (props.disabled) return;
  open.value = true;

  if (props.remote && String(props.modelValue ?? '').trim().length >= props.minChars) {
    emit('search', props.modelValue);
  }
}

function onDocumentPointer(event) {
  if (!root.value?.contains(event.target)) open.value = false;
}

onMounted(() => document.addEventListener('mousedown', onDocumentPointer));
onBeforeUnmount(() =>
  document.removeEventListener('mousedown', onDocumentPointer),
);
</script>

<template>
  <div ref="root" class="form-group position-relative dv-autocomplete">
    <label class="col-form-label" :for="id">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
    </label>

    <div class="position-relative">
      <input
        :id="id"
        class="form-control"
        :class="{ 'is-invalid': error }"
        type="text"
        autocomplete="off"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :aria-invalid="error"
        :aria-expanded="mostrarLista"
        role="combobox"
        @input="onInput"
        @focus="onFocus"
        @keydown="onKeydown"
      />
      <span
        v-if="loading"
        class="spinner-border spinner-border-sm dv-autocomplete__spinner"
        aria-hidden="true"
      ></span>
    </div>

    <div v-if="mostrarLista" class="dv-autocomplete__list">
      <button
        v-for="(item, index) in localSuggestions"
        :key="`${item.value}-${index}`"
        class="dv-autocomplete__item"
        :class="{ 'is-active': index === highlight }"
        type="button"
        @mousedown.prevent="seleccionar(item)"
      >
        <span>{{ item.label }}</span>
        <small v-if="item.meta">{{ item.meta }}</small>
      </button>

      <div
        v-if="!loading && localSuggestions.length === 0"
        class="dv-autocomplete__empty"
      >
        {{ noResultsText }}
      </div>
    </div>

    <small v-if="hint" class="form-text text-muted">{{ hint }}</small>
  </div>
</template>
