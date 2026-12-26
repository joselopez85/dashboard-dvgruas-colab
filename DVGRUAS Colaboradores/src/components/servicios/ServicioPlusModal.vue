<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import DatepickerInput from "@/components/ui/DatepickerInput.vue";
import ModalShell from "@/components/ui/ModalShell.vue";
import { useModalClose } from "@/composables/useModalClose";
import { alert as swalAlert } from "@/composables/useSwal";
import {
  ahoraDatetimeApi,
  formatoImporte,
  formatearFechaApi,
  generarExpedientePlus,
} from "@/config/servicios";
import { config } from "../../../config";
import { catalogosService } from "@/services/api";

const props = defineProps({
  modo: { type: String, default: "crear" },
  servicio: { type: Object, default: null },
  guardando: { type: Boolean, default: false },
  resultados: { type: Array, default: () => [] },
  usuarios: { type: Array, default: () => [] },
  usuarioNombre: { type: String, default: "" },
  tarifasDv: { type: Array, default: () => [] },
  tarifasCargando: { type: Boolean, default: false },
  tarifasError: { type: String, default: "" },
});

const emit = defineEmits(["close", "submit", "open-usuarios"]);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const errores = reactive({});
const mensajeValidacion = ref("");
const resultadosLocales = ref([]);

const esEdicion = computed(() => props.modo === "editar");
const esDuplicado = computed(() => props.modo === "duplicar");
const configPlus = computed(() => config.servicios?.plus ?? {});
const tarifaSinCruce = computed(
  () => configPlus.value.tarifaSinCruce ?? "PLUS",
);

const tituloModal = computed(() => {
  if (esEdicion.value) return "Editar servicio PLUS";
  if (esDuplicado.value) return "Duplicar servicio PLUS";
  return "Nuevo servicio PLUS";
});

const subtituloModal = computed(() => {
  if (esEdicion.value) {
    return `${props.servicio?.expediente ?? ""} · Servicio manual`;
  }

  if (esDuplicado.value) {
    return `Duplicado de ${props.servicio?.expediente ?? "servicio"}.`;
  }

  return "Servicio manual que no se calcula ni se tarifica.";
});

const etiquetaGuardar = computed(() =>
  esDuplicado.value ? "Duplicar servicio" : "Guardar",
);

/** Expediente inicial: original al editar; nuevo irrepetible al duplicar. */
function expedienteInicialPlus() {
  if (esEdicion.value) return props.servicio?.expediente ?? "";

  if (esDuplicado.value) {
    const original = String(props.servicio?.expediente ?? "");
    let expediente = generarExpedientePlus();

    while (expediente === original) expediente = generarExpedientePlus();

    return expediente;
  }

  return "";
}

/** Fecha de hoy en el formato del datepicker (`dd-mm-yyyy`). */
function fechaCortaActual() {
  return formatearFechaApi(ahoraDatetimeApi()).split(" ")[0];
}

/** Convierte una fecha de la API al formato corto del datepicker. */
function fechaCortaDeApi(valor) {
  const texto = formatearFechaApi(valor);
  return /^\d{2}-\d{2}-\d{4}/.test(texto)
    ? texto.split(" ")[0]
    : fechaCortaActual();
}

/** Convierte las observaciones guardadas (array o texto) al textarea. */
function observacionesDeServicio(servicio) {
  const valor = servicio?.otros_parametros?.observaciones;

  if (Array.isArray(valor)) {
    return valor
      .map((item) => String(item ?? ""))
      .join("\n")
      .slice(0, 500);
  }

  return typeof valor === "string" ? valor.slice(0, 500) : "";
}

const formulario = reactive({
  expediente: expedienteInicialPlus(),
  fecha: props.servicio
    ? fechaCortaDeApi(props.servicio.fecha_expediente)
    : fechaCortaActual(),
  usuario_id: props.servicio?.usuario_id ?? "",
  tipo_servicio: props.servicio?.tipo_servicio ?? "",
  tarifa: props.servicio?.tarifa_aplicada || "",
  cantidad: Number(props.servicio?.cantidad ?? 1),
  valor_fijo: Number(props.servicio?.valor_fijo ?? 0),
  observaciones: observacionesDeServicio(props.servicio),
});

