<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import ModalShell from "@/components/ui/ModalShell.vue";
import ClickTooltip from "@/components/ui/ClickTooltip.vue";
import ServicioComentarioModal from "@/components/servicios/ServicioComentarioModal.vue";
import ServicioDetalleRemotoModal from "@/components/servicios/ServicioDetalleRemotoModal.vue";
import ServicioCantidadModal from "@/components/servicios/ServicioCantidadModal.vue";
import ServicioValorModal from "@/components/servicios/ServicioValorModal.vue";
import ServicioKmsModal from "@/components/servicios/ServicioKmsModal.vue";
import ServicioNumeroFacturaModal from "@/components/servicios/ServicioNumeroFacturaModal.vue";
import ServicioRecorridoModal from "@/components/servicios/ServicioRecorridoModal.vue";
import ServicioMedioModal from "@/components/servicios/ServicioMedioModal.vue";
import ServicioResultadoModal from "@/components/servicios/ServicioResultadoModal.vue";
import ServicioValoresRealesModal from "@/components/servicios/ServicioValoresRealesModal.vue";
import { useAuth } from "@/stores/auth";
import { useModalClose } from "@/composables/useModalClose";
import { usePanelConfig } from "@/stores/panelConfig";
import {
  alert as swalAlert,
  confirm,
  toastSuccess,
  toastWarning,
} from "@/composables/useSwal";
import { config } from "../../../config";
import {
  ahoraDatetimeApi,
  comentariosDeServicio,
  esServicioFacturable,
  esServicioPlus,
  esTarifaFijo,
  formatoImporte,
  formatearFechaApi,
  importeValidado,
  kmsOperarioInfo,
  metodoPagoDeServicio,
  nombreUsuario,
  notasDeServicio,
  numeroFacturaDeServicio,
  ocultaDetalleTarifa,
  otrosParametrosSinComentarios,
  reglasVistaTarifa,
  revelaDetalleTarifa,
  servicioFacturado,
} from "@/config/servicios";
import { serviciosService } from "@/services/api";

const props = defineProps({
  servicio: { type: Object, required: true },
  permisos: { type: Object, required: true },
  etiquetas: { type: Object, required: true },
  resultados: { type: Array, default: () => [] },
  requiereValidacionImporte: { type: Boolean, default: false },
  nombresUsuarios: { type: Object, default: () => ({}) },
  rolesUsuarios: { type: Object, default: () => ({}) },
  tarifasUsuarios: { type: Object, default: () => ({}) },
});

const emit = defineEmits(["close", "actualizado"]);

const { user } = useAuth();
const { panel: panelConfig } = usePanelConfig();
const shell = ref(null);
const comentarioShell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const servicioActual = ref({ ...props.servicio });
const aceptando = ref(false);
const comentarioAbierto = ref(false);
const guardandoComentario = ref(false);
const cantidadAbierta = ref(false);
const guardandoCantidad = ref(false);
const valorAbierto = ref(false);
const guardandoValor = ref(false);
const kmsAbierto = ref(false);
const guardandoKms = ref(false);
const validando = ref(false);
const retarificando = ref(false);
const retrocediendo = ref(false);
const facturaAbierta = ref(false);
const facturaModo = ref("crear");
const guardandoFactura = ref(false);
const valoresRealesAbierto = ref(false);
const guardandoValoresReales = ref(false);
const recorridoAbierto = ref(false);
const guardandoRecorrido = ref(false);
const medioAbierto = ref(false);
const guardandoMedio = ref(false);
const resultadoAbierto = ref(false);
const guardandoResultado = ref(false);
const origenRemotoAbierto = ref(false);
let desmontado = false;

onBeforeUnmount(() => {
  desmontado = true;
});

/** Cierra el detalle; si el modal no se desmonta, fuerza el cierre. */
function cerrar() {
  cerrarModal();

  setTimeout(() => {
    if (!desmontado) emit("close");
  }, 400);
}

function valor(dato) {
  if (dato === undefined || dato === null || dato === "") return "—";
  return dato;
}

function siNo(dato) {
  if (dato === true) return "Sí";
  if (dato === false) return "No";
  return "—";
}

function etiqueta(mapa, codigo, fallback = "—") {
  if (!codigo) return fallback;
  return mapa?.[codigo] || codigo;
}

const notas = computed(() => notasDeServicio(servicioActual.value));

/** Los PLUS son manuales: no se calculan, no se tarifican ni se editan aquí. */
const esPlus = computed(() => esServicioPlus(servicioActual.value));

const validado = computed(() => importeValidado(servicioActual.value));

/** `true` si el servicio tiene `otros_parametros.aceptacion`. */
function servicioAceptado(servicio) {
  const aceptacion = servicio?.otros_parametros?.aceptacion;

  if (aceptacion === true || aceptacion === "true") return true;
  if (!aceptacion || typeof aceptacion !== "object") return false;

  return Object.keys(aceptacion).length > 0;
}

const aceptado = computed(() => servicioAceptado(servicioActual.value));
const facturado = computed(() => servicioFacturado(servicioActual.value));
const numeroFactura = computed(() =>
  numeroFacturaDeServicio(servicioActual.value),
);
const metodoPago = computed(() => metodoPagoDeServicio(servicioActual.value));

/** `true` si el rol autenticado puede facturar (config.servicios.facturacion). */
function rolPuedeFacturar() {
  const roles = (config.servicios?.facturacion?.rolesPuedenFacturar ?? []).map(
    (rol) => String(rol).toUpperCase().trim(),
  );

  return roles.includes(
    String(user.value?.role ?? "")
      .toUpperCase()
      .trim(),
  );
}

const puedeFacturarServicio = computed(
  () => rolPuedeFacturar() && esServicioFacturable(servicioActual.value),
);

const puedeCambiarNumeroFactura = computed(
  () => rolPuedeFacturar() && facturado.value,
);

/** Reglas del botón 'Valores reales' (`config.servicios.importes`). */
const reglasValoresReales = computed(
  () => config.servicios?.importes?.btnCambiarValoresReales ?? {},
);

const estadoDestinoValoresReales = computed(() => {
  const estado = String(
    reglasValoresReales.value.estadoActualizar ?? "CALCU",
  ).trim();

  return estado || "CALCU";
});

/** Visible por rol y estado (SINCA) y solo si el importe no está validado. */
const puedeCambiarValoresReales = computed(() => {
  if (validado.value) return false;

  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const rol = normalizar(user.value?.role);
  const roles = (
    reglasValoresReales.value.soloVisibleParaRolesUsuarios ?? []
  ).map(normalizar);

  if (roles.length > 0 && !roles.includes(rol)) return false;
  if (props.permisos.crud !== true && rol !== "ADMIN") return false;

  const estados = (
    reglasValoresReales.value.soloVisibleEnEstadosServicio ?? []
  ).map(normalizar);
  const estado = normalizar(servicioActual.value.estado_servicio);

  if (estados.length > 0 && !estados.includes(estado)) return false;

  return true;
});

/** Reglas del enlace para cambiar el recorrido (`config.servicios.recorrido`). */
const reglasRecorrido = computed(() => config.servicios?.recorrido ?? {});

const puedeEditarRecorrido = computed(() => {
  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const rol = normalizar(user.value?.role);
  const roles = (
    reglasRecorrido.value.puedenActualizarRecorridoRoles ?? []
  ).map(normalizar);

  if (roles.length > 0 && !roles.includes(rol)) return false;
  if (props.permisos.crud !== true && rol !== "ADMIN") return false;

  const estados = (
    reglasRecorrido.value.visibleSoloEnEstadosServicio ?? []
  ).map(normalizar);
  const estado = normalizar(servicioActual.value.estado_servicio);

  if (estados.length > 0 && !estados.includes(estado)) return false;

  return true;
});

