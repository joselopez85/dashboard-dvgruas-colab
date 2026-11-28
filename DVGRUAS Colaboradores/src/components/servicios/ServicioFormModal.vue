<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import AutocompleteInput from "@/components/ui/AutocompleteInput.vue";
import DateTimeInput from "@/components/ui/DateTimeInput.vue";
import ModalShell from "@/components/ui/ModalShell.vue";
import ServicioOrigenModal from "@/components/servicios/ServicioOrigenModal.vue";
import { useModalClose } from "@/composables/useModalClose";
import { alert as swalAlert, toastError } from "@/composables/useSwal";
import { config } from "../../../config";
import {
  TARIFAS_FALLBACK,
  VEHICULOS_FALLBACK,
  esClienteRacc,
  extraerOtRacc,
  formularioACambios,
  formularioACrear,
  mapaObjeto,
  normalizarClientes,
  normalizarFechaHoraApi,
  servicioAVariables,
  variablesDuplicado,
  variablesNuevoServicio,
} from "@/config/servicios";
import { catalogosService, serviciosService } from "@/services/api";

const props = defineProps({
  modo: { type: String, default: "crear" },
  servicio: { type: Object, default: null },
  guardando: { type: Boolean, default: false },
  clientes: { type: Array, default: () => [] },
  estados: { type: Array, default: () => [] },
  resultados: { type: Array, default: () => [] },
  defAdmitidas: { type: Object, default: () => ({}) },
  tiposVehiculos: { type: Array, default: () => [] },
  permisos: { type: Object, required: true },
  usuarioNombre: { type: String, default: "" },
  usuarios: { type: Array, default: () => [] },
});

const emit = defineEmits(["close", "submit", "open-usuarios"]);

const esEdicion = computed(() => props.modo === "editar");
const esDuplicado = computed(() => props.modo === "duplicar");
const formulario = reactive(
  props.modo === "duplicar" && props.servicio
    ? variablesDuplicado(props.servicio)
    : props.modo === "editar" && props.servicio
      ? servicioAVariables(props.servicio)
      : variablesNuevoServicio(),
);

const errores = reactive({});
const mensajeValidacion = ref("");
const shell = ref(null);
const clientesLocales = ref([]);
const clientesCargando = ref(false);
const clientesError = ref("");
const resultadosLocales = ref([]);
const copiarCoordinadores = ref(false);
const origenAbierto = ref(false);
const verificandoCopias = ref(false);
const tieneCopiasCoordinadores = ref(false);

const localidades = reactive({
  recogida: { items: [], loading: false, timer: null, pendiente: "" },
  destino: { items: [], loading: false, timer: null, pendiente: "" },
});

const plataformas = computed(() => {
  const lista = (config.plataformas ?? []).map((item) => ({
    value: item.codigo,
    label: `${item.nombre} (${item.codigo})`,
  }));

  if (
    formulario.plataforma &&
    !lista.some((item) => item.value === formulario.plataforma)
  ) {
    lista.push({
      value: formulario.plataforma,
      label: formulario.plataforma,
    });
  }

  return lista;
});

const clientesDisponibles = computed(() =>
  normalizarClientes([...(props.clientes ?? []), ...clientesLocales.value]),
);

const clientesOpciones = computed(() => {
  const lista = [...clientesDisponibles.value];

  if (formulario.nombre_cliente && !lista.includes(formulario.nombre_cliente)) {
    lista.push(formulario.nombre_cliente);
  }

  return lista;
});

const usuarioActual = computed(() =>
  (props.usuarios ?? []).find(
    (usuario) => usuario.id === formulario.usuario_id,
  ),
);

const coordinadoresUsuario = computed(() =>
  Array.isArray(usuarioActual.value?.coordinadores)
    ? usuarioActual.value.coordinadores
    : [],
);

const mostrarCopiarCoordinadores = computed(
  () => coordinadoresUsuario.value.length > 0,
);

