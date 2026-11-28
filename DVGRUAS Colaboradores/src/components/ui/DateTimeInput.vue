<script setup>
import { computed } from 'vue';
import {
  datetimeApiAInput,
  inputADatetimeApi,
} from '@/config/servicios';

/**
 * Fecha y hora con segundos. El modelo de Vue usa el formato de la API
 * (`yyyy-mm-dd HH:ii:ss`) y el input nativo trabaja en hora local.
 */
const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  id: { type: String, required: true },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  error: { type: Boolean, default: false },
  hint: { type: String, default: '' },
});

const emit = defineEmits(['update:modelValue']);

const localValue = computed({
  get: () => datetimeApiAInput(props.modelValue),
  set: (valor) => emit('update:modelValue', inputADatetimeApi(valor)),
});
</script>

<template>
  <div class="form-group">
    <label class="col-form-label" :for="id">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
    </label>
    <input
      :id="id"
      class="form-control"
      :class="{ 'is-invalid': error }"
      type="datetime-local"
      step="1"
      :value="localValue"
      :disabled="disabled"
      :required="required"
      :aria-invalid="error"
      @input="localValue = $event.target.value"
    />
    <small v-if="hint" class="form-text text-muted">{{ hint }}</small>
  </div>
</template>
