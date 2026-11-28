<script setup>
import { RouterLink } from 'vue-router';
import Error404 from '@/components/illustrations/Error404.vue';
</script>

<template>
  <div class="page-wrapper compact-wrapper dv-error-page" id="pageWrapper">
    <div class="error-wrapper">
      <div class="container">
        <Error404 />
        <div class="col-md-8 offset-md-2">
          <h3>Página no encontrada</h3>
          <p class="sub-content">
            La página que intentas visitar no existe o ha sido movida.
          </p>
          <RouterLink class="btn btn-primary" to="/">
            Volver al panel
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