const usuarioBloqueado = computed(
  () => esEdicion.value && tieneCopiasCoordinadores.value,
);

const usuarioNoEditable = computed(
  () => esEdicion.value && (verificandoCopias.value || usuarioBloqueado.value),
);

const tituloModal = computed(() => {
  if (esEdicion.value) return "Editar servicio";
  if (esDuplicado.value) return "Duplicar servicio";
  return "Nuevo expediente";
});

const subtituloModal = computed(() => {
  if (esEdicion.value) {
    return `${props.servicio?.expediente ?? ""} · ${
      props.servicio?.plataforma ?? ""
    }`;
  }

  if (esDuplicado.value) {
    return `Duplicado de ${props.servicio?.expediente ?? "servicio"}.`;
  }

  return "Alta manual de un servicio.";
});

const etiquetaGuardar = computed(() => {
  if (esEdicion.value) return "Guardar cambios";
  if (esDuplicado.value) return "Duplicar servicio";
  return "Crear servicio";
});

watch(
  () => formulario.usuario_id,
  () => {
    copiarCoordinadores.value = false;
  },
);

const excluirEstados = computed(() => {
  const fuente = esEdicion.value
    ? config.servicios?.edicion?.estadosExcluidos
    : config.servicios?.nuevos?.excluirEstados;

  return fuente ?? [];
});

const excluirResultados = computed(
  () => config.servicios?.nuevos?.excluirResultados ?? [],
);

const estadosOpciones = computed(() => {
  const lista = props.estados
    .filter((item) => !excluirEstados.value.includes(item.cod))
    .map((item) => ({
      value: item.cod,
      label: `${item.cod} - ${item.descripcion}`,
    }));

  if (
    formulario.estado_servicio &&
    !lista.some((item) => item.value === formulario.estado_servicio)
  ) {
    const actual = props.estados.find(
      (item) => item.cod === formulario.estado_servicio,
    );

    lista.push({
      value: formulario.estado_servicio,
      label: actual
        ? `${actual.cod} - ${actual.descripcion}`
        : formulario.estado_servicio,
    });
  }

  return lista;
});

const resultadosDisponibles = computed(() =>
  props.resultados.length > 0 ? props.resultados : resultadosLocales.value,
);

const resultadosOpciones = computed(() => {
  const base = resultadosDisponibles.value;
  let lista = base
    .filter((item) => !excluirResultados.value.includes(item.cod_resultado))
    .map((item) => ({
      value: item.cod_resultado,
      label: `${item.cod_resultado} - ${item.detalle}`,
    }));

  // Salvaguarda: un select obligatorio no debe quedarse vacío porque la
  // configuración excluya todos los códigos.
  if (lista.length === 0 && base.length > 0) {
    lista = base.map((item) => ({
      value: item.cod_resultado,
      label: `${item.cod_resultado} - ${item.detalle}`,
    }));
  }

  if (
    formulario.tipo_servicio &&
    !lista.some((item) => item.value === formulario.tipo_servicio)
  ) {
    const actual = base.find(
      (item) => item.cod_resultado === formulario.tipo_servicio,
    );

    lista.push({
      value: formulario.tipo_servicio,
      label: actual
        ? `${actual.cod_resultado} - ${actual.detalle}`
        : formulario.tipo_servicio,
    });
  }

  return lista;
});

const tarifasOpciones = computed(() =>
  Object.entries(mapaObjeto(props.defAdmitidas?.tarifas, TARIFAS_FALLBACK)).map(
    ([value, label]) => ({ value, label }),
  ),
);

const referencias = computed(() => {
  const lista = props.defAdmitidas?.referenciasDir;
  return Array.isArray(lista) && lista.length
    ? lista
    : ["Dirección", "Base", "Taller", "Domicilio"];
});

