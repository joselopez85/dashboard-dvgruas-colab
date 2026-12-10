<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import ModalShell from "@/components/ui/ModalShell.vue";
import ClickTooltip from "@/components/ui/ClickTooltip.vue";
import ServicioComentarioModal from "@/components/servicios/ServicioComentarioModal.vue";
import ServicioDetalleRemotoModal from "@/components/servicios/ServicioDetalleRemotoModal.vue";
import ServicioCantidadModal from "@/components/servicios/ServicioCantidadModal.vue";
import ServicioValorModal from "@/components/servicios/ServicioValorModal.vue";
import ServicioKmsModal from "@/components/servicios/ServicioKmsModal.vue";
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
  autoTarificaCampo,
  comentariosDeServicio,
  esServicioPlus,
  formatoImporte,
  formatearFechaApi,
  importeValidado,
  kmsOperarioInfo,
  nombreUsuario,
  notasDeServicio,
  ocultaDetalleTarifa,
  otrosParametrosSinComentarios,
  reglasVistaTarifa,
  revelaDetalleTarifa,
} from "@/config/servicios";
import { serviciosService } from "@/services/api";

const props = defineProps({
  servicio: { type: Object, required: true },
  permisos: { type: Object, required: true },
  etiquetas: { type: Object, required: true },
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
  () => props.permisos.crud === true && !esPlus.value,
);
const autoTarificaCantidad = computed(
  () =>
    !esPlus.value &&
    autoTarificaCampo(
      servicioActual.value,
      "Cantidad",
      props.tarifasUsuarios,
    ),
);
const puedeEditarValorServicio = computed(
  () => props.permisos.puedeCambiarValorServicio === true && !esPlus.value,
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
    { label: "Kms operario (a facturar)", value: valor(info.kms_operario) },
    {
      label: "Valor kms operario (a facturar)",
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

  return !estadoEnLista(
    config.servicios?.importes?.ocultarBotonRetarificarEstadoServicio,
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
  const normalizar = (valor) => String(valor ?? "").toUpperCase().trim();
  const roles = (
    config.servicios?.btnDetalleRemotoVisibleRoles ?? []
  ).map(normalizar);
  const rolActual = normalizar(user.value?.role);

  if (!roles.includes(rolActual)) return false;

  const expediente = String(
    servicioActual.value?.expediente ?? "",
  ).trim();
  const plataforma = normalizar(servicioActual.value?.plataforma);

  if (!expediente || !plataforma) return false;

  const configuradas =
    panelConfig.value?.otros?.plataformasConAPIExtraccion;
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
    campos.push(monetario("Valor fijo", servicio.valor_fijo));
  }

  if (props.permisos.verValorKms) {
    campos.push(monetario("Valor kms", servicio.valor_kms));
  }

  if (props.permisos.verValorReal) {
    campos.push(monetario("Valor real", servicio.valor_real));
  }

  campos.push(
    {
      label: "Kms",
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
    { label: "En factura", value: siNo(servicio.en_factura) },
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

  const normalizar = (valor) => String(valor ?? "").toUpperCase().trim();
  const estado = normalizar(servicioActual.value.estado_servicio);

  if (["ACEPT", "ANUL", "FACTU"].includes(estado)) return false;

  const requiereImporteValidado =
    config.servicios?.btnAceptarServicioSoloVisible
      ?.importeServicioValidado === true;

  if (!requiereImporteValidado) return true;

  const rolesRestringidos = (
    config.servicios?.rolesNecesitanValidacionParaVerImporte ?? []
  ).map(normalizar);
  const rolViewer = normalizar(user.value?.role);

  if (!rolesRestringidos.includes(rolViewer)) return true;

  return validado.value;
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

/**
 * Ejecuta la tarificación automática si la config y la tarifa del propietario
 * lo permiten. Devuelve `resultado` o `null` si no aplica.
 */
async function ejecutarTarificacionAutomatica(id, campo) {
  if (esPlus.value) return null;

  if (
    !autoTarificaCampo(
      servicioActual.value,
      campo,
      props.tarifasUsuarios,
    )
  ) {
    return null;
  }

  const respuesta = await serviciosService.tarificar(id, {
    forzar: true,
  });

  if (respuesta?.servicio) {
    servicioActual.value = {
      ...servicioActual.value,
      ...respuesta.servicio,
    };
  } else {
    await recargarDetalle();
  }

  return respuesta?.resultado ?? {};
}

/** Aviso tras la tarificación automática. */
function avisarTarificacion(resultado, titulo) {
  const tarificados = Number(resultado?.tarificados ?? 0);

  if (tarificados > 0) {
    toastSuccess(
      titulo,
      "El servicio se ha tarificado automáticamente.",
    );
    return;
  }

  toastWarning(
    titulo,
    "La tarifa se gestiona manualmente; no se ha tarificado automáticamente.",
  );
}

async function guardarCantidad(cantidad) {
  if (guardandoCantidad.value) return;

  guardandoCantidad.value = true;
  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;

  try {
    const actualizado = await serviciosService.actualizar(id, { cantidad });
    servicioActual.value = { ...servicioActual.value, ...actualizado };
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo cambiar la cantidad",
      error?.message || "Inténtalo de nuevo.",
    );
    guardandoCantidad.value = false;
    return;
  }

  try {
    const resultado = await ejecutarTarificacionAutomatica(id, "Cantidad");

    if (resultado) {
      avisarTarificacion(resultado, "Cantidad actualizada");
    } else {
      toastSuccess("Cantidad actualizada", "Recuerda volver a tarificar.");
    }
  } catch (error) {
    toastWarning(
      "Cantidad actualizada",
      error?.message
        ? `No se pudo tarificar automáticamente: ${error.message}`
        : "No se pudo tarificar automáticamente. Usa Acciones para reintentar.",
    );
  }

  cantidadAbierta.value = false;
  emit("actualizado", id, true);
  guardandoCantidad.value = false;
}

async function guardarValorServicio(valorServicio) {
  if (guardandoValor.value) return;

  guardandoValor.value = true;
  const id = servicioActual.value.id_servicio ?? servicioActual.value.id;

  try {
    const respuesta = await serviciosService.cambiarValorServicio(
      id,
      valorServicio,
    );

    if (respuesta?.servicio) {
      servicioActual.value = {
        ...servicioActual.value,
        ...respuesta.servicio,
      };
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

  try {
    const resultado = await ejecutarTarificacionAutomatica(
      id,
      "Valor del servicio (a pagar)",
    );

    if (resultado) {
      avisarTarificacion(resultado, "Valor actualizado");
    } else {
      toastSuccess(
        "Valor actualizado",
        "El valor del servicio se ha guardado.",
      );
    }
  } catch (error) {
    toastWarning(
      "Valor actualizado",
      error?.message
        ? `No se pudo tarificar automáticamente: ${error.message}`
        : "No se pudo tarificar automáticamente. Usa Acciones para reintentar.",
    );
  }

  valorAbierto.value = false;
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
</script>

<template>
  <ModalShell
    ref="shell"
    title="Detalle del servicio"
    :subtitle="servicioActual.expediente || servicioActual.id_servicio"
    size="xl"
    :busy="aceptando || validando || retarificando"
    @close="emit('close')"
  >
    <div class="dv-detalle">
      <div v-if="validado" class="dv-detalle__validado" role="status">
        <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
        <span>Importes del servicio confirmados</span>
      </div>

      <section
        v-for="grupo in grupos"
        :key="grupo.titulo"
        class="dv-detalle__section"
      >
        <h6 class="dv-detalle__title">{{ grupo.titulo }}</h6>
        <dl class="dv-detalle__grid">
          <template v-for="campo in grupo.campos" :key="campo.label">
            <dt>{{ campo.label }}</dt>
            <dd>{{ campo.value }}</dd>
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
    :auto-tarifica="autoTarificaCantidad"
    @close="cantidadAbierta = false"
    @guardar="guardarCantidad"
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