/** Reglas del enlace para cambiar el medio (`config.medios`). */
const puedeEditarMedio = computed(() => {
  if (props.permisos.crud !== true) return false;

  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const rol = normalizar(user.value?.role);
  const roles = (config.medios?.rolesPuedenCambiarMedios ?? []).map(normalizar);

  return roles.includes(rol);
});

function etiquetaMedio(medio) {
  if (medio === undefined || medio === null) return "─";

  const clave = String(medio).trim();
  if (!clave) return "─";

  return config.medios?.vehiculos?.[clave] ?? clave;
}

const edicionBloqueadaPorValidacion = computed(
  () =>
    config.servicios?.importes
      ?.ocultarIconosEdicionImportesYOtrosSiEsValidado === true &&
    validado.value,
);
const estadoActual = computed(() =>
  String(servicioActual.value?.estado_servicio ?? "")
    .toUpperCase()
    .trim(),
);

/** `true` si el estado actual est� en la lista indicada. */
function estadoEnLista(estados = []) {
  return (estados ?? [])
    .map((estado) => String(estado).toUpperCase().trim())
    .includes(estadoActual.value);
}

/** Reglas para cambiar el resultado desde el detalle (`config.servicios.edicion`). */
const reglasEdicion = computed(() => config.servicios?.edicion ?? {});

const puedeEditarResultado = computed(() => {
  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const rol = normalizar(user.value?.role);
  const roles = (
    reglasEdicion.value.rolesPuedeCambiarResultadoEnDetalle ?? []
  ).map(normalizar);

  if (roles.length > 0 && !roles.includes(rol)) return false;
  if (props.permisos.crud !== true && rol !== "ADMIN") return false;
  if (esPlus.value) return false;

  if (
    reglasEdicion.value.bloquearCambioResultadoSiValidado === true &&
    validado.value
  ) {
    return false;
  }

  if (
    reglasEdicion.value.bloquearCambioResultadoSiAceptado === true &&
    aceptado.value
  ) {
    return false;
  }

  if (estadoEnLista(reglasEdicion.value.estadosBloqueanCambioResultado)) {
    return false;
  }

  return true;
});

/** El job Resolver exige `calcula_servicios` (ADMIN entra siempre). */
const puedeResolverResultado = computed(() => {
  const rol = String(user.value?.role ?? "")
    .toUpperCase()
    .trim();

  return props.permisos.calcula === true || rol === "ADMIN";
});
const importeVisible = computed(
  () => !props.requiereValidacionImporte || validado.value,
);
const infoKms = computed(() => kmsOperarioInfo(servicioActual.value));
const reglasTarifa = computed(() =>
  reglasVistaTarifa(servicioActual.value.usuario_id, props.tarifasUsuarios),
);

/** `true` si la tarifa del usuario del servicio oculta ese campo. */
function campoOculto(label) {
  if (revelaDetalleTarifa(user.value?.role, label)) return false;
  return ocultaDetalleTarifa(reglasTarifa.value, label);
}

const puedeEditarKms = computed(() => {
  if (edicionBloqueadaPorValidacion.value) return false;
  if (!infoKms.value) return false;

  const rolesPermitidos =
    config.servicios?.importes?.tiposTarifaCambiarImporteKms ?? [];
  const rol = String(user.value?.role ?? "")
    .toUpperCase()
    .trim();

  return rolesPermitidos
    .map((item) => String(item).toUpperCase())
    .includes(rol);
});

const puedeEditarCantidad = computed(
  () =>
    props.permisos.crud === true &&
    !esPlus.value &&
    !edicionBloqueadaPorValidacion.value,
);
/** `true` si el propietario tiene tarifa FIJO (cálculo cantidad ↔ valor). */
const esFijoPropietario = computed(
  () =>
    !esPlus.value && esTarifaFijo(servicioActual.value, props.tarifasUsuarios),
);
const puedeEditarValorServicio = computed(
  () =>
    props.permisos.puedeCambiarValorServicio === true &&
    !esPlus.value &&
    !edicionBloqueadaPorValidacion.value,
);

const camposKms = computed(() => {
  const info = infoKms.value;
  if (!info) return [];

  const valorPorKm =
    info.kms_val_un === undefined ||
    info.kms_val_un === null ||
    info.kms_val_un === ""
      ? "—"
      : `${formatoImporte(info.kms_val_un)}/km`;

  return [
    {
      label: "Kms por ruta",
      value: valor(info.kms_calculado),
      accion: "kms",
    },
    { label: "Kms a descontar", value: valor(info.kms_a_descontar) },
    { label: "Kms operario (a pagar)", value: valor(info.kms_operario) },
    {
      label: "Valor kms operario (a pagar)",
      value: formatoImporte(info.valor_kms_operario),
      pendiente: !importeVisible.value,
    },
    { label: "Tarifa KMS", value: valor(info.tarifa_kms) },
    { label: "Valor por km", value: valorPorKm },
    { label: "Es km 0", value: siNo(info.es_km0) },
  ];
});

const puedeValidar = computed(() => {
  if (!user.value || validado.value) return false;
  if (
    estadoEnLista(
      config.servicios?.importes?.ocultarBotonValidarImporteEstadoServicio,
    )
  ) {
    return false;
  }

  const normalizar = (valor) => String(valor ?? "").toUpperCase();
  const rolUsuario = normalizar(user.value.role);
  const rolesValidadores =
    config.servicios?.importes?.rolesPuedenValidarImportes ?? [];

  if (!rolesValidadores.map(normalizar).includes(rolUsuario)) return false;

  const rolServicio = normalizar(
    props.rolesUsuarios?.[servicioActual.value.usuario_id],
  );
  const rolesMostrar =
    config.servicios?.importes?.mostrarBotonSoloEnRoles ?? [];

  return rolesMostrar.map(normalizar).includes(rolServicio);
});

/** Re-tarificar solo si hay permiso, no es PLUS y el estado lo permite. */
const puedeRetarificar = computed(() => {
  if (!props.permisos.tarifica || esPlus.value) return false;
  if (edicionBloqueadaPorValidacion.value) return false;

  return !estadoEnLista(
    config.servicios?.btnRetarificar?.OcultarEnEstadosServicio,
  );
});

const PLATAFORMAS_ORIGEN_FALLBACK = [
  "EFIWEB",
  "INVESFLEET",
  "RACC-FLOTA",
  "RACE-IAS",
  "RACE-IAS-25",
];

/** El botón solo se muestra al rol indicado y en plataformas consultables. */
const puedeVerOrigenRemoto = computed(() => {
  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const roles = (config.servicios?.btnDetalleRemotoVisibleRoles ?? []).map(
    normalizar,
  );
  const rolActual = normalizar(user.value?.role);

  if (!roles.includes(rolActual)) return false;

  const expediente = String(servicioActual.value?.expediente ?? "").trim();
  const plataforma = normalizar(servicioActual.value?.plataforma);

  if (!expediente || !plataforma) return false;

  const configuradas = panelConfig.value?.otros?.plataformasConAPIExtraccion;
  const permitidas = (
    Array.isArray(configuradas) && configuradas.length
      ? configuradas
      : PLATAFORMAS_ORIGEN_FALLBACK
  ).map(normalizar);

  return permitidas.includes(plataforma);
});
const usuarioEjecutor = computed(() =>
  nombreUsuario(servicioActual.value.usuario_id, props.nombresUsuarios),
);

