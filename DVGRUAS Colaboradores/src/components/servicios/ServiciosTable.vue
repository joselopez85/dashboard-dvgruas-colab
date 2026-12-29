<script setup>
import { computed, ref } from "vue";
import ClickTooltip from "@/components/ui/ClickTooltip.vue";
import { useAuth } from "@/stores/auth";
import { config } from "../../../config";
import {
  TAMANOS_PAGINA,
  claveServicio,
  colorInicialesCliente,
  esCopiaCoordinador,
  esServicioPlus,
  formatoImporte,
  formatearFechaApi,
  iconoCliente,
  importeValidado,
  inicialesCliente,
  kmsOperarioInfo,
  nombreUsuario,
  ocultaColumnaTarifa,
  reglasVistaTarifa,
  servicioFacturado,
  truncarTexto,
} from "@/config/servicios";

const props = defineProps({
  filas: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  pagina: { type: Number, default: 1 },
  limite: { type: Number, default: 50 },
  total: { type: Number, default: 0 },
  seleccion: { type: Array, default: () => [] },
  permisos: { type: Object, required: true },
  etiquetas: { type: Object, required: true },
  puedeEditar: { type: Boolean, default: false },
  puedeDuplicar: { type: Boolean, default: false },
  puedeDuplicarPlus: { type: Boolean, default: false },
  puedeRecuperar: { type: Boolean, default: false },
  requiereValidacionImporte: { type: Boolean, default: false },
  destacados: { type: Array, default: () => [] },
  tarifasUsuarios: { type: Object, default: () => ({}) },
});

const emit = defineEmits([
  "update:seleccion",
  "update:pagina",
  "update:limite",
  "paginacion-click",
  "editar",
  "duplicar",
  "recuperar",
  "detalle",
  "valores-reales",
]);

// Si un archivo configurado falta o falla, se usa el círculo de iniciales.
const iconosClienteFallidos = ref(new Set());
const tablaScroll = ref(null);
const { user } = useAuth();

function iconoClienteFila(fila) {
  const src = iconoCliente(fila?.cliente);
  return src && !iconosClienteFallidos.value.has(src) ? src : '';
}

function marcarIconoClienteFallido(src) {
  if (!src || iconosClienteFallidos.value.has(src)) return;

  const fallidos = new Set(iconosClienteFallidos.value);
  fallidos.add(src);
  iconosClienteFallidos.value = fallidos;
}

function estiloInicialesCliente(fila) {
  return colorInicialesCliente(fila?.cliente);
}

const tarifaUsuario = computed(() =>
  String(user.value?.tarifa ?? "").toUpperCase().trim(),
);

/** `true` si la tarifa del usuario autenticado oculta esa columna. */
function ocultaColumnaTabla(clave) {
  const tarifas = (
    config.servicios?.vistas?.tablaServicios?.[clave]
      ?.ocultarEnTarifasUsuarios ?? []
  ).map((tarifa) => String(tarifa ?? "").toUpperCase().trim());

  return tarifas.includes(tarifaUsuario.value);
}

const mostrarColumnaCantidad = computed(
  () => !ocultaColumnaTabla("Cantidad"),
);
const mostrarColumnaValorFijo = computed(
  () => !ocultaColumnaTabla("ValorFijo"),
);
const mostrarColumnaKmsValor = computed(
  () => !ocultaColumnaTabla("KmsValor"),
);

/** Columna especial VR. REAL: rol permitido y permiso de valor real. */
const mostrarColumnaValorReal = computed(() => {
  if (props.permisos.verValorReal !== true) return false;

  const normalizar = (valor) => String(valor ?? "").toUpperCase().trim();
  const roles = (
    config.servicios?.vistas?.tablaServicios?.columnasEspeciales
      ?.mostrarColumnaValorRealRolesUsuarios ?? []
  ).map(normalizar);

  return roles.includes(normalizar(user.value?.role));
});

const columnasOcultas = computed(
  () =>
    [
      mostrarColumnaCantidad,
      mostrarColumnaValorFijo,
      mostrarColumnaKmsValor,
    ].filter((visible) => !visible.value).length,
);

const totalColumnas = computed(
  () =>
    13 -
    columnasOcultas.value +
    (props.permisos.verImporte ? 1 : 0) +
    (mostrarColumnaValorReal.value ? 1 : 0),
);

const valorRealFila = (fila) => {
  return (
    (Number(fila?.valor_real) || 0) + (Number(fila?.valor_kms) || 0)
  );
};

