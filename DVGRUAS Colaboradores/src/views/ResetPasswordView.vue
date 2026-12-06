<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import AuthShell from '@/components/auth/AuthShell.vue';
import { alert as swalAlert, toastError } from '@/composables/useSwal';
import { authService } from '@/services/api';
import { useAuth } from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const { logout } = useAuth();

const email = typeof route.query.email === 'string' ? route.query.email : '';
const token = typeof route.query.token === 'string' ? route.query.token : '';

const state = ref('checking');
const password = ref('');
const repeatPassword = ref('');
const showPassword = ref(false);
const loading = ref(false);
const error = ref('');

const MIN_PASSWORD_LENGTH = 6;
const passwordHint = `Mínimo ${MIN_PASSWORD_LENGTH} caracteres.`;

const title = computed(() =>
  state.value === 'invalid' ? 'Enlace no válido' : 'Nueva contraseña',
);

const canSubmit = computed(
  () =>
    password.value.length >= MIN_PASSWORD_LENGTH &&
    password.value === repeatPassword.value &&
    !loading.value,
);

onMounted(async () => {
  if (!email || !token) {
    state.value = 'invalid';
    return;
  }

  try {
    const response = await authService.validateRecovery({ email, token });
    state.value = response?.valido ? 'form' : 'invalid';
  } catch {
    state.value = 'invalid';
  }
});

async function onSubmit() {
  error.value = '';

  if (password.value.length < MIN_PASSWORD_LENGTH) {
    error.value = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    return;
  }

  if (password.value !== repeatPassword.value) {
    error.value = 'Las contraseñas no coinciden.';
    return;
  }

  loading.value = true;

  try {
    await authService.resetPassword({ email, token, password: password.value });

    await swalAlert(
      'success',
      'Contraseña actualizada',
      'Ya puedes iniciar sesión con tu nueva contraseña.',
    );

    // El reset revoca todas las sesiones: limpiamos la local antes de volver.
    await logout();
    router.replace({ name: 'login' });
  } catch (resetError) {
    error.value =
      resetError?.message || 'No se pudo restablecer la contraseña.';
    toastError('No se pudo actualizar', error.value);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthShell
    :title="title"
    :subtitle="
      state === 'invalid'
        ? 'El enlace de recuperación no es válido o ha caducado.'
        : `Elige una contraseña de al menos ${MIN_PASSWORD_LENGTH} caracteres.`
    "
  >
    <div v-if="state === 'checking'" class="text-center py-4" role="status">
      <span class="spinner-border text-primary" aria-hidden="true"></span>
      <p class="mt-3 mb-0">Comprobando el enlace...</p>
    </div>

    <div v-else-if="state === 'invalid'">
      <div class="alert alert-warning" role="alert">
        Solicita un enlace nuevo para continuar con la recuperación.
      </div>
      <RouterLink class="btn btn-primary btn-block w-100" to="/recuperar-password">
        Pedir otro enlace
      </RouterLink>
      <ul class="dv-auth-links list-unstyled mt-4 mb-0">
        <li>
          <RouterLink class="link" to="/login">
            Volver al inicio de sesión
          </RouterLink>
        </li>
      </ul>
    </div>

    <form v-else class="theme-form" @submit.prevent="onSubmit">
      <div v-if="error" class="alert alert-danger" role="alert">
        {{ error }}
      </div>

      <div class="form-group">
        <label class="col-form-label">Cuenta</label>
        <input class="form-control" type="email" :value="email" readonly />
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-reset-password">
          Nueva contraseña
        </label>
        <div class="form-input position-relative">
          <input
            id="dv-reset-password"
            v-model="password"
            class="form-control"
            :type="showPassword ? 'text' : 'password'"
            name="password"
            required
            :minlength="MIN_PASSWORD_LENGTH"
            autocomplete="new-password"
            :placeholder="`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`"
          />
          <div
            class="show-hide dv-cursor-pointer"
            role="button"
            tabindex="0"
            aria-label="Mostrar u ocultar contraseña"
            @click="showPassword = !showPassword"
            @keydown.enter="showPassword = !showPassword"
          >
            <span :class="showPassword ? 'hide' : 'show'"></span>
          </div>
        </div>
        <small class="text-muted d-block mt-1">{{ passwordHint }}</small>
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-reset-repeat">
          Repite la contraseña
        </label>
        <input
          id="dv-reset-repeat"
          v-model="repeatPassword"
          class="form-control"
          :type="showPassword ? 'text' : 'password'"
          name="repeatPassword"
          required
          :minlength="MIN_PASSWORD_LENGTH"
          autocomplete="new-password"
          placeholder="Repite la contraseña"
        />
        <small
          v-if="repeatPassword && password !== repeatPassword"
          class="text-danger d-block mt-1"
        >
          Las contraseñas no coinciden.
        </small>
      </div>

      <button
        class="btn btn-primary btn-block w-100"
        type="submit"
        :disabled="!canSubmit"
      >
        {{ loading ? 'Guardando...' : 'Establecer contraseña' }}
      </button>

      <ul class="dv-auth-links list-unstyled mt-4 mb-0">
        <li>
          <RouterLink class="link" to="/login">
            Volver al inicio de sesión
          </RouterLink>
        </li>
      </ul>
    </form>
  </AuthShell>
</template>
