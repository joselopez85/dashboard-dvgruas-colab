<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue';
import { useRoute } from 'vue-router';
import PageTitle from '@/components/ui/PageTitle.vue';
import ServicioAccionesModal from '@/components/servicios/ServicioAccionesModal.vue';
import ServicioDetalleModal from '@/components/servicios/ServicioDetalleModal.vue';
import ServicioFormModal from '@/components/servicios/ServicioFormModal.vue';
import ServicioPlusModal from '@/components/servicios/ServicioPlusModal.vue';
import ServicioUsuarioModal from '@/components/servicios/ServicioUsuarioModal.vue';
import ServicioValoresRealesTablaModal from '@/components/servicios/ServicioValoresRealesTablaModal.vue';
import ServiciosAceptacionResultadoModal from '@/components/servicios/ServiciosAceptacionResultadoModal.vue';
import ServiciosExportModal from '@/components/servicios/ServiciosExportModal.vue';
import ServiciosFacturarModal from '@/components/servicios/ServiciosFacturarModal.vue';
import ServiciosFacturacionResultadoModal from '@/components/servicios/ServiciosFacturacionResultadoModal.vue';
import ServiciosFiltersModal from '@/components/servicios/ServiciosFiltersModal.vue';
import ServiciosResumenModal from '@/components/servicios/ServiciosResumenModal.vue';
import ServiciosResumenResultadoModal from '@/components/servicios/ServiciosResumenResultadoModal.vue';
import ServiciosTable from '@/components/servicios/ServiciosTable.vue';
import ServiciosToolbar from '@/components/servicios/ServiciosToolbar.vue';
import ServiciosValidacionResultadoModal from '@/components/servicios/ServiciosValidacionResultadoModal.vue';
import {
  alert as swalAlert,
  confirm,
  toastError,
  toastInfo,
  toastSuccess,
  toastWarning,
} from '@/composables/useSwal';
import {
  TARIFAS_FALLBACK,
  VEHICULOS_FALLBACK,
  claveServicio,
  crearFiltrosVacios,
  esCopiaCoordinador,
  esServicioPlus,
  filtrosAParametros,
  formatoImporte,
  hayFiltros,
  importeValidado,
  mapaColoresEstados,
  mapaEstados,
  mapaNombresUsuarios,
  mapaObjeto,
  mapaResultados,
  mapaRolesUsuarios,
  mapaTarifasUsuarios,
  normalizarClientes,
  permisosServicios,
  puedeCrearServicioPlus,
  rangosFiltrosServicios,
} from '@/config/servicios';
import { catalogosService, serviciosService } from '@/services/api';
import {
  LIMITE_API_EXPORTACION,
  TAMANO_BLOQUE_EXPORTACION,
  columnasExportacion,
  construirFilasExportacion,
  descargarTexto,
  descargarXlsx,
  generarCsv,
  nombreArchivoExportacion,
} from '@/services/serviciosExport';
import { esResumenValido } from '@/services/serviciosResumen';
import { useAuth } from '@/stores/auth';
import { usePanelConfig } from '@/stores/panelConfig';
import { config } from '../../config';

const route = useRoute();
const { user } = useAuth();
const { rolesValidacion } = usePanelConfig();

const permisos = computed(() =>
  permisosServicios(user.value?.permissions, user.value?.options),
);

/** El alta PLUS es solo para los roles indicados (hoy ADMIN). */
const puedeCrearPlus = computed(() =>
  puedeCrearServicioPlus(user.value?.role, permisos.value),
);

/** Acciones lanza jobs reales: requiere menú Workers (o ADMIN). */
const tieneMenuWorkers = computed(() => {
  const rol = String(user.value?.role ?? '').toUpperCase();

  if (rol === 'ADMIN') return true;

  const menu = user.value?.permissions?.menu_access;

  return Array.isArray(menu) && menu.includes('workers');
});

/** Aceptación masiva del mes: solo los roles de config.servicios.aceptacionMasiva. */
const puedeAceptarMes = computed(() => {
  const roles = (config.servicios?.aceptacionMasiva?.roles ?? []).map((rol) =>
    String(rol).toUpperCase(),
  );
  const rolActual = String(user.value?.role ?? '').toUpperCase();

  return roles.includes(rolActual);
});

/** Validación masiva de importes: solo roles configurados (como el detalle). */
const puedeValidarImportes = computed(() => {
  const roles = (
    config.servicios?.importes?.rolesPuedenValidarImportes ?? []
  ).map((rol) => String(rol).toUpperCase().trim());

  return roles.includes(
    String(user.value?.role ?? '').toUpperCase().trim(),
  );
});

/** El filtro de importe solo se muestra si la columna Importe es visible. */
const mostrarFiltroImporte = computed(() => permisos.value.verImporte);

/** El filtro de valor real sigue las mismas reglas que la columna VR. REAL. */
const mostrarFiltroValorReal = computed(() => {
  if (permisos.value.verValorReal !== true) return false;

  const normalizar = (valor) => String(valor ?? '').toUpperCase().trim();
  const roles = (
    config.servicios?.vistas?.tablaServicios?.columnasEspeciales
      ?.mostrarColumnaValorRealRolesUsuarios ?? []
  ).map(normalizar);

  return roles.includes(normalizar(user.value?.role));
});

const rangosFiltros = computed(() => rangosFiltrosServicios());

const requiereValidacionImporte = computed(() =>
  (rolesValidacion.value ?? [])
    .map((rol) => String(rol).toUpperCase())
    .includes(String(user.value?.role ?? '').toUpperCase()),
);

const busqueda = ref(String(route.query.q ?? '').trim());
const pagina = ref(1);
const limite = ref(50);
const total = ref(0);
const filas = ref([]);
const cargando = ref(false);
const errorCarga = ref('');
const seleccion = ref([]);
const mostrarCopias = ref(true);
const mostrarPlus = ref(true);

const filasVisibles = computed(() =>
  mostrarCopias.value
    ? filas.value
    : filas.value.filter((fila) => !esCopiaCoordinador(fila)),
);

const filtrosActivos = reactive(crearFiltrosVacios());
const filtrosAbiertos = ref(false);
const hayFiltrosAplicados = computed(() => hayFiltros(filtrosActivos));

// Catálogos
const clientes = ref([]);
const estados = ref([]);
const resultados = ref([]);
const defAdmitidas = ref({});
const tiposVehiculos = ref([]);

const usuarios = ref([]);
const usuariosCargando = ref(false);
const usuariosError = ref('');

// Lista independiente del selector de usuario. La búsqueda del modal no debe
// contaminar el catálogo completo que usan los filtros y los formularios.
const usuariosBusqueda = ref([]);
const usuariosBusquedaCargando = ref(false);
const usuariosBusquedaError = ref('');
const rolesUsuarios = ref({});
const tarifasUsuarios = ref({});

// Modales
const formAbierto = ref(false);
const modoFormulario = ref('crear');
const servicioEditando = ref(null);
const guardando = ref(false);
const usuarioNombre = ref('');
const usuarioModalAbierto = ref(false);
const accionesAbierto = ref(false);
const detalleAbierto = ref(false);
const detalleServicio = ref(null);
const formRef = ref(null);
const filasDestacadas = ref([]);

// Toolbar flotante al perder de vista la original.
const toolbarSentinel = ref(null);
const toolbarFlotante = ref(false);
const toolbarOculta = ref(false);
let rafToolbar = null;

// Catálogo de tarifas por usuario y resultado (solo ADMIN). Lo usa el modal
// PLUS para autocompletar el importe al cruzar usuario + resultado.
const tarifasDv = ref([]);
const tarifasDvCargando = ref(false);
const tarifasDvError = ref('');

// Modal PLUS y selector de usuario compartido con el formulario normal.
const plusAbierto = ref(false);
const modoPlus = ref('crear');
const servicioPlusEditando = ref(null);
const plusFormRef = ref(null);
const usuarioPlusNombre = ref('');
const usuarioDestino = ref('form');

// Exportación del listado filtrado (CSV/XLSX por bloques de 1.000).
const exportAbierto = ref(false);
const exportando = ref(false);
const exportError = ref('');
const exportProgreso = reactive({ cargados: 0, total: 0 });

// Modal Resúmenes (rango de fecha_finalizado + usuario).
const resumenConfig = computed(() => config.servicios?.resumenes ?? {});
const resumenAbierto = ref(false);
const resumenCargando = ref(false);
const resumenError = ref('');
const resumenResultado = ref(null);
const resumenResultadoAbierto = ref(false);
const resumenSolicitud = reactive({ desde: '', hasta: '', usuario: '' });

// Modal Facturar/Pagar (rango de fecha_finalizado o selección de servicios).
const facturacionConfig = computed(() => config.servicios?.facturacion ?? {});
const puedeFacturar = computed(() => {
  const roles = (facturacionConfig.value.rolesPuedenFacturar ?? []).map((rol) =>
    String(rol).toUpperCase().trim(),
  );

  return roles.includes(
    String(user.value?.role ?? '').toUpperCase().trim(),
  );
});
const facturarAbierto = ref(false);
const facturarModo = ref('rango');
const facturacionIds = ref([]);
const facturando = ref(false);
const facturarError = ref('');
const facturacionResultado = ref(null);
const facturacionResultadoAbierto = ref(false);
const facturacionSolicitud = reactive({
  modo: 'rango',
  seleccionados: 0,
  desde: '',
  hasta: '',
  usuario: '',
  metodo: '',
});