const grupos = computed(() => {
  const servicio = servicioActual.value;
  const etiquetas = props.etiquetas;
  const fechaCreacion = [servicio.fecha_creacion, servicio.hora_creacion]
    .filter(Boolean)
    .join(" ");

  return [
    {
      titulo: "Identificación",
      campos: [
        { label: "Expediente", value: valor(servicio.expediente) },
        { label: "Id. interno", value: valor(servicio.id_interno) },
        { label: "Id. servicio", value: valor(servicio.id_servicio) },
        { label: "Plataforma", value: valor(servicio.plataforma) },
        {
          label: "Estado",
          value: etiqueta(
            etiquetas.estados,
            servicio.estado_servicio,
            "-Sin estado-",
          ),
        },
        {
          label: "Resultado",
          value: etiqueta(
            etiquetas.resultados,
            servicio.tipo_servicio,
            "-UND-",
          ),
          accion: "resultado",
        },
        {
          label: "Fecha ejecución",
          value: formatearFechaApi(servicio.fecha_expediente),
        },
        {
          label: "Fecha finalizado",
          value: formatearFechaApi(servicio.fecha_finalizado),
        },
        {
          label: "Fecha creación",
          value: fechaCreacion ? formatearFechaApi(fechaCreacion) : "—",
        },
        { label: "Mes expediente", value: valor(servicio.mes_expediente) },
      ],
    },
    {
      titulo: "Cliente y usuario",
      campos: [
        { label: "Cliente", value: valor(servicio.cliente) },
        { label: "Nombre cliente", value: valor(servicio.nombre_cliente) },
        {
          label: "Usuario ejecutor",
          value: `${usuarioEjecutor.value} (${valor(servicio.usuario_id)})`,
        },
        { label: "Id. usuario interno", value: valor(servicio.pl_user_id) },
        { label: "Base de salida", value: valor(servicio.base_salida) },
      ],
    },
    {
      titulo: "Recogida y entrega",
      campos: [
        { label: "Ref. recogida", value: valor(servicio.ref_recogida) },
        {
          label: "Población recogida",
          value: valor(servicio.recogida_localidad),
        },
        {
          label: "Provincia recogida",
          value: valor(servicio.recogida_provincia),
        },
        { label: "Ref. entrega", value: valor(servicio.ref_entrega) },
        {
          label: "Población destino",
          value: valor(servicio.destino_localidad),
        },
        {
          label: "Provincia destino",
          value: valor(servicio.destino_provincia),
        },
        {
          label: "Recorrido",
          value: etiqueta(config.recorridos, servicio.recorrido, "-"),
          accion: "recorrido",
        },
        {
          label: "Medio",
          value: etiquetaMedio(servicio.otros_parametros?.medio),
          accion: "medio",
        },
      ],
    },
    {
      titulo: "Vehículo",
      campos: [
        { label: "Vehículo", value: valor(servicio.vehiculo) },
        {
          label: "Tipo VHC",
          value: etiqueta(etiquetas.vehiculos, servicio.tipo_vhc, "-Descon.-"),
        },
        { label: "Matrícula", value: valor(servicio.matricula) },
      ],
    },
  ];
});

const gruposImportes = computed(() => {
  const servicio = servicioActual.value;
  const etiquetas = props.etiquetas;
  const campos = [
    {
      label: "Cantidad",
      value: valor(servicio.cantidad),
      accion: "cantidad",
      oculto: campoOculto("Cantidad"),
    },
  ];
  const monetario = (label, dato) => ({
    label,
    value: formatoImporte(dato),
    pendiente: !importeVisible.value,
    oculto: campoOculto(label),
  });

  if (props.permisos.verImporte) {
    campos.push({
      ...monetario("Valor del servicio (a pagar)", servicio.valor_servicio),
      accion: "valor-servicio",
    });
  }

  if (props.permisos.verValorFijo) {
    campos.push(monetario("Valor fijo (a pagar)", servicio.valor_fijo));
  }

  if (props.permisos.verValorKms) {
    campos.push(monetario("Valor kms (de plataforma)", servicio.valor_kms));
  }

  if (props.permisos.verValorReal) {
    campos.push(monetario("Valor real (de plataforma)", servicio.valor_real));
  }

  campos.push(
    {
      label: "Kms (de plataforma)",
      value: valor(servicio.kms),
      oculto: campoOculto("Kms"),
    },
    {
      label: "Tarifa (DNF)",
      value: etiqueta(etiquetas.tarifas, servicio.dnf, "-Desc-"),
    },
    { label: "Tarifa aplicada", value: valor(servicio.tarifa_aplicada) },
    {
      label: "Cód. tarifa Eficalia",
      value: valor(servicio.cod_tarifa_eficalia),
    },
    { label: "En factura/Pagado", value: siNo(servicio.en_factura) },
    {
      label: "Aviso clasificación",
      value: valor(servicio.aviso_clasificacion),
      oculto: campoOculto("Aviso clasificación"),
    },
  );

  return campos;
});

function jsonTexto(dato) {
  if (dato === undefined || dato === null) return "";
  if (typeof dato === "string") return dato.trim();
  if (typeof dato === "object" && Object.keys(dato).length === 0) return "";
  return JSON.stringify(dato, null, 2);
}

const otrosTexto = computed(() =>
  jsonTexto(otrosParametrosSinComentarios(servicioActual.value)),
);
const notasServicioTexto = computed(() =>
  jsonTexto(servicioActual.value.notas_servicio),
);

const comentarios = computed(() =>
  comentariosDeServicio(servicioActual.value, user.value?.idUsInterno),
);

const puedeAceptar = computed(() => {
  if (props.permisos.puedeAceptarServicio !== true) return false;

  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const estado = normalizar(servicioActual.value.estado_servicio);

  if (["ACEPT", "ANUL", "FACTU"].includes(estado)) return false;

  const requiereImporteValidado =
    config.servicios?.btnAceptarServicioSoloVisible?.importeServicioValidado ===
    true;

  if (!requiereImporteValidado) return true;

  const rolesRestringidos = (
    config.servicios?.rolesNecesitanValidacionParaVerImporte ?? []
  ).map(normalizar);
  const rolViewer = normalizar(user.value?.role);

  if (!rolesRestringidos.includes(rolViewer)) return true;

  return validado.value;
});

/** Aceptación forzada del servicio: solo roles configurados y con validación. */
const puedeAceptarForzado = computed(() => {
  const reglas = config.servicios?.btnAceptarServicioForzado;
  if (!reglas) return false;

  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const rol = normalizar(user.value?.role);
  const roles = (reglas.soloVisibleEnRoles ?? []).map(normalizar);

  if (roles.length > 0 && !roles.includes(rol)) return false;
  if (props.permisos.puedeAceptarServicio !== true && rol !== "ADMIN") {
    return false;
  }

  const estado = normalizar(servicioActual.value.estado_servicio);

  if (["ACEPT", "ANUL", "FACTU"].includes(estado)) return false;

  if (reglas.visibleCuandoImporteValidado === true && !validado.value) {
    return false;
  }

  return true;
});

/** Retroceder la validación solo si el importe está validado y el rol lo permite. */
const puedeRetrocederValidacion = computed(() => {
  if (!validado.value) return false;

  const normalizar = (valor) =>
    String(valor ?? "")
      .toUpperCase()
      .trim();
  const roles = (
    config.servicios?.btnRetrocederImportesAceptados
      ?.soloVisibleParaRolesUsuarios ?? []
  ).map(normalizar);

  return roles.includes(normalizar(user.value?.role));
});

