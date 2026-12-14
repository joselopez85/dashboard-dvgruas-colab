<script setup>
import { watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import AppFooter from '@/components/layout/AppFooter.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import AppSidebar from '@/components/layout/AppSidebar.vue';
import { useSidebar } from '@/composables/useSidebar';

const route = useRoute();
const { sidebarOculto, isMobile, toggle, ocultar } = useSidebar();

/** En móvil/tablet cerramos el menú para dejar ver el contenido. */
function cerrarEnMovil() {
  if (isMobile.value) ocultar();
}

// Red de seguridad: atrás/adelante del navegador, enlaces externos al menú, etc.
watch(
  () => route.fullPath,
  () => {
    cerrarEnMovil();
  },
);
</script>

<template>
  <div
    class="page-wrapper compact-wrapper"
    id="pageWrapper"
    :class="{ 'sidebar-open': sidebarOculto }"
  >
    <AppHeader @toggle-sidebar="toggle" />

    <div class="page-body-wrapper">
      <AppSidebar @navegar="cerrarEnMovil" />
      <div class="page-body">
        <RouterView />
      </div>
      <AppFooter />
    </div>

    <!-- Fondo oscuro al abrir el sidebar en móvil -->
    <div
      v-if="isMobile && !sidebarOculto"
      class="dv-sidebar-backdrop"
      @click="ocultar"
    ></div>
  </div>
</template>