const vehiculosMapa = computed(() =>
  mapaObjeto(props.defAdmitidas?.vehiculos, VEHICULOS_FALLBACK),
);

const vehiculoSugerencias = computed(() =>
  props.tiposVehiculos.map((fila) => ({
    value: fila.marca_mod,
    label: fila.marca_mod,
    meta: vehiculosMapa.value[fila.tipo_otros] || fila.tipo_otros || "",
    fila,
  })),
);

const tipoVhcTexto = computed(() => {
  if (!formulario.tipo_vhc) return "Se autocompleta al elegir el vehículo";

  const etiqueta = vehiculosMapa.value[formulario.tipo_vhc];
  return etiqueta
    ? `${etiqueta} (${formulario.tipo_vhc})`
    : formulario.tipo_vhc;
});

const esRacc = computed(() => esClienteRacc(formulario.nombre_cliente));
const otRacc = computed(() => extraerOtRacc(formulario.expediente));

/** Aplica el usuario elegido en el modal de selección. */
function aplicarUsuario(usuario) {
  if (!usuario?.id) return;
  formulario.usuario_id = usuario.id;
}

/** Cierra el modal con animación (el padre lo desmonta al recibir close). */
const cerrar = useModalClose(shell, emit);

defineExpose({ aplicarUsuario, cerrar });

function limpiarErrores() {
  Object.keys(errores).forEach((clave) => delete errores[clave]);
  mensajeValidacion.value = "";
}

function buscarLocalidad(campo, texto) {
  const estado = localidades[campo];
  estado.pendiente = texto;

  if (estado.timer) clearTimeout(estado.timer);

  const consulta = String(texto ?? "").trim();

  if (consulta.length < 2) {
    estado.items = [];
    estado.loading = false;
    return;
  }

  estado.loading = true;
  estado.timer = setTimeout(async () => {
    try {
      const filas = await catalogosService.geocoding(consulta, "L");

      if (estado.pendiente !== texto) return;

      estado.items = (Array.isArray(filas) ? filas : []).map((fila) => ({
        value: fila.nombre,
        label: fila.nombre,
        meta: fila.provincia || "",
      }));
    } catch {
      estado.items = [];
    } finally {
      estado.loading = false;
    }
  }, 300);
}

function alEscribirLocalidad(campo) {
  formulario[`${campo}_provincia`] = "";
}

function alElegirLocalidad(campo, item) {
  formulario[`${campo}_localidad`] = item.value;
  formulario[`${campo}_provincia`] = item.meta || "";
}

function alElegirVehiculo(item) {
  formulario.tipo_vhc = item.fila?.tipo_otros || "";
}

function normalizarVehiculo() {
  const buscado = String(formulario.vehiculo ?? "")
    .trim()
    .toLowerCase();
  if (!buscado) return;

  const fila = props.tiposVehiculos.find(
    (item) => String(item.marca_mod).toLowerCase() === buscado,
  );

  if (fila) formulario.tipo_vhc = fila.tipo_otros || "";
}

function datoOrigen(origen, ...claves) {
  for (const clave of claves) {
    const valor = origen?.[clave];

    if (valor !== undefined && valor !== null && valor !== "") return valor;
  }

  return undefined;
}

