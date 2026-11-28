<script setup>
import { watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import AppFooter from '@/components/layout/AppFooter.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import AppSidebar from '@/components/layout/AppSidebar.vue';
import { useSidebar } from '@/composables/useSidebar';

const route = useRoute();
const { isOpen, isMobile, toggle, close } = useSidebar();

// Al navegar en móvil, cerramos el menú para dejar ver el contenido.
watch(
  () => route.fullPath,
  () => {
    if (isMobile.value) close();
  },
);
</script>

<template>
  <div
    class="page-wrapper compact-wrapper"
    id="pageWrapper"
    :class="{ 'sidebar-open': isOpen }"
  >
    <AppHeader @toggle-sidebar="toggle" />

    <div class="page-body-wrapper">
      <AppSidebar />
      <div class="page-body">
        <RouterView />
      </div>
      <AppFooter />
    </div>

    <!-- Fondo oscuro al abrir el sidebar en móvil -->
    <div
      v-if="isMobile && !isOpen"
      class="dv-sidebar-backdrop"
      @click="close"
    ></div>
  </div>
</template>
