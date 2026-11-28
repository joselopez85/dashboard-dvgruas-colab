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
import PageTitle from '@/components/ui/PageTitle.vue';
import ServicioAccionesModal from '@/components/servicios/ServicioAccionesModal.vue';
import ServicioDetalleModal from '@/components/servicios/ServicioDetalleModal.vue';
import ServicioFormModal from '@/components/servicios/ServicioFormModal.vue';
import ServicioUsuarioModal from '@/components/servicios/ServicioUsuarioModal.vue';
import ServiciosFiltersModal from '@/components/servicios/ServiciosFiltersModal.vue';
import ServiciosTable from '@/components/servicios/ServiciosTable.vue';
import ServiciosToolbar from '@/components/servicios/ServiciosToolbar.vue';
import {
  alert as swalAlert,
  confirm,
  toastError,
  toastSuccess,
  toastWarning,
} from '@/composables/useSwal';
import {
  TARIFAS_FALLBACK,
  VEHICULOS_FALLBACK,
  claveServicio,
  crearFiltrosVacios,
  filtrosAParametros,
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
} from '@/config/servicios';
import { catalogosService, serviciosService } from '@/services/api';
import { useAuth } from '@/stores/auth';
import { config } from '../../config';

const { user } = useAuth();

const permisos = computed(() =>
  permisosServicios(user.value?.permissions, user.value?.options),
);

const requiereValidacionImporte = computed(() =>
  (config.servicios?.rolesNecesitanValidacionParaVerImporte ?? [])
    .map((rol) => String(rol).toUpperCase())
    .includes(String(user.value?.role ?? '').toUpperCase()),
);

const vista = ref(user.value?.role === 'COOR' ? 'coordinadores' : 'operarios');
const busqueda = ref('');
const pagina = ref(1);
const limite = ref(50);
const total = ref(0);
const filas = ref([]);
const cargando = ref(false);
const errorCarga = ref('');
const seleccion = ref([]);

const filtrosActivos = reactive(crearFiltrosVacios());
const filtrosAbiertos = ref(false);
const hayFiltrosAplicados = computed(() => hayFiltros(filtrosActivos));

const modos = computed(() => {
  if (!permisos.value.verSelectUsuarios) return [];

  const lista = [];

  if (permisos.value.verTodosOperarios) {
    lista.push({ value: 'operarios', label: 'Servicios Operarios' });
  }

  if (permisos.value.verTodosCoordinadores) {
    lista.push({
      value: 'coordinadores',
      label: 'Servicios Coordinadores',
    });
  }

  return lista;
});

// Catálogos
const clientes = ref([]);
const estados = ref([]);
const resultados = ref([]);
const defAdmitidas = ref({});
const tiposVehiculos = ref([]);

const usuarios = ref([]);
const usuariosCargando = ref(false);
const usuariosError = ref('');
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
  filas.value.filter((fila) => seleccion.value.includes(claveServicio(fila))),
);

/** Un servicio padre puede tener varias copias de coordinador: no repetirlo. */
const filasParaAcciones = computed(() => {
  const vistos = new Set();

  return filasSeleccionadas.value.filter((fila) => {
    const id = String(fila?.id_servicio ?? fila?.id ?? '');
    if (!id || vistos.has(id)) return false;
    vistos.add(id);
    return true;
  });
});

const esCoordinador = computed(
  () => vista.value === 'coordinadores' || user.value?.role === 'COOR',
);

const puedeEditar = computed(
  () => permisos.value.crud && vista.value !== 'coordinadores',
);

const puedeDuplicar = computed(
  () => permisos.value.crud && vista.value !== 'coordinadores',
);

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
    config.servicios?.rolesNecesitanValidacionParaVerImporte ?? []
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
      vista.value,
      pagina.value,
      limite.value,
    );
    const textoBusqueda = busqueda.value.trim();

    if (textoBusqueda) parametros.q = textoBusqueda;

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

