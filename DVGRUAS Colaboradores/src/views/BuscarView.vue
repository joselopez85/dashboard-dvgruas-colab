<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageTitle from '@/components/ui/PageTitle.vue';
import {
  formatearFechaApi,
  mapaEstados as crearMapaEstados,
  mapaNombresUsuarios,
  mapaResultados as crearMapaResultados,
} from '@/config/servicios';
import { catalogosService, serviciosService } from '@/services/api';

const route = useRoute();
const router = useRouter();

const termino = ref(String(route.query.q ?? '').trim());
const busqueda = ref(termino.value);
const filas = ref([]);
const total = ref(0);
const pagina = ref(1);
const limite = ref(50);
const cargando = ref(false);
const errorCarga = ref('');

const estados = ref([]);
const resultados = ref([]);
const usuarios = ref([]);

const mapaEstados = computed(() => crearMapaEstados(estados.value));
const mapaResultados = computed(() => crearMapaResultados(resultados.value));
const mapaUsuarios = computed(() => mapaNombresUsuarios(usuarios.value));

let peticionActual = 0;

const paginas = computed(() =>
  Math.max(1, Math.ceil(total.value / limite.value)),
);

const rangoTexto = computed(() => {
  if (total.value === 0) return 'Sin resultados';
  const inicio = (pagina.value - 1) * limite.value + 1;
  const fin = Math.min(pagina.value * limite.value, total.value);
  return `${inicio}–${fin} de ${total.value}`;
});

function etiquetaEstado(codigo) {
  if (!codigo) return '─';
  return mapaEstados.value[codigo] || codigo;
}

function etiquetaResultado(codigo) {
  if (!codigo) return '─';
  return mapaResultados.value[codigo] || codigo;
}

function nombreUsuario(id) {
  if (!id) return '─';
  return mapaUsuarios.value[id] || id;
}

function fechaFinalizado(valor) {
  if (!valor) return '─';
  return formatearFechaApi(valor);
}

function textoFila(valor) {
  const texto = String(valor ?? '').trim();
  return texto || '─';
}

async function cargarCatalogos() {
  try {
    const [estadosDatos, resultadosDatos, usuariosDatos] = await Promise.all([
      catalogosService.estados(),
      catalogosService.resultados(),
      catalogosService.usuarios(),
    ]);

    estados.value = Array.isArray(estadosDatos) ? estadosDatos : [];
    resultados.value = Array.isArray(resultadosDatos) ? resultadosDatos : [];
    usuarios.value = Array.isArray(usuariosDatos) ? usuariosDatos : [];
  } catch {
    // Los mapas tienen fallback local; la búsqueda sigue funcionando.
  }
}

async function cargar() {
  const texto = termino.value.trim();

  if (!texto) {
    filas.value = [];
    total.value = 0;
    errorCarga.value = '';
    cargando.value = false;
    return;
  }

  const numero = ++peticionActual;
  cargando.value = true;
  errorCarga.value = '';

  try {
    const datos = await serviciosService.listar({
      q: texto,
      pagina: pagina.value,
      limite: limite.value,
    });

    if (numero !== peticionActual) return;

    filas.value = Array.isArray(datos?.items) ? datos.items : [];
    total.value = Number(datos?.total) || 0;

    const paginasActual = Math.max(1, Math.ceil(total.value / limite.value));

    if (pagina.value > paginasActual && total.value > 0) {
      pagina.value = paginasActual;
      await cargar();
    }
  } catch (error) {
    if (numero !== peticionActual) return;

    errorCarga.value =
      error?.body?.message ||
      error?.message ||
      'No se pudieron buscar servicios.';
    filas.value = [];
    total.value = 0;
  } finally {
    if (numero === peticionActual) cargando.value = false;
  }
}

function buscar() {
  const texto = busqueda.value.trim();

  if (!texto) {
    limpiar();
    return;
  }

  if (texto === termino.value) {
    pagina.value = 1;
    cargar();
    return;
  }

  router.push({ path: '/buscar', query: { q: texto } });
}

function limpiar() {
  busqueda.value = '';
  termino.value = '';
  filas.value = [];
  total.value = 0;
  pagina.value = 1;
  errorCarga.value = '';
  peticionActual += 1;
  cargando.value = false;

  if (route.query.q) {
    router.replace({ path: '/buscar' });
  }
}

function irPagina(nueva) {
  if (nueva < 1 || nueva > paginas.value || nueva === pagina.value) return;
  if (cargando.value) return;

  pagina.value = nueva;
  cargar();
}

function abrirEnServicios(fila) {
  const texto = String(
    fila?.expediente || fila?.matricula || fila?.cliente || termino.value,
  ).trim();

  if (!texto) return;

  router.push({ path: '/servicios', query: { q: texto } });
}

watch(
  () => route.query.q,
  (valor) => {
    const texto = String(valor ?? '').trim();

    if (texto === termino.value) return;

    termino.value = texto;
    busqueda.value = texto;
    pagina.value = 1;
    cargar();
  },
);

onMounted(() => {
  cargarCatalogos();

  if (termino.value) cargar();
});
</script>

