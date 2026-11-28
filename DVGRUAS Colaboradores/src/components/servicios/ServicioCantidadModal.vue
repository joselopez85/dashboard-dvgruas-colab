<script setup>
import { ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { alert as swalAlert } from '@/composables/useSwal';

const props = defineProps({
  cantidad: { type: [Number, String], default: 1 },
  guardando: { type: Boolean, default: false },
  autoTarifica: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const valor = ref(Number(props.cantidad) || 1);

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

async function guardar() {
  const cantidad = Number(valor.value);

  if (!Number.isInteger(cantidad) || cantidad < 1) {
    await swalAlert(
      'warning',
      'Cantidad no válida',
      'La cantidad debe ser un número entero mayor que 0.',
    );
    return;
  }

  emit('guardar', cantidad);
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar cantidad"
    subtitle="Actualiza la cantidad del servicio."
    size="sm"
    :busy="guardando"
    @close="emit('close')"
  >
    <div class="form-group mb-0">
      <label class="col-form-label" for="dv-cantidad-input">Cantidad</label>
      <input
        id="dv-cantidad-input"
        v-model.number="valor"
        class="form-control"
        type="number"
        min="1"
        step="1"
        :disabled="guardando"
      />
      <small class="form-text text-muted">
        {{
          autoTarifica
            ? "Al guardar, el servicio se tarificará automáticamente."
            : "Para recalcular el valor del servicio deberás ejecutar de nuevo la tarificación."
        }}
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
