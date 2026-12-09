<script setup>
import { computed } from 'vue';
import { etiquetaPeriodo } from '@/composables/useDashboardServiciosKpi';

const props = defineProps({
  periodo: { type: String, required: true },
  opciones: { type: Object, required: true },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['cambiar-periodo']);

const etiqueta = computed(() => etiquetaPeriodo(props.periodo));
</script>

<template>
  <div class="col-12">
    <div class="card performance-card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <div class="d-flex align-items-center flex-wrap gap-2">
            <h3 class="mb-0">Actividad diaria</h3>
            <span class="dv-actividad-anio">{{ etiqueta }}</span>
            <button
              class="btn btn-link btn-sm p-0 dv-kpi-periodo-btn"
              type="button"
              title="Cambiar mes de la actividad"
              aria-label="Cambiar mes de la actividad"
              :disabled="props.cargando"
              @click="emit('cambiar-periodo')"
            >
              <i class="fa-solid fa-calendar-days" aria-hidden="true"></i>
            </button>
            <span
              v-if="props.cargando"
              class="spinner-border spinner-border-sm text-primary"
              role="status"
              aria-label="Cargando actividad diaria"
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
              <li v-if="props.opciones.mostrarAceptados" class="me-3">
                <span
                  class="circle me-1"
                  :style="{
                    backgroundColor: props.opciones.colores.aceptados,
                  }"
                ></span>
                <p class="mb-0">Aceptados</p>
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
        <div id="dailyBarChart"></div>
      </div>
    </div>
  </div>
</template>