/** Rellena el formulario con un servicio de `/servicios/origen`. */
function aplicarOrigen(origen) {
  const servicio = origen ?? {};
  const texto = (valor) =>
    valor === undefined || valor === null ? "" : String(valor).trim();

  formulario.expediente = texto(
    datoOrigen(servicio, "expediente") ?? formulario.expediente,
  );
  formulario.id_interno = texto(
    datoOrigen(servicio, "id_interno", "idInterno") ?? formulario.id_interno,
  );
  formulario.plataforma =
    texto(datoOrigen(servicio, "plataforma")) || formulario.plataforma;

  const fechaExpediente = normalizarFechaHoraApi(
    datoOrigen(servicio, "fechaExpediente", "fecha_expediente"),
  );
  const fechaFinalizado = normalizarFechaHoraApi(
    datoOrigen(servicio, "fechaFinalizado", "fecha_finalizado"),
  );

  if (fechaExpediente) formulario.fecha_expediente = fechaExpediente;
  if (fechaFinalizado) formulario.fecha_finalizado = fechaFinalizado;

  formulario.nombre_cliente =
    texto(datoOrigen(servicio, "nombreCliente", "cliente")) ||
    formulario.nombre_cliente;
  formulario.ref_recogida =
    texto(datoOrigen(servicio, "refRecogida", "ref_recogida")) ||
    formulario.ref_recogida;
  formulario.recogida_localidad = texto(
    datoOrigen(servicio, "recogidaLocalidad", "recogida_localidad") ??
      formulario.recogida_localidad,
  );
  formulario.recogida_provincia = texto(
    datoOrigen(servicio, "recogidaProvincia", "recogida_provincia") ??
      formulario.recogida_provincia,
  );
  formulario.ref_entrega =
    texto(datoOrigen(servicio, "refEntrega", "ref_entrega")) ||
    formulario.ref_entrega;
  formulario.destino_localidad = texto(
    datoOrigen(servicio, "destinoLocalidad", "destino_localidad") ??
      formulario.destino_localidad,
  );
  formulario.destino_provincia = texto(
    datoOrigen(servicio, "destinoProvincia", "destino_provincia") ??
      formulario.destino_provincia,
  );
  formulario.vehiculo = texto(
    datoOrigen(servicio, "vehiculo") ?? formulario.vehiculo,
  );
  formulario.matricula = texto(
    datoOrigen(servicio, "matricula") ?? formulario.matricula,
  );

  const cantidad = Number(
    datoOrigen(servicio, "cantidad") ?? formulario.cantidad,
  );
  if (Number.isFinite(cantidad) && cantidad >= 1) {
    formulario.cantidad = cantidad;
  }

  const valorServicio = Number(
    datoOrigen(servicio, "valorServicio", "valor_servicio") ??
      formulario.valor_servicio,
  );
  if (Number.isFinite(valorServicio) && valorServicio >= 0) {
    formulario.valor_servicio = valorServicio;
  }

  const ot = datoOrigen(servicio, "otrosParametros", "otros_parametros");
  if (ot && typeof ot === "object" && !Array.isArray(ot)) {
    formulario.nota_publica =
      typeof ot.notaPublica === "string" ? ot.notaPublica : formulario.nota_publica;
    formulario.observaciones =
      typeof ot.observaciones === "string"
        ? ot.observaciones
        : formulario.observaciones;
    formulario.nota_interna =
      typeof ot.notaInterna === "string" ? ot.notaInterna : formulario.nota_interna;
  }

  const vehiculo = props.tiposVehiculos.find(
    (item) =>
      String(item.marca_mod).toLowerCase() ===
      formulario.vehiculo.trim().toLowerCase(),
  );

  formulario.tipo_vhc = vehiculo?.tipo_otros || "";
}

const CAMPOS_OBLIGATORIOS = {
  expediente: "El expediente es obligatorio.",
  id_interno: "El id interno es obligatorio.",
  plataforma: "Selecciona la plataforma.",
  nombre_cliente: "Selecciona el cliente.",
  usuario_id: "Selecciona el usuario.",
  ref_recogida: "Selecciona la referencia de recogida.",
  recogida_localidad: "Indica la población de recogida.",
  recogida_provincia:
    "La provincia de recogida se autocompleta al elegir la población.",
  ref_entrega: "Selecciona la referencia de entrega.",
  destino_localidad: "Indica la población de destino.",
  destino_provincia:
    "La provincia de destino se autocompleta al elegir la población.",
  vehiculo: "Indica el vehículo.",
  tipo_servicio: "Selecciona el resultado.",
};

const RE_DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/;

