<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import PageTitle from '@/components/ui/PageTitle.vue';
import NotificacionModal from '@/components/notificaciones/NotificacionModal.vue';
import {
  confirm,
  toastSuccess,
  toastError,
} from '@/composables/useSwal';
import { formatearFechaHoraUsuario } from '@/config/usuarios';
import { notificacionesService } from '@/services/api';
import {
  refrescarNotificaciones,
  useNotificacionesState,
} from '@/stores/notificaciones';
import { useAuth } from '@/stores/auth';
import { config } from '../../config';

const notificacionesState = useNotificacionesState();
const { user } = useAuth();

const items = ref([]);
const total = ref(0);
const pagina = ref(1);
const limite = ref(25);
const estado = ref('todas');
const tipo = ref('');
const cargando = ref(false);
const error = ref('');
const procesandoId = ref(null);
const procesandoLote = ref(false);
const seleccion = ref([]);
const notificacionAbierta = ref(null);
const filasDestacadas = ref([]);
const notificacionGestionadaId = ref(null);
const toolbarSentinel = ref(null);
const toolbarFlotante = ref(false);
const toolbarOculta = ref(false);
let temporizadorGuiño = null;
let rafToolbar = null;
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

const puedeEliminar = computed(() => {
  const roles = Array.isArray(config.notificaciones?.rolesPuedenEliminar)
    ? config.notificaciones.rolesPuedenEliminar
    : [];
  const rol = String(user.value?.role ?? '').toUpperCase();

  return roles
    .map((item) => String(item ?? '').toUpperCase())
    .includes(rol);
});

const todosSeleccionados = computed(
  () =>
    items.value.length > 0 &&
    items.value.every((item) => seleccion.value.includes(String(item.id))),
);

const seleccionParcial = computed(
  () =>
    !todosSeleccionados.value &&
    items.value.some((item) => seleccion.value.includes(String(item.id))),
);

function idCheckbox(item, indice) {
  const base = String(item?.id ?? indice + 1).replace(
    /[^a-zA-Z0-9_-]/g,
    '',
  );

  return `dv-check-notificacion-${base || indice + 1}`;
}

function toggleTodos(event) {
  const idsPagina = items.value.map((item) => String(item.id));

  if (event.target.checked) {
    seleccion.value = [...new Set([...seleccion.value, ...idsPagina])];
    return;
  }

  seleccion.value = seleccion.value.filter(
    (id) => !idsPagina.includes(id),
  );
}

function toggleFila(item) {
  const id = String(item.id);

  if (seleccion.value.includes(id)) {
    seleccion.value = seleccion.value.filter((actual) => actual !== id);
    return;
  }

  seleccion.value = [...seleccion.value, id];
}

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

  seleccion.value = [];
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

/** Guiño visual estándar tras modificar una o varias notificaciones (~1,2 s). */
function darGuiño(ids) {
  const claves = (Array.isArray(ids) ? ids : [ids])
    .map((id) => String(id ?? ''))
    .filter(Boolean);

  if (claves.length === 0) return;

  if (temporizadorGuiño) clearTimeout(temporizadorGuiño);
  filasDestacadas.value = [...new Set(claves)];
  temporizadorGuiño = setTimeout(() => {
    filasDestacadas.value = [];
    temporizadorGuiño = null;
  }, 1200);
}

function abrirNotificacion(item) {
  if (!item) return;
  notificacionGestionadaId.value = null;
  notificacionAbierta.value = { ...item };
}

function alActualizarModal(actualizada) {
  if (!actualizada?.id) return;

  if (String(notificacionAbierta.value?.id) === String(actualizada.id)) {
    notificacionAbierta.value = { ...actualizada };
  }

  items.value = items.value.map((item) =>
    String(item.id) === String(actualizada.id)
      ? { ...item, ...actualizada }
      : item,
  );

  refrescarNotificaciones();
}

function alGestionarModal(notificacion) {
  if (notificacion?.id !== undefined && notificacion?.id !== null) {
    notificacionGestionadaId.value = notificacion.id;
  }
}

async function cerrarModal() {
  const destinoGuiño = notificacionGestionadaId.value ?? null;

  notificacionAbierta.value = null;
  notificacionGestionadaId.value = null;

  await cargar({ silencioso: true });

  if (destinoGuiño !== null) darGuiño(destinoGuiño);
}

