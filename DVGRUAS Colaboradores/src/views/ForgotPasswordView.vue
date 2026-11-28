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
const feedbackType = ref('success');
const blocked = ref(false);

const buttonLabel = computed(() =>
  loading.value ? 'Enviando...' : 'Enviar enlace de recuperación',
);

const emailValid = computed(() =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()),
);

// Cuenta sin contraseña: no se puede recuperar. Se bloquea hasta cambiar el
// email para que el usuario use «Recibir contraseña».
watch(email, () => {
  if (!blocked.value) return;

  blocked.value = false;
  feedback.value = '';
  feedbackType.value = 'success';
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
    const response = await authService.requestRecovery(email.value.trim());

    if (response?.sinPassword) {
      blocked.value = true;
      feedbackType.value = 'warning';
      feedback.value =
        'Ese correo todavía no tiene contraseña. Primero debes recibir la contraseña temporal.';
      toastWarning('Cuenta sin contraseña', feedback.value);
    } else {
      feedbackType.value = 'success';
      feedback.value =
        response?.message ||
        'Si el correo está registrado, recibirás un enlace para restablecer la contraseña.';
      toastSuccess('Solicitud enviada', feedback.value);
    }
  } catch (requestError) {
    error.value =
      requestError?.message || 'No se pudo solicitar la recuperación.';
    toastError('No se pudo enviar', error.value);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthShell title="Recuperar contraseña"
    subtitle="Introduce tu correo y te enviaremos un enlace para restablecer la contraseña. El enlace caduca y sólo puede usarse una vez.">
    <form class="theme-form" @submit.prevent="onSubmit">
      <div v-if="error" class="alert alert-danger" role="alert">
        {{ error }}
      </div>

      <div v-if="feedback" class="alert" :class="`alert-${feedbackType}`" role="status">
        {{ feedback }}
        <RouterLink v-if="blocked" class="d-block mt-2 fw-bold" to="/recibir-password">
          Ir a «Recibir contraseña»
        </RouterLink>
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-recovery-email">
          Correo electrónico
        </label>
        <input id="dv-recovery-email" v-model="email" class="form-control" type="email" name="email" required
          autocomplete="email" placeholder="nombre@dvgruas.com" />
      </div>

      <button class="btn btn-primary btn-block w-100" type="submit" :disabled="loading || !emailValid || blocked">
        {{ buttonLabel }}
      </button>

      <ul class="dv-auth-links list-unstyled mt-4 mb-0">
        <li>
          ¿Ya eres colaborador?
          <RouterLink class="link" to="/recibir-password">
            Recibir contraseña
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