const reglasValoresRealesTabla = computed(
  () => config.servicios?.importes?.btnCambiarValoresRealesEnTabla ?? {},
);

/** `true` si la fila puede abrir el modal de cambiar valores reales. */
function puedeCambiarValoresRealesTabla(fila) {
  if (!mostrarColumnaValorReal.value) return false;
  if (props.permisos.crud !== true) return false;

  const reglas = reglasValoresRealesTabla.value;

  if (reglas.ocultarSiEsPlus !== false && esServicioPlus(fila)) return false;
  if (
    reglas.ocultarSiImporteValidado !== false &&
    importeValidado(fila)
  ) {
    return false;
  }

  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const rol = normalizar(user.value?.role);
  const roles = (reglas.soloVisibleParaRolesUsuarios ?? []).map(normalizar);

  if (roles.length > 0 && !roles.includes(rol)) return false;

  const estados = (reglas.soloVisibleEnEstadosServicio ?? []).map(normalizar);
  const estado = normalizar(fila?.estado_servicio);

  return estados.length === 0 || estados.includes(estado);
}

const estadoRegreso = computed(
  () => config.servicios?.btnRecuperarServicios?.regresarEstado ?? "CONFR",
);

const paginas = computed(() =>
  Math.max(1, Math.ceil(props.total / Math.max(props.limite, 1))),
);

const ventanaPaginas = computed(() => {
  const total = paginas.value;
  const actual = props.pagina;
  const inicio = Math.max(1, Math.min(actual - 2, total - 4));
  const fin = Math.min(total, inicio + 4);
  const lista = [];

  for (let numero = inicio; numero <= fin; numero += 1) {
    lista.push(numero);
  }

  return lista;
});

const rangoTexto = computed(() => {
  if (props.total === 0) return "Sin resultados";

  const desde = (props.pagina - 1) * props.limite + 1;
  const hasta = Math.min(props.pagina * props.limite, props.total);
  return `${desde}–${hasta} de ${props.total}`;
});

const todosSeleccionados = computed(
  () =>
    props.filas.length > 0 &&
    props.filas.every((fila) => props.seleccion.includes(idDe(fila))),
);

const seleccionParcial = computed(
  () =>
    !todosSeleccionados.value &&
    props.filas.some((fila) => props.seleccion.includes(idDe(fila))),
);

function idDe(fila) {
  return claveServicio(fila);
}

/** Id único para asociar el checkbox del theme con su label. */
function idCheckbox(fila, indice) {
  const base = String(idDe(fila) || indice + 1).replace(
    /[^a-zA-Z0-9_-]/g,
    "",
  );

  return `dv-check-servicio-${base || indice + 1}`;
}

function toggleTodos(event) {
  const idsPagina = props.filas.map(idDe);

  if (event.target.checked) {
    emit("update:seleccion", [...new Set([...props.seleccion, ...idsPagina])]);
    return;
  }

  emit(
    "update:seleccion",
    props.seleccion.filter((id) => !idsPagina.includes(id)),
  );
}

function toggleFila(fila) {
  const id = idDe(fila);

  if (props.seleccion.includes(id)) {
    emit(
      "update:seleccion",
      props.seleccion.filter((actual) => actual !== id),
    );
    return;
  }

  emit("update:seleccion", [...props.seleccion, id]);
}

/** Clic en la fila: no debe dispararse desde checkbox, enlaces o botones. */
function alClicarFila(event, fila) {
  if (event.target.closest("input, button, a, select, textarea, label")) return;
  toggleFila(fila);
}

/** `true` si la fila debe mostrar el guiño de modificación. */
function esDestacada(fila) {
  if (!props.destacados.length) return false;

  const clave = idDe(fila);
  const idBase = String(fila?.id_servicio ?? fila?.id ?? "");

  return props.destacados.some(
    (destacado) => String(destacado) === clave || String(destacado) === idBase,
  );
}

/** `true` si el estado está en la lista indicada. */
function estadoEnLista(fila, lista = []) {
  const actual = String(fila?.estado_servicio ?? "").toUpperCase();
  return (
    Boolean(actual) &&
    lista.map((estado) => String(estado).toUpperCase()).includes(actual)
  );
}

function estadoPermiteEditar(fila) {
  return estadoEnLista(
    fila,
    config.servicios?.edicion?.estadosEditanServicios ?? [],
  );
}

