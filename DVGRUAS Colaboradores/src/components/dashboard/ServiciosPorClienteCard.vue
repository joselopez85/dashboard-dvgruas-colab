<script setup>
import { computed, ref, watch } from 'vue';
import { etiquetaPeriodoCorta } from '@/composables/useDashboardServiciosKpi';
import {
  colorInicialesCliente,
  iconoCliente,
  inicialesCliente,
} from '@/config/servicios';

const props = defineProps({
  periodo: { type: String, required: true },
  clientes: { type: Array, default: () => [] },
  limiteInicial: { type: Number, default: 6 },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['cambiar-periodo']);

const iconosFallidos = ref(new Set());
const expandido = ref(false);
const etiqueta = computed(() => etiquetaPeriodoCorta(props.periodo));
const limite = computed(() => Math.max(Number(props.limiteInicial) || 6, 1));
const hayMas = computed(() => props.clientes.length > limite.value);
const visibles = computed(() =>
  expandido.value ? props.clientes : props.clientes.slice(0, limite.value),
);

watch(
  () => props.periodo,
  () => {
    expandido.value = false;
  },
);

function iconoClienteFila(cliente) {
  const src = iconoCliente(cliente);
  return src && !iconosFallidos.value.has(src) ? src : '';
}

function marcarIconoFallido(src) {
  if (!src || iconosFallidos.value.has(src)) return;

  const fallidos = new Set(iconosFallidos.value);
  fallidos.add(src);
  iconosFallidos.value = fallidos;
}

function estiloIniciales(cliente) {
  return colorInicialesCliente(cliente);
}
</script>

<template>
  <div class="col-12 col-md-4">
    <div class="card dv-servicios-por-cliente">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <div class="d-flex align-items-center flex-wrap gap-2">
            <h3 class="mb-0">Servicios por cliente</h3>
            <span class="dv-actividad-anio">{{ etiqueta }}</span>
            <button
              class="btn btn-link btn-sm p-0 dv-kpi-periodo-btn"
              type="button"
              title="Cambiar mes de los servicios por cliente"
              aria-label="Cambiar mes de los servicios por cliente"
              :disabled="props.cargando"
              @click="emit('cambiar-periodo')"
            >
              <i class="fa-solid fa-calendar-days" aria-hidden="true"></i>
            </button>
            <span
              v-if="props.cargando"
              class="spinner-border spinner-border-sm text-primary"
              role="status"
              aria-label="Cargando servicios por cliente"
            ></span>
          </div>
        </div>
        <small v-if="props.error" class="text-danger d-block mt-2">
          {{ props.error }}
        </small>
      </div>

      <div class="card-body top-user pt-2">
        <div
          v-if="props.cargando && props.clientes.length === 0"
          class="text-center py-4"
        >
          <span
            class="spinner-border spinner-border-sm text-primary"
            role="status"
            aria-label="Cargando servicios por cliente"
          ></span>
        </div>

        <p
          v-else-if="props.clientes.length === 0"
          class="text-muted text-center py-4 mb-0"
        >
          No hay servicios en este periodo.
        </p>

        <template v-else>
          <ul
            class="dv-servicios-por-cliente__lista"
            :class="{
              'dv-servicios-por-cliente__lista--expandida': expandido,
            }"
          >
            <li
              v-for="fila in visibles"
              :key="fila.cliente"
              class="d-flex align-items-center justify-content-between gap-2"
            >
              <div class="d-flex align-items-center gap-2 dv-servicios-por-cliente__cliente">
                <div class="flex-shrink-0 comman-round dv-servicios-por-cliente__avatar">
                  <img
                    v-if="iconoClienteFila(fila.cliente)"
                    :src="iconoClienteFila(fila.cliente)"
                    alt=""
                    width="35"
                    height="35"
                    loading="lazy"
                    @error="marcarIconoFallido(iconoClienteFila(fila.cliente))"
                  />
                  <span
                    v-else
                    class="dv-servicios-por-cliente__iniciales"
                    :style="estiloIniciales(fila.cliente)"
                    aria-hidden="true"
                  >
                    {{ inicialesCliente(fila.cliente) }}
                  </span>
                </div>
                <div class="dv-servicios-por-cliente__nombre">
                  <h6 class="mb-0" :title="fila.cliente">
                    {{ fila.cliente }}
                  </h6>
                </div>
              </div>
              <span class="dv-servicios-por-cliente__cantidad">
                {{ fila.cantidad }}
              </span>
            </li>
          </ul>

          <div v-if="hayMas" class="text-center mt-2">
            <button
              class="btn btn-link btn-sm p-0 dv-servicios-por-cliente__toggle"
              type="button"
              :aria-expanded="expandido"
              @click="expandido = !expandido"
            >
              {{
                expandido
                  ? 'Mostrar menos'
                  : `Ver todos (${props.clientes.length})`
              }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
