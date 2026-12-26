<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import ClickTooltip from '@/components/ui/ClickTooltip.vue';
import DatepickerInput from '@/components/ui/DatepickerInput.vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import WorkerJobSalidaModal from '@/components/workers/WorkerJobSalidaModal.vue';
import { useModalClose } from '@/composables/useModalClose';
import { compareDates } from '@/composables/useDatepicker';
import {
  alert as swalAlert,
  confirm,
  toastSuccess,
} from '@/composables/useSwal';
import { fechaCortaAApi, truncarTexto } from '@/config/servicios';
import {
  JOB_ESTADOS,
  JOB_TIPOS,
  claseEstadoJob,
  esJobActivo,
  etiquetaEstadoJob,
  formatearFechaHoraJob,
} from '@/config/workers';
import { jobsService } from '@/services/api';

const props = defineProps({
  puedeEliminar: { type: Boolean, default: false },
});

const emit = defineEmits(['close']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const filtros = reactive({
  tipo: '',
  estado: '',
  desde: '',
  hasta: '',
});
const filtrosAplicados = reactive({
  tipo: '',
  estado: '',
  desde: '',
  hasta: '',
});

const items = ref([]);
const total = ref(0);
const pagina = ref(1);
const limite = ref(50);
const cargando = ref(false);
const errorCarga = ref('');
const errorFiltros = ref('');
const seleccion = ref([]);
const eliminando = ref(false);
const jobSalida = ref(null);
let peticionActual = 0;

const paginas = computed(() =>
  Math.max(1, Math.ceil(total.value / limite.value)),
);

const rangoTexto = computed(() => {
  if (total.value === 0) return 'Sin registros';
  const inicio = (pagina.value - 1) * limite.value + 1;
  const fin = Math.min(pagina.value * limite.value, total.value);
  return `${inicio}–${fin} de ${total.value}`;
});

const seleccionables = computed(() =>
  items.value
    .filter((fila) => !esJobActivo(fila.estado))
    .map((fila) => String(fila.id)),
);

const todosSeleccionados = computed(
  () =>
    seleccionables.value.length > 0 &&
    seleccionables.value.every((id) => seleccion.value.includes(id)),
);

const seleccionParcial = computed(() => {
  if (todosSeleccionados.value) return false;
  return seleccionables.value.some((id) => seleccion.value.includes(id));
});

function idFila(fila) {
  return String(fila?.id ?? '');
}

function usuarioFila(fila) {
  return String(fila?.id_usuario || fila?.id_us_interno || '').trim() || '─';
}

function codigoFila(fila) {
  if (fila?.codigo_salida === null || fila?.codigo_salida === undefined) {
    return '─';
  }
  return String(fila.codigo_salida);
}

function errorFila(fila) {
  return String(fila?.error ?? '').trim();
}

function tareaActiva(fila) {
  return esJobActivo(fila?.estado);
}

function estaSeleccionado(fila) {
  return seleccion.value.includes(idFila(fila));
}

function toggleTodos(event) {
  if (event.target.checked) {
    seleccion.value = [
      ...new Set([...seleccion.value, ...seleccionables.value]),
    ];
    return;
  }

  const quitar = new Set(seleccionables.value);
  seleccion.value = seleccion.value.filter((id) => !quitar.has(id));
}

function toggleFila(fila) {
  if (!props.puedeEliminar || tareaActiva(fila)) return;

  const id = idFila(fila);

  if (seleccion.value.includes(id)) {
    seleccion.value = seleccion.value.filter((item) => item !== id);
    return;
  }

  seleccion.value = [...seleccion.value, id];
}

/** Doble clic en la fila: alterna su checkbox (salvo sobre controles). */
function seleccionarFila(event, fila) {
  if (!props.puedeEliminar || tareaActiva(fila)) return;
  if (event?.target?.closest('button, input, label, a')) return;

  toggleFila(fila);
}

function parametrosApi() {
  const params = {
    pagina: pagina.value,
    limite: limite.value,
  };

  if (filtrosAplicados.tipo) params.tipo = filtrosAplicados.tipo;
  if (filtrosAplicados.estado) params.estado = filtrosAplicados.estado;

  if (filtrosAplicados.desde) {
    const desde = fechaCortaAApi(filtrosAplicados.desde);
    if (desde) params.desde = desde;
  }
  if (filtrosAplicados.hasta) {
    const hasta = fechaCortaAApi(filtrosAplicados.hasta);
    if (hasta) params.hasta = hasta;
  }

  return params;
}

async function cargar() {
  const numero = ++peticionActual;

  cargando.value = true;
  errorCarga.value = '';

  try {
    const datos = await jobsService.registros(parametrosApi());

    if (numero !== peticionActual) return;

    items.value = Array.isArray(datos?.items) ? datos.items : [];
    total.value = Number(datos?.total) || 0;

    const paginasActual = Math.max(1, Math.ceil(total.value / limite.value));

    if (pagina.value > paginasActual && total.value > 0) {
      pagina.value = paginasActual;
      await cargar();
      return;
    }

    const visibles = new Set(items.value.map(idFila));
    seleccion.value = seleccion.value.filter((id) => visibles.has(id));
  } catch (error) {
    if (numero !== peticionActual) return;

    errorCarga.value =
      error?.body?.message ||
      error?.message ||
      'No se pudieron cargar los registros de jobs.';
  } finally {
    if (numero === peticionActual) cargando.value = false;
  }
}

function aplicarFiltros() {
  errorFiltros.value = '';

  if (filtros.desde && !fechaCortaAApi(filtros.desde)) {
    errorFiltros.value = 'Introduce una fecha desde válida (dd-mm-yyyy).';
    return;
  }

  if (filtros.hasta && !fechaCortaAApi(filtros.hasta)) {
    errorFiltros.value = 'Introduce una fecha hasta válida (dd-mm-yyyy).';
    return;
  }

  if (filtros.desde && filtros.hasta) {
    const diferencia = compareDates(filtros.desde, filtros.hasta);

    if (diferencia === null) {
      errorFiltros.value = 'Introduce dos fechas válidas (dd-mm-yyyy).';
      return;
    }

    if (diferencia > 0) {
      errorFiltros.value =
        'La fecha desde no puede ser posterior a la fecha hasta.';
      return;
    }
  }

  Object.assign(filtrosAplicados, {
    tipo: filtros.tipo,
    estado: filtros.estado,
    desde: filtros.desde,
    hasta: filtros.hasta,
  });
  pagina.value = 1;
  seleccion.value = [];
  cargar();
}

function limpiarFiltros() {
  Object.assign(filtros, {
    tipo: '',
    estado: '',
    desde: '',
    hasta: '',
  });
  Object.assign(filtrosAplicados, {
    tipo: '',
    estado: '',
    desde: '',
    hasta: '',
  });
  errorFiltros.value = '';
  pagina.value = 1;
  seleccion.value = [];
  cargar();
}

function irPagina(nueva) {
  if (nueva < 1 || nueva > paginas.value || nueva === pagina.value) return;
  if (cargando.value) return;

  pagina.value = nueva;
  seleccion.value = [];
  cargar();
}

function abrirSalida(fila) {
  jobSalida.value = { ...fila };
}

async function eliminarRegistro(fila) {
  if (!props.puedeEliminar || eliminando.value || tareaActiva(fila)) return;

  const id = idFila(fila);
  const confirmado = await confirm({
    icon: 'warning',
    title: `¿Eliminar el job #${id}?`,
    html: `Se eliminará el registro <strong>#${id}</strong> y su salida. Esta acción no se puede deshacer.`,
    confirmText: 'Sí, eliminar',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!confirmado) return;

  eliminando.value = true;

  try {
    await jobsService.eliminar(id);
    toastSuccess('Job eliminado', `Registro #${id} eliminado.`);
    seleccion.value = seleccion.value.filter((item) => item !== id);
    await cargar();
  } catch (error) {
    await swalAlert(
      'error',
      'No se pudo eliminar el job',
      error?.body?.message || error?.message || 'Inténtalo de nuevo.',
    );
  } finally {
    eliminando.value = false;
  }
}

async function eliminarSeleccionados() {
  if (
    !props.puedeEliminar ||
    eliminando.value ||
    seleccion.value.length === 0
  ) {
    return;
  }

  const ids = seleccion.value.map((id) => Number(id));
  const cantidad = ids.length;
  const confirmado = await confirm({
    icon: 'warning',
    title: `¿Eliminar ${cantidad} registro${cantidad === 1 ? '' : 's'}?`,
    html: `Se eliminarán <strong>${cantidad}</strong> registro${
      cantidad === 1 ? '' : 's'
    } de jobs y sus salidas. Esta acción no se puede deshacer.`,
    confirmText: 'Sí, eliminar',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!confirmado) return;

  eliminando.value = true;

  try {
    const respuesta = await jobsService.eliminarSeleccionados(ids);
    const eliminados = Number(respuesta?.eliminados) || cantidad;

    toastSuccess(
      'Jobs eliminados',
      `${eliminados} registro${eliminados === 1 ? '' : 's'} eliminado${
        eliminados === 1 ? '' : 's'
      }.`,
    );
    seleccion.value = [];
    await cargar();
  } catch (error) {
    await swalAlert(
      'error',
      'No se pudieron eliminar los jobs',
      error?.body?.message || error?.message || 'Inténtalo de nuevo.',
    );
  } finally {
    eliminando.value = false;
  }
}

onMounted(cargar);
</script>

<template>
  <ModalShell
    ref="shell"
    title="Registros de jobs"
    subtitle="Historial de ejecuciones de los workers, de más reciente a más antigua."
    size="xl"
    :busy="eliminando"
    @close="emit('close')"
  >
    <template #header-actions>
      <button
        class="btn btn-sm btn-outline-secondary"
        type="button"
        title="Recargar registros"
        aria-label="Recargar registros"
        :disabled="cargando || eliminando"
        @click="cargar"
      >
        <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
      </button>

      <button
        v-if="props.puedeEliminar"
        class="btn btn-sm btn-outline-danger"
        type="button"
        :disabled="cargando || eliminando || seleccion.length === 0"
        @click="eliminarSeleccionados"
      >
        <i class="fa-solid fa-trash-can me-1" aria-hidden="true"></i>
        Eliminar seleccionados ({{ seleccion.length }})
      </button>
    </template>

    <div class="dv-jobs-filtros mb-3">
      <div class="row g-2 align-items-end">
        <div class="col-md-3">
          <label class="col-form-label" for="dv-jobs-tipo">Tipo</label>
          <select
            id="dv-jobs-tipo"
            v-model="filtros.tipo"
            class="form-select"
            :disabled="cargando || eliminando"
          >
            <option value="">Todos los tipos</option>
            <option
              v-for="tipo in JOB_TIPOS"
              :key="tipo.value"
              :value="tipo.value"
            >
              {{ tipo.label }}
            </option>
          </select>
        </div>

        <div class="col-md-3">
          <label class="col-form-label" for="dv-jobs-estado">Estado</label>
          <select
            id="dv-jobs-estado"
            v-model="filtros.estado"
            class="form-select"
            :disabled="cargando || eliminando"
          >
            <option value="">Todos los estados</option>
            <option
              v-for="estado in JOB_ESTADOS"
              :key="estado.value"
              :value="estado.value"
            >
              {{ estado.label }}
            </option>
          </select>
        </div>

        <div class="col-md-2">
          <DatepickerInput
            id="dv-jobs-desde"
            v-model="filtros.desde"
            label="Desde"
            :disabled="cargando || eliminando"
          />
        </div>

        <div class="col-md-2">
          <DatepickerInput
            id="dv-jobs-hasta"
            v-model="filtros.hasta"
            label="Hasta"
            :disabled="cargando || eliminando"
          />
        </div>

        <div class="col-md-2 d-flex flex-wrap gap-2">
          <button
            class="btn btn-primary flex-grow-1"
            type="button"
            :disabled="cargando || eliminando"
            @click="aplicarFiltros"
          >
            Aplicar
          </button>
          <button
            class="btn btn-outline-secondary flex-grow-1"
            type="button"
            :disabled="cargando || eliminando"
            @click="limpiarFiltros"
          >
            Limpiar
          </button>
        </div>
      </div>

      <small class="text-muted d-block mt-2">
        Los filtros de fecha se aplican sobre la fecha de inicio del job. El
        borrado solo está disponible para ADMIN y jobs terminados.
      </small>

      <div v-if="errorFiltros" class="alert alert-danger mt-2 mb-0" role="alert">
        {{ errorFiltros }}
      </div>
    </div>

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

    <div class="dv-jobs-table-wrapper">
      <div
        v-if="cargando"
        class="dv-servicios-loading"
        role="status"
        aria-live="polite"
      >
        <span class="spinner-border text-primary" aria-hidden="true"></span>
        <span class="visually-hidden">Cargando registros de jobs</span>
      </div>

      <div class="table-responsive theme-scrollbar">
        <table class="table table-hover align-middle mb-0 dv-jobs-table">
          <thead>
            <tr>
              <th
                v-if="props.puedeEliminar"
                class="dv-jobs-check custom-checkbox"
              >
                <div class="form-check checkbox checkbox-primary mb-0">
                  <input
                    id="dv-jobs-todos"
                    class="form-check-input primary"
                    type="checkbox"
                    :checked="todosSeleccionados"
                    :indeterminate="seleccionParcial"
                    :disabled="
                      cargando ||
                      eliminando ||
                      seleccionables.length === 0
                    "
                    @change="toggleTodos"
                  />
                  <label class="form-check-label" for="dv-jobs-todos">
                    <span class="visually-hidden">
                      Seleccionar todos los jobs de la página
                    </span>
                  </label>
                </div>
              </th>
              <th>ID</th>
              <th>Inicio</th>
              <th>Fin</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Usuario</th>
              <th class="text-center">Código</th>
              <th>Error</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="fila in items"
              :key="idFila(fila)"
              :class="{
                'is-selected': estaSeleccionado(fila),
                'is-selectable':
                  props.puedeEliminar && !tareaActiva(fila),
              }"
              @dblclick="seleccionarFila($event, fila)"
            >
              <td
                v-if="props.puedeEliminar"
                class="dv-jobs-check custom-checkbox"
              >
                <div class="form-check checkbox checkbox-primary mb-0">
                  <input
                    :id="`dv-jobs-check-${idFila(fila)}`"
                    class="form-check-input primary"
                    type="checkbox"
                    :checked="estaSeleccionado(fila)"
                    :disabled="
                      cargando || eliminando || tareaActiva(fila)
                    "
                    :aria-label="`Seleccionar job ${fila.id}`"
                    @change="toggleFila(fila)"
                  />
                  <label
                    class="form-check-label"
                    :for="`dv-jobs-check-${idFila(fila)}`"
                  >
                    <span class="visually-hidden">
                      Seleccionar job {{ fila.id }}
                    </span>
                  </label>
                </div>
              </td>

              <td class="f-w-600 text-nowrap">#{{ fila.id }}</td>
              <td class="text-nowrap">
                {{ formatearFechaHoraJob(fila.inicio) }}
              </td>
              <td class="text-nowrap">
                {{ formatearFechaHoraJob(fila.fin) }}
              </td>
              <td>{{ fila.tipo || '─' }}</td>
              <td>
                <span class="dv-status" :class="claseEstadoJob(fila.estado)">
                  {{ etiquetaEstadoJob(fila.estado) }}
                </span>
              </td>
              <td :title="fila.id_us_interno || ''">
                {{ usuarioFila(fila) }}
              </td>
              <td class="text-center">{{ codigoFila(fila) }}</td>
              <td>
                <ClickTooltip
                  v-if="errorFila(fila)"
                  :content="errorFila(fila)"
                >
                  <span class="dv-cell-truncate">
                    {{ truncarTexto(errorFila(fila), 30) }}
                  </span>
                </ClickTooltip>
                <span v-else>─</span>
              </td>
              <td class="text-center text-nowrap">
                <button
                  class="btn btn-sm btn-outline-primary me-2"
                  type="button"
                  :title="`Ver salida del job #${fila.id} (${Number(fila.longitud_salida) || 0} caracteres)`"
                  :aria-label="`Ver salida del job ${fila.id}`"
                  @click="abrirSalida(fila)"
                >
                  <i class="fa-solid fa-file-lines me-1" aria-hidden="true"></i>
                  Ver salida
                </button>

                <button
                  v-if="props.puedeEliminar"
                  class="btn btn-sm btn-outline-danger"
                  type="button"
                  :title="
                    tareaActiva(fila)
                      ? 'No se puede eliminar un job activo'
                      : 'Eliminar registro'
                  "
                  :aria-label="`Eliminar job ${fila.id}`"
                  :disabled="cargando || eliminando || tareaActiva(fila)"
                  @click="eliminarRegistro(fila)"
                >
                  <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
                </button>
              </td>
            </tr>

            <tr v-if="!cargando && items.length === 0">
              <td
                :colspan="props.puedeEliminar ? 10 : 9"
                class="text-center py-5"
              >
                <p class="mb-1 f-w-600">No hay registros de jobs.</p>
                <p class="mb-0 text-muted">
                  Prueba a cambiar los filtros o recargar la lista.
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="dv-jobs-pagination">
      <span class="text-muted">{{ rangoTexto }}</span>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <button
          class="btn btn-sm btn-outline-secondary"
          type="button"
          :disabled="pagina <= 1 || cargando || eliminando"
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
          :disabled="pagina >= paginas || cargando || eliminando"
          @click="irPagina(pagina + 1)"
        >
          Siguiente ›
        </button>
      </div>
    </div>

    <template #footer>
      <button class="btn btn-primary" type="button" @click="cerrarModal">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>

  <WorkerJobSalidaModal
    v-if="jobSalida"
    :job="jobSalida"
    @close="jobSalida = null"
  />
</template>
