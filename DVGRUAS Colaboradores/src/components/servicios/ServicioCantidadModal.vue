<script setup>
import { ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { alert as swalAlert } from '@/composables/useSwal';

const props = defineProps({
  cantidad: { type: [Number, String], default: 1 },
  guardando: { type: Boolean, default: false },
  calculaFijo: { type: Boolean, default: false },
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

  if (
    !Number.isFinite(cantidad) ||
    cantidad <= 0 ||
    Math.abs(cantidad * 100 - Math.round(cantidad * 100)) > 1e-9
  ) {
    await swalAlert(
      'warning',
      'Cantidad no válida',
      'La cantidad debe ser un número mayor que 0, con hasta 2 decimales.',
    );
    return;
  }

  emit('guardar', Math.round(cantidad * 100) / 100);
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
        min="0.01"
        step="0.01"
        :disabled="guardando"
      />
      <small class="form-text text-muted">
        {{
          calculaFijo
            ? "Al guardar, se recalculará el valor del servicio: cantidad × valor fijo."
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