function validar() {
  limpiarErrores();
  normalizarVehiculo();

  Object.entries(CAMPOS_OBLIGATORIOS).forEach(([campo, mensaje]) => {
    if (!String(formulario[campo] ?? "").trim()) {
      errores[campo] = true;
      mensajeValidacion.value = mensajeValidacion.value || mensaje;
    }
  });

  if (formulario.expediente.trim().length > 50) {
    errores.expediente = true;
    mensajeValidacion.value = "El expediente no puede superar los 50 caracteres.";
  }

  if (formulario.id_interno.trim().length > 100) {
    errores.id_interno = true;
    mensajeValidacion.value = "El id interno no puede superar los 100 caracteres.";
  }

  if (String(formulario.matricula ?? "").trim().length > 15) {
    errores.matricula = true;
    mensajeValidacion.value = "La matrícula no puede superar los 15 caracteres.";
  }

  if (!RE_DATETIME.test(formulario.fecha_expediente)) {
    errores.fecha_expediente = true;
    mensajeValidacion.value = "La fecha de ejecución no es válida.";
  }

  if (!RE_DATETIME.test(formulario.fecha_finalizado)) {
    errores.fecha_finalizado = true;
    mensajeValidacion.value = "La fecha de finalización no es válida.";
  }

  if (
    !Number.isInteger(Number(formulario.cantidad)) ||
    Number(formulario.cantidad) < 1
  ) {
    errores.cantidad = true;
    mensajeValidacion.value = "La cantidad debe ser un número entero mayor o igual que 1.";
  }

  if (formulario.vehiculo && !formulario.tipo_vhc) {
    errores.tipo_vhc = true;
    mensajeValidacion.value =
      "No se pudo determinar el tipo de vehículo. Elige un vehículo del catálogo.";
  }

  if (esRacc.value && !otRacc.value) {
    errores.expediente = true;
    mensajeValidacion.value =
      "Para RACC, el expediente debe contener una OT (OT + 7 u 8 dígitos).";
  }

  return Object.keys(errores).length === 0;
}

async function enviar() {
  if (props.guardando) return;

  if (!validar()) {
    await swalAlert(
      "warning",
      "Revisa el formulario",
      mensajeValidacion.value || "Hay campos obligatorios sin completar.",
    );
    return;
  }

  const payload = esEdicion.value
    ? formularioACambios(formulario, props.servicio)
    : formularioACrear(formulario);

  if (mostrarCopiarCoordinadores.value && copiarCoordinadores.value) {
    payload.copiar_coordinadores = true;
  }

  emit("submit", payload);
}

async function cargarClientesLocales() {
  clientesCargando.value = true;
  clientesError.value = "";

  try {
    const datos = await catalogosService.clientes();
    clientesLocales.value = normalizarClientes(datos);

    if (clientesLocales.value.length === 0) {
      clientesError.value = "El catálogo de clientes llegó vacío.";
      toastError("Catálogo de clientes", clientesError.value);
    }
  } catch (error) {
    clientesError.value =
      error?.message || "No se pudo cargar el catálogo de clientes.";
    toastError("Catálogo de clientes", clientesError.value);
  } finally {
    clientesCargando.value = false;
  }
}

async function cargarResultadosLocales() {
  try {
    const datos = await catalogosService.resultados();
    const filas = Array.isArray(datos)
      ? datos
      : Array.isArray(datos?.items)
        ? datos.items
        : [];
    resultadosLocales.value = filas;

    if (filas.length === 0) {
      toastError(
        "Catálogo de resultados",
        "El catálogo de resultados llegó vacío.",
      );
    }
  } catch (error) {
    toastError(
      "Catálogo de resultados",
      error?.message || "No se pudo cargar el catálogo de resultados.",
    );
  }
}

