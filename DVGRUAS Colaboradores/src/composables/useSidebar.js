import { ref, onMounted, onBeforeUnmount } from 'vue';

/**
 * Controla el sidebar responsive de la plantilla Admiro.
 * Sustituye a public/assets/js/sidebar.js para que el estado viva en Vue.
 */
export function useSidebar() {
  const isOpen = ref(false);
  const isMobile = ref(false);

  function syncWithViewport() {
    isMobile.value = window.innerWidth <= 1199;
    // En móvil/tablet la plantilla arranca con el sidebar oculto
    // (clase sidebar-open = sidebar fuera de pantalla).
    isOpen.value = isMobile.value;
  }

  function toggle() {
    isOpen.value = !isOpen.value;
  }

  function close() {
    isOpen.value = false;
  }

  onMounted(() => {
    syncWithViewport();
    window.addEventListener('resize', syncWithViewport);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', syncWithViewport);
  });

  return { isOpen, isMobile, toggle, close };
}
