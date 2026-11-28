<script setup>
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import AuthShell from '@/components/auth/AuthShell.vue';
import { toastError, toastSuccess, toastWarning } from '@/composables/useSwal';
import { authService } from '@/services/api';
import { getRememberedEmail } from '@/stores/auth';

const email = ref(getRememberedEmail());
const loading = ref(false);
const error = ref('');
const feedback = ref('');
const feedbackType = ref('info');
const blocked = ref(false);

const buttonLabel = computed(() =>
  loading.value ? 'Enviando...' : 'Recibir',
);

const emailValid = computed(() =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()),
);

// Si la cuenta ya tiene contraseña, el botón queda bloqueado hasta cambiar el
// email. El backend tampoco regenera ni envía nada en ese caso.
watch(email, () => {
  if (!blocked.value) return;

  blocked.value = false;
  feedback.value = '';
  feedbackType.value = 'info';
  error.value = '';
});

async function onSubmit() {
  if (blocked.value) return;

  error.value = '';
  feedback.value = '';

  if (!emailValid.value) {
    error.value = 'Introduce un correo electrónico válido.';
    return;
  }

  loading.value = true;

  try {
    const response = await authService.requestAccess(email.value.trim());

    if (response?.yaTienePassword) {
      blocked.value = true;
      feedbackType.value = 'warning';
      feedback.value =
        'Ese correo ya tiene una contraseña establecida. Para cambiarla usa la recuperación de contraseña.';
      toastWarning('Ya tienes contraseña', feedback.value);
    } else {
      feedbackType.value = 'success';
      feedback.value =
        response?.message ||
        'Si el correo está registrado, recibirás una contraseña temporal.';
      toastSuccess('Solicitud enviada', feedback.value);
    }
  } catch (requestError) {
    error.value =
      requestError?.message || 'No se pudo solicitar la contraseña.';
    toastError('No se pudo enviar', error.value);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthShell title="Recibir contraseña"
    subtitle="Introduce el correo con el que estás registrado y te enviaremos una contraseña temporal.">
    <form class="theme-form" @submit.prevent="onSubmit">
      <div v-if="error" class="alert alert-danger" role="alert">
        {{ error }}
      </div>

      <div v-if="feedback" class="alert" :class="`alert-${feedbackType}`" role="status">
        {{ feedback }}
        <RouterLink v-if="blocked" class="d-block mt-2 fw-bold" to="/recuperar-password">
          Usar «He olvidado mi contraseña»
        </RouterLink>
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-access-email">
          Correo electrónico
        </label>
        <input id="dv-access-email" v-model="email" class="form-control" type="email" name="email" required
          autocomplete="email" placeholder="nombre@dvgruas.com" />
      </div>

      <button class="btn btn-primary btn-block w-100" type="submit" :disabled="loading || !emailValid || blocked">
        {{ buttonLabel }}
      </button>

      <ul class="dv-auth-links list-unstyled mt-4 mb-0">
        <li>
          <RouterLink class="link" to="/recuperar-password">
            He olvidado mi contraseña
          </RouterLink>
        </li>
        <li>
          <RouterLink class="link" to="/login">
            Volver al inicio de sesión
          </RouterLink>
        </li>
      </ul>
    </form>
  </AuthShell>
</template>