function estadoPermiteRecuperar(fila) {
  return estadoEnLista(
    fila,
    config.servicios?.btnRecuperarServicios?.soloEstadosServicio ?? [],
  );
}

function irAPagina(numero) {
  emit("paginacion-click");

  if (tablaScroll.value) tablaScroll.value.scrollTop = 0;

  if (numero < 1 || numero > paginas.value || numero === props.pagina) return;
  emit("update:pagina", numero);
}

function cambiarLimite(event) {
  emit("update:limite", Number(event.target.value));
}

function etiqueta(mapa, codigo, fallback) {
  if (!codigo) return fallback;
  return mapa?.[codigo] || fallback;
}

/** Clase CSS del badge de estado (los validados siempre salen en morado). */
function claseBadgeEstado(fila) {
  if (importeValidado(fila)) return "dv-status dv-status--validado";

  const estado = String(fila?.estado_servicio ?? "")
    .toUpperCase()
    .trim();
  const clases = {
    SINCA: "sinca",
    CALCU: "calcu",
    CALCFIJO: "calcu",
    INFO: "info",
    CONFR: "confr",
    ANUL: "anul",
    ACEPT: "acept",
    FACTU: "factu",
    "N-A": "na",
  };

  return `dv-status dv-status--${clases[estado] ?? "otro"}`;
}

/** Texto del badge de estado. */
function textoBadgeEstado(fila) {
  if (importeValidado(fila)) return "Validado";
  if (servicioFacturado(fila) && fila?.en_factura === true) return "Pagado";

  return etiqueta(
    props.etiquetas.estados,
    fila.estado_servicio,
    "-Sin estado-",
  );
}

function usuarioNombre(fila) {
  return nombreUsuario(fila?.usuario_id, props.etiquetas.usuarios);
}

function kmsDe(fila) {
  return kmsOperarioInfo(fila)?.kms_operario ?? 0;
}

function valorKmsDe(fila) {
  return kmsOperarioInfo(fila)?.valor_kms_operario ?? 0;
}

/** `true` si la tarifa del usuario del servicio oculta esa columna. */
function columnaOculta(fila, columna) {
  return ocultaColumnaTarifa(
    reglasVistaTarifa(fila?.usuario_id, props.tarifasUsuarios),
    columna,
  );
}

function importePendiente(fila) {
  return props.requiereValidacionImporte && !importeValidado(fila);
}

function fechaCorta(valor) {
  return formatearFechaApi(valor).split(" ")[0];
}

function importeColumna(fila) {
  const columna = props.permisos.valorCol || "valor_servicio";
  const valor = fila?.[columna];

  if (valor === undefined || valor === null || valor === "") return "—";
  return formatoImporte(valor);
}
</script>

