<script setup>
import { ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { alert as swalAlert } from '@/composables/useSwal';

const props = defineProps({
  kmsActual: { type: [Number, String], default: 0 },
  tarifaKms: { type: String, default: '' },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const valor = ref(Number(props.kmsActual) || 0);

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

async function guardar() {
  const kms = Number(valor.value);

  if (!Number.isFinite(kms) || kms <= 0) {
    await swalAlert(
      'warning',
      'Kms no válidos',
      'Los kms deben ser un número mayor que 0.',
    );
    return;
  }

  emit('guardar', kms);
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar kms por ruta"
    :subtitle="`Tarifa KMS: ${tarifaKms || '—'}`"
    size="sm"
    :busy="guardando"
    @close="emit('close')"
  >
    <div class="form-group mb-0">
      <label class="col-form-label" for="dv-kms-input">
        Kms por ruta
      </label>
      <input
        id="dv-kms-input"
        v-model.number="valor"
        class="form-control"
        type="number"
        min="0.01"
        step="0.01"
        :disabled="guardando"
      />
      <small class="form-text text-muted">
        Se recalculará el valor de los kms y el importe del servicio.
      </small>
    </div>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="guardando"
        @click="cerrar"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cancelar
      </button>
      <button
        class="btn btn-primary"
        type="button"
        :disabled="guardando"
        @click="guardar"
      >
        <span
          v-if="guardando"
          class="spinner-border spinner-border-sm me-2"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Cambiar
      </button>
    </template>
  </ModalShell>
</template>
