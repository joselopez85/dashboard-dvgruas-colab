<script setup>
import { computed } from 'vue';
import { etiquetaPeriodoCorta } from '@/composables/useDashboardServiciosKpi';

const props = defineProps({
  periodo: { type: String, required: true },
  segmentos: { type: Array, default: () => [] },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['cambiar-periodo']);

const etiqueta = computed(() => etiquetaPeriodoCorta(props.periodo));
</script>

<template>
  <div class="col-12 col-md-6 col-xl-3">
    <div class="card pie-card">
      <div class="card-header card-no-border pb-0">
        <div class="d-flex align-items-center flex-wrap gap-2">
          <h3 class="mb-0">Distribución por tipo</h3>
          <span class="dv-actividad-anio">{{ etiqueta }}</span>
          <button
            class="btn btn-link btn-sm p-0 dv-kpi-periodo-btn"
            type="button"
            title="Cambiar mes de la distribución"
            aria-label="Cambiar mes de la distribución"
            :disabled="props.cargando"
            @click="emit('cambiar-periodo')"
          >
            <i class="fa-solid fa-calendar-days" aria-hidden="true"></i>
          </button>
          <span
            v-if="props.cargando"
            class="spinner-border spinner-border-sm text-primary"
            role="status"
            aria-label="Cargando distribución por tipo"
          ></span>
        </div>
        <small v-if="props.error" class="text-danger d-block mt-2">
          {{ props.error }}
        </small>
      </div>

      <div class="card-body revenue-category">
        <div
          v-if="props.cargando && props.segmentos.length === 0"
          class="text-center py-4"
        >
          <span
            class="spinner-border spinner-border-sm text-primary"
            role="status"
          ></span>
        </div>

        <div
          v-else-if="props.segmentos.length === 0"
          class="text-muted text-center py-4"
        >
          No hay servicios en este periodo.
        </div>

        <template v-else>
          <div class="pie-chart" id="pie-chart"></div>
          <div class="donut-legend dv-donut-legend">
            <span
              v-for="segmento in props.segmentos"
              :key="segmento.tipo"
            >
              <i :style="{ backgroundColor: segmento.color }">&nbsp;</i>
              {{ segmento.label }}
            </span>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