async function cargarUsuarios(query = '') {
  usuariosCargando.value = true;
  usuariosError.value = '';

  try {
    const datos = await catalogosService.usuarios(query);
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

function cambiarVista(nuevaVista) {
  vista.value = nuevaVista;
  pagina.value = 1;
  cargar();
}

function cambiarPagina(nuevaPagina) {
  pagina.value = nuevaPagina;
  cargar();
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

function abrirFiltros() {
  filtrosAbiertos.value = true;
  if (!usuarios.value.length) cargarUsuarios();
}

function abrirNuevo() {
  modoFormulario.value = 'crear';
  servicioEditando.value = null;
  usuarioNombre.value = '';
  formAbierto.value = true;
  if (!usuarios.value.length) cargarUsuarios();
}

function abrirEditar(fila) {
  if (!puedeEditar.value || !fila || !estadoEditable(fila)) return;

  modoFormulario.value = 'editar';
  servicioEditando.value = fila;
  usuarioNombre.value =
    usuarios.value.find((usuario) => usuario.id === fila.usuario_id)?.nombre ??
    '';
  formAbierto.value = true;
}

function abrirDuplicar(fila) {
  if (!puedeDuplicar.value || !fila) return;

  modoFormulario.value = 'duplicar';
  servicioEditando.value = fila;
  usuarioNombre.value =
    usuarios.value.find((usuario) => usuario.id === fila.usuario_id)?.nombre ??
    '';
  formAbierto.value = true;
  if (!usuarios.value.length) cargarUsuarios();
}

function abrirAcciones() {
  accionesAbierto.value = true;
}

function abrirUsuarioModal() {
  usuarioModalAbierto.value = true;

  if (!usuarios.value.length) {
    cargarUsuarios();
  }
}

function elegirUsuario(usuario) {
  formRef.value?.aplicarUsuario(usuario);
  usuarioNombre.value = usuario.nombre || usuario.id;
}

/** Guiño visual estándar tras modificar uno o varios registros. */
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

function mostrarErrorGuardado(error) {
  const mensaje =
    error?.body?.message ||
    error?.message ||
    'No se pudo guardar el servicio.';
  const code = error?.body?.code || error?.code;

  if (code === 'EXPEDIENTE_DUPLICADO') {
    swalAlert('warning', 'Expediente duplicado', mensaje);
    return;
  }

  if (code === 'SERVICIO_DUPLICADO') {
    swalAlert('warning', 'Id. interno duplicado', mensaje);
    return;
  }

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

async function guardar(payload) {
  guardando.value = true;
  let guardado = false;
  let idGuardado = '';

  try {
    if (modoFormulario.value === 'editar') {
      idGuardado =
        servicioEditando.value.id_servicio ?? servicioEditando.value.id;
      const actualizado = await serviciosService.actualizar(
        idGuardado,
        payload,
      );
      toastSuccess('Servicio actualizado', 'Los cambios se han guardado.');
      if (actualizado?.coordinadores_copiados > 0) {
        toastSuccess(
          'Coordinadores copiados',
          `${actualizado.coordinadores_copiados} copia(s) creada(s).`,
        );
      }
    } else {
      const creado = await serviciosService.crear(payload);
      idGuardado = creado?.id_servicio ?? creado?.id ?? '';
      await registrarCreador(creado, idGuardado);
      toastSuccess(
        modoFormulario.value === 'duplicar'
          ? 'Servicio duplicado'
          : 'Servicio creado',
        'El expediente se ha dado de alta.',
      );
      if (creado?.coordinadores_copiados > 0) {
        toastSuccess(
          'Coordinadores copiados',
          `${creado.coordinadores_copiados} copia(s) creada(s).`,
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
    html: `Los servicios seleccionados pasarán a estado <strong>ANUL</strong>. No se borran de la base de datos.`,
    confirmText: 'Sí, anular',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!aceptado) return;

  cargando.value = true;
  const fallos = [];

  for (const fila of filasSeleccionadas.value) {
    try {
      await serviciosService.actualizar(
        fila.id_servicio ?? fila.id,
        { estado_servicio: 'ANUL' },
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
  const estadoRegreso =
    config.servicios?.btnRecuperarServicios?.regresarEstado ?? 'CONFR';
  const esCopia = esCoordinador.value;

  if (esCopia && !fila.usuario_id) {
    await swalAlert(
      'error',
      'No se pudo recuperar el servicio',
      'No se pudo identificar la copia de coordinador.',
    );
    return;
  }

  const nombreCopia =
    etiquetas.value.usuarios?.[fila.usuario_id] || fila.usuario_id;
  const aceptado = await confirm({
    icon: 'question',
    title: '¿Recuperar servicio?',
    text: esCopia
      ? `La copia de coordinador de ${nombreCopia} pasará al estado ${estadoRegreso}. No se modifican las demás copias ni el servicio padre.`
      : `El servicio ${fila.expediente || ''} pasará al estado ${estadoRegreso}. Si tiene copias de coordinador, también se recuperarán.`,
    confirmText: 'Sí, recuperar',
    cancelText: 'Cancelar',
  });

  if (!aceptado) return;

  cargando.value = true;

  try {
    if (esCopia) {
      await serviciosService.cambiarEstadoCoordinador(
        id,
        fila.usuario_id,
        estadoRegreso,
      );
    } else {
      await serviciosService.actualizar(id, {
        estado_servicio: estadoRegreso,
      });
    }

    toastSuccess(
      'Servicio recuperado',
      `El estado se ha actualizado a ${estadoRegreso}.`,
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

async function cerrarAcciones() {
  accionesAbierto.value = false;

  const ids = [...idsAccionesPendientes];
  idsAccionesPendientes = [];

  // Refresca para ver los importes/estados que hayan cambiado y conserva la
  // selección para poder repetir la acción sin volver a marcar las filas.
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

onMounted(() => {
  cargarCatalogos();
  cargarUsuarios();
  cargar();
});

onBeforeUnmount(() => {
  peticionActual += 1;
  controlador?.abort();
  if (temporizadorBusqueda) clearTimeout(temporizadorBusqueda);
  if (temporizadorGuiño) clearTimeout(temporizadorGuiño);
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
      <div class="card-header card-no-border pb-0">
        <ServiciosToolbar
          :vista="vista"
          :modos="modos"
          :seleccionados="seleccion.length"
          :permisos="permisos"
          :loading="cargando"
          :busqueda="busqueda"
          :filtros-aplicados="hayFiltrosAplicados"
          :puede-aceptar-servicios="puedeAceptarServicios"
          @update:vista="cambiarVista"
          @update:busqueda="busqueda = $event"
          @nuevo="abrirNuevo"
          @aceptar="aceptarSeleccionados"
          @anular="anularSeleccionados"
          @acciones="abrirAcciones"
          @filtros="abrirFiltros"
          @refresh="cargar"
        />
      </div>

      <div class="card-body pt-3">
        <div
          v-if="vista === 'coordinadores' && permisos.crud"
          class="alert alert-info py-2"
          role="status"
        >
          La vista de coordinadores trabaja sobre cada copia.
          <strong>Recuperar</strong> devuelve solo la copia seleccionada a su
          estado anterior. Editar y Anular están deshabilitados; usa
          <strong>Acciones</strong> para recalcular o tarificar las copias.
        </div>

        <div v-if="errorCarga" class="alert alert-danger d-flex flex-wrap align-items-center gap-3" role="alert">
          <span class="flex-grow-1">{{ errorCarga }}</span>
          <button class="btn btn-sm btn-outline-danger" type="button" @click="cargar">
            <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
            Reintentar
          </button>
        </div>

        <ServiciosTable
          :filas="filas"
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
          :puede-recuperar="puedeRecuperar"
          :requiere-validacion-importe="requiereValidacionImporte"
          :destacados="filasDestacadas"
          @update:seleccion="seleccion = $event"
          @update:pagina="cambiarPagina"
          @update:limite="cambiarLimite"
          @editar="abrirEditar"
          @duplicar="abrirDuplicar"
          @recuperar="recuperarServicio"
          @detalle="abrirDetalle"
        />
      </div>
    </div>
  </div>

  <ServiciosFiltersModal
    v-if="filtrosAbiertos"
    :filtros="filtrosActivos"
    :clientes="clientes"
    :estados="estados"
    :usuarios="usuarios"
    :usuarios-loading="usuariosCargando"
    @close="filtrosAbiertos = false"
    @apply="aplicarFiltros"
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
    @open-usuarios="abrirUsuarioModal"
  />

  <ServicioUsuarioModal
    v-if="usuarioModalAbierto"
    :usuarios="usuarios"
    :loading="usuariosCargando"
    :error="usuariosError"
    :seleccionado="servicioEditando?.usuario_id ?? ''"
    @close="usuarioModalAbierto = false"
    @select="elegirUsuario"
    @search="cargarUsuarios"
  />

  <ServicioAccionesModal
    v-if="accionesAbierto"
    :filas="filasParaAcciones"
    :permisos="permisos"
    :es-coordinador="esCoordinador"
    :solo-tarificar="vista === 'coordinadores'"
    @close="cerrarAcciones"
    @done="accionesTerminadas"
  />

  <ServicioDetalleModal
    v-if="detalleAbierto && detalleServicio"
    :servicio="detalleServicio"
    :permisos="permisos"
    :etiquetas="etiquetas"
    :requiere-validacion-importe="requiereValidacionImporte"
    :nombres-usuarios="etiquetas.usuarios"
    :roles-usuarios="rolesUsuarios"
    :tarifas-usuarios="tarifasUsuarios"
    :es-coordinador="esCoordinador"
    @close="cerrarDetalle"
    @actualizado="alActualizarServicio"
  />
</template>
