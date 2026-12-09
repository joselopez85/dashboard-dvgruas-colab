<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import ClickTooltip from '@/components/ui/ClickTooltip.vue';
import {
  claveServicio,
  colorInicialesCliente,
  esServicioPlus,
  estiloBadgeEstado,
  formatearFechaApi,
  iconoCliente,
  inicialesCliente,
  mapaColoresEstados,
  mapaEstados,
  mapaResultados,
  truncarTexto,
} from '@/config/servicios';
import { catalogosService, serviciosService } from '@/services/api';
import { useAuth } from '@/stores/auth';

const LIMITE = 50;
const RECIENTES = 6;
const cache = new Map();

const { user } = useAuth();
const cardRoot = ref(null);
const filas = ref([]);
const estadosCatalogo = ref([]);
const resultadosCatalogo = ref([]);
const cargando = ref(false);
const error = ref('');
const iconosFallidos = ref(new Set());
let observer = null;

const coloresEstados = computed(() =>
  mapaColoresEstados(estadosCatalogo.value),
);
const etiquetasEstados = computed(() => mapaEstados(estadosCatalogo.value));
const etiquetasResultados = computed(() =>
  mapaResultados(resultadosCatalogo.value),
);

function claveCache() {
  return `${user.value?.id ?? 'anon'}|${user.value?.role ?? ''}`;
}

function iconoClienteFila(fila) {
  const src = iconoCliente(fila?.cliente);
  return src && !iconosFallidos.value.has(src) ? src : '';
}

function marcarIconoClienteFallido(src) {
  if (!src || iconosFallidos.value.has(src)) return;

  const fallidos = new Set(iconosFallidos.value);
  fallidos.add(src);
  iconosFallidos.value = fallidos;
}

function estadoTexto(fila) {
  return (
    etiquetasEstados.value?.[fila?.estado_servicio] ||
    fila?.estado_servicio ||
    '-Sin estado-'
  );
}

function fechaCorta(fila) {
  return formatearFechaApi(fila?.fecha_expediente).split(' ')[0];
}

async function cargar() {
  if (cargando.value) return;

  const clave = claveCache();
  if (cache.has(clave)) {
    const guardado = cache.get(clave);
    filas.value = guardado.filas;
    estadosCatalogo.value = guardado.estados;
    resultadosCatalogo.value = guardado.resultados;
    return;
  }

  cargando.value = true;
  error.value = '';

  try {
    const [estados, resultados] = await Promise.all([
      catalogosService.servicioEstados().catch(() => []),
      catalogosService.resultados().catch(() => []),
    ]);
    const rol = String(user.value?.role ?? '').toUpperCase();
    const filtros = { limite: LIMITE };
    const recientes = [];
    let pagina = 1;
    let total = 0;

    if (rol !== 'ADMIN' && user.value?.id) {
      filtros.usuario = user.value.id;
    }

    do {
      const datos = await serviciosService.listar({
        ...filtros,
        pagina,
      });
      const items = Array.isArray(datos?.items) ? datos.items : [];

      recientes.push(
        ...items.filter((fila) => !esServicioPlus(fila)),
      );
      total = Number(datos?.total ?? recientes.length);

      if (
        recientes.length >= RECIENTES ||
        items.length === 0 ||
        pagina * LIMITE >= total
      ) {
        break;
      }

      pagina += 1;
    } while (pagina <= 100);

    const selected = recientes.slice(0, RECIENTES);
    const guardado = {
      filas: selected,
      estados: Array.isArray(estados) ? estados : [],
      resultados: Array.isArray(resultados) ? resultados : [],
    };

    cache.set(clave, guardado);
    filas.value = guardado.filas;
    estadosCatalogo.value = guardado.estados;
    resultadosCatalogo.value = guardado.resultados;
  } catch (err) {
    error.value =
      err?.message || 'No se pudieron cargar los servicios recientes.';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (typeof IntersectionObserver !== 'function') {
    cargar();
    return;
  }

  observer = new IntersectionObserver(
    (entradas) => {
      if (!entradas.some((entrada) => entrada.isIntersecting)) return;

      observer?.disconnect();
      observer = null;
      cargar();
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
  <div ref="cardRoot" class="col-12 col-md-6 col-xl-6">
    <div class="card">
      <div class="card-header card-no-border pb-0">
        <h3>Servicios recientes</h3>
      </div>
      <div class="card-body pt-0 details-table">
        <div v-if="error" class="alert alert-danger mb-0" role="alert">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="flex-grow-1">{{ error }}</span>
            <button
              class="btn btn-sm btn-outline-danger"
              type="button"
              @click="cargar"
            >
              <i class="fa-solid fa-rotate-right me-1" aria-hidden="true"></i>
              Reintentar
            </button>
          </div>
        </div>

        <div v-else class="table-responsive theme-scrollbar">
          <table class="table display table-bordernone mt-0" style="width: 100%">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Expediente</th>
                <th>Fecha</th>
                <th>Matrícula</th>
                <th class="text-center">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="cargando">
                <td colspan="6" class="text-center py-4">
                  <span
                    class="spinner-border spinner-border-sm text-primary"
                    role="status"
                    aria-label="Cargando servicios recientes"
                  ></span>
                </td>
              </tr>

              <tr v-else-if="filas.length === 0">
                <td colspan="6" class="text-center py-4 text-muted">
                  No hay servicios recientes.
                </td>
              </tr>

              <template v-else>
                <tr
                  v-for="fila in filas"
                  :key="claveServicio(fila)"
                >
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <img
                      v-if="iconoClienteFila(fila)"
                      class="dv-servicios-avatar"
                      :src="iconoClienteFila(fila)"
                      alt=""
                      width="32"
                      height="32"
                      loading="lazy"
                      @error="marcarIconoClienteFallido(iconoClienteFila(fila))"
                    />
                    <div
                      v-else
                      class="dv-servicios-avatar dv-servicios-avatar--iniciales"
                      :style="colorInicialesCliente(fila.cliente)"
                      aria-hidden="true"
                    >
                      {{ inicialesCliente(fila.cliente) }}
                    </div>
                    <ClickTooltip :content="fila.cliente || ''">
                      <span class="f-w-600 dv-cell-truncate">
                        {{ truncarTexto(fila.cliente || '—', 15) }}
                      </span>
                    </ClickTooltip>
                  </div>
                </td>

                <td>
                  <h6
                    class="f-w-600 mb-0"
                    :title="etiquetasResultados[fila.tipo_servicio] || ''"
                  >
                    {{ fila.tipo_servicio || '—' }}
                  </h6>
                </td>

                <td>
                  <ClickTooltip :content="fila.expediente || ''">
                    <span class="f-w-600">
                      {{ truncarTexto(fila.expediente || '—', 12) }}
                    </span>
                  </ClickTooltip>
                </td>

                <td class="f-w-600">{{ fechaCorta(fila) }}</td>
                <td class="f-w-600">{{ fila.matricula || '—' }}</td>

                <td class="text-center">
                  <span
                    class="dv-status"
                    :style="
                      estiloBadgeEstado(
                        coloresEstados,
                        fila.estado_servicio,
                      )
                    "
                  >
                    {{ estadoTexto(fila) }}
                  </span>
                </td>
              </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