const usuarioActual = computed(() =>
  props.usuarios.find((usuario) => usuario.id === formulario.usuario_id),
);

/**
 * `id_us_interno` del usuario elegido. Es la clave con la que `tarifas_dv`
 * cruza sus filas; en edición se usa `pl_user_id` como respaldo.
 */
const idUsuarioInterno = computed(
  () =>
    usuarioActual.value?.idUsInterno ||
    ((esEdicion.value || esDuplicado.value) && props.servicio?.pl_user_id) ||
    "",
);

const nombreUsuarioVisible = computed(
  () =>
    props.usuarioNombre ||
    usuarioActual.value?.nombre ||
    formulario.usuario_id ||
    "",
);

const resultadosOpciones = computed(() => {
  const admitidos = configPlus.value.resultadosAdmitdos ?? [];
  const base = props.resultados.length
    ? props.resultados
    : resultadosLocales.value;
  const porCodigo = new Map(base.map((fila) => [fila.cod_resultado, fila]));
  const vistos = new Set();
  const lista = [];

  admitidos.forEach((codigo) => {
    if (vistos.has(codigo) || !porCodigo.has(codigo)) return;

    vistos.add(codigo);
    const fila = porCodigo.get(codigo);
    lista.push({
      value: codigo,
      label: `${codigo} - ${fila.detalle || codigo}`,
    });
  });

  // Al editar se conserva el resultado actual aunque ya no esté admitido.
  if (
    formulario.tipo_servicio &&
    !lista.some((item) => item.value === formulario.tipo_servicio)
  ) {
    const actual = porCodigo.get(formulario.tipo_servicio);
    lista.push({
      value: formulario.tipo_servicio,
      label: actual
        ? `${actual.cod_resultado} - ${actual.detalle}`
        : formulario.tipo_servicio,
    });
  }

  return lista;
});

/** Filas de `tarifas_dv` que cruzan usuario y resultado (solo activas). */
const tarifasCruzadas = computed(() => {
  if (!idUsuarioInterno.value || !formulario.tipo_servicio) return [];

  const vistos = new Set();

  return props.tarifasDv
    .filter(
      (fila) =>
        String(fila.usuario ?? "") === String(idUsuarioInterno.value) &&
        String(fila.cod_result ?? "") === formulario.tipo_servicio &&
        fila.activa !== false,
    )
    .filter((fila) => {
      if (vistos.has(fila.cod_tarifa)) return false;
      vistos.add(fila.cod_tarifa);
      return true;
    })
    .map((fila) => ({
      value: fila.cod_tarifa,
      label: `${fila.cod_tarifa} (${fila.tipo || "N-A"}) · ${formatoImporte(
        fila.valor ?? 0,
      )}`,
      valor: Number(fila.valor ?? 0),
    }));
});

/**
 * Opciones del select de tarifa. Siempre incluye el código de respaldo
 * (`PLUS`) y, al editar, el código actual aunque ya no cruce.
 */
const tarifasOpciones = computed(() => {
  const lista = [...tarifasCruzadas.value];
  const actual = String(formulario.tarifa ?? "").trim();

  if (actual && !lista.some((opcion) => opcion.value === actual)) {
    lista.push({
      value: actual,
      label: `${actual} (actual)`,
      valor: Number(formulario.valor_fijo ?? 0),
    });
  }

  // El código de respaldo debe estar siempre disponible aunque no haya cruce.
  if (!lista.some((opcion) => opcion.value === tarifaSinCruce.value)) {
    lista.push({
      value: tarifaSinCruce.value,
      label: tarifaSinCruce.value,
      valor: 0,
    });
  }

  return lista;
});

