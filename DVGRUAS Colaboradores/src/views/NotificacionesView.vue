<script setup>
import { computed, onMounted, ref } from 'vue';
import PageTitle from '@/components/ui/PageTitle.vue';
import { toastSuccess, toastError } from '@/composables/useSwal';
import { formatearFechaHoraUsuario } from '@/config/usuarios';
import { notificacionesService } from '@/services/api';
import {
  refrescarNotificaciones,
  useNotificacionesState,
} from '@/stores/notificaciones';

const notificacionesState = useNotificacionesState();

const items = ref([]);
const total = ref(0);
const pagina = ref(1);
const limite = ref(25);
const estado = ref('todas');
const tipo = ref('');
const cargando = ref(false);
const error = ref('');
const procesandoId = ref(null);
let peticion = 0;

const paginas = computed(() =>
  Math.max(1, Math.ceil(total.value / limite.value)),
);
const desde = computed(() =>
  total.value === 0 ? 0 : (pagina.value - 1) * limite.value + 1,
);
const hasta = computed(() =>
  Math.min(pagina.value * limite.value, total.value),
);

function resumenMensaje(mensaje) {
  const texto = String(mensaje ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return texto.length > 140 ? `${texto.slice(0, 140)}…` : texto;
}

function destinoTexto(item) {
  const partes = [];

  if (item?.para) partes.push(`Usuario ${item.para}`);
  if (item?.rol) partes.push(`Rol ${item.rol}`);

  return partes.length ? partes.join(' · ') : 'Todos';
}

function estadoTexto(item) {
  if (item?.gestionada) return 'Gestionada';
  if (item?.leida) return 'Leída';
  return 'Pendiente';
}

function estadoClase(item) {
  if (item?.gestionada) return 'dv-status--success';
  if (item?.leida) return 'dv-status--info';
  return 'dv-status--warning';
}

async function cargar({ silencioso = false } = {}) {
  const numero = ++peticion;

  if (!silencioso) cargando.value = true;
  error.value = '';

  try {
    const filtros = {
      estado: estado.value,
      pagina: pagina.value,
      limite: limite.value,
    };

    if (tipo.value) filtros.tipo = tipo.value;

    const datos = await notificacionesService.listar(filtros);

    if (numero !== peticion) return;

    const lista = Array.isArray(datos?.items) ? datos.items : [];
    const totalDatos = Number(datos?.total) || 0;
    const totalPaginas = Math.max(1, Math.ceil(totalDatos / limite.value));

    if (lista.length === 0 && pagina.value > totalPaginas) {
      pagina.value = totalPaginas;
      await cargar({ silencioso });
      return;
    }

    items.value = lista;
    total.value = totalDatos;
  } catch (err) {
    if (numero !== peticion) return;

    error.value =
      err?.body?.message ||
      err?.message ||
      'No se pudieron cargar las notificaciones.';
    items.value = [];
    total.value = 0;
  } finally {
    if (numero === peticion) cargando.value = false;
  }
}

function cambiarEstado(event) {
  estado.value = event.target.value;
  pagina.value = 1;
  cargar();
}

function cambiarTipo(event) {
  tipo.value = event.target.value;
  pagina.value = 1;
  cargar();
}

function irAPagina(valor) {
  const destino = Math.min(Math.max(valor, 1), paginas.value);
  if (destino === pagina.value) return;
  pagina.value = destino;
  cargar();
}

async function actualizarNotificacion(item, cambios, mensaje) {
  if (!item || procesandoId.value !== null) return;

  procesandoId.value = item.id;

  try {
    await notificacionesService.actualizar(item.id, cambios);
    toastSuccess('Notificación actualizada', mensaje);
    await refrescarNotificaciones();
    await cargar({ silencioso: true });
  } catch (err) {
    toastError(
      'No se pudo actualizar la notificación',
      err?.body?.message ||
        err?.message ||
        'Inténtalo de nuevo.',
    );
  } finally {
    procesandoId.value = null;
  }
}

function marcarLeida(item) {
  return actualizarNotificacion(
    item,
    { leida: true },
    'Se ha marcado como leída.',
  );
}

function marcarGestionada(item) {
  return actualizarNotificacion(
    item,
    { gestionada: true },
    'Se ha marcado como gestionada.',
  );
}

onMounted(async () => {
  await refrescarNotificaciones();
  await cargar();
});
</script>

<template>
  <PageTitle
    title="Notificaciones"
    subtitle="Avisos e información del sistema pendientes de revisar."
    :breadcrumb="['General', 'Notificaciones']"
  />

  <div class="container-fluid">
    <div class="card dv-notificaciones-card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h3 class="mb-0">Listado de notificaciones</h3>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="text-muted small">
              {{ notificacionesState.contador.no_leidas }} sin leer ·
              {{ notificacionesState.contador.total }} en total
            </span>
            <button
              class="btn btn-sm btn-outline-secondary"
              type="button"
              title="Recargar notificaciones"
              aria-label="Recargar notificaciones"
              :disabled="cargando"
              @click="cargar()"
            >
              <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>

      <div class="card-body pt-3">
        <div class="d-flex flex-wrap align-items-end gap-3 mb-3">
          <div>
            <label class="col-form-label" for="dv-notificaciones-estado">
              Estado
            </label>
            <select
              id="dv-notificaciones-estado"
              class="form-select"
              :value="estado"
              @change="cambiarEstado"
            >
              <option value="todas">Todas</option>
              <option value="no_leidas">No leídas</option>
              <option value="leidas">Leídas</option>
              <option value="gestionadas">Gestionadas</option>
            </select>
          </div>

          <div>
            <label class="col-form-label" for="dv-notificaciones-tipo">
              Tipo
            </label>
            <select
              id="dv-notificaciones-tipo"
              class="form-select"
              :value="tipo"
              @change="cambiarTipo"
            >
              <option value="">Todos</option>
              <option value="INFO">Información</option>
              <option value="ALERT">Alerta</option>
            </select>
          </div>
        </div>

        <div
          v-if="error"
          class="alert alert-danger d-flex flex-wrap align-items-center gap-3"
          role="alert"
        >
          <span class="flex-grow-1">{{ error }}</span>
          <button
            class="btn btn-sm btn-outline-danger"
            type="button"
            @click="cargar()"
          >
            <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
            Reintentar
          </button>
        </div>

        <div
          v-if="cargando"
          class="dv-servicios-loading"
          role="status"
          aria-live="polite"
        >
          <span class="spinner-border text-primary" aria-hidden="true"></span>
          <span class="visually-hidden">Cargando notificaciones</span>
        </div>

        <div class="table-responsive theme-scrollbar">
          <table class="table table-hover align-middle mb-0 dv-notificaciones-table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Título</th>
                <th>Mensaje</th>
                <th>Destino</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td>
                  <span
                    class="dv-status"
                    :class="
                      item.tipo === 'ALERT'
                        ? 'dv-status--danger'
                        : 'dv-status--info'
                    "
                  >
                    {{ item.tipo === 'ALERT' ? 'Alerta' : 'Información' }}
                  </span>
                </td>
                <td class="f-w-600">{{ item.titulo }}</td>
                <td>
                  <span
                    class="dv-notificacion-mensaje"
                    :title="item.mensaje"
                  >
                    {{ resumenMensaje(item.mensaje) }}
                  </span>
                </td>
                <td>{{ destinoTexto(item) }}</td>
                <td class="text-nowrap">
                  {{ formatearFechaHoraUsuario(item.fecha_creacion) }}
                </td>
                <td>
                  <span class="dv-status" :class="estadoClase(item)">
                    {{ estadoTexto(item) }}
                  </span>
                </td>
                <td class="text-center text-nowrap">
                  <button
                    v-if="!item.leida"
                    class="btn btn-sm btn-outline-primary me-2"
                    type="button"
                    title="Marcar como leída"
                    :disabled="procesandoId === item.id"
                    @click="marcarLeida(item)"
                  >
                    <i class="fa-solid fa-envelope-open me-1" aria-hidden="true"></i>
                    Leer
                  </button>
                  <button
                    v-if="!item.gestionada"
                    class="btn btn-sm btn-outline-success"
                    type="button"
                    title="Marcar como gestionada"
                    :disabled="procesandoId === item.id"
                    @click="marcarGestionada(item)"
                  >
                    <i class="fa-solid fa-check me-1" aria-hidden="true"></i>
                    Gestionar
                  </button>
                  <span v-if="item.gestionada" class="text-muted small">
                    <i class="fa-solid fa-circle-check me-1" aria-hidden="true"></i>
                    Hecha
                  </span>
                </td>
              </tr>

              <tr v-if="!cargando && !error && items.length === 0">
                <td colspan="7" class="text-center py-5">
                  <p class="mb-1 f-w-600">No hay notificaciones que mostrar.</p>
                  <p class="mb-0 text-muted">
                    Prueba a cambiar los filtros o recargar el listado.
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          v-if="total > 0"
          class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3"
        >
          <span class="text-muted small">
            Mostrando {{ desde }}–{{ hasta }} de {{ total }}
          </span>
          <div class="d-flex align-items-center gap-2">
            <button
              class="btn btn-sm btn-outline-secondary"
              type="button"
              :disabled="cargando || pagina <= 1"
              @click="irAPagina(pagina - 1)"
            >
              Anterior
            </button>
            <span class="small">
              Página {{ pagina }} de {{ paginas }}
            </span>
            <button
              class="btn btn-sm btn-outline-secondary"
              type="button"
              :disabled="cargando || pagina >= paginas"
              @click="irAPagina(pagina + 1)"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
