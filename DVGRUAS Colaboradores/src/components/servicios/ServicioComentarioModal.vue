<script setup>
import { ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { alert as swalAlert } from '@/composables/useSwal';
import { validarComentario } from '@/config/servicios';

const props = defineProps({
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const texto = ref('');
const error = ref(false);

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

async function guardar() {
  if (props.guardando) return;

  const resultado = validarComentario(texto.value);

  if (!resultado.ok) {
    error.value = true;
    await swalAlert('warning', 'Comentario no válido', resultado.mensaje);
    return;
  }

  error.value = false;
  emit('guardar', resultado.texto);
}

defineExpose({ cerrar });
</script>

<template>
  <ModalShell
    ref="shell"
    title="Agregar comentario interno"
    subtitle="Solo tú podrás leer este comentario."
    size="md"
    :busy="guardando"
    @close="emit('close')"
  >
    <div class="form-group mb-0">
      <label class="col-form-label" for="dv-comentario-texto">
        Comentario
      </label>
      <textarea
        id="dv-comentario-texto"
        v-model="texto"
        class="form-control"
        :class="{ 'is-invalid': error }"
        rows="5"
        maxlength="2000"
        :disabled="guardando"
        placeholder="Escribe un comentario interno"
        @input="error = false"
      ></textarea>
      <div class="d-flex justify-content-between mt-1">
        <small class="form-text text-muted">
          No se permite HTML ni JavaScript.
        </small>
        <small class="text-muted">{{ texto.length }}/2000</small>
      </div>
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
        class="btn btn-primary d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="guardando"
        @click="guardar"
      >
        <span
          v-if="guardando"
          class="spinner-border spinner-border-sm"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
        {{ guardando ? 'Guardando...' : 'Guardar comentario' }}
      </button>
    </template>
  </ModalShell>
</template>
