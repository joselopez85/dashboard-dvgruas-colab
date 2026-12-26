<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps({
  anio: { type: Number, required: true },
  opciones: { type: Object, required: true },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['cambiar-anio', 'visible']);

const cardRoot = ref(null);
const visible = ref(false);
let observer = null;

/** Marca la card como visible y pide los datos una sola vez. */
function revelar() {
  if (visible.value) return;

  visible.value = true;
  observer?.disconnect();
  observer = null;
  emit('visible');
}

onMounted(() => {
  if (typeof IntersectionObserver !== 'function') {
    revelar();
    return;
  }

  observer = new IntersectionObserver(
    (entradas) => {
      if (!entradas.some((entrada) => entrada.isIntersecting)) return;

      revelar();
    },
    { rootMargin: '200px' },
  );

  if (cardRoot.value) observer.observe(cardRoot.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});
</script>

<template>
  <div ref="cardRoot" class="col-12 col-md-8">
    <div class="card performance-card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <div class="d-flex align-items-center flex-wrap gap-2">
            <h3 class="mb-0">Actividad mensual</h3>
            <span class="dv-actividad-anio">{{ anio }}</span>
            <button
              class="btn btn-link btn-sm p-0 dv-kpi-periodo-btn"
              type="button"
              title="Cambiar año de la actividad"
              aria-label="Cambiar año de la actividad"
              :disabled="props.cargando"
              @click="emit('cambiar-anio')"
            >
              <i class="fa-solid fa-calendar-days" aria-hidden="true"></i>
            </button>
            <span
              v-if="props.cargando"
              class="spinner-border spinner-border-sm text-primary"
              role="status"
              aria-label="Cargando actividad mensual"
            ></span>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-3">
            <ul class="performance-header mb-0">
              <li class="me-3">
                <span
                  class="circle me-1"
                  :style="{
                    backgroundColor: props.opciones.colores.servicios,
                  }"
                ></span>
                <p class="mb-0">Servicios</p>
              </li>
              <li v-if="props.opciones.mostrarImportes">
                <span
                  class="circle me-1"
                  :style="{
                    backgroundColor: props.opciones.colores.importes,
                  }"
                ></span>
                <p class="mb-0">Importes</p>
              </li>
            </ul>
          </div>
        </div>

        <small
          v-if="props.error"
          class="text-danger d-block mt-2"
        >
          {{ props.error }}
        </small>
      </div>
      <div class="card-body pb-0">
        <small
          v-if="props.opciones.notaValidacion"
          class="d-block text-muted mb-2"
        >
          {{ props.opciones.notaValidacion }}
        </small>
        <div class="dv-actividad-chart">
          <div id="groupBarChart"></div>
          <div v-if="!visible" class="dv-actividad-placeholder">
            <i class="fa-solid fa-arrow-down" aria-hidden="true"></i>
            <span>Desliza para cargar la actividad</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
