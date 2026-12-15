<script setup>
import { ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';

const props = defineProps({
  valorReal: { type: [Number, String], default: 0 },
  kms: { type: [Number, String], default: 0 },
  valorKms: { type: [Number, String], default: 0 },
  estadoDestino: { type: String, default: 'Calculado' },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const valorReal = ref(Number(props.valorReal) || 0);
const kms = ref(Number(props.kms) || 0);
const valorKms = ref(Number(props.valorKms) || 0);
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

function guardar() {
  error.value = '';

  const real = Number(valorReal.value);
  const kilometros = Number(kms.value);
  const importeKms = Number(valorKms.value);

  if (!Number.isFinite(real) || real <= 0) {
    error.value = 'El valor real debe ser un número mayor que 0.';
    return;
  }

  if (!Number.isFinite(kilometros) || kilometros < 0) {
    error.value = 'Los kms deben ser un número mayor o igual que 0.';
    return;
  }

  if (!Number.isFinite(importeKms) || importeKms < 0) {
    error.value = 'El valor kms debe ser un número mayor o igual que 0.';
    return;
  }

  emit('guardar', {
    valor_real: real,
    kms: kilometros,
    valor_kms: importeKms,
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar valores reales"
    :subtitle="`Al guardar, el servicio pasará al estado ${estadoDestino}.`"
    size="md"
    :busy="props.guardando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="guardar">
      <div class="col-md-4">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-valor-real-input">
            Valor real *
          </label>
          <input
            id="dv-valor-real-input"
            v-model.number="valorReal"
            class="form-control"
            type="number"
            min="0.01"
            step="0.01"
            :disabled="props.guardando"
            required
          />
        </div>
      </div>

      <div class="col-md-4">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-kms-real-input">
            Kms *
          </label>
          <input
            id="dv-kms-real-input"
            v-model.number="kms"
            class="form-control"
            type="number"
            min="0"
            step="0.01"
            :disabled="props.guardando"
            required
          />
        </div>
      </div>

      <div class="col-md-4">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-valor-kms-input">
            Valor kms *
          </label>
          <input
            id="dv-valor-kms-input"
            v-model.number="valorKms"
            class="form-control"
            type="number"
            min="0"
            step="0.01"
            :disabled="props.guardando"
            required
          />
        </div>
      </div>

      <div class="col-12">
        <small class="form-text text-muted">
          Valor real &gt; 0; Kms y Valor kms &ge; 0. Al guardar se solicitará
          confirmación.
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