// Aceptación forzada de servicios seleccionados (reglas de aceptar-mes).
const aceptacionResultado = ref(null);
const aceptacionResultadoAbierto = ref(false);

const valoresRealesTablaAbierto = ref(false);
const servicioValoresRealesTabla = ref(null);
const guardandoValoresRealesTabla = ref(false);
const reglasValoresRealesTabla = computed(
  () => config.servicios?.importes?.btnCambiarValoresRealesEnTabla ?? {},
);
const estadoDestinoValoresRealesTabla = computed(() => {
  const estado = String(
    reglasValoresRealesTabla.value.estadoActualizar ?? "CALCU",
  ).trim();

  return estado || "CALCU";
});

// Validación de importes de servicios seleccionados (reglas del detalle).
const validacionResultado = ref(null);
const validacionResultadoAbierto = ref(false);

let peticionActual = 0;
let controlador = null;
let temporizadorBusqueda = null;
let temporizadorGuiño = null;
let idsAccionesPendientes = [];
let idsGuiñoDetalle = [];

const etiquetas = computed(() => ({
  resultados: mapaResultados(resultados.value),
  vehiculos: mapaObjeto(defAdmitidas.value?.vehiculos, VEHICULOS_FALLBACK),
  tarifas: mapaObjeto(defAdmitidas.value?.tarifas, TARIFAS_FALLBACK),
  estados: mapaEstados(estados.value),
  coloresEstados: mapaColoresEstados(estados.value),
  usuarios: mapaNombresUsuarios(usuarios.value),
}));

const filasSeleccionadas = computed(() =>
  filasVisibles.value.filter((fila) =>
    seleccion.value.includes(claveServicio(fila)),
  ),
);

/** Evita procesar dos veces el mismo id_servicio. */
const filasParaAcciones = computed(() => {
  const vistos = new Set();

  return filasSeleccionadas.value.filter((fila) => {
    // Los PLUS no se calculan ni se tarifican: nunca entran en Acciones.
    if (esServicioPlus(fila)) return false;

    const id = String(fila?.id_servicio ?? fila?.id ?? '');
    if (!id || vistos.has(id)) return false;
    vistos.add(id);
    return true;
  });
});

/** Oculta Acciones cuando toda la selección son servicios PLUS. */
const soloPlusSeleccionados = computed(
  () =>
    filasSeleccionadas.value.length > 0 &&
    filasSeleccionadas.value.every((fila) => esServicioPlus(fila)),
);

/** Usuario preseleccionado en el modal de selección según el formulario. */
const usuarioSeleccionadoModal = computed(() =>
  usuarioDestino.value === 'plus'
    ? servicioPlusEditando.value?.usuario_id ?? ''
    : servicioEditando.value?.usuario_id ?? '',
);

const puedeEditar = computed(() => permisos.value.crud);
const puedeDuplicar = computed(() => permisos.value.crud);
const puedeRecuperar = computed(() => permisos.value.crud);

const puedeAceptarServicios = computed(() =>
  filasSeleccionadas.value.some((fila) => filaAceptable(fila)),
);

function esEstadoNoAceptable(fila) {
  return ['ACEPT', 'ANUL', 'FACTU'].includes(
    String(fila?.estado_servicio ?? '').toUpperCase(),
  );
}

/** Valida si el importe debe estar validado para este usuario y servicio. */
function cumpleValidacionAceptar(fila) {
  const requiereImporteValidado =
    config.servicios?.btnAceptarServicioSoloVisible
      ?.importeServicioValidado === true;

  if (!requiereImporteValidado) return true;

  const rolesRestringidos = (
    rolesValidacion.value ?? []
  ).map((rol) => String(rol).toUpperCase());
  const rolViewer = String(user.value?.role ?? '').toUpperCase();

  if (!rolesRestringidos.includes(rolViewer)) return true;

  return importeValidado(fila);
}

/** Un servicio es elegible para el botón masivo si cumple todas las reglas. */
function filaAceptable(fila) {
  if (!permisos.value.puedeAceptarServicio) return false;

  if (esEstadoNoAceptable(fila)) return false;

  return cumpleValidacionAceptar(fila);
}

function motivoNoAceptable(fila) {
  if (!permisos.value.puedeAceptarServicio) return 'sin permiso para aceptar';

  if (esEstadoNoAceptable(fila)) {
    return `estado ${String(fila?.estado_servicio ?? '').toUpperCase()}`;
  }

  if (!cumpleValidacionAceptar(fila)) return 'importe sin validar';

  return 'no cumple las condiciones';
}

function estadoEnLista(fila, lista = []) {
  const actual = String(fila?.estado_servicio ?? '').toUpperCase();

  return (
    Boolean(actual) &&
    lista.map((estado) => String(estado).toUpperCase()).includes(actual)
  );
}

function estadoEditable(fila) {
  return estadoEnLista(
    fila,
    config.servicios?.edicion?.estadosEditanServicios ?? [],
  );
}

function estadoRecuperable(fila) {
  return estadoEnLista(
    fila,
    config.servicios?.btnRecuperarServicios?.soloEstadosServicio ?? [],
  );
}

function idDe(fila) {
  return claveServicio(fila);
}

async function cargar({ conservarSeleccion = false } = {}) {
  const numeroPeticion = ++peticionActual;

  controlador?.abort();
  controlador = new AbortController();

  cargando.value = true;
  errorCarga.value = '';

  try {
    const parametros = filtrosAParametros(
      filtrosActivos,
      pagina.value,
      limite.value,
    );
    const textoBusqueda = busqueda.value.trim();

    if (textoBusqueda) parametros.q = textoBusqueda;
    if (!mostrarPlus.value) parametros.incluir_plus = 'false';

    const datos = await serviciosService.listar(
      parametros,
      controlador.signal,
    );

    if (numeroPeticion !== peticionActual) return;

    filas.value = Array.isArray(datos?.items) ? datos.items : [];
    total.value = Number(datos?.total ?? 0);

    const paginas = Math.max(1, Math.ceil(total.value / limite.value));

    if (filas.value.length === 0 && pagina.value > paginas) {
      pagina.value = paginas;
      await cargar({ conservarSeleccion });
      return;
    }

    if (conservarSeleccion) {
      const disponibles = new Set(filas.value.map(claveServicio));
      seleccion.value = seleccion.value.filter((id) => disponibles.has(id));
    } else {
      seleccion.value = [];
    }
  } catch (error) {
    if (error?.name === 'AbortError') return;

    if (numeroPeticion !== peticionActual) return;

    errorCarga.value =
      error?.message || 'No se pudieron cargar los servicios.';
    filas.value = [];
    total.value = 0;
  } finally {
    if (numeroPeticion === peticionActual) cargando.value = false;
  }
}

async function cargarCatalogos() {
  const tareas = {
    clientes: catalogosService.clientes(),
    estados: catalogosService
      .servicioEstados()
      .catch(() => catalogosService.estados()),
    resultados: catalogosService.resultados(),
    defAdmitidas: catalogosService.defAdmitidas(),
    tiposVehiculos: catalogosService.tiposVehiculos(),
  };

  const nombres = Object.keys(tareas);
  const respuestas = await Promise.allSettled(Object.values(tareas));
  const fallos = [];

  respuestas.forEach((respuesta, indice) => {
    const nombre = nombres[indice];

    if (respuesta.status === 'rejected') {
      fallos.push(nombre);
      return;
    }

    const valor = respuesta.value;

    if (nombre === 'clientes') clientes.value = normalizarClientes(valor);
    if (nombre === 'estados') estados.value = Array.isArray(valor) ? valor : [];
    if (nombre === 'resultados')
      resultados.value = Array.isArray(valor) ? valor : [];
    if (nombre === 'defAdmitidas')
      defAdmitidas.value =
        valor && typeof valor === 'object' ? valor : {};
    if (nombre === 'tiposVehiculos')
      tiposVehiculos.value = Array.isArray(valor) ? valor : [];
  });

  if (fallos.length) {
    toastError(
      'Catálogos',
      `No se pudieron cargar: ${fallos.join(', ')}. Revisa tu conexión.`,
    );
  }
}

async function cargarUsuarios() {
  usuariosCargando.value = true;
  usuariosError.value = '';

  try {
    const datos = await catalogosService.usuarios();
    usuarios.value = Array.isArray(datos) ? datos : [];
    rolesUsuarios.value = {
      ...rolesUsuarios.value,
      ...mapaRolesUsuarios(usuarios.value),
    };
    tarifasUsuarios.value = {
      ...tarifasUsuarios.value,
      ...mapaTarifasUsuarios(usuarios.value),
    };
  } catch (error) {
    usuariosError.value =
      error?.message || 'No se pudo cargar el selector de usuarios.';
    usuarios.value = [];
  } finally {
    usuariosCargando.value = false;
  }
}

/**
 * Búsqueda del modal `ServicioUsuarioModal`. Escribe solo en su lista para no
 * dejar filtrado el catálogo completo de filtros y formularios.
 */
async function buscarUsuarios(query = '') {
  usuariosBusquedaCargando.value = true;
  usuariosBusquedaError.value = '';

  try {
    const datos = await catalogosService.usuarios(query);
    usuariosBusqueda.value = Array.isArray(datos) ? datos : [];
  } catch (error) {
    usuariosBusquedaError.value =
      error?.message || 'No se pudo cargar el selector de usuarios.';
    usuariosBusqueda.value = [];
  } finally {
    usuariosBusquedaCargando.value = false;
  }
}

function cambiarPagina(nuevaPagina) {
  pagina.value = nuevaPagina;
  cargar();
}

