<script setup>
import { RouterLink } from 'vue-router';

/**
 * Estructura común de las pantallas de autenticación:
 * panel de marca a la izquierda + tarjeta del formulario a la derecha.
 * Reproduce la composición de `login_one.html` de Admiro.
 */
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
});
</script>

<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-xl-7 d-none d-xl-flex p-0 dv-login-panel">
        <div class="dv-login-panel-content">
          <img
            class="dv-login-panel-logo"
            src="/assets/images/logo/logo-dv-light.webp"
            alt="DV Grúas"
          />
          <h1>Asistencia en carretera, más cerca que nunca.</h1>
          <p>
            Consulta tus servicios realizados, los importes y la actividad de
            cada día desde un único lugar.
          </p>
        </div>
      </div>

      <div class="col-xl-5 p-0">
        <div class="login-card login-dark login-bg">
          <div>
            <div class="text-center">
              <RouterLink class="logo" to="/login">
                <img
                  class="img-fluid for-light m-auto dv-login-logo"
                  src="/assets/images/logo/logo-dv-light.webp"
                  alt="DV Grúas"
                />
                <img
                  class="for-dark dv-login-logo"
                  src="/assets/images/logo/logo-dv-black.webp"
                  alt="DV Grúas"
                />
              </RouterLink>
            </div>

            <div class="login-main">
              <h2 class="text-center">{{ title }}</h2>
              <p v-if="subtitle" class="text-center">{{ subtitle }}</p>
              <slot />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