function formatearComentarioFecha(fecha) {
  if (!fecha) return "";
  const valorFecha = new Date(fecha);
  return Number.isNaN(valorFecha.getTime())
    ? ""
    : valorFecha.toLocaleString("es-ES");
}

async function aceptarServicio() {
  if (aceptando.value) return;

  const importe = props.permisos.verImporte
    ? `Se aceptará el servicio por <strong>${formatoImporte(
        servicioActual.value.valor_servicio,
      )}</strong>.`
    : "Se aceptará este servicio.";

  const aceptado = await confirm({
    icon: "warning",
    title: "¿Aceptar el servicio?",
    html: `${importe} Una vez aceptado no se podrá cambiar el estado.`,
    confirmText: "Sí, aceptar",
    cancelText: "Cancelar",
    danger: true,
  });

  if (!aceptado) return;

  aceptando.value = true;
  let actualizado = false;

  try {
    await serviciosService.aceptar(
      servicioActual.value.id_servicio ?? servicioActual.value.id,
    );
    actualizado = true;
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo aceptar el servicio",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    aceptando.value = false;
  }

  if (actualizado) {
    await nextTick();
    toastSuccess("Servicio aceptado", "El estado se ha actualizado a ACEPT.");
    emit(
      "actualizado",
      servicioActual.value.id_servicio ?? servicioActual.value.id,
      true,
    );
    cerrar();
  }
}

/**
 * Aceptación forzada por ADMIN: acepta el servicio en nombre de su
 * propietario. Doble confirmación y se cierra el modal al terminar.
 */
async function aceptarServicioForzado() {
  if (aceptando.value || !puedeAceptarForzado.value) return;

  const expediente =
    servicioActual.value.expediente ||
    servicioActual.value.id_servicio ||
    servicioActual.value.id ||
    "";

  const primera = await confirm({
    icon: "warning",
    title: "¿Estás seguro de aceptar forzado?",
    html: `Vas a aceptar los importes del servicio <strong>${expediente}</strong>. ¿Deseas continuar?`,
    confirmText: "Continuar",
    cancelText: "Cancelar",
  });

  if (!primera) return;

  const segunda = await confirm({
    icon: "warning",
    title: "¿Realmente desea aceptar el servicio?",
    html: "Sugerimos avisar antes al propietario de este servicio de este cambio forzado. Pulsa 'Aceptar' para continuar.",
    confirmText: "Aceptar",
    cancelText: "Cancelar",
    danger: true,
  });

  if (!segunda) return;

  aceptando.value = true;
  let actualizado = false;

  try {
    await serviciosService.aceptar(
      servicioActual.value.id_servicio ?? servicioActual.value.id,
    );
    actualizado = true;
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo aceptar el servicio",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    aceptando.value = false;
  }

  if (actualizado) {
    await nextTick();
    toastSuccess(
      "Servicio aceptado (forzado)",
      "El estado se ha actualizado a ACEPT.",
    );
    emit(
      "actualizado",
      servicioActual.value.id_servicio ?? servicioActual.value.id,
      true,
    );
    cerrar();
  }
}

async function retrocederValidacion() {
  if (retrocediendo.value || !puedeRetrocederValidacion.value) return;

  const expediente =
    servicioActual.value.expediente ||
    servicioActual.value.id_servicio ||
    servicioActual.value.id ||
    "servicio";
  const estadoRegreso =
    config.servicios?.btnRetrocederImportesAceptados?.regresarEstado ?? "CONFR";

  const primera = await confirm({
    icon: "warning",
    title: "¿Retroceder importes validados?",
    html: `El servicio <strong>${expediente}</strong> pasará al estado <strong>${estadoRegreso}</strong> y se eliminará su validación.`,
    confirmText: "Sí, retroceder",
    cancelText: "Cancelar",
    danger: true,
  });

  if (!primera) return;

  const segunda = await confirm({
    icon: "warning",
    title: "¿Confirmas definitivamente?",
    text: "Esta acción eliminará la validación de importes del servicio. No se puede deshacer.",
    confirmText: "Sí, confirmar retroceso",
    cancelText: "Cancelar",
    danger: true,
  });

  if (!segunda) return;

  retrocediendo.value = true;

  try {
    const otros = {
      ...(servicioActual.value.otros_parametros &&
      typeof servicioActual.value.otros_parametros === "object" &&
      !Array.isArray(servicioActual.value.otros_parametros)
        ? servicioActual.value.otros_parametros
        : {}),
    };
    delete otros.validacion;

    const id = servicioActual.value.id_servicio ?? servicioActual.value.id;
    await serviciosService.actualizar(id, {
      estado_servicio: estadoRegreso,
      otros_parametros: otros,
    });

    servicioActual.value = {
      ...servicioActual.value,
      estado_servicio: estadoRegreso,
      otros_parametros: otros,
    };

    toastSuccess(
      "Validación revertida",
      `El servicio vuelve al estado ${estadoRegreso}.`,
    );
    emit("actualizado", id, true);
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo retroceder la validación",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    retrocediendo.value = false;
  }
}

function abrirComentario() {
  comentarioAbierto.value = true;
}

async function guardarComentario(texto) {
  if (guardandoComentario.value) return;

  guardandoComentario.value = true;
  let guardado = false;

  try {
    const respuesta = await serviciosService.agregarComentario(
      servicioActual.value.id_servicio ?? servicioActual.value.id,
      texto,
    );

    servicioActual.value = {
      ...servicioActual.value,
      otros_parametros: {
        ...(servicioActual.value.otros_parametros ?? {}),
        comentarios: Array.isArray(respuesta?.comentarios)
          ? respuesta.comentarios
          : [],
      },
    };

    guardado = true;
    toastSuccess("Comentario guardado", "Solo tú puedes ver este comentario.");
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo guardar el comentario",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    guardandoComentario.value = false;
  }

  if (guardado) {
    await nextTick();
    comentarioShell.value?.cerrar?.();
    emit(
      "actualizado",
      servicioActual.value.id_servicio ?? servicioActual.value.id,
    );
  }
}

async function recargarDetalle() {
  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;

  try {
    const fila = await serviciosService.obtener(id);
    if (fila) servicioActual.value = { ...servicioActual.value, ...fila };
  } catch {
    // Se mantienen los datos locales si falla la recarga.
  }
}

/** Redondea a 2 decimales. */
function redondear2(valor) {
  return Math.round((Number(valor) || 0) * 100) / 100;
}

/**
 * Valor fijo del servicio para el cálculo con tarifa FIJO.
 * Devuelve `null` si no es válido (> 0).
 */
function valorFijoValido() {
  const valorFijo = Number(servicioActual.value.valor_fijo);

  return Number.isFinite(valorFijo) && valorFijo > 0 ? valorFijo : null;
}

async function avisarSinValorFijo(id, abrirModal) {
  await swalAlert(
    "warning",
    "Sin valor fijo",
    "El servicio no tiene un valor fijo válido (> 0); no se puede calcular automáticamente.",
  );
  abrirModal.value = false;
}