function subirAlInicioPagina() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

function cambiarLimite(nuevoLimite) {
  limite.value = nuevoLimite;
  pagina.value = 1;
  cargar();
}

function aplicarFiltros(nuevos) {
  Object.assign(filtrosActivos, nuevos);
  pagina.value = 1;
  cargar();
}

function cambiarMostrarCopias(valor) {
  mostrarCopias.value = Boolean(valor);

  if (!mostrarCopias.value) {
    const visibles = new Set(
      filas.value
        .filter((fila) => !esCopiaCoordinador(fila))
        .map(claveServicio),
    );
    seleccion.value = seleccion.value.filter((id) => visibles.has(id));
  }
}

function cambiarMostrarPlus(valor) {
  mostrarPlus.value = Boolean(valor);
  pagina.value = 1;
  cargar();
}

async function abrirFiltros() {
  filtrosAbiertos.value = true;

  // El modal siempre trabaja con el catálogo completo, no con la última
  // búsqueda hecha en `ServicioUsuarioModal`.
  await cargarUsuarios();
}

function abrirExportar() {
  exportError.value = '';
  exportProgreso.cargados = 0;
  exportProgreso.total = 0;
  exportAbierto.value = true;
}

/** `YYYY-MM-DD` de la API a `dd-mm-yyyy`. */
function fechaApiACorta(valor) {
  const [anio, mes, dia] = String(valor ?? '').split('-');

  return anio && mes && dia ? `${dia}-${mes}-${anio}` : '';
}

/** Nombre del usuario del resumen (o "Todos los usuarios"). */
const resumenUsuarioLabel = computed(() => {
  if (!resumenSolicitud.usuario) {
    return user.value?.role === 'ADMIN' ? 'Todos los usuarios' : '';
  }

  const encontrado = usuarios.value.find(
    (usuario) => String(usuario.id) === String(resumenSolicitud.usuario),
  );

  return encontrado?.nombre
    ? `${encontrado.nombre} · ${resumenSolicitud.usuario}`
    : String(resumenSolicitud.usuario);
});

async function abrirResumenes() {
  resumenError.value = '';
  resumenResultado.value = null;
  resumenResultadoAbierto.value = false;
  resumenAbierto.value = true;

  // El select de usuario necesita el catálogo completo.
  if (!usuarios.value.length) await cargarUsuarios();
}

/** Genera el resumen con la API y abre el modal de resultados. */
async function generarResumen({ desde, hasta, usuario }) {
  if (resumenCargando.value) return;

  resumenError.value = '';
  resumenCargando.value = true;
  resumenSolicitud.desde = desde;
  resumenSolicitud.hasta = hasta;
  resumenSolicitud.usuario = usuario || '';

  try {
    const datos = await serviciosService.resumen({ desde, hasta, usuario });

    if (!esResumenValido(datos)) {
      throw new Error('La API no devolvió un resumen válido.');
    }

    resumenResultado.value = datos;
    resumenAbierto.value = false;
    resumenResultadoAbierto.value = true;
  } catch (error) {
    resumenError.value =
      error?.status === 404
        ? 'La API todavía no tiene el endpoint de resúmenes. Actualiza el backend.'
        : error?.message || 'No se pudo generar el resumen.';
  } finally {
    resumenCargando.value = false;
  }
}

function cerrarResumenResultado() {
  resumenResultadoAbierto.value = false;
  resumenResultado.value = null;
}

/** Nombre del usuario de la facturación masiva. */
const facturacionUsuarioLabel = computed(() => {
  if (!facturacionSolicitud.usuario) return 'Todos los usuarios';

  const encontrado = usuarios.value.find(
    (usuario) => String(usuario.id) === String(facturacionSolicitud.usuario),
  );

  return encontrado?.nombre
    ? `${encontrado.nombre} · ${facturacionSolicitud.usuario}`
    : String(facturacionSolicitud.usuario);
});

async function abrirFacturar() {
  facturarModo.value = 'rango';
  facturacionIds.value = [];
  facturarError.value = '';
  facturacionResultado.value = null;
  facturacionResultadoAbierto.value = false;
  facturarAbierto.value = true;

  if (!usuarios.value.length) await cargarUsuarios();
}

/** Abre la facturación/pago solo para los servicios seleccionados. */
function abrirFacturarSeleccion() {
  const ids = [];

  for (const fila of filasSeleccionadas.value) {
    const id = String(fila?.id_servicio ?? fila?.id ?? '').trim();

    if (id && !ids.includes(id)) ids.push(id);
  }

  if (ids.length === 0) {
    toastWarning(
      'Facturar/Pagar servicio',
      'Selecciona al menos un servicio.',
    );
    return;
  }

  if (ids.length > 200) {
    toastWarning(
      'Facturar/Pagar servicio',
      'Puedes facturar/pagar como máximo 200 servicios a la vez.',
    );
    return;
  }

  facturarModo.value = 'seleccion';
  facturacionIds.value = ids;
  facturarError.value = '';
  facturacionResultado.value = null;
  facturacionResultadoAbierto.value = false;
  facturarAbierto.value = true;
}

/** Factura/paga servicios por rango o selección con la API y muestra el resumen. */
async function generarFacturacion(datos) {
  if (facturando.value) return;

  const { modo = facturarModo.value, ...payload } = datos;
  const esSeleccion = modo === 'seleccion';

  facturarError.value = '';
  facturando.value = true;
  facturacionSolicitud.modo = modo;
  facturacionSolicitud.metodo = payload.metodo || '';
  facturacionSolicitud.seleccionados = esSeleccion
    ? Array.isArray(payload.ids_servicio)
      ? payload.ids_servicio.length
      : 0
    : 0;

  if (esSeleccion) {
    facturacionSolicitud.desde = '';
    facturacionSolicitud.hasta = '';
    facturacionSolicitud.usuario = '';
  } else {
    facturacionSolicitud.desde = payload.desde;
    facturacionSolicitud.hasta = payload.hasta;
    facturacionSolicitud.usuario = payload.usuario || '';
  }

  try {
    const respuesta = await serviciosService.facturar(payload);
    const total =
      Number(respuesta?.total) ||
      (Array.isArray(respuesta?.afectados) ? respuesta.afectados.length : 0);

    facturacionResultado.value = {
      ...(respuesta && typeof respuesta === 'object' ? respuesta : {}),
      total,
      modo,
      metodo: payload.metodo || '',
      ids: Array.isArray(respuesta?.ids) ? respuesta.ids : [],
      ids_servicio: Array.isArray(respuesta?.ids_servicio)
        ? respuesta.ids_servicio
        : [],
      afectados: Array.isArray(respuesta?.afectados)
        ? respuesta.afectados
        : [],
      no_afectados: Array.isArray(respuesta?.no_afectados)
        ? respuesta.no_afectados
        : [],
      alertas: Array.isArray(respuesta?.alertas) ? respuesta.alertas : [],
      desde: esSeleccion ? null : respuesta?.desde || payload.desde,
      hasta: esSeleccion ? null : respuesta?.hasta || payload.hasta,
    };
    facturarAbierto.value = false;
    facturacionResultadoAbierto.value = true;

    await cargar();

    // Guiño a las filas afectadas visibles.
    const claves = [...facturacionResultado.value.ids_servicio];

    facturacionResultado.value.ids.forEach((id) => {
      const fila = filas.value.find((item) => String(item.id) === String(id));

      if (fila) claves.push(claveServicio(fila));
    });

    darGuiño(claves);
  } catch (error) {
    facturarError.value =
      error?.status === 404
        ? 'La API todavía no tiene el endpoint de facturación.'
        : error?.message || 'No se pudieron facturar los servicios.';
  } finally {
    facturando.value = false;
  }
}

/**
 * Exporta el bloque solicitado del listado filtrado. Cada bloque son 1.000
 * registros, descargados de 200 en 200 (límite de `GET /servicios`).
 */
