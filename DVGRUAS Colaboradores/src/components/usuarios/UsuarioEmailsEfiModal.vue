<script setup>
import { ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { esEmailUsuario } from '@/config/usuarios';

const props = defineProps({
  emails: { type: Array, default: () => [] },
});

const emit = defineEmits(['close', 'save']);

const lista = ref(
  (props.emails ?? []).map((email) => String(email ?? '').trim()).filter(Boolean),
);
const nuevo = ref('');
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

function agregar() {
  error.value = '';
  const texto = nuevo.value.trim();

  if (!esEmailUsuario(texto)) {
    error.value = 'Introduce un correo electrónico válido.';
    return;
  }

  if (lista.value.some((email) => email.toLowerCase() === texto.toLowerCase())) {
    error.value = 'Ese correo ya está en la lista.';
    return;
  }

  lista.value.push(texto);
  nuevo.value = '';
}

function quitar(indice) {
  lista.value.splice(indice, 1);
  error.value = '';
}

function guardar() {
  error.value = '';

  const invalido = lista.value.find((email) => !esEmailUsuario(email));

  if (invalido !== undefined) {
    error.value = `Correo inválido: ${invalido}`;
    return;
  }

  emit('save', [...lista.value]);
  cerrarModal();
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Más usuarios EFI"
    subtitle="Correos adicionales asociados al usuario en EFIWEB."
    size="md"
    @close="emit('close')"
  >
    <div class="mb-3">
      <label class="col-form-label" for="dv-usuario-email-efi-nuevo">
        Añadir correo
      </label>
      <div class="input-group">
        <input
          id="dv-usuario-email-efi-nuevo"
          v-model="nuevo"
          class="form-control"
          type="email"
          maxlength="200"
          autocomplete="off"
          placeholder="correo@dominio.com"
          @keydown.enter.prevent="agregar"
        />
        <button
          class="btn btn-outline-primary"
          type="button"
          @click="agregar"
        >
          <i class="fa-solid fa-plus me-1" aria-hidden="true"></i>
          Agregar
        </button>
      </div>
      <small class="form-text text-muted">
        Pulsa Intro o Agregar para añadir el correo a la lista.
      </small>
    </div>

    <div v-if="error" class="alert alert-danger mb-3" role="alert">
      {{ error }}
    </div>

    <h6 class="dv-facturacion-lista-titulo">
      Correos adicionales ({{ lista.length }})
    </h6>

    <ul v-if="lista.length" class="dv-usuarios-emails-lista">
      <li v-for="(email, indice) in lista" :key="`${email}-${indice}`">
        <span class="text-break">{{ email }}</span>
        <button
          class="btn btn-sm btn-link text-danger p-0"
          type="button"
          :title="`Quitar ${email}`"
          :aria-label="`Quitar ${email}`"
          @click="quitar(indice)"
        >
          <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
        </button>
      </li>
    </ul>
    <p v-else class="text-muted mb-0">
      No hay correos adicionales de EFI.
    </p>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        @click="cerrarModal"
      >
        Cancelar
      </button>
      <button class="btn btn-primary" type="button" @click="guardar">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Aplicar
      </button>
    </template>
  </ModalShell>
</template>