<template>
  <div class="dv-servicios-table-wrapper">
    <div
      v-if="loading"
      class="dv-servicios-loading"
      role="status"
      aria-live="polite"
    >
      <span class="spinner-border text-primary" aria-hidden="true"></span>
      <span class="visually-hidden">Cargando servicios</span>
    </div>

    <div ref="tablaScroll" class="table-responsive theme-scrollbar">
      <table class="table table-hover align-middle dv-servicios-table">
        <thead>
          <tr>
            <th class="dv-servicios-check custom-checkbox">
              <div class="form-check checkbox checkbox-primary mb-0">
                <input
                  id="dv-check-todos-servicios"
                  class="form-check-input primary"
                  type="checkbox"
                  :checked="todosSeleccionados"
                  :indeterminate="seleccionParcial"
                  :disabled="filas.length === 0 || loading"
                  @change="toggleTodos"
                />
                <label
                  class="form-check-label"
                  for="dv-check-todos-servicios"
                >
                  <span class="visually-hidden">
                    Seleccionar todos los servicios de la página
                  </span>
                </label>
              </div>
            </th>
            <th>Expediente</th>
            <th>Cliente</th>
            <th>Matrícula</th>
            <th>Usuario</th>
            <th>Resultado</th>
            <th>Estado</th>
            <th>Fecha fin</th>
            <th v-if="mostrarColumnaCantidad" class="text-end">Cantidad</th>
            <th
              v-if="mostrarColumnaValorReal"
              class="text-end dv-columna-especial dv-columna-valor-real"
            >
              VR. REAL
              <span
                class="dv-badge-sin-iva"
                title="El IVA se descuenta en el backend"
                >Sin IVA</span
              >
            </th>
            <th v-if="mostrarColumnaValorFijo" class="text-end">Valor fijo</th>
            <th v-if="mostrarColumnaKmsValor" class="text-end">Kms / valor</th>
            <th
              v-if="permisos.verImporte"
              class="text-end dv-columna-importe"
            >
              Importe
            </th>
            <th>Tarifa</th>
            <th class="text-center">Opciones</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(fila, indice) in filas"
            :key="idDe(fila)"
            :class="{
              'is-selected': seleccion.includes(idDe(fila)),
              'is-flash': esDestacada(fila),
            }"
            tabindex="0"
            @click="alClicarFila($event, fila)"
            @keydown.enter.self.prevent="toggleFila(fila)"
            @keydown.space.self.prevent="toggleFila(fila)"
          >
            <td class="dv-servicios-check custom-checkbox">
              <div class="form-check checkbox checkbox-primary mb-0">
                <input
                  :id="idCheckbox(fila, indice)"
                  class="form-check-input primary"
                  type="checkbox"
                  :checked="seleccion.includes(idDe(fila))"
                  @click.stop
                  @change="toggleFila(fila)"
                />
                <label
                  class="form-check-label"
                  :for="idCheckbox(fila, indice)"
                >
                  <span class="visually-hidden">
                    Seleccionar {{ fila.expediente }}
                  </span>
                </label>
              </div>
            </td>

            <td>
              <ClickTooltip :content="fila.expediente || ''">
                <span class="f-w-600 dv-cell-truncate">
                  {{ truncarTexto(fila.expediente || "—", 15) }}
                </span>
              </ClickTooltip>
              <span v-if="esCopiaCoordinador(fila)" class="dv-badge-copia">
                COPIA
              </span>
              <span v-if="esServicioPlus(fila)" class="dv-badge-plus">
                PLUS
              </span>
            </td>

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
                  :style="estiloInicialesCliente(fila)"
                  aria-hidden="true"
                >
                  {{ inicialesCliente(fila.cliente) }}
                </div>
                <ClickTooltip :content="fila.cliente || ''">
                  <span class="f-w-600 dv-cell-truncate">
                    {{ truncarTexto(fila.cliente || "—", 15) }}
                  </span>
                </ClickTooltip>
              </div>
            </td>

            <td>{{ fila.matricula || "—" }}</td>

            <td>
              <ClickTooltip :content="usuarioNombre(fila)">
                <span class="f-w-600">{{ fila.usuario_id || "—" }}</span>
              </ClickTooltip>
            </td>

            <td>
              {{ etiqueta(etiquetas.resultados, fila.tipo_servicio, "-UND-") }}
            </td>

            <td>
              <span :class="claseBadgeEstado(fila)">
                {{ textoBadgeEstado(fila) }}
              </span>
            </td>

            <td :title="formatearFechaApi(fila.fecha_finalizado)">
              {{ fechaCorta(fila.fecha_finalizado) }}
            </td>

            <td v-if="mostrarColumnaCantidad" class="text-end">
              {{ columnaOculta(fila, "CANTIDAD") ? "─" : (fila.cantidad ?? "—") }}
            </td>

            <td
              v-if="mostrarColumnaValorReal"
              class="text-end dv-columna-valor-real"
            >
              <div class="d-inline-flex align-items-center justify-content-end gap-1">
                <span>{{
                  esServicioPlus(fila) ? "─" : formatoImporte(valorRealFila(fila))
                }}</span>
                <button
                  v-if="puedeCambiarValoresRealesTabla(fila)"
                  class="btn btn-sm btn-link p-0 dv-btn-valores-reales"
                  type="button"
                  title="Cambiar valores reales"
                  aria-label="Cambiar valores reales"
                  @click.stop="emit('valores-reales', fila)"
                >
                  <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                </button>
              </div>
            </td>

            <td v-if="mostrarColumnaValorFijo" class="text-end">
              <span v-if="columnaOculta(fila, 'VALOR FIJO')">─</span>
              <ClickTooltip
                v-else-if="importePendiente(fila)"
                content="Importe sin validar"
              >
                <i class="fa-solid fa-circle-question dv-importe-pendiente"></i>
              </ClickTooltip>
              <span v-else>{{ formatoImporte(fila.valor_fijo ?? 0) }}</span>
            </td>

            <td v-if="mostrarColumnaKmsValor" class="text-end">
              <div v-if="columnaOculta(fila, 'KMS/VALOR')" class="f-w-600">
                ─
              </div>
              <template v-else>
                <div class="f-w-600">
                  <ClickTooltip
                    v-if="importePendiente(fila)"
                    content="Importe sin validar"
                  >
                    <i
                      class="fa-solid fa-circle-question dv-importe-pendiente"
                    ></i>
                  </ClickTooltip>
                  <span v-else>{{ formatoImporte(valorKmsDe(fila)) }}</span>
                </div>
                <small class="text-muted">{{ kmsDe(fila) }} kms</small>
              </template>
            </td>

            <td
              v-if="permisos.verImporte"
              class="text-end f-w-600 dv-columna-importe"
            >
              <ClickTooltip
                v-if="importePendiente(fila)"
                content="Importe sin validar"
              >
                <i class="fa-solid fa-circle-question dv-importe-pendiente"></i>
              </ClickTooltip>
              <span v-else>{{ importeColumna(fila) }}</span>
            </td>

            <td :title="etiqueta(etiquetas.tarifas, fila.dnf, '')">
              {{ fila.dnf || "—" }}
            </td>

            <td class="text-center text-nowrap">
              <button
                v-if="puedeRecuperar && estadoPermiteRecuperar(fila)"
                class="btn btn-sm btn-outline-warning me-2"
                type="button"
                :title="`Volver el servicio a ${estadoRegreso}`"
                :aria-label="`Recuperar ${fila.expediente || 'servicio'}`"
                @click.stop="emit('recuperar', fila)"
              >
                <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
              </button>

              <button
                v-else-if="puedeEditar && estadoPermiteEditar(fila)"
                class="btn btn-sm btn-outline-primary me-2"
                type="button"
                title="Editar servicio"
                :aria-label="`Editar ${fila.expediente || 'servicio'}`"
                @click.stop="emit('editar', fila)"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>

              <button
                v-if="esServicioPlus(fila) ? puedeDuplicarPlus : puedeDuplicar"
                class="btn btn-sm btn-outline-primary me-2"
                type="button"
                title="Duplicar servicio"
                :aria-label="`Duplicar ${fila.expediente || 'servicio'}`"
                @click.stop="emit('duplicar', fila)"
              >
                <i class="fa-solid fa-copy" aria-hidden="true"></i>
              </button>

              <button
                class="btn btn-sm btn-outline-primary"
                type="button"
                title="Ver detalles del servicio"
                :aria-label="`Ver detalles de ${fila.expediente || 'servicio'}`"
                @click.stop="emit('detalle', fila)"
              >
                <i class="fa-solid fa-eye" aria-hidden="true"></i>
              </button>
            </td>
          </tr>

          <tr v-if="!loading && filas.length === 0">
            <td :colspan="totalColumnas" class="text-center py-5">
              <p class="mb-1 f-w-600">No hay servicios con estos filtros.</p>
              <p class="mb-0 text-muted">
                Prueba a limpiar los filtros o recargar la lista.
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="dv-servicios-pagination">
      <span class="text-muted">{{ rangoTexto }}</span>

      <nav aria-label="Paginación de servicios">
        <ul class="pagination pagination-primary mb-0">
          <li class="page-item" :class="{ disabled: pagina <= 1 }">
            <button
              class="page-link"
              type="button"
              :disabled="pagina <= 1"
              aria-label="Página anterior"
              @click="irAPagina(pagina - 1)"
            >
              ‹
            </button>
          </li>

          <li
            v-for="numero in ventanaPaginas"
            :key="numero"
            class="page-item"
            :class="{ active: numero === pagina }"
          >
            <button class="page-link" type="button" @click="irAPagina(numero)">
              {{ numero }}
            </button>
          </li>

          <li class="page-item" :class="{ disabled: pagina >= paginas }">
            <button
              class="page-link"
              type="button"
              :disabled="pagina >= paginas"
              aria-label="Página siguiente"
              @click="irAPagina(pagina + 1)"
            >
              ›
            </button>
          </li>
        </ul>
      </nav>

      <div class="d-flex align-items-center gap-2">
        <label class="text-muted mb-0" for="dv-servicios-limite"
          >Por página</label
        >
        <select
          id="dv-servicios-limite"
          class="form-select form-select-sm dv-servicios-limite"
          :value="limite"
          @change="cambiarLimite"
        >
          <option
            v-for="tamano in TAMANOS_PAGINA"
            :key="tamano"
            :value="tamano"
          >
            {{ tamano }}
          </option>
        </select>
      </div>
    </div>
  </div>
</template>
