import { ref, onMounted, onBeforeUnmount } from 'vue';

/**
 * Controla el sidebar responsive de la plantilla Admiro.
 * Sustituye a public/assets/js/sidebar.js para que el estado viva en Vue.
 *
 * Ojo: la clase 'sidebar-open' de la plantilla OCULTA el sidebar
 * (left: -263px), por eso el estado se llama 'sidebarOculto'.
 */
export function useSidebar() {
  const sidebarOculto = ref(false);
  const isMobile = ref(false);

  function syncWithViewport() {
    isMobile.value = window.innerWidth < 1200;
    // En móvil/tablet la plantilla arranca con el sidebar oculto
    // (clase sidebar-open = sidebar fuera de pantalla).
    sidebarOculto.value = isMobile.value;
  }

  function toggle() {
    sidebarOculto.value = !sidebarOculto.value;
  }

  function ocultar() {
    sidebarOculto.value = true;
  }

  onMounted(() => {
    syncWithViewport();
    window.addEventListener('resize', syncWithViewport);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', syncWithViewport);
  });

  return { sidebarOculto, isMobile, toggle, ocultar };
}