async function guardarCantidad(cantidad) {
  if (guardandoCantidad.value) return;

  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;
  const cambios = { cantidad };

  if (esFijoPropietario.value) {
    const valorFijo = valorFijoValido();

    if (valorFijo === null) {
      await avisarSinValorFijo(id, cantidadAbierta);
      return;
    }

    cambios.valor_servicio = redondear2(cantidad * valorFijo);
  }

  guardandoCantidad.value = true;

  try {
    const actualizado = await serviciosService.actualizar(id, cambios);
    servicioActual.value = {
      ...servicioActual.value,
      ...cambios,
      ...(actualizado && typeof actualizado === "object" ? actualizado : {}),
    };
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo cambiar la cantidad",
      error?.message || "Inténtalo de nuevo.",
    );
    guardandoCantidad.value = false;
    return;
  }

  cantidadAbierta.value = false;

  if (esFijoPropietario.value) {
    toastSuccess(
      "Cantidad actualizada",
      "Se ha recalculado el valor del servicio (cantidad × valor fijo).",
    );
  } else {
    toastSuccess(
      "Cantidad actualizada",
      "Recuerda tarificar si necesitas recalcular el valor del servicio.",
    );
  }

  emit("actualizado", id, true);
  guardandoCantidad.value = false;
}

async function guardarValorServicio(valorServicio) {
  if (guardandoValor.value) return;

  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;
  const esFijo = esFijoPropietario.value;
  let valorFijo = null;

  if (esFijo) {
    valorFijo = valorFijoValido();

    if (valorFijo === null) {
      await avisarSinValorFijo(id, valorAbierto);
      return;
    }
  }

  guardandoValor.value = true;

  try {
    if (esFijo) {
      const cambios = {
        valor_servicio: valorServicio,
        cantidad: redondear2(valorServicio / valorFijo),
      };
      const actualizado = await serviciosService.actualizar(id, cambios);

      servicioActual.value = {
        ...servicioActual.value,
        ...cambios,
        ...(actualizado && typeof actualizado === "object" ? actualizado : {}),
      };
    } else {
      const respuesta = await serviciosService.cambiarValorServicio(
        id,
        valorServicio,
      );

      if (respuesta?.servicio) {
        servicioActual.value = {
          ...servicioActual.value,
          ...respuesta.servicio,
        };
      } else {
        servicioActual.value = {
          ...servicioActual.value,
          valor_servicio: valorServicio,
        };
      }
    }
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo cambiar el valor",
      error?.message || "Inténtalo de nuevo.",
    );
    guardandoValor.value = false;
    return;
  }

  valorAbierto.value = false;

  if (esFijo) {
    toastSuccess(
      "Valor actualizado",
      "Se ha recalculado la cantidad (valor ÷ valor fijo).",
    );
  } else {
    toastSuccess("Valor actualizado", "El valor del servicio se ha guardado.");
  }

  emit("actualizado", id, true);
  guardandoValor.value = false;
}

async function guardarKms(kms) {
  if (guardandoKms.value) return;

  const info = infoKms.value;
  if (!info?.tarifa_kms) return;

  guardandoKms.value = true;

  try {
    await serviciosService.tarificarKms(
      servicioActual.value.id,
      info.tarifa_kms,
      kms,
    );
    await recargarDetalle();
    kmsAbierto.value = false;
    toastSuccess(
      "Kms actualizados",
      "Se ha recalculado el importe de los kms.",
    );
    emit(
      "actualizado",
      servicioActual.value.id_servicio ?? servicioActual.value.id,
      true,
    );
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudieron cambiar los kms",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    guardandoKms.value = false;
  }
}

async function validarImportes() {
  if (!puedeValidar.value || validando.value) return;

  const aceptado = await confirm({
    icon: "question",
    title: "¿Validar los importes?",
    text: "El servicio quedará validado.",
    confirmText: "Sí, validar",
    cancelText: "Cancelar",
  });

  if (!aceptado) return;

  validando.value = true;

  try {
    const id = servicioActual.value.id_servicio ?? servicioActual.value.id;
    const respuesta = await serviciosService.validarImportes(id);

    if (respuesta?.servicio) {
      servicioActual.value = {
        ...servicioActual.value,
        ...respuesta.servicio,
      };
    } else {
      await recargarDetalle();
    }

    toastSuccess("Importes validados", "La validación se ha guardado.");
    emit("actualizado", id, true);
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudieron validar los importes",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    validando.value = false;
  }
}

async function retarificar() {
  if (retarificando.value || !puedeRetarificar.value) return;

  const aceptado = await confirm({
    icon: "question",
    title: "¿Re-tarificar el servicio?",
    text: "Se ejecutará la tarificación con forzar=true y se actualizarán los importes.",
    confirmText: "Sí, re-tarificar",
    cancelText: "Cancelar",
  });

  if (!aceptado) return;

  retarificando.value = true;
  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;

  try {
    const respuesta = await serviciosService.tarificar(id, { forzar: true });

    if (respuesta?.servicio) {
      servicioActual.value = {
        ...servicioActual.value,
        ...respuesta.servicio,
      };
    } else {
      await recargarDetalle();
    }

    const tarificados = Number(respuesta?.resultado?.tarificados ?? 0);

    if (tarificados > 0) {
      toastSuccess(
        "Servicio re-tarificado",
        "Los importes se han recalculado.",
      );
    } else {
      toastWarning(
        "Servicio re-tarificado",
        "No se tarificó: la tarifa se gestiona manualmente o el servicio se omitió.",
      );
    }

    emit("actualizado", id, true);
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo re-tarificar",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    retarificando.value = false;
  }
}

function abrirFacturarServicio() {
  facturaModo.value = "crear";
  facturaAbierta.value = true;
}

function abrirCambiarNumeroFactura() {
  facturaModo.value = "cambiar";
  facturaAbierta.value = true;
}

/**
 * Factura el servicio o cambia el número/método de factura/pago.
 * Sobrescribe `otros_parametros.facturacion` con número, método, usuario y fecha.
 */
