<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import {
  desregistrarModal,
  esModalSuperior,
  profundidadModal,
  registrarModal,
} from '@/composables/useModalStack';

/**
 * Estructura común de los modales de la plataforma: backdrop con desenfoque,
 * bloqueo de scroll, animación de entrada/salida y cierre con Escape.
 */
const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  size: { type: String, default: 'lg' },
  busy: { type: Boolean, default: false },
});

const emit = defineEmits(['close']);

const DURACION_SALIDA = 200;

const SIZES = {
  sm: 'modal-sm',
  md: '',
  lg: 'modal-lg',
  xl: 'modal-xl',
};

// La pila vive en `useModalStack` para compartirse entre instancias.
const depth = profundidadModal();
const zBase = 1050 + depth * 20;
const instanceId = Symbol('dv-modal');
const visible = ref(true);
let cerrando = false;
let temporizadorCierre = null;

/**
 * Oculta el modal con fade y emite `close` al terminar la animación.
 * El padre debe desmontarlo en respuesta a `close`.
 */
function requestClose() {
  if (cerrando || props.busy) return;

  cerrando = true;
  visible.value = false;

  temporizadorCierre = setTimeout(() => {
    temporizadorCierre = null;
    emit('close');
  }, DURACION_SALIDA);
}

defineExpose({ requestClose });

function onKeydown(event) {
  if (event.key !== 'Escape') return;
  // SweetAlert gestiona su propio Escape.
  if (document.querySelector('.swal2-container')) return;
  // Solo el modal superior atiende al teclado (selector sobre formulario).
  if (!esModalSuperior(instanceId)) return;
  event.preventDefault();
  requestClose();
}

onMounted(() => {
  registrarModal(instanceId);
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  desregistrarModal(instanceId);
  document.removeEventListener('keydown', onKeydown);

  if (temporizadorCierre) {
    clearTimeout(temporizadorCierre);
    temporizadorCierre = null;
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="dv-modal-fade" appear>
      <div
        v-if="visible"
        class="modal fade show d-block dv-modal-shell"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        :style="{ zIndex: zBase + 5 }"
      >
        <div
          class="modal-dialog modal-dialog-centered modal-dialog-scrollable"
          :class="SIZES[size] ?? SIZES.lg"
        >
          <div class="modal-content">
            <div class="modal-header">
              <div>
                <h3 class="modal-title fs-5 mb-0">{{ title }}</h3>
                <small v-if="$slots.subtitle || subtitle" class="text-muted">
                  <slot name="subtitle">{{ subtitle }}</slot>
                </small>
              </div>
              <div
                class="dv-modal-header-actions d-flex align-items-center gap-2 ms-auto"
              >
                <slot name="header-actions" />
                <button
                  class="btn-close"
                  type="button"
                  aria-label="Cerrar"
                  :disabled="busy"
                  @click="requestClose"
                ></button>
              </div>
            </div>

            <div class="modal-body">
              <slot />
            </div>

            <div v-if="$slots.footer" class="modal-footer">
              <slot name="footer" />
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="dv-modal-fade" appear>
      <div
        v-if="visible"
        class="modal-backdrop fade show"
        :style="{ zIndex: zBase }"
        @click="requestClose"
      ></div>
    </Transition>
  </Teleport>
</template>