async function exportarServicios({ formato, bloque }) {
  if (exportando.value) return;

  const totalRegistros = Number(total.value ?? 0);

  if (totalRegistros <= 0) return;

  const totalBloques = Math.max(
    1,
    Math.ceil(totalRegistros / TAMANO_BLOQUE_EXPORTACION),
  );
  const bloqueSeguro = Math.min(
    Math.max(1, Number(bloque) || 1),
    totalBloques,
  );
  const desde =
    (bloqueSeguro - 1) * TAMANO_BLOQUE_EXPORTACION;
  const objetivo = Math.min(
    TAMANO_BLOQUE_EXPORTACION,
    Math.max(0, totalRegistros - desde),
  );

  if (objetivo <= 0) return;

  const paginaInicial =
    Math.floor(desde / LIMITE_API_EXPORTACION) + 1;
  const paginas = Math.ceil(objetivo / LIMITE_API_EXPORTACION);
  const filasApi = [];

  exportando.value = true;
  exportError.value = '';
  exportProgreso.cargados = 0;
  exportProgreso.total = objetivo;

  try {
    for (let indice = 0; indice < paginas; indice += 1) {
      const parametros = filtrosAParametros(
        filtrosActivos,
        paginaInicial + indice,
        LIMITE_API_EXPORTACION,
      );
      const texto = busqueda.value.trim();
      if (texto) parametros.q = texto;
      if (!mostrarPlus.value) parametros.incluir_plus = 'false';

      const datos = await serviciosService.listar(parametros);
      const items = Array.isArray(datos?.items) ? datos.items : [];

      filasApi.push(...items);
      exportProgreso.cargados = filasApi.length;

      if (items.length === 0) break;
      if (filasApi.length >= objetivo) break;
    }

    const filas = mostrarCopias.value
      ? filasApi
      : filasApi.filter((fila) => !esCopiaCoordinador(fila));

    if (filas.length === 0) {
      toastWarning(
        'Sin datos para exportar',
        'El bloque seleccionado no contiene servicios con los filtros actuales.',
      );
      return;
    }

    const columnas = columnasExportacion(permisos.value);
    const filasExportacion = construirFilasExportacion(filas, {
      permisos: permisos.value,
      etiquetas: etiquetas.value,
      tarifasUsuarios: tarifasUsuarios.value,
      requiereValidacionImporte: requiereValidacionImporte.value,
    });
    const nombre = nombreArchivoExportacion(
      formato,
      bloqueSeguro,
      totalBloques,
    );

    if (formato === 'csv') {
      descargarTexto(
        generarCsv(columnas, filasExportacion),
        nombre,
        'text/csv;charset=utf-8',
      );
    } else {
      await descargarXlsx(columnas, filasExportacion, nombre);
    }

    toastSuccess(
      'Exportación completada',
      `${filasExportacion.length} servicio${
        filasExportacion.length === 1 ? '' : 's'
      } exportado${filasExportacion.length === 1 ? '' : 's'}${
        totalBloques > 1
          ? ` (bloque ${bloqueSeguro} de ${totalBloques})`
          : ''
      }.`,
    );
  } catch (error) {
    exportError.value =
      error?.body?.message ||
      error?.message ||
      'No se pudo generar el archivo de exportación.';
    toastError('Exportación fallida', exportError.value);
  } finally {
    exportando.value = false;
  }
}

function abrirNuevo() {
  modoFormulario.value = 'crear';
  servicioEditando.value = null;
  usuarioNombre.value = '';
  formAbierto.value = true;
  if (!usuarios.value.length) cargarUsuarios();
}

/**
 * Carga `tarifas_dv` para cruzar usuario + resultado en el modal PLUS.
 * El endpoint exige `crud_tarifas`; si falla, el modal permite guardar con
 * tarifa `PLUS` e importe manual.
 */
async function cargarTarifasDv() {
  if (!puedeCrearPlus.value || tarifasDvCargando.value) return;

  tarifasDvCargando.value = true;
  tarifasDvError.value = '';

  try {
    const datos = await catalogosService.tarifasDv();
    tarifasDv.value = Array.isArray(datos) ? datos : [];
  } catch (error) {
    tarifasDv.value = [];
    tarifasDvError.value =
      error?.message ||
      'No se pudieron cargar las tarifas; elige el importe manualmente.';
  } finally {
    tarifasDvCargando.value = false;
  }
}

async function abrirNuevoPlus() {
  if (!puedeCrearPlus.value) return;

  modoPlus.value = 'crear';
  servicioPlusEditando.value = null;
  usuarioPlusNombre.value = '';
  usuarioDestino.value = 'plus';

  if (!usuarios.value.length) await cargarUsuarios();
  if (!tarifasDv.value.length) await cargarTarifasDv();

  plusAbierto.value = true;
}

async function abrirEditarPlus(fila) {
  if (!puedeCrearPlus.value || !fila || !estadoEditable(fila)) return;

  usuarioDestino.value = 'plus';

  if (!usuarios.value.length) await cargarUsuarios();
  if (!tarifasDv.value.length) await cargarTarifasDv();

  modoPlus.value = 'editar';
  servicioPlusEditando.value = fila;
  usuarioPlusNombre.value =
    usuarios.value.find((usuario) => usuario.id === fila.usuario_id)?.nombre ??
    '';
  plusAbierto.value = true;
}

async function abrirDuplicarPlus(fila) {
  if (!puedeCrearPlus.value || !fila) return;

  usuarioDestino.value = 'plus';

  if (!usuarios.value.length) await cargarUsuarios();
  if (!tarifasDv.value.length) await cargarTarifasDv();

  modoPlus.value = 'duplicar';
  servicioPlusEditando.value = fila;
  usuarioPlusNombre.value =
    usuarios.value.find((usuario) => usuario.id === fila.usuario_id)?.nombre ??
    '';
  plusAbierto.value = true;
}

function abrirEditar(fila) {
  if (!puedeEditar.value || !fila || !estadoEditable(fila)) return;

  // Los PLUS se editan con su propio modal (todos los campos habilitados).
  if (esServicioPlus(fila)) {
    abrirEditarPlus(fila);
    return;
  }

  usuarioDestino.value = 'form';
  modoFormulario.value = 'editar';
  servicioEditando.value = fila;
  usuarioNombre.value =
    usuarios.value.find((usuario) => usuario.id === fila.usuario_id)?.nombre ??
    '';
  formAbierto.value = true;
}

async function abrirDuplicar(fila) {
  if (!puedeDuplicar.value || !fila) return;

  if (esServicioPlus(fila)) {
    await abrirDuplicarPlus(fila);
    return;
  }

  usuarioDestino.value = 'form';
  modoFormulario.value = 'duplicar';
  servicioEditando.value = fila;
  usuarioNombre.value =
    usuarios.value.find((usuario) => usuario.id === fila.usuario_id)?.nombre ??
    '';
  formAbierto.value = true;
  if (!usuarios.value.length) cargarUsuarios();
}

function abrirAcciones() {
  if (!tieneMenuWorkers.value) return;
  accionesAbierto.value = true;
}

function abrirUsuarioModal(destino = 'form') {
  usuarioDestino.value = destino;
  usuarioModalAbierto.value = true;

  // Cada apertura parte de una lista limpia y recarga el listado completo.
  usuariosBusqueda.value = [];
  buscarUsuarios();
}

function elegirUsuario(usuario) {
  if (usuarioDestino.value === 'plus') {
    plusFormRef.value?.aplicarUsuario(usuario);
    usuarioPlusNombre.value = usuario.nombre || usuario.id;
    return;
  }

  formRef.value?.aplicarUsuario(usuario);
  usuarioNombre.value = usuario.nombre || usuario.id;
}

/** Guiño visual estándar tras modificar uno o varios registros. */
function darGuiño(ids) {
  const claves = (Array.isArray(ids) ? ids : [ids])
    .map((id) => String(id ?? ''))
    .filter(Boolean);

  if (claves.length === 0) return;

  // Cualquier proceso que lance el guiño desmarca toda casilla seleccionada.
  seleccion.value = [];

  if (temporizadorGuiño) clearTimeout(temporizadorGuiño);
  filasDestacadas.value = [...new Set(claves)];
  temporizadorGuiño = setTimeout(() => {
    filasDestacadas.value = [];
    temporizadorGuiño = null;
  }, 1200);
}

function mostrarErrorGuardado(error) {
  const mensaje =
    error?.body?.message ||
    error?.message ||
    'No se pudo guardar el servicio.';

  swalAlert('error', 'No se pudo guardar el servicio', mensaje);
}

async function registrarCreador(creado, idServicio) {
  const otrosBase =
    creado?.otros_parametros &&
    typeof creado.otros_parametros === 'object' &&
    !Array.isArray(creado.otros_parametros)
      ? creado.otros_parametros
      : {};

  try {
    await serviciosService.actualizar(idServicio, {
      otros_parametros: {
        ...otrosBase,
        usuario_creador: {
          id_usuario: user.value?.id ?? '',
          nombre: String(user.value?.name ?? '').toUpperCase(),
        },
      },
    });
  } catch {
    toastError(
      'Servicio creado',
      'No se pudo registrar el usuario creador en los parámetros.',
    );
  }
}

const MAX_REINTENTOS_RESOLVER = 3;
const ESPERA_REINTENTO_RESOLVER_MS = 4000;