async function guardarNumeroFactura({ numero, metodo }) {
  if (guardandoFactura.value) return;

  const esCrear = facturaModo.value === "crear";
  const expediente =
    servicioActual.value.expediente ||
    servicioActual.value.id_servicio ||
    servicioActual.value.id ||
    "";

  const confirmado = await confirm({
    icon: "warning",
    title: esCrear
      ? "¿Facturar el servicio?"
      : "¿Cambiar número y método de factura/pago?",
    html: esCrear
      ? `El servicio <strong>${expediente}</strong> pasará a estado <strong>FACTU</strong> con el número <strong>${numero}</strong> y método de pago <strong>${metodo}</strong>.`
      : `El número de factura/pago del servicio <strong>${expediente}</strong> pasará a <strong>${numero}</strong> y el método de pago a <strong>${metodo}</strong>.`,
    confirmText: esCrear ? "Sí, facturar" : "Sí, cambiar",
    cancelText: "Cancelar",
    danger: esCrear,
  });

  if (!confirmado) return;

  guardandoFactura.value = true;
  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;

  try {
    const otrosBase =
      servicioActual.value.otros_parametros &&
      typeof servicioActual.value.otros_parametros === "object" &&
      !Array.isArray(servicioActual.value.otros_parametros)
        ? { ...servicioActual.value.otros_parametros }
        : {};
    const otros = {
      ...otrosBase,
      facturacion: {
        numero,
        metodo,
        facturado_por: {
          id_usuario: user.value?.id ?? "",
          nombre: String(user.value?.name ?? "").toUpperCase(),
        },
        fecha: ahoraDatetimeApi(),
      },
    };
    const cambios = {
      en_factura: true,
      otros_parametros: otros,
    };

    if (esCrear) cambios.estado_servicio = "FACTU";

    const respuesta = await serviciosService.actualizar(id, cambios);
    const actualizado =
      respuesta?.servicio && typeof respuesta.servicio === "object"
        ? respuesta.servicio
        : null;

    servicioActual.value = {
      ...servicioActual.value,
      ...cambios,
      ...(actualizado ?? {}),
    };
    facturaAbierta.value = false;

    await nextTick();
    toastSuccess(
      esCrear ? "Servicio facturado" : "Factura/pago actualizado",
      esCrear
        ? "El estado se ha actualizado a FACTU."
        : "Se han actualizado el número y el método de pago.",
    );
    emit("actualizado", id, true);
  } catch (error) {
    await swalAlert(
      "error",
      esCrear
        ? "No se pudo facturar el servicio"
        : "No se pudo cambiar el número",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    guardandoFactura.value = false;
  }
}

/**
 * Guarda manualmente valor_real, kms y valor_kms y pasa el servicio al estado
 * configurado (CALCU). Pide confirmación avisando de que no se podrá repetir.
 */
async function guardarValoresReales(valores) {
  if (guardandoValoresReales.value) return;

  const estadoDestino = estadoDestinoValoresReales.value;
  const etiquetaEstado =
    props.etiquetas?.estados?.[estadoDestino] ?? estadoDestino;
  const confirmado = await confirm({
    icon: "warning",
    title: "¿Cambiar los valores reales?",
    html: `Se guardarán el <strong>valor real</strong>, los <strong>kms</strong> y el <strong>valor kms</strong>. El servicio pasará al estado <strong>${etiquetaEstado}</strong> y estos valores ya no se podrán cambiar de nuevo (solo a través de la base de datos).`,
    confirmText: "Sí, cambiar",
    cancelText: "Cancelar",
    danger: true,
  });

  if (!confirmado) return;

  guardandoValoresReales.value = true;
  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;

  try {
    const cambios = {
      valor_real: valores.valor_real,
      kms: valores.kms,
      valor_kms: valores.valor_kms,
      estado_servicio: estadoDestino,
    };
    const respuesta = await serviciosService.actualizar(id, cambios);
    const actualizado =
      respuesta?.servicio && typeof respuesta.servicio === "object"
        ? respuesta.servicio
        : null;

    servicioActual.value = {
      ...servicioActual.value,
      ...cambios,
      ...(actualizado ?? {}),
    };
    valoresRealesAbierto.value = false;

    await nextTick();
    toastSuccess(
      "Valores reales actualizados",
      `El servicio pasa al estado ${etiquetaEstado}.`,
    );
    emit("actualizado", id, true);
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudieron cambiar los valores reales",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    guardandoValoresReales.value = false;
  }
}

async function guardarMedio(medio) {
  if (guardandoMedio.value) return;

  const clave = String(medio ?? "").trim();
  if (!clave) {
    await swalAlert(
      "error",
      "No se pudo cambiar el medio",
      "Selecciona un medio válido.",
    );
    return;
  }

  guardandoMedio.value = true;

  try {
    const actuales =
      servicioActual.value.otros_parametros &&
      typeof servicioActual.value.otros_parametros === "object" &&
      !Array.isArray(servicioActual.value.otros_parametros)
        ? { ...servicioActual.value.otros_parametros }
        : {};
    const otros = { ...actuales, medio: clave };
    const id = servicioActual.value.id_servicio ?? servicioActual.value.id;
    const respuesta = await serviciosService.actualizar(id, {
      otros_parametros: otros,
    });
    const actualizado =
      respuesta && typeof respuesta === "object" ? respuesta : {};

    servicioActual.value = {
      ...servicioActual.value,
      ...actualizado,
      otros_parametros:
        actualizado.otros_parametros &&
        typeof actualizado.otros_parametros === "object" &&
        !Array.isArray(actualizado.otros_parametros)
          ? actualizado.otros_parametros
          : otros,
    };
    medioAbierto.value = false;

    await nextTick();
    toastSuccess("Medio actualizado", "El medio se ha guardado.");
    emit("actualizado", id, true);
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo cambiar el medio",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    guardandoMedio.value = false;
  }
}

/**
 * Cambia el recorrido del servicio y, si se marca, lo tarifica después con
 * forzar=true. Pide confirmación previa.
 */
async function guardarRecorrido({ recorrido, tarificar }) {
  if (guardandoRecorrido.value) return;

  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;
  const etiquetaRecorrido = etiqueta(config.recorridos, recorrido, recorrido);
  const avisoTarifa = tarificar
    ? " Después se tarificará el servicio con <strong>forzar=true</strong>."
    : "";
  const confirmado = await confirm({
    icon: "warning",
    title: "¿Cambiar el recorrido?",
    html: `El recorrido pasará a <strong>${etiquetaRecorrido}</strong>.${avisoTarifa}`,
    confirmText: "Sí, cambiar",
    cancelText: "Cancelar",
    danger: true,
  });

  if (!confirmado) return;

  guardandoRecorrido.value = true;

  try {
    const respuesta = await serviciosService.actualizar(id, { recorrido });
    const actualizado =
      respuesta?.servicio && typeof respuesta.servicio === "object"
        ? respuesta.servicio
        : null;

    servicioActual.value = {
      ...servicioActual.value,
      recorrido,
      ...(actualizado ?? {}),
    };
    recorridoAbierto.value = false;

    let tarificado = false;

    if (tarificar) {
      try {
        const respTarifa = await serviciosService.tarificar(id, {
          forzar: true,
        });

        if (respTarifa?.servicio) {
          servicioActual.value = {
            ...servicioActual.value,
            ...respTarifa.servicio,
          };
        } else {
          await recargarDetalle();
        }

        tarificado = true;
      } catch (errorTarifa) {
        await swalAlert(
          "error",
          "Recorrido actualizado, pero no se pudo tarificar",
          errorTarifa?.message || "Inténtalo de nuevo.",
        );
      }
    }

    await nextTick();

    if (tarificado) {
      toastSuccess(
        "Recorrido actualizado y tarificado",
        "El servicio se ha tarificado con el nuevo recorrido.",
      );
    } else {
      toastSuccess("Recorrido actualizado", "El recorrido se ha guardado.");
    }

    emit("actualizado", id, true);
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo cambiar el recorrido",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    guardandoRecorrido.value = false;
  }
}

const MAX_REINTENTOS_RESOLVER = 3;
const ESPERA_REINTENTO_RESOLVER_MS = 4000;

function esperarResolucion(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Cambia el resultado (`tipo_servicio`) y, si se marca, ejecuta después el
 * job Resolver (`POST /servicios/resolver-servicio`) con reintentos si el
 * lock está ocupado. Pide confirmación previa.
 */
async function guardarResultado({ tipo_servicio, resolver }) {
  if (guardandoResultado.value) return;

  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;
  const resultadoAnterior = etiqueta(
    props.etiquetas?.resultados,
    servicioActual.value.tipo_servicio,
    "-UND-",
  );
  const resultadoNuevo = etiqueta(
    props.etiquetas?.resultados,
    tipo_servicio,
    tipo_servicio,
  );
  const avisoResolver = resolver
    ? " Después se ejecutará el job <strong>Resolver</strong>."
    : "";
  const confirmado = await confirm({
    icon: "warning",
    title: "¿Cambiar el resultado?",
    html: `El resultado pasará de <strong>${resultadoAnterior}</strong> a <strong>${resultadoNuevo}</strong>.${avisoResolver}`,
    confirmText: "Sí, cambiar",
    cancelText: "Cancelar",
    danger: true,
  });

  if (!confirmado) return;

  guardandoResultado.value = true;

  try {
    const actualizado = await serviciosService.actualizar(id, {
      tipo_servicio,
    });
    const datos =
      actualizado && typeof actualizado === "object" ? actualizado : {};
    servicioActual.value = {
      ...servicioActual.value,
      tipo_servicio,
      ...datos,
    };
    resultadoAbierto.value = false;
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo cambiar el resultado",
      error?.message || "Inténtalo de nuevo.",
    );
    guardandoResultado.value = false;
    return;
  }

  let resuelto = false;

  if (resolver) {
    let respuesta = null;
    let ultimoError = null;

    for (let intento = 0; intento <= MAX_REINTENTOS_RESOLVER; intento += 1) {
      try {
        respuesta = await serviciosService.resolver(id);
        ultimoError = null;
        break;
      } catch (error) {
        ultimoError = error;
        const lockOcupado =
          error?.status === 409 ||
          error?.code === "RESOLUCION_EN_CURSO" ||
          error?.code === "GEOGRAFIA_EN_CURSO";

        if (!lockOcupado || intento >= MAX_REINTENTOS_RESOLVER) break;

        await esperarResolucion(ESPERA_REINTENTO_RESOLVER_MS);
      }
    }

    if (respuesta) {
      resuelto = true;

      if (respuesta.servicio && typeof respuesta.servicio === "object") {
        servicioActual.value = {
          ...servicioActual.value,
          ...respuesta.servicio,
        };
      }
    } else {
      await swalAlert(
        "warning",
        "Resultado actualizado, pero no se pudo ejecutar Resolver",
        ultimoError?.message ||
          "Puedes ejecutar Resolver más tarde desde Acciones.",
      );
    }
  }

  await nextTick();

  if (!resolver) {
    toastSuccess("Resultado actualizado", "El resultado se ha guardado.");
  } else if (resuelto) {
    toastSuccess(
      "Resultado actualizado y resuelto",
      "Se han resuelto el tipo de vehículo y los puntos de recorrido.",
    );
  }

  emit("actualizado", id, true);
  guardandoResultado.value = false;
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Detalle del servicio"
    size="xl"
    :busy="
      aceptando ||
      validando ||
      retarificando ||
      guardandoFactura ||
      guardandoValoresReales ||
      guardandoRecorrido ||
      guardandoMedio ||
      guardandoResultado
    "
    @close="emit('close')"
  >
    <template #subtitle>
      {{ servicioActual.expediente || servicioActual.id_servicio }}
      <strong
        v-if="
          servicioActual.id !== undefined &&
          servicioActual.id !== null &&
          servicioActual.id !== ''
        "
        >({{ servicioActual.id }})</strong
      >
    </template>

    <div class="dv-detalle">
      <div v-if="validado" class="dv-detalle__validado" role="status">
        <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
        <span>Importes del servicio confirmados</span>
      </div>

      <div v-if="facturado" class="dv-detalle__facturado" role="status">
        <i class="fa-solid fa-file-invoice-dollar" aria-hidden="true"></i>
        <span>Servicio facturado / pagado</span>
      </div>

      <section v-if="facturado" class="dv-detalle__section">
        <h6 class="dv-detalle__title">Pagos</h6>
        <dl class="dv-detalle__grid">
          <dt>Factura/No. pago:</dt>
          <dd class="d-flex align-items-center gap-2">
            <span>{{ numeroFactura || "—" }}</span>
            <button
              v-if="puedeCambiarNumeroFactura"
              class="btn btn-link btn-sm p-0"
              type="button"
              title="Cambiar número y método de factura/pago"
              aria-label="Cambiar número y método de factura/pago"
              @click="abrirCambiarNumeroFactura"
            >
              <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
            </button>
          </dd>
          <dt>Método de pago:</dt>
          <dd>{{ metodoPago || "—" }}</dd>
        </dl>
      </section>

      <section
        v-for="grupo in grupos"
        :key="grupo.titulo"
        class="dv-detalle__section"
      >
        <h6 class="dv-detalle__title">{{ grupo.titulo }}</h6>
        <dl class="dv-detalle__grid">
          <template v-for="campo in grupo.campos" :key="campo.label">
            <dt>{{ campo.label }}</dt>
            <dd class="d-flex align-items-center gap-2">
              <span>{{ campo.value }}</span>
              <button
                v-if="campo.accion === 'recorrido' && puedeEditarRecorrido"
                class="btn btn-link btn-sm p-0"
                type="button"
                title="Cambiar recorrido"
                aria-label="Cambiar recorrido"
                @click="recorridoAbierto = true"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>
              <button
                v-if="campo.accion === 'medio' && puedeEditarMedio"
                class="btn btn-link btn-sm p-0"
                type="button"
                title="Cambiar medio"
                aria-label="Cambiar medio"
                @click="medioAbierto = true"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>
              <button
                v-if="campo.accion === 'resultado' && puedeEditarResultado"
                class="btn btn-link btn-sm p-0"
                type="button"
                title="Cambiar resultado"
                aria-label="Cambiar resultado"
                @click="resultadoAbierto = true"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>
            </dd>
          </template>
        </dl>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Importes y cálculo</h6>
        <dl class="dv-detalle__grid">
          <template v-for="campo in gruposImportes" :key="campo.label">
            <dt>{{ campo.label }}</dt>
            <dd class="d-flex align-items-center gap-2">
              <span v-if="campo.oculto">─</span>
              <ClickTooltip
                v-else-if="campo.pendiente"
                content="Importe sin validar"
              >
                <i class="fa-solid fa-circle-question dv-importe-pendiente"></i>
              </ClickTooltip>
              <span v-else>{{ campo.value }}</span>

              <button
                v-if="
                  campo.accion === 'cantidad' &&
                  puedeEditarCantidad &&
                  !campo.oculto
                "
                class="btn btn-link btn-sm p-0"
                type="button"
                title="Cambiar cantidad"
                aria-label="Cambiar cantidad"
                @click="cantidadAbierta = true"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>

              <button
                v-if="
                  campo.accion === 'valor-servicio' &&
                  puedeEditarValorServicio &&
                  !campo.oculto
                "
                class="btn btn-link btn-sm p-0"
                type="button"
                title="Cambiar valor del servicio"
                aria-label="Cambiar valor del servicio"
                @click="valorAbierto = true"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>
            </dd>
          </template>
        </dl>
      </section>

      <!-- Solo cuando el servicio tiene kms de operario calculados. -->
      <section v-if="infoKms" class="dv-detalle__section">
        <h6 class="dv-detalle__title">Importes Kilómetros</h6>
        <dl class="dv-detalle__grid">
          <template v-for="campo in camposKms" :key="campo.label">
            <dt>{{ campo.label }}</dt>
            <dd class="d-flex align-items-center gap-2">
              <ClickTooltip
                v-if="campo.pendiente"
                content="Importe sin validar"
              >
                <i class="fa-solid fa-circle-question dv-importe-pendiente"></i>
              </ClickTooltip>
              <span v-else>{{ campo.value }}</span>

              <button
                v-if="campo.accion === 'kms' && puedeEditarKms"
                class="btn btn-link btn-sm p-0"
                type="button"
                title="Cambiar kms por ruta"
                aria-label="Cambiar kms por ruta"
                @click="kmsAbierto = true"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>
            </dd>
          </template>
        </dl>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Notas</h6>
        <div class="dv-detalle__notas">
          <div>
            <span class="dv-detalle__nota-label">Nota pública</span>
            <p>{{ notas.notaPublica || "—" }}</p>
          </div>
          <div>
            <span class="dv-detalle__nota-label">Observaciones</span>
            <p>{{ notas.observaciones || "—" }}</p>
          </div>
          <div>
            <span class="dv-detalle__nota-label">Nota interna</span>
            <p>{{ notas.notaInterna || "—" }}</p>
          </div>
        </div>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Comentarios internos</h6>
        <p v-if="comentarios.length === 0" class="text-muted mb-2">
          No tienes comentarios en este servicio.
        </p>
        <ul v-else class="dv-detalle__comentarios">
          <li v-for="(comentario, indice) in comentarios" :key="indice">
            <p class="mb-1">{{ comentario.texto }}</p>
            <small class="text-muted">
              {{ formatearComentarioFecha(comentario.fecha) }}
            </small>
          </li>
        </ul>
      </section>

      <section
        v-if="otrosTexto || notasServicioTexto"
        class="dv-detalle__section"
      >
        <h6 class="dv-detalle__title">Datos adicionales</h6>
        <div v-if="otrosTexto" class="dv-detalle__bloque">
          <span class="dv-detalle__nota-label">otros_parametros</span>
          <pre class="dv-detalle__json">{{ otrosTexto }}</pre>
        </div>
        <div v-if="notasServicioTexto" class="dv-detalle__bloque">
          <span class="dv-detalle__nota-label">notas_servicio</span>
          <pre class="dv-detalle__json">{{ notasServicioTexto }}</pre>
        </div>
      </section>
    </div>

    <template #footer>
      <button
        v-if="puedeVerOrigenRemoto"
        class="btn btn-outline-primary"
        type="button"
        :disabled="aceptando || validando || retarificando"
        @click="origenRemotoAbierto = true"
      >
        <i class="fa-solid fa-cloud-arrow-down me-2" aria-hidden="true"></i>
        Origen remoto
      </button>

      <button
        v-if="puedeValidar"
        class="btn btn-success"
        type="button"
        :disabled="validando || retarificando"
        @click="validarImportes"
      >
        <span
          v-if="validando"
          class="spinner-border spinner-border-sm me-2"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-circle-check me-2" aria-hidden="true"></i>
        {{ validando ? "Validando..." : "Validar importes" }}
      </button>

      <button
        v-if="puedeRetarificar"
        class="btn btn-outline-primary"
        type="button"
        :disabled="aceptando || validando || retarificando"
        @click="retarificar"
      >
        <span
          v-if="retarificando"
          class="spinner-border spinner-border-sm me-2"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-arrows-rotate me-2" aria-hidden="true"></i>
        {{ retarificando ? "Re-tarificando..." : "Re-tarificar" }}
      </button>

      <button
        class="btn btn-outline-primary"
        type="button"
        :disabled="aceptando || retarificando"
        @click="abrirComentario"
      >
        <i class="fa-solid fa-comment-dots me-2" aria-hidden="true"></i>
        Agregar comentarios
      </button>

      <button
        v-if="puedeAceptar"
        class="btn btn-primary d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="aceptando || retarificando"
        @click="aceptarServicio"
      >
        <span
          v-if="aceptando"
          class="spinner-border spinner-border-sm"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-circle-check" aria-hidden="true"></i>
        {{ aceptando ? "Aceptando..." : "Aceptar servicio" }}
      </button>

      <button
        v-if="puedeCambiarValoresReales"
        class="btn dv-btn-valores-reales d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="
          aceptando ||
          validando ||
          retarificando ||
          guardandoFactura ||
          guardandoValoresReales
        "
        @click="valoresRealesAbierto = true"
      >
        <i class="fa-solid fa-sliders" aria-hidden="true"></i>
        Valores reales
      </button>

      <button
        v-if="puedeFacturarServicio"
        class="btn btn-outline-success d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="aceptando || validando || retarificando || guardandoFactura"
        @click="abrirFacturarServicio"
      >
        <i class="fa-solid fa-file-invoice-dollar" aria-hidden="true"></i>
        Facturar
      </button>

      <button
        v-if="puedeAceptarForzado"
        class="btn btn-outline-primary d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="aceptando || validando || retarificando"
        @click="aceptarServicioForzado"
      >
        <span
          v-if="aceptando"
          class="spinner-border spinner-border-sm"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-user-shield" aria-hidden="true"></i>
        {{ aceptando ? "Aceptando..." : "Aceptar forzado" }}
      </button>

      <button
        v-if="puedeRetrocederValidacion"
        class="btn dv-btn-retroceder d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="retrocediendo || aceptando || validando || retarificando"
        @click="retrocederValidacion"
      >
        <span
          v-if="retrocediendo"
          class="spinner-border spinner-border-sm"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-rotate-left" aria-hidden="true"></i>
        {{ retrocediendo ? "Retrocediendo..." : "Retroceder validación" }}
      </button>

      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="aceptando || validando || retarificando"
        @click="cerrar"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>

  <ServicioComentarioModal
    v-if="comentarioAbierto"
    ref="comentarioShell"
    :guardando="guardandoComentario"
    @close="comentarioAbierto = false"
    @guardar="guardarComentario"
  />

  <ServicioCantidadModal
    v-if="cantidadAbierta"
    :cantidad="servicioActual.cantidad"
    :guardando="guardandoCantidad"
    :calcula-fijo="esFijoPropietario"
    @close="cantidadAbierta = false"
    @guardar="guardarCantidad"
  />

  <ServicioRecorridoModal
    v-if="recorridoAbierto"
    :recorrido-actual="servicioActual.recorrido ?? ''"
    :guardando="guardandoRecorrido"
    @close="recorridoAbierto = false"
    @guardar="guardarRecorrido"
  />

  <ServicioMedioModal
    v-if="medioAbierto"
    :medio-actual="servicioActual.otros_parametros?.medio ?? ''"
    :guardando="guardandoMedio"
    @close="medioAbierto = false"
    @guardar="guardarMedio"
  />

  <ServicioResultadoModal
    v-if="resultadoAbierto"
    :resultado-actual="servicioActual.tipo_servicio ?? ''"
    :resultados="resultados"
    :guardando="guardandoResultado"
    :puede-resolver="puedeResolverResultado"
    @close="resultadoAbierto = false"
    @guardar="guardarResultado"
  />

  <ServicioValoresRealesModal
    v-if="valoresRealesAbierto"
    :valor-real="servicioActual.valor_real ?? 0"
    :kms="servicioActual.kms ?? 0"
    :valor-kms="servicioActual.valor_kms ?? 0"
    :estado-destino="
      etiquetas.estados?.[estadoDestinoValoresReales] ??
      estadoDestinoValoresReales
    "
    :guardando="guardandoValoresReales"
    @close="valoresRealesAbierto = false"
    @guardar="guardarValoresReales"
  />

  <ServicioNumeroFacturaModal
    v-if="facturaAbierta"
    :modo="facturaModo"
    :numero-inicial="numeroFactura"
    :metodo-inicial="facturaModo === 'cambiar' ? metodoPago : ''"
    :expediente="servicioActual.expediente || servicioActual.id_servicio || ''"
    :guardando="guardandoFactura"
    @close="facturaAbierta = false"
    @guardar="guardarNumeroFactura"
  />

  <ServicioValorModal
    v-if="valorAbierto"
    :valor="servicioActual.valor_servicio ?? 0"
    :guardando="guardandoValor"
    @close="valorAbierto = false"
    @guardar="guardarValorServicio"
  />

  <ServicioKmsModal
    v-if="kmsAbierto"
    :kms-actual="infoKms?.kms_calculado ?? 0"
    :tarifa-kms="infoKms?.tarifa_kms ?? ''"
    :guardando="guardandoKms"
    @close="kmsAbierto = false"
    @guardar="guardarKms"
  />

  <ServicioDetalleRemotoModal
    v-if="origenRemotoAbierto"
    :servicio="servicioActual"
    @close="origenRemotoAbierto = false"
  />
</template>
