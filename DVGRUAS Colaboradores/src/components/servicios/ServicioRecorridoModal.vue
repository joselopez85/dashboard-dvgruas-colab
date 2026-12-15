<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { config } from '../../../config';

const props = defineProps({
  recorridoActual: { type: String, default: '' },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const recorrido = ref(props.recorridoActual || '');
const tarificar = ref(false);
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const recorridosOpciones = computed(() => {
  const mapa = config.recorridos ?? {};
  const lista = Object.entries(mapa).map(([value, label]) => ({
    value,
    label,
  }));

  if (
    props.recorridoActual &&
    !lista.some((opcion) => opcion.value === props.recorridoActual)
  ) {
    lista.push({
      value: props.recorridoActual,
      label: props.recorridoActual,
    });
  }

  return lista;
});

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

function guardar() {
  error.value = '';

  if (!recorrido.value) {
    error.value = 'Selecciona un recorrido.';
    return;
  }

  emit('guardar', {
    recorrido: recorrido.value,
    tarificar: tarificar.value === true,
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar recorrido"
    subtitle="Selecciona el nuevo recorrido del servicio."
    size="md"
    :busy="props.guardando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="guardar">
      <div class="col-12">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-recorrido-select">
            Recorrido *
          </label>
          <select
            id="dv-recorrido-select"
            v-model="recorrido"
            class="form-select"
            :disabled="props.guardando"
            required
          >
            <option value="" disabled>Selecciona un recorrido</option>
            <option
              v-for="opcion in recorridosOpciones"
              :key="opcion.value"
              :value="opcion.value"
            >
              {{ opcion.label }}
            </option>
          </select>
        </div>
      </div>

      <div class="col-12">
        <div class="form-check form-switch">
          <input
            id="dv-recorrido-tarificar"
            v-model="tarificar"
            class="form-check-input"
            type="checkbox"
            :disabled="props.guardando"
          />
          <label class="form-check-label" for="dv-recorrido-tarificar">
            ¿Tarificar servicio después de cambiar recorrido?
          </label>
        </div>
        <small class="form-text text-muted">
          Si se marca, se ejecutará la tarificación con forzar=true sobre este
          servicio.
        </small>
      </div>

      <div v-if="error" class="col-12">
        <div class="alert alert-danger mb-0" role="alert">{{ error }}</div>
      </div>

      <div class="col-12 d-flex justify-content-end gap-2">
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="props.guardando"
          @click="cerrar"
        >
          Cancelar
        </button>
        <button
          class="btn btn-primary"
          type="submit"
          :disabled="props.guardando"
        >
          <span
            v-if="props.guardando"
            class="spinner-border spinner-border-sm me-2"
            role="status"
            aria-hidden="true"
          ></span>
          Guardar
        </button>
      </div>
    </form>
  </ModalShell>
</template>