function esperarResolucion(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Ejecuta el worker Resolver para un único servicio en segundo plano.
 * Reintenta hasta 3 veces si el lock está ocupado; al terminar actualiza la
 * fila visible, lanza otro guiño y un toast informativo.
 */
async function resolverEnSegundoPlano(idServicio, promesasToastPrevios = []) {
  if (!idServicio) return;

  let respuesta = null;

  for (let intento = 0; intento <= MAX_REINTENTOS_RESOLVER; intento += 1) {
    try {
      respuesta = await serviciosService.resolver(idServicio);
      break;
    } catch (error) {
      const lockOcupado =
        error?.status === 409 ||
        error?.code === 'RESOLUCION_EN_CURSO' ||
        error?.code === 'GEOGRAFIA_EN_CURSO';

      if (!lockOcupado || intento >= MAX_REINTENTOS_RESOLVER) {
        toastWarning(
          'No se pudieron resolver las localidades',
          error?.message || 'Puedes ejecutar Resolver más tarde desde Gestionar.',
        );
        return;
      }

      await esperarResolucion(ESPERA_REINTENTO_RESOLVER_MS);
    }
  }

  if (!respuesta) return;

  const servicio = respuesta?.servicio;

  if (servicio && typeof servicio === 'object') {
    const indice = filas.value.findIndex(
      (fila) =>
        String(claveServicio(fila)) === String(idServicio) ||
        (servicio.id !== undefined &&
          servicio.id !== null &&
          String(fila.id) === String(servicio.id)),
    );

    if (indice >= 0) {
      filas.value.splice(indice, 1, { ...filas.value[indice], ...servicio });
    }
  }

  darGuiño(idServicio);

  // SweetAlert2 solo muestra un toast a la vez: espera a que se cierren los
  // avisos previos (creado/actualizado/duplicado) antes de mostrar el suyo.
  if (Array.isArray(promesasToastPrevios) && promesasToastPrevios.length) {
    await Promise.allSettled(promesasToastPrevios);
  }

  toastInfo(
    'Servicio resuelto',
    'Localidades y tipo de vehículo actualizados.',
    { position: 'bottom-end' },
  );
}

function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizarComparacion(texto) {
  return String(texto ?? '').trim().toLowerCase();
}

/**
 * Antes de crear un servicio desde «Nuevo expediente», comprueba si ya existe
 * alguno con el mismo expediente o id. interno y pide confirmación.
 * Si la comprobación falla, avisa pero permite continuar con el alta.
 */
async function confirmarSiDuplicado(payload) {
  const expediente = String(payload?.expediente ?? '').trim();
  const idInterno = String(payload?.id_interno ?? '').trim();

  if (!expediente && !idInterno) return true;

  let items = [];

  try {
    const respuesta = await serviciosService.duplicados({
      expediente,
      id_interno: idInterno,
    });
    items = Array.isArray(respuesta?.items)
      ? respuesta.items
      : Array.isArray(respuesta)
        ? respuesta
        : [];
  } catch (error) {
    toastWarning(
      'No se pudo comprobar si el expediente ya existe',
      error?.message || 'Se continuará con el alta.',
    );
    return true;
  }

  if (items.length === 0) return true;

  const coincideExpediente =
    Boolean(expediente) &&
    items.some(
      (item) =>
        item?.coincide_expediente === true ||
        normalizarComparacion(item?.expediente) ===
          normalizarComparacion(expediente),
    );
  const coincideIdInterno =
    Boolean(idInterno) &&
    items.some(
      (item) =>
        item?.coincide_id_interno === true ||
        normalizarComparacion(item?.id_interno) ===
          normalizarComparacion(idInterno),
    );
  const coincidencias = [];

  if (coincideExpediente) {
    coincidencias.push(
      `el <strong>expediente ${escaparHtml(expediente)}</strong>`,
    );
  }
  if (coincideIdInterno) {
    coincidencias.push(
      `el <strong>id. interno ${escaparHtml(idInterno)}</strong>`,
    );
  }

  const visibles = items
    .slice(0, 3)
    .map((item) => {
      const referencia = item?.id_servicio ?? item?.id ?? '-';
      const fecha = String(item?.fecha_expediente ?? '').slice(0, 10) || '-';

      return `<li><strong>${escaparHtml(item?.expediente || '-')}</strong> / ${escaparHtml(item?.id_interno || '-')} · Servicio ${escaparHtml(referencia)} · ${escaparHtml(item?.cliente || '-')} · Estado <strong>${escaparHtml(item?.estado_servicio || '-')}</strong> · ${escaparHtml(fecha)}</li>`;
    })
    .join('');
  const restantes =
    items.length > 3
      ? `<p class="mb-2">… y ${items.length - 3} servicio${items.length - 3 === 1 ? '' : 's'} más.</p>`
      : '';
  const html = `<div class="text-start">
    <p>Ya existe${items.length === 1 ? ' un servicio' : ` ${items.length} servicios`} con ${coincidencias.join(' y ')}.</p>
    <ul class="mb-2 ps-3">${visibles}</ul>
    ${restantes}
    <p class="mb-0">¿Quieres continuar grabando con esos mismos datos?</p>
  </div>`;

  return confirm({
    icon: 'warning',
    title: 'Expediente ya existente',
    html,
    confirmText: 'Sí, continuar',
    cancelText: 'Cancelar',
  });
}

async function guardar(payload) {
  guardando.value = true;
  let guardado = false;
  let idGuardado = '';
  const promesasToast = [];

  try {
    if (modoFormulario.value === 'editar') {
      idGuardado =
        servicioEditando.value.id_servicio ?? servicioEditando.value.id;
      const actualizado = await serviciosService.actualizar(
        idGuardado,
        payload,
      );
      promesasToast.push(
        toastSuccess('Servicio actualizado', 'Los cambios se han guardado.'),
      );
      if (actualizado?.coordinadores_copiados > 0) {
        promesasToast.push(
          toastSuccess(
            'Coordinadores copiados',
            `${actualizado.coordinadores_copiados} copia(s) creada(s).`,
          ),
        );
      }
    } else {
      if (modoFormulario.value === 'crear') {
        const continuar = await confirmarSiDuplicado(payload);

        if (!continuar) return;
      }

      const creado = await serviciosService.crear(payload);
      idGuardado = creado?.id_servicio ?? creado?.id ?? '';
      await registrarCreador(creado, idGuardado);
      promesasToast.push(
        toastSuccess(
          modoFormulario.value === 'duplicar'
            ? 'Servicio duplicado'
            : 'Servicio creado',
          'El expediente se ha dado de alta.',
        ),
      );
      if (creado?.coordinadores_copiados > 0) {
        promesasToast.push(
          toastSuccess(
            'Coordinadores copiados',
            `${creado.coordinadores_copiados} copia(s) creada(s).`,
          ),
        );
      }
      pagina.value = 1;
    }

    guardado = true;
  } catch (error) {
    mostrarErrorGuardado(error);
  } finally {
    guardando.value = false;
  }

  if (guardado) {
    await nextTick();
    formRef.value?.cerrar();
    await cargar();
    darGuiño(idGuardado);
    resolverEnSegundoPlano(idGuardado, promesasToast);
  }
}

/**
 * Guarda un servicio PLUS. El alta (nueva o duplicada) usa `POST /servicios/plus`
 * (respuesta envuelta en `{ servicio }`); la edición reutiliza
 * `PATCH /servicios/:id` y reenvía `notas_servicio.es_plus = true`.
 */
async function guardarPlus(payload) {
  guardando.value = true;
  let guardado = false;
  let idGuardado = '';

  try {
    if (modoPlus.value === 'editar') {
      idGuardado = claveServicio(servicioPlusEditando.value);
      await serviciosService.actualizar(idGuardado, payload);
      toastSuccess(
        'Servicio PLUS actualizado',
        'Los cambios se han guardado.',
      );
    } else {
      // `POST /servicios/plus` no admite `otros_parametros`; se guardan
      // después con un PATCH sobre la fila recién creada.
      const {
        otros_parametros: otrosParametros,
        ...datosAlta
      } = payload;
      const respuesta = await serviciosService.crearPlus(datosAlta);
      const creado = respuesta?.servicio ?? respuesta;
      idGuardado = claveServicio(creado);

      if (otrosParametros && idGuardado) {
        try {
          await serviciosService.actualizar(idGuardado, {
            otros_parametros: otrosParametros,
          });
        } catch {
          toastError(
            'Servicio PLUS creado',
            'No se pudieron guardar las observaciones.',
          );
        }
      }

      toastSuccess(
        'Servicio PLUS creado',
        'El importe manual se ha dado de alta.',
      );
      pagina.value = 1;
    }

    guardado = true;
  } catch (error) {
    mostrarErrorGuardado(error);
  } finally {
    guardando.value = false;
  }

  if (guardado) {
    await nextTick();
    plusFormRef.value?.cerrar();
    await cargar();
    darGuiño(idGuardado);
  }
}

async function alActualizarServicio(id, destacar = false) {
  await cargar();

  if (!destacar) return;

  // Mientras el detalle está abierto el guiño no se vería: se acumula y se
  // lanza al cerrar el modal.
  if (detalleAbierto.value) {
    const clave = String(id ?? '');
    if (clave && !idsGuiñoDetalle.includes(clave)) {
      idsGuiñoDetalle = [...idsGuiñoDetalle, clave];
    }
    return;
  }

  darGuiño(id);
}

/** Cierra el detalle y lanza el guiño de los cambios hechos dentro. */
function cerrarDetalle() {
  detalleAbierto.value = false;

  if (idsGuiñoDetalle.length > 0) {
    darGuiño(idsGuiñoDetalle);
    idsGuiñoDetalle = [];
  }
}

async function anularSeleccionados() {
  if (filasSeleccionadas.value.length === 0) return;

  const cantidad = filasSeleccionadas.value.length;
  const aceptado = await confirm({
    icon: 'warning',
    title: `¿Anular ${cantidad} servicio${cantidad === 1 ? '' : 's'}?`,
    html: `Los servicios seleccionados pasarán a estado <strong>ANUL</strong> y se eliminarán su aceptación y validación. No se borran de la base de datos.`,
    confirmText: 'Sí, anular',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!aceptado) return;

  cargando.value = true;
  const fallos = [];

  for (const fila of filasSeleccionadas.value) {
    try {
      const cambios = { estado_servicio: 'ANUL' };

      if (
        fila.otros_parametros &&
        typeof fila.otros_parametros === 'object' &&
        !Array.isArray(fila.otros_parametros)
      ) {
        const otros = { ...fila.otros_parametros };

        delete otros.aceptacion;
        delete otros.validacion;

        cambios.otros_parametros = otros;
      }

      await serviciosService.actualizar(
        fila.id_servicio ?? fila.id,
        cambios,
      );
    } catch (error) {
      fallos.push(
        `${fila.expediente || idDe(fila)}: ${
          error?.message || 'error desconocido'
        }`,
      );
    }
  }

  if (fallos.length) {
    toastError(
      'Algunos servicios no se anularon',
      fallos.slice(0, 3).join(' · '),
    );
  } else {
    toastSuccess(
      'Servicios anulados',
      `${cantidad} servicio${cantidad === 1 ? '' : 's'} actualizado${
        cantidad === 1 ? '' : 's'
      }.`,
    );
  }

  await cargar();
}

async function recuperarServicio(fila) {
  if (!puedeRecuperar.value || !fila || !estadoRecuperable(fila)) return;

  const id = fila.id_servicio ?? fila.id;
  const opcionesRecuperar = config.servicios?.btnRecuperarServicios ?? {};
  const estadoRegreso = opcionesRecuperar.regresarEstado ?? 'CONFR';
  const eliminarValidacion = opcionesRecuperar.eliminarValidacion === true;
  const eliminarAceptacion = opcionesRecuperar.eliminarAceptacion === true;
  const estadoTexto = etiquetas.value.estados?.[estadoRegreso] ?? estadoRegreso;
  const eliminaciones = [];

  if (eliminarValidacion) eliminaciones.push('la validación');
  if (eliminarAceptacion) eliminaciones.push('la aceptación');

  const sufijoEliminacion = eliminaciones.length
    ? ` y se eliminará ${eliminaciones.join(' y ')} del mismo.`
    : '.';
  const aceptado = await confirm({
    icon: 'question',
    title: '¿Recuperar servicio?',
    text: `El servicio ${
      fila.expediente || ''
    } pasará al estado ${estadoTexto}${sufijoEliminacion}`,
    confirmText: 'Sí, recuperar',
    cancelText: 'Cancelar',
  });

  if (!aceptado) return;

  cargando.value = true;

  try {
    const cambios = { estado_servicio: estadoRegreso };

    if (
      (eliminarValidacion || eliminarAceptacion) &&
      fila.otros_parametros &&
      typeof fila.otros_parametros === 'object' &&
      !Array.isArray(fila.otros_parametros)
    ) {
      const otros = { ...fila.otros_parametros };

      if (eliminarValidacion) delete otros.validacion;
      if (eliminarAceptacion) delete otros.aceptacion;

      cambios.otros_parametros = otros;
    }

    await serviciosService.actualizar(id, cambios);

    toastSuccess(
      'Servicio recuperado',
      `El estado se ha actualizado a ${estadoTexto}.`,
    );
    await cargar();
    darGuiño(id);
  } catch (error) {
    await swalAlert(
      'error',
      'No se pudo recuperar el servicio',
      error?.message || 'Inténtalo de nuevo.',
    );
  } finally {
    cargando.value = false;
  }
}

async function aceptarSeleccionados() {
  const elegibles = filasSeleccionadas.value.filter((fila) =>
    filaAceptable(fila),
  );
  const omitidos = filasSeleccionadas.value.filter(
    (fila) => !filaAceptable(fila),
  );

  if (elegibles.length === 0) {
    if (omitidos.length > 0) {
      toastWarning(
        'Sin servicios para aceptar',
        `${omitidos.length} servicio${
          omitidos.length === 1 ? '' : 's'
        } omitido${omitidos.length === 1 ? '' : 's'}: ${motivoNoAceptable(
          omitidos[0],
        )}.`,
      );
    }
    return;
  }

  const cantidad = elegibles.length;
  const detalleOmitidos =
    omitidos.length > 0
      ? omitidos.length === 1
        ? ' Se omitirá 1 servicio que no cumple las condiciones.'
        : ` Se omitirán ${omitidos.length} servicios que no cumplen las condiciones.`
      : '';
  const aceptado = await confirm({
    icon: 'question',
    title: `¿Aceptar ${cantidad} servicio${cantidad === 1 ? '' : 's'}?`,
    text: `Los servicios seleccionados pasarán al estado ACEPT. Una vez aceptados no se podrá cambiar el estado.${detalleOmitidos}`,
    confirmText: 'Sí, aceptar',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!aceptado) return;

  cargando.value = true;
  const aceptados = [];
  const fallos = [];

  for (const fila of elegibles) {
    try {
      await serviciosService.aceptar(fila.id_servicio ?? fila.id);
      aceptados.push(idDe(fila));
    } catch (error) {
      fallos.push(
        `${fila.expediente || idDe(fila)}: ${
          error?.message || 'error desconocido'
        }`,
      );
    }
  }

  await cargar({ conservarSeleccion: true });
  if (aceptados.length > 0) darGuiño(aceptados);

  const motivosOmitidos = omitidos
    .slice(0, 3)
    .map(
      (fila) =>
        `${fila.expediente || idDe(fila)}: ${motivoNoAceptable(fila)}`,
    );

  if (fallos.length) {
    const detalle = [
      ...fallos.slice(0, 3),
      ...(omitidos.length > 0
        ? [
            `${omitidos.length} omitido${
              omitidos.length === 1 ? '' : 's'
            } (${motivosOmitidos.join(' · ')})`,
          ]
        : []),
    ];

    toastError('Algunos servicios no se aceptaron', detalle.join(' · '));
  } else if (omitidos.length > 0) {
    toastWarning(
      'Servicios procesados con omisiones',
      `${cantidad} servicio${cantidad === 1 ? '' : 's'} aceptado${
        cantidad === 1 ? '' : 's'
      }; ${omitidos.length} omitido${
        omitidos.length === 1 ? '' : 's'
      }: ${motivosOmitidos.join(' · ')}`,
    );
  } else {
    toastSuccess(
      'Servicios aceptados',
      `${cantidad} servicio${cantidad === 1 ? '' : 's'} aceptado${
        cantidad === 1 ? '' : 's'
      }.`,
    );
  }

  cargando.value = false;
}

/** Etiqueta legible de un mes `YYYY-MM`. */
function etiquetaMes(mes) {
  const [anio, numero] = String(mes ?? '')
    .split('-')
    .map(Number);

  if (!anio || !numero) return mes;

  const texto = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(anio, numero - 1, 1));

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Acepta de una vez todos los servicios del mes filtrado. */
async function aceptarMesCompleto() {
  const mes = String(filtrosActivos.mes ?? '').trim();

  if (!puedeAceptarMes.value) return;
  if (!mes) {
    toastWarning(
      'Selecciona un mes',
      'Elige Mes / año en el modal de Filtros antes de aceptar.',
    );
    return;
  }

  const aceptado = await confirm({
    icon: 'question',
    title: `¿Aceptar todos los servicios finalizados en ${etiquetaMes(mes)}?`,
    html: `Se aceptarán los servicios finalizados en <strong>${etiquetaMes(
      mes,
    )}</strong> que aún no tengan aceptación y que, si su propietario lo requiere, tengan el importe validado. Los estados ACEPT, ANUL y FACTU se omitirán. El resto de filtros no se aplica a esta acción.`,
    confirmText: 'Sí, aceptar mes',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!aceptado) return;

  cargando.value = true;

  try {
    const resumen = await serviciosService.aceptarMes(mes);
    const aceptados = Number(resumen?.aceptados) || 0;
    const omitidos = Number(resumen?.omitidos) || 0;
    const detalleOmitidos = Array.isArray(resumen?.detalleOmitidos)
      ? resumen.detalleOmitidos
      : [];
    const sinValidar = detalleOmitidos.filter(
      (item) =>
        String(item?.motivo ?? '').toLowerCase() === 'importe_sin_validar',
    ).length;
    const otrosOmitidos = Math.max(omitidos - sinValidar, 0);
    const motivos = [];

    if (otrosOmitidos > 0) {
      motivos.push(`${otrosOmitidos} por estado o ya aceptado`);
    }
    if (sinValidar > 0) {
      motivos.push(`${sinValidar} por importe sin validar`);
    }

    const detalleMotivos = motivos.length
      ? ` (${motivos.join('; ')})`
      : '';

    if (aceptados > 0 && omitidos > 0) {
      toastWarning(
        'Aceptación completada con omisiones',
        `${aceptados} servicio${aceptados === 1 ? '' : 's'} aceptado${
          aceptados === 1 ? '' : 's'
        }; ${omitidos} omitido${omitidos === 1 ? '' : 's'}${detalleMotivos}.`,
      );
    } else if (aceptados > 0) {
      toastSuccess(
        'Servicios aceptados',
        `${aceptados} servicio${aceptados === 1 ? '' : 's'} aceptado${
          aceptados === 1 ? '' : 's'
        } en ${etiquetaMes(mes)}.`,
      );
    } else {
      toastWarning(
        'Sin servicios aceptados',
        `${omitidos} servicio${omitidos === 1 ? '' : 's'} omitido${
          omitidos === 1 ? '' : 's'
        }${
          detalleMotivos ||
          ': ya estaban aceptados, su estado no lo permite o su importe no está validado.'
        }`,
      );
    }

    await cargar();
  } catch (error) {
    const mensaje =
      error?.body?.message ||
      error?.message ||
      'No se pudo aceptar el mes seleccionado.';

    if (error?.status === 404) {
      toastWarning('Sin servicios', mensaje);
    } else {
      toastError('No se pudo aceptar el mes', mensaje);
    }
  } finally {
    cargando.value = false;
  }
}

/** Acepta los servicios seleccionados con las reglas de aceptación mensual. */
async function aceptarForzadoSeleccionados() {
  if (!puedeAceptarMes.value) return;

  const ids = [];

  for (const fila of filasSeleccionadas.value) {
    const id = String(fila?.id_servicio ?? fila?.id ?? '').trim();

    if (id && !ids.includes(id)) ids.push(id);
  }

  if (ids.length === 0) {
    toastWarning(
      'Aceptar servicio (forzado)',
      'Selecciona al menos un servicio.',
    );
    return;
  }

  if (ids.length > 200) {
    toastWarning(
      'Aceptar servicio (forzado)',
      'Puedes aceptar como máximo 200 servicios a la vez.',
    );
    return;
  }

  const aceptado = await confirm({
    icon: 'question',
    title: `¿Aceptar ${ids.length} servicio${ids.length === 1 ? '' : 's'}?`,
    html: `Se aceptarán los servicios seleccionados que aún no tengan aceptación y que, si su propietario lo requiere, tengan el importe validado. Los estados <strong>ACEPT</strong>, <strong>ANUL</strong> y <strong>FACTU</strong> se omitirán.`,
    confirmText: 'Sí, aceptar',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!aceptado) return;

  cargando.value = true;

  try {
    const resumen = await serviciosService.aceptarSeleccion(ids);
    const afectados = Array.isArray(resumen?.afectados)
      ? resumen.afectados
      : [];
    const noAfectados = Array.isArray(resumen?.no_afectados)
      ? resumen.no_afectados
      : [];

    aceptacionResultado.value = {
      total: Number(resumen?.total) || ids.length,
      aceptados: Number(resumen?.aceptados) || afectados.length,
      omitidos: Number(resumen?.omitidos) || noAfectados.length,
      afectados,
      no_afectados: noAfectados,
    };
    aceptacionResultadoAbierto.value = true;

    await cargar();

    const claves = afectados
      .map((item) => String(item?.id_servicio ?? '').trim())
      .filter(Boolean);

    if (claves.length > 0) darGuiño(claves);
  } catch (error) {
    const mensaje =
      error?.body?.message ||
      error?.message ||
      'No se pudieron aceptar los servicios seleccionados.';

    toastError('No se pudo aceptar la selección', mensaje);
  } finally {
    cargando.value = false;
  }
}

/** Valida los importes de los servicios seleccionados como en el detalle. */
async function validarImportesSeleccionados() {
  if (!puedeValidarImportes.value) return;

  const ids = [];

  for (const fila of filasSeleccionadas.value) {
    const id = String(fila?.id_servicio ?? fila?.id ?? '').trim();

    if (id && !ids.includes(id)) ids.push(id);
  }

  if (ids.length === 0) {
    toastWarning('Validar importes', 'Selecciona al menos un servicio.');
    return;
  }

  if (ids.length > 200) {
    toastWarning(
      'Validar importes',
      'Puedes validar como máximo 200 servicios a la vez.',
    );
    return;
  }

  const aceptado = await confirm({
    icon: 'question',
    title: `¿Validar importes de ${ids.length} servicio${
      ids.length === 1 ? '' : 's'
    }?`,
    html: 'Solo se validarán los servicios seleccionados cuyo propietario tenga un rol que requiera validación de importes y cuyo estado lo permita. Los demás se omitirán.',
    confirmText: 'Sí, validar',
    cancelText: 'Cancelar',
  });

  if (!aceptado) return;

  cargando.value = true;

  try {
    const resumen = await serviciosService.validarImportesSeleccion(ids);
    const afectados = Array.isArray(resumen?.afectados)
      ? resumen.afectados
      : [];
    const noAfectados = Array.isArray(resumen?.no_afectados)
      ? resumen.no_afectados
      : [];

    validacionResultado.value = {
      total: Number(resumen?.total) || ids.length,
      validados: Number(resumen?.validados) || afectados.length,
      omitidos: Number(resumen?.omitidos) || noAfectados.length,
      afectados,
      no_afectados: noAfectados,
    };
    validacionResultadoAbierto.value = true;

    await cargar();

    const claves = afectados
      .map((item) => String(item?.id_servicio ?? '').trim())
      .filter(Boolean);

    if (claves.length > 0) darGuiño(claves);
  } catch (error) {
    const mensaje =
      error?.body?.message ||
      error?.message ||
      'No se pudieron validar los importes seleccionados.';

    toastError('No se pudieron validar los importes', mensaje);
  } finally {
    cargando.value = false;
  }
}

async function cerrarAcciones() {
  accionesAbierto.value = false;

  const ids = [...idsAccionesPendientes];
  idsAccionesPendientes = [];

  // Refresca para ver los importes/estados que hayan cambiado. Si hay guiño,
  // darGuiño desmarca la selección.
  await cargar({ conservarSeleccion: true });

  if (ids.length > 0) darGuiño(ids);
}

function accionesTerminadas(resumen) {
  idsAccionesPendientes = Array.isArray(resumen?.ids) ? resumen.ids : [];

  if (!resumen?.total) return;

  if (resumen.fallidos > 0) {
    toastError(
      'Acciones con incidencias',
      `${resumen.correctos} correctos y ${resumen.fallidos} con error.`,
    );
  } else {
    toastSuccess(
      'Acciones completadas',
      `${resumen.correctos} servicio${resumen.correctos === 1 ? '' : 's'} procesado${
        resumen.correctos === 1 ? '' : 's'
      }.`,
    );
  }
}

function abrirDetalle(fila) {
  detalleServicio.value = fila;
  detalleAbierto.value = true;
}

function abrirValoresRealesTabla(fila) {
  if (!fila) return;
  servicioValoresRealesTabla.value = fila;
  valoresRealesTablaAbierto.value = true;
}

function cerrarValoresRealesTabla() {
  if (guardandoValoresRealesTabla.value) return;
  valoresRealesTablaAbierto.value = false;
  servicioValoresRealesTabla.value = null;
}

async function guardarValoresRealesTabla(valores) {
  if (guardandoValoresRealesTabla.value || !servicioValoresRealesTabla.value) {
    return;
  }

  const fila = servicioValoresRealesTabla.value;
  const id = fila.id_servicio ?? fila.id;
  const reglas = reglasValoresRealesTabla.value;
  const estadoDestino = estadoDestinoValoresRealesTabla.value;
  const estadosCambiar = (
    reglas.soloCambiarEstadoEnEstadosServicios ?? []
  ).map((estado) => String(estado ?? "").toUpperCase().trim());
  const estadoActual = String(fila?.estado_servicio ?? "")
    .toUpperCase()
    .trim();
  const cambiaEstado = estadosCambiar.includes(estadoActual);
  const etiquetaEstado =
    etiquetas.value?.estados?.[estadoDestino] ?? estadoDestino;
  const partesHtml = [
    `Se guardarán <strong>valor real: ${formatoImporte(valores.valor_real)}</strong> y <strong>valor kms: ${formatoImporte(valores.valor_kms)}</strong>.`,
  ];

  if (cambiaEstado) {
    partesHtml.push(
      `El servicio pasará al estado <strong>${etiquetaEstado}</strong>.`,
    );
  }

  if (valores.ejecutar_tarificador) {
    partesHtml.push(
      "Después se ejecutará el <strong>tarificador forzado</strong> en este servicio.",
    );
  }

  const confirmado = await confirm({
    icon: "warning",
    title: "¿Cambiar valores reales?",
    html: partesHtml.join(" "),
    confirmText: "Sí, cambiar",
    cancelText: "Cancelar",
    danger: valores.ejecutar_tarificador === true,
  });

  if (!confirmado) return;

  guardandoValoresRealesTabla.value = true;
  const cambios = {
    valor_real: valores.valor_real,
    valor_kms: valores.valor_kms,
  };

  if (cambiaEstado) cambios.estado_servicio = estadoDestino;

  try {
    await serviciosService.actualizar(id, cambios);
    let errorTarificador = "";

    if (valores.ejecutar_tarificador) {
      try {
        await serviciosService.tarificar(id, { forzar: true });
      } catch (error) {
        errorTarificador =
          error?.body?.message ||
          error?.message ||
          "No se pudo ejecutar el tarificador.";
      }
    }

    valoresRealesTablaAbierto.value = false;
    servicioValoresRealesTabla.value = null;
    await cargar({ conservarSeleccion: true });
    darGuiño(id);

    if (errorTarificador) {
      await swalAlert(
        "warning",
        "Valores reales guardados",
        `Los valores se guardaron, pero el tarificador falló: ${errorTarificador}`,
      );
    } else {
      toastSuccess(
        "Valores reales actualizados",
        valores.ejecutar_tarificador
          ? "Se guardaron los valores y se ejecutó el tarificador."
          : "Los valores reales se han actualizado.",
      );
    }
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudieron cambiar los valores reales",
      error?.body?.message ||
        error?.message ||
        "Inténtalo de nuevo.",
    );
  } finally {
    guardandoValoresRealesTabla.value = false;
  }
}

watch(
  () => route.query.q,
  (valor) => {
    const texto = String(valor ?? '').trim();

    if (texto === busqueda.value) return;

    busqueda.value = texto;
    pagina.value = 1;
  },
);

watch(busqueda, (valor) => {
  if (temporizadorBusqueda) clearTimeout(temporizadorBusqueda);

  temporizadorBusqueda = setTimeout(
    () => {
      pagina.value = 1;
      cargar();
    },
    String(valor).trim() ? 350 : 0,
  );
});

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

onMounted(() => {
  cargarCatalogos();
  cargarUsuarios();
  if (puedeCrearPlus.value) cargarTarifasDv();
  cargar();

  window.addEventListener('scroll', alHacerScrollToolbar, { passive: true });
  window.addEventListener('resize', alHacerScrollToolbar);
  actualizarToolbarFlotante();
});

onBeforeUnmount(() => {
  peticionActual += 1;
  controlador?.abort();
  if (temporizadorBusqueda) clearTimeout(temporizadorBusqueda);
  if (temporizadorGuiño) clearTimeout(temporizadorGuiño);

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
    title="Servicios"
    subtitle="Consulta, filtra y gestiona los servicios realizados."
    :breadcrumb="['Operativa', 'Servicios']"
  />

  <div class="container-fluid">
    <div class="card dv-servicios-card">
      <div
        ref="toolbarSentinel"
        class="dv-toolbar-sentinel"
        aria-hidden="true"
      ></div>
      <div
        class="card-header card-no-border pb-0 dv-servicios-toolbar-header"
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
        <ServiciosToolbar
          :seleccionados="seleccion.length"
          :permisos="permisos"
          :loading="cargando"
          :busqueda="busqueda"
          :filtros-aplicados="hayFiltrosAplicados"
          :puede-aceptar-servicios="puedeAceptarServicios"
          :puede-aceptar-mes="puedeAceptarMes"
          :puede-validar-importes="puedeValidarImportes"
          :mes-seleccionado="filtrosActivos.mes"
          :mostrar-copias="mostrarCopias"
          :mostrar-plus="mostrarPlus"
          :puede-crear-plus="puedeCrearPlus"
          puede-resumenes
          :puede-facturar="puedeFacturar"
          :bloquear-acciones="soloPlusSeleccionados || !tieneMenuWorkers"
          @update:mostrar-copias="cambiarMostrarCopias"
          @update:mostrar-plus="cambiarMostrarPlus"
          @update:busqueda="busqueda = $event"
          @nuevo="abrirNuevo"
          @nuevo-plus="abrirNuevoPlus"
          @exportar="abrirExportar"
          @resumenes="abrirResumenes"
          @facturar="abrirFacturar"
          @facturar-seleccion="abrirFacturarSeleccion"
          @aceptar="aceptarSeleccionados"
          @aceptar-mes="aceptarMesCompleto"
          @aceptar-forzado="aceptarForzadoSeleccionados"
          @anular="anularSeleccionados"
          @acciones="abrirAcciones"
          @validar-importes="validarImportesSeleccionados"
          @filtros="abrirFiltros"
          @refresh="cargar"
        />
      </div>

      <div class="card-body pt-3">
        <div v-if="errorCarga" class="alert alert-danger d-flex flex-wrap align-items-center gap-3" role="alert">
          <span class="flex-grow-1">{{ errorCarga }}</span>
          <button class="btn btn-sm btn-outline-danger" type="button" @click="cargar">
            <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
            Reintentar
          </button>
        </div>

        <ServiciosTable
          :filas="filasVisibles"
          :loading="cargando"
          :pagina="pagina"
          :limite="limite"
          :total="total"
          :seleccion="seleccion"
          :permisos="permisos"
          :etiquetas="etiquetas"
          :tarifas-usuarios="tarifasUsuarios"
          :puede-editar="puedeEditar"
          :puede-duplicar="puedeDuplicar"
          :puede-duplicar-plus="puedeCrearPlus"
          :puede-recuperar="puedeRecuperar"
          :requiere-validacion-importe="requiereValidacionImporte"
          :destacados="filasDestacadas"
          @update:seleccion="seleccion = $event"
          @update:pagina="cambiarPagina"
          @update:limite="cambiarLimite"
          @paginacion-click="subirAlInicioPagina"
          @editar="abrirEditar"
          @duplicar="abrirDuplicar"
          @recuperar="recuperarServicio"
          @detalle="abrirDetalle"
          @valores-reales="abrirValoresRealesTabla"
        />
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

  <ServiciosFiltersModal
    v-if="filtrosAbiertos"
    :filtros="filtrosActivos"
    :clientes="clientes"
    :estados="estados"
    :usuarios="usuarios"
    :usuarios-loading="usuariosCargando"
    :resultados="resultados"
    :mostrar-filtro-importe="mostrarFiltroImporte"
    :mostrar-filtro-valor-real="mostrarFiltroValorReal"
    :rangos="rangosFiltros"
    @close="filtrosAbiertos = false"
    @apply="aplicarFiltros"
  />

  <ServiciosExportModal
    v-if="exportAbierto"
    :total="total"
    :filtros-aplicados="hayFiltrosAplicados"
    :busqueda="busqueda"
    :mostrar-copias="mostrarCopias"
    :mostrar-plus="mostrarPlus"
    :exportando="exportando"
    :progreso="exportProgreso"
    :error="exportError"
    @close="exportAbierto = false"
    @export="exportarServicios"
  />

  <ServiciosResumenModal
    v-if="resumenAbierto"
    :usuarios="usuarios"
    :usuario-actual="user"
    :roles-selector="resumenConfig.rolesConSelectorUsuario ?? []"
    :cargando="resumenCargando"
    :error="resumenError"
    @close="resumenAbierto = false"
    @generar="generarResumen"
  />

  <ServiciosResumenResultadoModal
    v-if="resumenResultadoAbierto && resumenResultado"
    :resumen="resumenResultado"
    :desde-texto="fechaApiACorta(resumenResultado.desde)"
    :hasta-texto="fechaApiACorta(resumenResultado.hasta)"
    :usuario-label="resumenUsuarioLabel"
    :configuracion="resumenConfig"
    :etiquetas-resultados="etiquetas.resultados"
    :roles-validacion="rolesValidacion"
    @close="cerrarResumenResultado"
  />

  <ServiciosFacturarModal
    v-if="facturarAbierto"
    :modo="facturarModo"
    :ids-seleccionados="facturacionIds"
    :usuarios="usuarios"
    :roles-excluir-propietario="facturacionConfig.rolesExcluirPropietario ?? []"
    :cargando="facturando"
    :error="facturarError"
    @close="facturarAbierto = false"
    @generar="generarFacturacion"
  />

  <ServiciosFacturacionResultadoModal
    v-if="facturacionResultadoAbierto && facturacionResultado"
    :resultado="facturacionResultado"
    :modo="facturacionResultado.modo || 'rango'"
    :metodo-pago="facturacionResultado.metodo || ''"
    :seleccionados="facturacionSolicitud.seleccionados"
    :desde-texto="fechaApiACorta(facturacionResultado.desde)"
    :hasta-texto="fechaApiACorta(facturacionResultado.hasta)"
    :usuario-label="facturacionUsuarioLabel"
    @close="facturacionResultadoAbierto = false"
  />

  <ServiciosAceptacionResultadoModal
    v-if="aceptacionResultadoAbierto && aceptacionResultado"
    :resultado="aceptacionResultado"
    :etiquetas-estados="etiquetas.estados"
    @close="aceptacionResultadoAbierto = false"
  />

  <ServiciosValidacionResultadoModal
    v-if="validacionResultadoAbierto && validacionResultado"
    :resultado="validacionResultado"
    :etiquetas-estados="etiquetas.estados"
    @close="validacionResultadoAbierto = false"
  />

  <ServicioFormModal
    v-if="formAbierto"
    ref="formRef"
    :modo="modoFormulario"
    :servicio="servicioEditando"
    :guardando="guardando"
    :clientes="clientes"
    :estados="estados"
    :resultados="resultados"
    :def-admitidas="defAdmitidas"
    :tipos-vehiculos="tiposVehiculos"
    :permisos="permisos"
    :usuario-nombre="usuarioNombre"
    :usuarios="usuarios"
    @close="formAbierto = false"
    @submit="guardar"
    @open-usuarios="abrirUsuarioModal('form')"
  />

  <ServicioPlusModal
    v-if="plusAbierto"
    ref="plusFormRef"
    :modo="modoPlus"
    :servicio="servicioPlusEditando"
    :guardando="guardando"
    :resultados="resultados"
    :usuarios="usuarios"
    :usuario-nombre="usuarioPlusNombre"
    :tarifas-dv="tarifasDv"
    :tarifas-cargando="tarifasDvCargando"
    :tarifas-error="tarifasDvError"
    @close="plusAbierto = false"
    @submit="guardarPlus"
    @open-usuarios="abrirUsuarioModal('plus')"
  />

  <ServicioUsuarioModal
    v-if="usuarioModalAbierto"
    :usuarios="usuariosBusqueda"
    :loading="usuariosBusquedaCargando"
    :error="usuariosBusquedaError"
    :seleccionado="usuarioSeleccionadoModal"
    @close="usuarioModalAbierto = false"
    @select="elegirUsuario"
    @search="buscarUsuarios"
  />

  <ServicioAccionesModal
    v-if="accionesAbierto"
    :filas="filasParaAcciones"
    :permisos="permisos"
    @close="cerrarAcciones"
    @done="accionesTerminadas"
  />

  <ServicioValoresRealesTablaModal
    v-if="valoresRealesTablaAbierto && servicioValoresRealesTabla"
    :expediente="servicioValoresRealesTabla.expediente ?? ''"
    :valor-real="servicioValoresRealesTabla.valor_real ?? 0"
    :valor-kms="servicioValoresRealesTabla.valor_kms ?? 0"
    :guardando="guardandoValoresRealesTabla"
    @close="cerrarValoresRealesTabla"
    @guardar="guardarValoresRealesTabla"
  />

  <ServicioDetalleModal
    v-if="detalleAbierto && detalleServicio"
    :servicio="detalleServicio"
    :permisos="permisos"
    :etiquetas="etiquetas"
    :resultados="resultados"
    :requiere-validacion-importe="requiereValidacionImporte"
    :nombres-usuarios="etiquetas.usuarios"
    :roles-usuarios="rolesUsuarios"
    :tarifas-usuarios="tarifasUsuarios"
    @close="cerrarDetalle"
    @actualizado="alActualizarServicio"
  />
</template>
