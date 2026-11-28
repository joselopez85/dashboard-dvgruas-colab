<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  loadDatepicker,
  parseDate,
} from '@/composables/useDatepicker';

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  id: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  error: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const inputEl = ref(null);
const ready = ref(false);

let instance = null;
let disposed = false;

onMounted(async () => {
  try {
    const $ = await loadDatepicker();

    if (disposed || !inputEl.value) return;

    const $el = $(inputEl.value);

    $el.datepicker({
      language: 'es',
      dateFormat: 'dd-mm-yyyy',
      autoClose: true,
      position: 'bottom left',
      onSelect(formatted) {
        if (formatted) emit('update:modelValue', formatted);
      },
    });

    instance = $el.data('datepicker');

    if (props.modelValue) {
      const date = parseDate(props.modelValue);
      if (date) instance.selectDate(date);
    }

    ready.value = true;
  } catch {
    // Si el script de la plantilla no carga, el input sigue siendo editable.
    ready.value = false;
  }
});

watch(
  () => props.modelValue,
  (value) => {
    if (!instance || !value) return;
    if (inputEl.value?.value === value) return;

    const date = parseDate(value);
    if (date) instance.selectDate(date);
  },
);

onBeforeUnmount(() => {
  disposed = true;

  if (!instance) return;

  try {
    // El bridge de jQuery del datepicker no acepta 'destroy' como método:
    // hay que llamar al método de la instancia.
    instance.hide?.();
    instance.destroy();
  } catch {
    // La instancia ya no existe.
  }

  instance = null;
});
</script>

<template>
  <div class="form-group">
    <label class="col-form-label" :for="id">{{ label }}</label>
    <div class="position-relative">
      <input
        :id="id"
        ref="inputEl"
        class="form-control dv-datepicker-input"
        :class="{ 'is-invalid': error }"
        type="text"
        :value="modelValue"
        :disabled="disabled"
        :aria-invalid="error"
        placeholder="dd-mm-yyyy"
        autocomplete="off"
        @input="emit('update:modelValue', $event.target.value)"
      />
      <span
        v-if="ready"
        class="dv-datepicker-icon"
        aria-hidden="true"
      >
        <svg class="stroke-icon">
          <use href="/assets/svg/iconly-sprite.svg#Calendar"></use>
        </svg>
      </span>
    </div>
  </div>
</template>
