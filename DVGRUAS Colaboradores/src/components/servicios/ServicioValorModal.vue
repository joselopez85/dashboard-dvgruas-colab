<script setup>
import { ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { alert as swalAlert } from '@/composables/useSwal';

const props = defineProps({
  valor: { type: [Number, String], default: 0 },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const valorTexto = ref(String(props.valor ?? 0).replace('.', ','));

const TEXTO_VALIDO = /^\d+(?:[.,]\d{1,2})?$/;

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

async function guardar() {
  const texto = String(valorTexto.value ?? '').trim();

  if (!TEXTO_VALIDO.test(texto)) {
    await swalAlert(
      'warning',
      'Importe no válido',
      'Introduce un número mayor o igual que 0, con hasta 2 decimales.',
    );
    return;
  }

  const numero = Number(texto.replace(',', '.'));

  if (!Number.isFinite(numero) || numero < 0) {
    await swalAlert(
      'warning',
      'Importe no válido',
      'El valor del servicio debe ser un número mayor o igual que 0.',
    );
    return;
  }

  emit('guardar', Number(numero.toFixed(2)));
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar valor del servicio"
    subtitle="Indica el nuevo importe a pagar por el servicio."
    size="sm"
    :busy="guardando"
    @close="emit('close')"
  >
    <div class="form-group mb-0">
      <label class="col-form-label" for="dv-valor-servicio-input">
        Valor del servicio
      </label>
      <div class="input-group">
        <input
          id="dv-valor-servicio-input"
          v-model="valorTexto"
          class="form-control"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          placeholder="0,00"
          :disabled="guardando"
        />
        <span class="input-group-text">€</span>
      </div>
      <small class="form-text text-muted">
        Debe ser un número mayor o igual que 0, con hasta 2 decimales.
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
