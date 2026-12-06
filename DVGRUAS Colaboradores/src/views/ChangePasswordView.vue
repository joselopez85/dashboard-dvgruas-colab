<script setup>
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import AuthShell from '@/components/auth/AuthShell.vue';
import { toastError, toastSuccess } from '@/composables/useSwal';
import { authService } from '@/services/api';
import {
  getPendingPassword,
  markPasswordChanged,
  useAuth,
} from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const { refreshUser, logout } = useAuth();

const actual = ref(getPendingPassword());
const prefilled = ref(Boolean(actual.value));
const nueva = ref('');
const repetir = ref('');
const showActual = ref(false);
const showNueva = ref(false);
const showRepetir = ref(false);
const loading = ref(false);
const error = ref('');
const expired = ref(false);

const MIN_PASSWORD_LENGTH = 6;
const passwordHint = `Mínimo ${MIN_PASSWORD_LENGTH} caracteres.`;

const mismatch = computed(
  () => repetir.value.length > 0 && nueva.value !== repetir.value,
);

const canSubmit = computed(
  () =>
    actual.value.length > 0 &&
    nueva.value.length >= MIN_PASSWORD_LENGTH &&
    nueva.value === repetir.value &&
    nueva.value !== actual.value &&
    !loading.value,
);

function redirectTarget() {
  const redirect = route.query.redirect;
  return typeof redirect === 'string' && redirect.startsWith('/')
    ? redirect
    : '/';
}

async function onSubmit() {
  error.value = '';

  if (!actual.value) {
    error.value = 'Introduce tu contraseña actual.';
    return;
  }

  if (nueva.value.length < MIN_PASSWORD_LENGTH) {
    error.value = `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    return;
  }

  if (nueva.value !== repetir.value) {
    error.value = 'Las contraseñas no coinciden.';
    return;
  }

  if (nueva.value === actual.value) {
    error.value = 'La nueva contraseña debe ser distinta de la actual.';
    return;
  }

  loading.value = true;

  try {
    await authService.changePassword({
      actual: actual.value,
      nueva: nueva.value,
    });

    markPasswordChanged();

    try {
      await refreshUser();
    } catch {
      // La sesión local ya tiene mustChangePassword=false; seguimos.
    }

    toastSuccess(
      'Contraseña actualizada',
      'Ya puedes usar la plataforma con tu nueva contraseña.',
    );

    router.replace(redirectTarget());
  } catch (changeError) {
    if (changeError?.code === 'PASSWORD_CADUCADA') {
      expired.value = true;
      error.value = '';
      await logout();
      return;
    }

    error.value =
      changeError?.message || 'No se pudo cambiar la contraseña.';
    toastError('No se pudo cambiar', error.value);
  } finally {
    loading.value = false;
  }
}

async function onLogout() {
  await logout();
  router.replace({ name: 'login' });
}
</script>

<template>
  <AuthShell
    title="Cambia tu contraseña"
    subtitle="Tu contraseña es temporal. Elige una nueva para continuar."
  >
    <div v-if="expired">
      <div class="alert alert-warning" role="alert">
        La contraseña temporal ha caducado. Pide un enlace de recuperación para
        establecer una nueva.
      </div>
      <RouterLink
        class="btn btn-primary btn-block w-100"
        to="/recuperar-password"
      >
        Recuperar contraseña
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
        <label class="col-form-label" for="dv-change-actual">
          Contraseña actual
        </label>
        <div class="form-input position-relative">
          <input
            id="dv-change-actual"
            v-model="actual"
            class="form-control"
            :type="showActual ? 'text' : 'password'"
            name="actual"
            required
            autocomplete="current-password"
            placeholder="Contraseña temporal"
          />
          <div
            class="show-hide dv-cursor-pointer"
            role="button"
            tabindex="0"
            aria-label="Mostrar u ocultar contraseña actual"
            @click="showActual = !showActual"
            @keydown.enter="showActual = !showActual"
          >
            <span :class="showActual ? 'hide' : 'show'"></span>
          </div>
        </div>
        <small v-if="prefilled" class="text-muted d-block mt-1">
          Es la contraseña temporal que acabas de usar.
        </small>
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-change-nueva">
          Nueva contraseña
        </label>
        <div class="form-input position-relative">
          <input
            id="dv-change-nueva"
            v-model="nueva"
            class="form-control"
            :type="showNueva ? 'text' : 'password'"
            name="nueva"
            required
            :minlength="MIN_PASSWORD_LENGTH"
            autocomplete="new-password"
            :placeholder="`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`"
          />
          <div
            class="show-hide dv-cursor-pointer"
            role="button"
            tabindex="0"
            aria-label="Mostrar u ocultar la nueva contraseña"
            @click="showNueva = !showNueva"
            @keydown.enter="showNueva = !showNueva"
          >
            <span :class="showNueva ? 'hide' : 'show'"></span>
          </div>
        </div>
        <small class="text-muted d-block mt-1">{{ passwordHint }}</small>
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-change-repetir">
          Repetir contraseña
        </label>
        <div class="form-input position-relative">
          <input
            id="dv-change-repetir"
            v-model="repetir"
            class="form-control"
            :type="showRepetir ? 'text' : 'password'"
            name="repetir"
            required
            :minlength="MIN_PASSWORD_LENGTH"
            autocomplete="new-password"
            placeholder="Repite la nueva contraseña"
          />
          <div
            class="show-hide dv-cursor-pointer"
            role="button"
            tabindex="0"
            aria-label="Mostrar u ocultar la contraseña repetida"
            @click="showRepetir = !showRepetir"
            @keydown.enter="showRepetir = !showRepetir"
          >
            <span :class="showRepetir ? 'hide' : 'show'"></span>
          </div>
        </div>
        <small v-if="mismatch" class="text-danger d-block mt-1">
          Las contraseñas no coinciden.
        </small>
      </div>

      <button
        class="btn btn-primary btn-block w-100"
        type="submit"
        :disabled="!canSubmit"
      >
        {{ loading ? 'Guardando...' : 'Cambiar contraseña' }}
      </button>

      <ul class="dv-auth-links list-unstyled mt-4 mb-0">
        <li>
          <a
            class="link"
            href="#"
            role="button"
            @click.prevent="onLogout"
          >
            Cerrar sesión
          </a>
        </li>
      </ul>
    </form>
  </AuthShell>
</template>
