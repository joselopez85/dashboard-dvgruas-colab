<script setup>
import { RouterView } from 'vue-router';

/**
 * Layout para las páginas sin sesión: login y 404.
 * El <body> visual lo compone este layout, igual que en la plantilla.
 */
</script>

<template>
  <div class="dv-auth-wrapper">
    <RouterView />
  </div>
</template>