const tarifaBloqueada = computed(
  () => !formulario.usuario_id || !formulario.tipo_servicio,
);

const sinCruce = computed(
  () =>
    Boolean(formulario.usuario_id && formulario.tipo_servicio) &&
    tarifasCruzadas.value.length === 0 &&
    (!formulario.tarifa || formulario.tarifa === tarifaSinCruce.value),
);

const total = computed(() => {
  const cantidad = Number(formulario.cantidad);
  const valor = Number(formulario.valor_fijo);

  if (!Number.isFinite(cantidad) || !Number.isFinite(valor)) return 0;

  return Math.round(cantidad * valor * 100) / 100;
});

/** `true` si el número tiene como máximo 2 decimales. */
function dosDecimales(valor) {
  return Math.abs(Number(valor) * 100 - Math.round(Number(valor) * 100)) < 1e-9;
}

/** Selecciona la primera tarifa del cruce o el código de respaldo. */
function aplicarTarifaAutomatica() {
  const primera = tarifasCruzadas.value[0];

  if (primera) {
    formulario.tarifa = primera.value;
    formulario.valor_fijo = primera.valor;
    return;
  }

  formulario.tarifa = tarifaSinCruce.value;
  formulario.valor_fijo = 0;
}

/** Al cambiar de usuario o resultado se recalcula la tarifa y el importe. */
watch(
  () => [formulario.usuario_id, formulario.tipo_servicio],
  (valor, anterior) => {
    // No se ejecuta en el montaje ni al cambiar dos veces el mismo valor.
    if (valor[0] === anterior?.[0] && valor[1] === anterior?.[1]) return;
    if (!valor[0] || !valor[1]) {
      formulario.tarifa = "";
      formulario.valor_fijo = 0;
      return;
    }
    aplicarTarifaAutomatica();
  },
);

/** Al elegir una tarifa manualmente se carga su importe. */
function alElegirTarifa() {
  const opcion = tarifasOpciones.value.find(
    (fila) => fila.value === formulario.tarifa,
  );

  formulario.valor_fijo = opcion ? opcion.valor : 0;
}

/**
 * Si las tarifas llegan después de elegir usuario y resultado (carga lenta),
 * se vuelve a cruzar solo en el alta para no pisar una edición o duplicado.
 */
watch(
  () => props.tarifasDv,
  () => {
    if (esEdicion.value || esDuplicado.value) return;
    if (!formulario.usuario_id || !formulario.tipo_servicio) return;
    if (formulario.tarifa && formulario.tarifa !== tarifaSinCruce.value) {
      return;
    }
    aplicarTarifaAutomatica();
  },
);

function autogenerarExpediente() {
  formulario.expediente = generarExpedientePlus();
}

function limpiarErrores() {
  Object.keys(errores).forEach((clave) => delete errores[clave]);
  mensajeValidacion.value = "";
}

const RE_FECHA = /^\d{2}-\d{2}-\d{4}$/;

// Bloquea etiquetas HTML y manejadores/URLs de JavaScript en Observaciones.
const RE_HTML_JS = /<|>|javascript\s*:|vbscript\s*:|on\w+\s*=/i;