async function verificarCopiasCoordinadores() {
  if (!esEdicion.value || !props.servicio) return;

  const id = props.servicio.id_servicio ?? props.servicio.id;
  if (!id) return;

  verificandoCopias.value = true;

  try {
    const datos = await serviciosService.listar({
      vista: "coordinadores",
      id_servicio: id,
      pagina: 1,
      limite: 1,
    });

    tieneCopiasCoordinadores.value = Number(datos?.total ?? 0) > 0;
  } catch {
    // Sin permiso o error de red: no se bloquea el usuario por precaución.
    tieneCopiasCoordinadores.value = false;
  } finally {
    verificandoCopias.value = false;
  }
}

onMounted(() => {
  if (clientesDisponibles.value.length === 0) {
    cargarClientesLocales();
  }

  if (props.resultados.length === 0) {
    cargarResultadosLocales();
  }

  verificarCopiasCoordinadores();
});

onBeforeUnmount(() => {
  Object.values(localidades).forEach((estado) => {
    if (estado.timer) clearTimeout(estado.timer);
  });
});
</script>

<template>
  <ModalShell
    ref="shell"
    :title="tituloModal"
    :subtitle="subtituloModal"
    size="xl"
    :busy="guardando"
    @close="emit('close')"
  >
    <template #header-actions>
      <button
        v-if="!esEdicion && !esDuplicado"
        class="btn btn-sm btn-outline-primary dv-origen-header-btn"
        type="button"
        :disabled="guardando"
        @click="origenAbierto = true"
      >
        <i class="fa-solid fa-cloud-arrow-down me-2" aria-hidden="true"></i>
        Copiar de origen
      </button>
    </template>

    <div v-if="usuarioBloqueado" class="alert alert-warning" role="alert">
      <strong>Este servicio tiene copias a coordinadores.</strong>
      No es posible cambiar el operario (usuario). Para cambiarlo, anula el
      servicio o pide al gestor de la base de datos que elimine manualmente la
      copia del coordinador.
    </div>

    <form class="row g-3" @submit.prevent="enviar">
      <fieldset class="row g-3 m-0" :disabled="guardando">
        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-expediente">
              Expediente <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="dv-servicio-expediente"
              v-model="formulario.expediente"
              class="form-control"
              :class="{ 'is-invalid': errores.expediente }"
              type="text"
              maxlength="50"
              :disabled="esEdicion"
              required
            />
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-id-interno">
              Id. interno <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="dv-servicio-id-interno"
              v-model="formulario.id_interno"
              class="form-control"
              :class="{ 'is-invalid': errores.id_interno }"
              type="text"
              maxlength="100"
              :disabled="esEdicion"
              required
            />
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-plataforma">
              Plataforma <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <select
              id="dv-servicio-plataforma"
              v-model="formulario.plataforma"
              class="form-select"
              :class="{ 'is-invalid': errores.plataforma }"
              required
            >
              <option value="">Selecciona una plataforma</option>
              <option
                v-for="plataforma in plataformas"
                :key="plataforma.value"
                :value="plataforma.value"
              >
                {{ plataforma.label }}
              </option>
            </select>
          </div>
        </div>

        <div class="col-md-6">
          <DateTimeInput
            id="dv-servicio-fecha-expediente"
            v-model="formulario.fecha_expediente"
            label="Fecha ejecución *"
            :error="errores.fecha_expediente"
            hint="Formato local: dd/mm/yyyy HH:ii:ss"
          />
        </div>

        <div class="col-md-6">
          <DateTimeInput
            id="dv-servicio-fecha-finalizado"
            v-model="formulario.fecha_finalizado"
            label="Fecha finalizado *"
            :error="errores.fecha_finalizado"
            hint="Formato local: dd/mm/yyyy HH:ii:ss"
          />
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-cliente">
              Cliente <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <select
              id="dv-servicio-cliente"
              v-model="formulario.nombre_cliente"
              class="form-select"
              :class="{ 'is-invalid': errores.nombre_cliente }"
              required
            >
              <option value="">
                {{
                  clientesCargando && clientesOpciones.length === 0
                    ? "Cargando clientes..."
                    : "Selecciona un cliente"
                }}
              </option>
              <option
                v-for="cliente in clientesOpciones"
                :key="cliente"
                :value="cliente"
              >
                {{ cliente }}
              </option>
            </select>
            <small v-if="esRacc" class="form-text text-muted">
              OT RACC detectada:
              {{ otRacc || "no encontrada en el expediente" }}
            </small>
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-usuario">
              Usuario <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <div class="input-group">
              <input
                id="dv-servicio-usuario"
                class="form-control"
                :class="{ 'is-invalid': errores.usuario_id }"
                type="text"
                :value="usuarioNombre || formulario.usuario_id"
                placeholder="Sin seleccionar"
                readonly
                :disabled="usuarioNoEditable"
                required
              />
              <button
                class="btn btn-outline-primary"
                type="button"
                :disabled="usuarioNoEditable"
                @click="emit('open-usuarios')"
              >
                <i class="fa-solid fa-user-check me-2" aria-hidden="true"></i>
                Elegir
              </button>
            </div>
          </div>
        </div>

        <div v-if="mostrarCopiarCoordinadores" class="col-12">
          <div class="form-check">
            <input
              id="dv-copiar-coordinadores"
              v-model="copiarCoordinadores"
              class="form-check-input"
              type="checkbox"
            />
            <label class="form-check-label" for="dv-copiar-coordinadores">
              ¿Copiar servicio a todos los coordinadores?
            </label>
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-ref-recogida">
              Referencia recogida
              <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <select
              id="dv-servicio-ref-recogida"
              v-model="formulario.ref_recogida"
              class="form-select"
              :class="{ 'is-invalid': errores.ref_recogida }"
              required
            >
              <option value="">Selecciona una referencia</option>
              <option
                v-for="referencia in referencias"
                :key="referencia"
                :value="referencia"
              >
                {{ referencia }}
              </option>
            </select>
          </div>
        </div>

        <div class="col-md-6">
          <AutocompleteInput
            id="dv-servicio-recogida-localidad"
            v-model="formulario.recogida_localidad"
            label="Población de recogida *"
            :error="errores.recogida_localidad"
            remote
            :suggestions="localidades.recogida.items"
            :loading="localidades.recogida.loading"
            hint="Escribe al menos 2 letras y elige una sugerencia."
            @search="buscarLocalidad('recogida', $event)"
            @typing="alEscribirLocalidad('recogida')"
            @select="alElegirLocalidad('recogida', $event)"
          />
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-recogida-provincia">
              Provincia de recogida
              <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="dv-servicio-recogida-provincia"
              v-model="formulario.recogida_provincia"
              class="form-control"
              :class="{ 'is-invalid': errores.recogida_provincia }"
              type="text"
              readonly
              required
            />
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-ref-entrega">
              Referencia entrega
              <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <select
              id="dv-servicio-ref-entrega"
              v-model="formulario.ref_entrega"
              class="form-select"
              :class="{ 'is-invalid': errores.ref_entrega }"
              required
            >
              <option value="">Selecciona una referencia</option>
              <option
                v-for="referencia in referencias"
                :key="referencia"
                :value="referencia"
              >
                {{ referencia }}
              </option>
            </select>
          </div>
        </div>

        <div class="col-md-6">
          <AutocompleteInput
            id="dv-servicio-destino-localidad"
            v-model="formulario.destino_localidad"
            label="Población de destino *"
            :error="errores.destino_localidad"
            remote
            :suggestions="localidades.destino.items"
            :loading="localidades.destino.loading"
            hint="Escribe al menos 2 letras y elige una sugerencia."
            @search="buscarLocalidad('destino', $event)"
            @typing="alEscribirLocalidad('destino')"
            @select="alElegirLocalidad('destino', $event)"
          />
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-destino-provincia">
              Provincia de destino
              <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="dv-servicio-destino-provincia"
              v-model="formulario.destino_provincia"
              class="form-control"
              :class="{ 'is-invalid': errores.destino_provincia }"
              type="text"
              readonly
              required
            />
          </div>
        </div>

        <div class="col-md-6">
          <AutocompleteInput
            id="dv-servicio-vehiculo"
            v-model="formulario.vehiculo"
            label="Vehículo *"
            :error="errores.vehiculo || errores.tipo_vhc"
            :suggestions="vehiculoSugerencias"
            :hint="
              tiposVehiculos.length
                ? 'Elige el vehículo del catálogo.'
                : 'Cargando catálogo de vehículos...'
            "
            no-results-text="Vehículo no encontrado en el catálogo"
            @select="alElegirVehiculo"
          />
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-tipo-vhc">
              Tipo de vehículo
            </label>
            <input
              id="dv-servicio-tipo-vhc"
              class="form-control"
              :class="{ 'is-invalid': errores.tipo_vhc }"
              type="text"
              :value="tipoVhcTexto"
              readonly
            />
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-matricula">
              Matrícula
            </label>
            <input
              id="dv-servicio-matricula"
              v-model="formulario.matricula"
              class="form-control"
              :class="{ 'is-invalid': errores.matricula }"
              type="text"
              maxlength="15"
            />
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-resultado">
              Resultado <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <select
              id="dv-servicio-resultado"
              v-model="formulario.tipo_servicio"
              class="form-select"
              :class="{ 'is-invalid': errores.tipo_servicio }"
              required
            >
              <option value="">Selecciona un resultado</option>
              <option
                v-for="resultado in resultadosOpciones"
                :key="resultado.value"
                :value="resultado.value"
              >
                {{ resultado.label }}
              </option>
            </select>
          </div>
        </div>

        <div class="col-12">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-nota-publica">
              Nota pública
            </label>
            <textarea
              id="dv-servicio-nota-publica"
              v-model="formulario.nota_publica"
              class="form-control"
              rows="2"
            ></textarea>
            <small class="form-text text-muted">
              La pueden leer todos los usuarios.
            </small>
          </div>
        </div>

        <div class="col-12">
          <div class="form-group">
            <label class="col-form-label" for="dv-servicio-observaciones">
              Observaciones
            </label>
            <textarea
              id="dv-servicio-observaciones"
              v-model="formulario.observaciones"
              class="form-control"
              rows="2"
            ></textarea>
            <small class="form-text text-muted">
              La puede leer el creador y el usuario asignado.
            </small>
          </div>
        </div>

        <div class="col-12">
          <div class="form-group mb-0">
            <label class="col-form-label" for="dv-servicio-nota-interna">
              Nota interna
            </label>
            <textarea
              id="dv-servicio-nota-interna"
              v-model="formulario.nota_interna"
              class="form-control"
              rows="2"
            ></textarea>
            <small class="form-text text-muted">
              Solo la puede leer los usuarios ADMIN.
            </small>
          </div>
        </div>
      </fieldset>
    </form>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="guardando"
        @click="cerrar"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cancelar
      </button>
      <button
        class="btn btn-primary d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="guardando"
        @click="enviar"
      >
        <span
          v-if="guardando"
          class="spinner-border spinner-border-sm"
          aria-hidden="true"
        ></span>
        <i
          v-else
          class="fa-solid"
          :class="esDuplicado ? 'fa-copy' : 'fa-floppy-disk'"
          aria-hidden="true"
        ></i>
        {{ guardando ? "Guardando..." : etiquetaGuardar }}
      </button>
    </template>
  </ModalShell>

  <ServicioOrigenModal
    v-if="origenAbierto"
    @close="origenAbierto = false"
    @completar="aplicarOrigen"
  />
</template>

