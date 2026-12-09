<script setup>
import { computed } from 'vue';
import { etiquetaPeriodoCorta } from '@/composables/useDashboardServiciosKpi';

const props = defineProps({
  periodo: { type: String, required: true },
  cantidades: { type: Array, default: () => [] },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['cambiar-periodo']);

const etiqueta = computed(() => etiquetaPeriodoCorta(props.periodo));

const filas = computed(() => {
  const [anio, mes] = String(props.periodo ?? '').split('-');

  return (Array.isArray(props.cantidades) ? props.cantidades : [])
    .map((cantidad, indice) => {
      const dia = indice + 1;
      const total = Number(cantidad) || 0;

      return {
        dia,
        fecha: `${String(dia).padStart(2, '0')}-${mes}-${anio}`,
        cantidad: total,
      };
    })
    .filter((fila) => fila.cantidad > 0)
    .sort((a, b) => b.dia - a.dia);
});
</script>

<template>
  <div class="col-12 col-md-6 col-xl-3">
    <div class="card">
      <div class="card-header card-no-border pb-0">
        <div class="d-flex align-items-center flex-wrap gap-2">
          <h3 class="mb-0">Servicios por día</h3>
          <span class="dv-actividad-anio">{{ etiqueta }}</span>
          <button
            class="btn btn-link btn-sm p-0 dv-kpi-periodo-btn"
            type="button"
            title="Cambiar mes de los servicios por día"
            aria-label="Cambiar mes de los servicios por día"
            :disabled="props.cargando"
            @click="emit('cambiar-periodo')"
          >
            <i class="fa-solid fa-calendar-days" aria-hidden="true"></i>
          </button>
          <span
            v-if="props.cargando"
            class="spinner-border spinner-border-sm text-primary"
            role="status"
            aria-label="Cargando servicios por día"
          ></span>
        </div>
        <small v-if="props.error" class="text-danger d-block mt-2">
          {{ props.error }}
        </small>
      </div>

      <div class="card-body pt-2 details-table">
        <div class="dv-servicios-dia-scroll theme-scrollbar">
          <table class="table table-bordernone mb-0">
            <thead>
              <tr>
                <th>Fecha</th>
                <th class="text-end">Cantidad</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="props.cargando">
                <td colspan="2" class="text-center py-4">
                  <span
                    class="spinner-border spinner-border-sm text-primary"
                    role="status"
                    aria-label="Cargando servicios por día"
                  ></span>
                </td>
              </tr>

              <tr v-else-if="filas.length === 0">
                <td colspan="2" class="text-center py-4 text-muted">
                  No hay servicios en este periodo.
                </td>
              </tr>

              <template v-else>
                <tr v-for="fila in filas" :key="fila.fecha">
                  <td class="f-w-600">{{ fila.fecha }}</td>
                  <td class="text-end f-w-600">{{ fila.cantidad }}</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