function validar() {
  limpiarErrores();

  if (!String(formulario.expediente ?? "").trim()) {
    errores.expediente = true;
    mensajeValidacion.value =
      mensajeValidacion.value || "El expediente es obligatorio.";
  }

  if (!RE_FECHA.test(String(formulario.fecha ?? "").trim())) {
    errores.fecha = true;
    mensajeValidacion.value =
      mensajeValidacion.value || "Selecciona una fecha válida.";
  }

  if (!formulario.usuario_id) {
    errores.usuario_id = true;
    mensajeValidacion.value =
      mensajeValidacion.value || "Selecciona el usuario.";
  }

  if (!formulario.tipo_servicio) {
    errores.tipo_servicio = true;
    mensajeValidacion.value =
      mensajeValidacion.value || "Selecciona el resultado.";
  }

  if (!formulario.tarifa) {
    errores.tarifa = true;
    mensajeValidacion.value =
      mensajeValidacion.value || "Selecciona la tarifa.";
  }

  const cantidad = Number(formulario.cantidad);

  if (!Number.isFinite(cantidad) || cantidad <= 0 || !dosDecimales(cantidad)) {
    errores.cantidad = true;
    mensajeValidacion.value =
      mensajeValidacion.value ||
      "La cantidad debe ser un número mayor que 0, con máximo 2 decimales.";
  }

  if (!Number.isFinite(Number(formulario.valor_fijo))) {
    errores.valor_fijo = true;
    mensajeValidacion.value =
      mensajeValidacion.value || "El valor de la tarifa debe ser numérico.";
  }

  if (RE_HTML_JS.test(String(formulario.observaciones ?? ""))) {
    errores.observaciones = true;
    mensajeValidacion.value =
      mensajeValidacion.value ||
      "Las observaciones no pueden contener HTML ni JavaScript.";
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

  // El datepicker devuelve `dd-mm-yyyy`; la API espera `yyyy-mm-dd`.
  const [dia, mes, anio] = formulario.fecha.split("-");
  const fechaApi = `${anio}-${mes}-${dia}`;
  // Al duplicar solo se conservan las observaciones; nunca metadatos del
  // original (validación, aceptación, facturación, comentarios...).
  const notasOriginales =
    esEdicion.value &&
    props.servicio?.notas_servicio &&
    typeof props.servicio.notas_servicio === "object" &&
    !Array.isArray(props.servicio.notas_servicio)
      ? props.servicio.notas_servicio
      : {};
  const otrosOriginales =
    esEdicion.value &&
    props.servicio?.otros_parametros &&
    typeof props.servicio.otros_parametros === "object" &&
    !Array.isArray(props.servicio.otros_parametros)
      ? props.servicio.otros_parametros
      : {};
  const observaciones = String(formulario.observaciones ?? "").trim();

  const payload = {
    expediente: String(formulario.expediente).trim(),
    fecha_expediente: `${fechaApi} 00:00:00`,
    usuario_id: formulario.usuario_id,
    tipo_servicio: formulario.tipo_servicio,
    cantidad: Number(formulario.cantidad),
    valor_fijo: Number(formulario.valor_fijo),
    valor_servicio: total.value,
    tarifa_aplicada: formulario.tarifa,
    notas_servicio: { ...notasOriginales, es_plus: true },
    otros_parametros: {
      ...otrosOriginales,
      observaciones,
    },
  };

  if (esEdicion.value) {
    // El PATCH sí acepta estas dos fechas y debe reenviar `es_plus`.
    payload.fecha_finalizado = `${fechaApi} 00:00:00`;
    payload.mes_expediente = fechaApi.slice(0, 7);
  } else {
    // El alta PLUS genera fecha_finalizado y mes_expediente en el backend.
    payload.estado_servicio = configPlus.value.estadoDefecto ?? "CONFR";
  }

  emit("submit", payload);
}

/** Aplica el usuario elegido en `ServicioUsuarioModal`. */
function aplicarUsuario(usuario) {
  if (!usuario?.id) return;
  formulario.usuario_id = usuario.id;
}

const cerrar = useModalClose(shell, emit);

defineExpose({ aplicarUsuario, cerrar });

onMounted(async () => {
  if (props.resultados.length > 0) return;

  try {
    const datos = await catalogosService.resultados();
    resultadosLocales.value = Array.isArray(datos) ? datos : [];
  } catch {
    resultadosLocales.value = [];
  }
});
</script>

<template>
  <ModalShell
    ref="shell"
    :title="tituloModal"
    :subtitle="subtituloModal"
    size="lg"
    :busy="guardando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="enviar">
      <fieldset class="row g-3 m-0" :disabled="guardando">
        <div class="col-md-8">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-expediente">
              Expediente <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <div class="input-group">
              <input
                id="dv-plus-expediente"
                v-model="formulario.expediente"
                class="form-control"
                :class="{ 'is-invalid': errores.expediente }"
                type="text"
                maxlength="150"
                autocomplete="off"
                required
              />
              <button
                class="btn btn-outline-primary"
                type="button"
                title="Generar expediente"
                aria-label="Generar expediente"
                @click="autogenerarExpediente"
              >
                <i
                  class="fa-solid fa-wand-magic-sparkles"
                  aria-hidden="true"
                ></i>
              </button>
            </div>
          </div>
        </div>

        <div class="col-md-4">
          <DatepickerInput
            id="dv-plus-fecha"
            v-model="formulario.fecha"
            label="Fecha *"
            :error="errores.fecha"
          />
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-usuario">
              Usuario <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <div class="input-group">
              <input
                id="dv-plus-usuario"
                class="form-control"
                :class="{ 'is-invalid': errores.usuario_id }"
                type="text"
                :value="nombreUsuarioVisible"
                placeholder="Sin seleccionar"
                readonly
                required
              />
              <button
                class="btn btn-outline-primary"
                type="button"
                @click="emit('open-usuarios')"
              >
                <i class="fa-solid fa-user-check me-2" aria-hidden="true"></i>
                Elegir
              </button>
            </div>
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-resultado">
              Resultado <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <select
              id="dv-plus-resultado"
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

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-tarifa">
              Tarifa <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <select
              id="dv-plus-tarifa"
              v-model="formulario.tarifa"
              class="form-select"
              :class="{ 'is-invalid': errores.tarifa }"
              :disabled="tarifaBloqueada"
              required
              @change="alElegirTarifa"
            >
              <option
                v-for="tarifa in tarifasOpciones"
                :key="tarifa.value"
                :value="tarifa.value"
              >
                {{ tarifa.label }}
              </option>
            </select>
            <small v-if="tarifasCargando" class="form-text text-muted">
              Cargando tarifas...
            </small>
            <small v-else-if="tarifasError" class="form-text text-danger">
              {{ tarifasError }}
            </small>
            <small v-else-if="sinCruce" class="form-text text-muted">
              Sin tarifa para este usuario y resultado; se usará
              {{ tarifaSinCruce }} con importe 0.
            </small>
            <small v-else-if="tarifaBloqueada" class="form-text text-muted">
              Elige usuario y resultado para cruzar la tarifa.
            </small>
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-cantidad">
              Cantidad <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="dv-plus-cantidad"
              v-model.number="formulario.cantidad"
              class="form-control"
              :class="{ 'is-invalid': errores.cantidad }"
              type="number"
              min="0.01"
              step="0.01"
              required
            />
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-valor">
              Vr. Tarifa <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="dv-plus-valor"
              v-model.number="formulario.valor_fijo"
              class="form-control"
              :class="{ 'is-invalid': errores.valor_fijo }"
              type="number"
              step="0.01"
              required
            />
            <small class="form-text text-muted">
              Admite importes negativos (ajustes).
            </small>
          </div>
        </div>

        <div class="col-md-6">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-total">Total</label>
            <input
              id="dv-plus-total"
              class="form-control"
              type="text"
              :value="formatoImporte(total)"
              readonly
            />
          </div>
        </div>

        <div class="col-12">
          <div class="form-group">
            <label class="col-form-label" for="dv-plus-observaciones">
              Observaciones
            </label>
            <textarea
              id="dv-plus-observaciones"
              v-model="formulario.observaciones"
              class="form-control"
              :class="{ 'is-invalid': errores.observaciones }"
              rows="3"
              maxlength="500"
            ></textarea>
            <small v-if="errores.observaciones" class="form-text text-danger">
              No se permite HTML ni JavaScript.
            </small>
            <small v-else class="form-text text-muted">
              {{ formulario.observaciones.length }}/500 caracteres.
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
</template>