<template>
  <PageTitle
    title="Buscar"
    subtitle="Encuentra servicios por expediente, cliente o matrícula."
    :breadcrumb="['Operativa', 'Buscar']"
  />

  <div class="container-fluid">
    <div class="card dv-servicios-card">
      <div class="card-header card-no-border pb-0">
        <form class="dv-buscar-form" role="search" @submit.prevent="buscar">
          <div class="dv-servicios-search dv-buscar-search">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <input
              id="dv-buscar-input"
              v-model="busqueda"
              class="form-control"
              type="text"
              maxlength="100"
              placeholder="Expediente, cliente o matrícula"
              aria-label="Buscar servicios por expediente, cliente o matrícula"
              autocomplete="off"
              :disabled="cargando"
            />
            <button
              v-if="busqueda"
              class="dv-servicios-search__clear"
              type="button"
              aria-label="Limpiar búsqueda"
              :disabled="cargando"
              @click="limpiar"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <button
            class="btn btn-primary"
            type="submit"
            :disabled="cargando"
          >
            <i class="fa-solid fa-magnifying-glass me-2" aria-hidden="true"></i>
            Buscar
          </button>
        </form>
      </div>

      <div class="card-body pt-3">
        <div
          v-if="errorCarga"
          class="alert alert-danger d-flex flex-wrap align-items-center gap-3"
          role="alert"
        >
          <span class="flex-grow-1">{{ errorCarga }}</span>
          <button
            class="btn btn-sm btn-outline-danger"
            type="button"
            @click="cargar"
          >
            <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
            Reintentar
          </button>
        </div>

        <div
          v-if="!termino"
          class="text-center py-5 text-muted"
          role="status"
        >
          <i class="fa-solid fa-magnifying-glass fs-3 mb-3 d-block" aria-hidden="true"></i>
          <p class="mb-1 f-w-600">Busca un servicio</p>
          <p class="mb-0">
            Escribe un expediente, cliente o matrícula en el buscador superior o
            en este campo.
          </p>
        </div>

        <template v-else>
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <span class="text-muted">
              {{ total }} resultado{{ total === 1 ? '' : 's' }} para
              <strong>«{{ termino }}»</strong>
            </span>
            <button
              class="btn btn-sm btn-outline-secondary"
              type="button"
              :disabled="cargando"
              @click="cargar"
            >
              <i class="fa-solid fa-arrows-rotate me-2" aria-hidden="true"></i>
              Recargar
            </button>
          </div>

          <div class="dv-servicios-table-wrapper">
            <div
              v-if="cargando"
              class="dv-servicios-loading"
              role="status"
              aria-live="polite"
            >
              <span class="spinner-border text-primary" aria-hidden="true"></span>
              <span class="visually-hidden">Buscando servicios</span>
            </div>

            <div class="table-responsive theme-scrollbar">
              <table class="table table-hover align-middle mb-0 dv-buscar-table">
                <thead>
                  <tr>
                    <th>Expediente</th>
                    <th>Cliente</th>
                    <th>Matrícula</th>
                    <th>Usuario</th>
                    <th>Resultado</th>
                    <th>Estado</th>
                    <th>Fecha fin</th>
                    <th class="text-center">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  <tr v-for="fila in filas" :key="fila.id || fila.id_servicio">
                    <td class="f-w-600">{{ textoFila(fila.expediente) }}</td>
                    <td>{{ textoFila(fila.cliente || fila.nombre_cliente) }}</td>
                    <td>{{ textoFila(fila.matricula) }}</td>
                    <td>{{ nombreUsuario(fila.usuario_id) }}</td>
                    <td>{{ etiquetaResultado(fila.tipo_servicio) }}</td>
                    <td>
                      <span class="dv-buscar-estado">
                        {{ etiquetaEstado(fila.estado_servicio) }}
                      </span>
                    </td>
                    <td class="text-nowrap">
                      {{ fechaFinalizado(fila.fecha_finalizado) }}
                    </td>
                    <td class="text-center text-nowrap">
                      <button
                        class="btn btn-sm btn-outline-primary"
                        type="button"
                        @click="abrirEnServicios(fila)"
                      >
                        <i class="fa-solid fa-arrow-up-right-from-square me-1" aria-hidden="true"></i>
                        Abrir en Servicios
                      </button>
                    </td>
                  </tr>

                  <tr v-if="!cargando && filas.length === 0">
                    <td colspan="8" class="text-center py-5">
                      <p class="mb-1 f-w-600">
                        No hay servicios que coincidan con la búsqueda.
                      </p>
                      <p class="mb-0 text-muted">
                        Prueba con otro expediente, cliente o matrícula.
                      </p>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="dv-buscar-pagination">
            <span class="text-muted">{{ rangoTexto }}</span>

            <div class="d-flex flex-wrap align-items-center gap-2">
              <button
                class="btn btn-sm btn-outline-secondary"
                type="button"
                :disabled="pagina <= 1 || cargando"
                @click="irPagina(pagina - 1)"
              >
                ‹ Anterior
              </button>
              <span class="small text-muted">
                Página {{ pagina }} de {{ paginas }}
              </span>
              <button
                class="btn btn-sm btn-outline-secondary"
                type="button"
                :disabled="pagina >= paginas || cargando"
                @click="irPagina(pagina + 1)"
              >
                Siguiente ›
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