async function actualizarNotificacion(item, cambios, mensaje) {
  if (!item || procesandoId.value !== null) return;

  procesandoId.value = item.id;

  try {
    await notificacionesService.actualizar(item.id, cambios);
    toastSuccess('Notificación actualizada', mensaje);
    await refrescarNotificaciones();
    await cargar({ silencioso: true });
    darGuiño(item.id);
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

function marcarGestionada(item) {
  return actualizarNotificacion(
    item,
    { gestionada: true },
    'Se ha marcado como gestionada.',
  );
}

async function aplicarAccionLote(cambios, titulo, mensaje) {
  if (seleccion.value.length === 0 || procesandoLote.value) return;

  const ids = seleccion.value.map((id) => Number(id));
  procesandoLote.value = true;

  try {
    const resultado = await notificacionesService.actualizarLote(
      ids,
      cambios,
    );
    const afectadas = Array.isArray(resultado?.ids) ? resultado.ids : ids;

    toastSuccess(titulo, mensaje(afectadas.length));
    seleccion.value = [];
    await refrescarNotificaciones();
    await cargar({ silencioso: true });
    if (afectadas.length > 0) darGuiño(afectadas);
  } catch (err) {
    toastError(
      'No se pudieron actualizar las notificaciones',
      err?.body?.message ||
        err?.message ||
        'Inténtalo de nuevo.',
    );
  } finally {
    procesandoLote.value = false;
  }
}

function textoNotificaciones(cantidad) {
  return `${cantidad} ${
    cantidad === 1 ? 'notificación' : 'notificaciones'
  }`;
}

function marcarSeleccionLeidas() {
  return aplicarAccionLote(
    { leida: true },
    'Notificaciones leídas',
    (cantidad) =>
      `${textoNotificaciones(cantidad)} ${
        cantidad === 1 ? 'marcada como leída' : 'marcadas como leídas'
      }.`,
  );
}

function marcarSeleccionGestionadas() {
  return aplicarAccionLote(
    { gestionada: true },
    'Notificaciones gestionadas',
    (cantidad) =>
      `${textoNotificaciones(cantidad)} ${
        cantidad === 1
          ? 'marcada como gestionada'
          : 'marcadas como gestionadas'
      }.`,
  );
}

async function eliminarSeleccion() {
  if (
    seleccion.value.length === 0 ||
    procesandoLote.value ||
    !puedeEliminar.value
  ) {
    return;
  }

  const ids = seleccion.value.map((id) => Number(id));
  const cantidad = ids.length;
  const confirmado = await confirm({
    icon: 'warning',
    title: `¿Eliminar ${textoNotificaciones(cantidad)}?`,
    text: 'Las notificaciones seleccionadas se eliminarán permanentemente.',
    confirmText: 'Sí, eliminar',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!confirmado) return;

  procesandoLote.value = true;

  try {
    const resultado = await notificacionesService.eliminar(ids);
    const eliminadas = Number(resultado?.eliminadas) || 0;

    toastSuccess(
      'Notificaciones eliminadas',
      `${textoNotificaciones(eliminadas)} ${
        eliminadas === 1 ? 'eliminada' : 'eliminadas'
      }.`,
    );
    seleccion.value = [];
    await refrescarNotificaciones();
    await cargar({ silencioso: true });
  } catch (err) {
    toastError(
      'No se pudieron eliminar las notificaciones',
      err?.body?.message ||
        err?.message ||
        'Inténtalo de nuevo.',
    );
  } finally {
    procesandoLote.value = false;
  }
}

function actualizarToolbarFlotante() {
  const centinela = toolbarSentinel.value;

  if (!centinela) return;

  const flotante = centinela.getBoundingClientRect().top < 0;

  toolbarFlotante.value = flotante;

  if (!flotante) toolbarOculta.value = false;
}

function alHacerScrollToolbar() {
  if (rafToolbar !== null) return;

  rafToolbar = requestAnimationFrame(() => {
    rafToolbar = null;
    actualizarToolbarFlotante();
  });
}

function mostrarToolbar() {
  toolbarOculta.value = false;
  actualizarToolbarFlotante();
}

onMounted(async () => {
  window.addEventListener('scroll', alHacerScrollToolbar, { passive: true });
  window.addEventListener('resize', alHacerScrollToolbar);
  actualizarToolbarFlotante();

  await refrescarNotificaciones();
  await cargar();
});

onBeforeUnmount(() => {
  if (temporizadorGuiño) {
    clearTimeout(temporizadorGuiño);
    temporizadorGuiño = null;
  }

  window.removeEventListener('scroll', alHacerScrollToolbar);
  window.removeEventListener('resize', alHacerScrollToolbar);

  if (rafToolbar !== null) {
    cancelAnimationFrame(rafToolbar);
    rafToolbar = null;
  }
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
        <div
          ref="toolbarSentinel"
          class="dv-toolbar-sentinel"
          aria-hidden="true"
        ></div>
        <div
          class="dv-notificaciones-toolbar dv-servicios-toolbar-header"
          :class="{
            'is-floating': toolbarFlotante && !toolbarOculta,
            'is-oculta': toolbarOculta,
          }"
        >
          <button
            v-if="toolbarFlotante && !toolbarOculta"
            class="btn dv-toolbar-ocultar"
            type="button"
            title="Ocultar barra de herramientas"
            aria-label="Ocultar barra de herramientas"
            @click="toolbarOculta = true"
          >
            <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
          </button>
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

          <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
            <span class="text-muted small me-1">
              {{ seleccion.length }} seleccionada{{
                seleccion.length === 1 ? '' : 's'
              }}
            </span>
            <button
              class="btn btn-sm btn-outline-primary"
              type="button"
              :disabled="
                seleccion.length === 0 || cargando || procesandoLote
              "
              @click="marcarSeleccionLeidas"
            >
              <i class="fa-solid fa-envelope-open me-1" aria-hidden="true"></i>
              Marcar leídas
            </button>
            <button
              class="btn btn-sm btn-outline-success"
              type="button"
              :disabled="
                seleccion.length === 0 || cargando || procesandoLote
              "
              @click="marcarSeleccionGestionadas"
            >
              <i class="fa-solid fa-check me-1" aria-hidden="true"></i>
              Marcar gestionadas
            </button>
            <button
              v-if="puedeEliminar"
              class="btn btn-sm btn-outline-danger"
              type="button"
              :disabled="
                seleccion.length === 0 || cargando || procesandoLote
              "
              @click="eliminarSeleccion"
            >
              <i class="fa-solid fa-trash me-1" aria-hidden="true"></i>
              Eliminar
            </button>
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
                <th class="dv-servicios-check custom-checkbox">
                  <div class="form-check checkbox checkbox-primary mb-0">
                    <input
                      id="dv-check-todas-notificaciones"
                      class="form-check-input primary"
                      type="checkbox"
                      :checked="todosSeleccionados"
                      :indeterminate="seleccionParcial"
                      :disabled="items.length === 0 || cargando"
                      @change="toggleTodos"
                    />
                    <label
                      class="form-check-label"
                      for="dv-check-todas-notificaciones"
                    >
                      <span class="visually-hidden">
                        Seleccionar todas las notificaciones de la página
                      </span>
                    </label>
                  </div>
                </th>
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
              <tr
                v-for="(item, indice) in items"
                :key="item.id"
                :class="{
                  'is-selected': seleccion.includes(String(item.id)),
                  'is-flash': filasDestacadas.includes(String(item.id)),
                }"
              >
                <td class="dv-servicios-check custom-checkbox">
                  <div class="form-check checkbox checkbox-primary mb-0">
                    <input
                      :id="idCheckbox(item, indice)"
                      class="form-check-input primary"
                      type="checkbox"
                      :checked="seleccion.includes(String(item.id))"
                      @click.stop
                      @change="toggleFila(item)"
                    />
                    <label
                      class="form-check-label"
                      :for="idCheckbox(item, indice)"
                    >
                      <span class="visually-hidden">
                        Seleccionar {{ item.titulo }}
                      </span>
                    </label>
                  </div>
                </td>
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
                    class="btn btn-sm btn-outline-primary me-2"
                    type="button"
                    :title="
                      item.leida ? 'Ver notificación' : 'Leer notificación'
                    "
                    :disabled="procesandoId === item.id"
                    @click="abrirNotificacion(item)"
                  >
                    <i
                      class="fa-solid me-1"
                      :class="
                        item.leida ? 'fa-eye' : 'fa-envelope-open'
                      "
                      aria-hidden="true"
                    ></i>
                    {{ item.leida ? 'Ver' : 'Leer' }}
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
                <td colspan="8" class="text-center py-5">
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

  <button
    v-if="toolbarOculta"
    class="btn dv-toolbar-mostrar"
    type="button"
    title="Mostrar barra de herramientas"
    aria-label="Mostrar barra de herramientas"
    @click="mostrarToolbar"
  >
    <i class="fa-solid fa-bars" aria-hidden="true"></i>
  </button>

  <NotificacionModal
    v-if="notificacionAbierta"
    :notificacion="notificacionAbierta"
    @updated="alActualizarModal"
    @gestionada="alGestionarModal"
    @close="cerrarModal"
  />
</template>
