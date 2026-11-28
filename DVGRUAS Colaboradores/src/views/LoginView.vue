<script setup>
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import AuthShell from '@/components/auth/AuthShell.vue';
import { toastInfo, toastSuccess } from '@/composables/useSwal';
import { getRememberedEmail, useAuth } from '@/stores/auth';

const router = useRouter();
const route = useRoute();
const { login, loading, error } = useAuth();

const rememberedEmail = getRememberedEmail();
const email = ref(rememberedEmail);
const password = ref('');
const remember = ref(Boolean(rememberedEmail));
const showPassword = ref(false);

const buttonLabel = computed(() =>
  loading.value ? 'Entrando...' : 'Iniciar sesión',
);

async function onSubmit() {
  try {
    const user = await login({
      email: email.value.trim(),
      password: password.value,
      remember: remember.value,
    });

    const redirect = route.query.redirect;
    const target =
      typeof redirect === 'string' && redirect.startsWith('/')
        ? redirect
        : '/';

    if (user?.mustChangePassword) {
      toastInfo(
        'Cambia tu contraseña',
        'Tu contraseña temporal debe cambiarse antes de continuar.',
      );
      router.replace({ name: 'change-password', query: { redirect: target } });
      return;
    }

    toastSuccess('Sesión iniciada', `Bienvenido, ${user?.name || 'colaborador'}.`);

    router.replace(target);
  } catch {
    // El mensaje ya está en el store (error).
  }
}
</script>

<template>
  <AuthShell
    title="Accede a tu cuenta"
    subtitle="Introduce tu correo y contraseña para consultar tus servicios."
  >
    <form class="theme-form" @submit.prevent="onSubmit">
      <div v-if="error" class="alert alert-danger" role="alert">
        {{ error }}
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-login-email">
          Correo electrónico
        </label>
        <input
          id="dv-login-email"
          v-model="email"
          class="form-control"
          type="email"
          name="email"
          required
          autocomplete="email"
          placeholder="nombre@dvgruas.com"
        />
      </div>

      <div class="form-group">
        <label class="col-form-label" for="dv-login-password">Contraseña</label>
        <div class="form-input position-relative">
          <input
            id="dv-login-password"
            v-model="password"
            class="form-control"
            :type="showPassword ? 'text' : 'password'"
            name="password"
            required
            autocomplete="current-password"
            placeholder="*********"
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
      </div>

      <div class="form-group mb-0 checkbox-checked">
        <div class="form-check checkbox-solid-info">
          <input
            id="dv-remember"
            v-model="remember"
            class="form-check-input"
            type="checkbox"
          />
          <label class="form-check-label" for="dv-remember">
            Recordarme
          </label>
        </div>

        <div class="text-end mt-3">
          <button
            class="btn btn-primary btn-block w-100"
            type="submit"
            :disabled="loading"
          >
            {{ buttonLabel }}
          </button>
        </div>
      </div>

      <ul class="dv-auth-links list-unstyled mt-4 mb-0">
        <li>
          ¿Ya eres colaborador?
          <RouterLink class="link" to="/recibir-password">
            Recibir contraseña
          </RouterLink>
        </li>
        <li>
          <RouterLink class="link" to="/recuperar-password">
            He olvidado mi contraseña
          </RouterLink>
        </li>
      </ul>
    </form>
  </AuthShell>
</template>
