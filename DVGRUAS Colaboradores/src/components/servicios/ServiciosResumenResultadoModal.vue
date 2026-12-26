<script setup>
import { computed, ref } from "vue";
import ModalShell from "@/components/ui/ModalShell.vue";
import { useModalClose } from "@/composables/useModalClose";
import { alert as swalAlert } from "@/composables/useSwal";
import {
  descargarResumenXlsx,
  filasPorTipo,
  filasResumen,
} from "@/services/serviciosResumen";

const props = defineProps({
  resumen: { type: Object, required: true },
  desdeTexto: { type: String, default: "" },
  hastaTexto: { type: String, default: "" },
  usuarioLabel: { type: String, default: "" },
  configuracion: { type: Object, default: () => ({}) },
  etiquetasResultados: { type: Object, default: () => ({}) },
  rolesValidacion: { type: Array, default: () => [] },
});

const emit = defineEmits(["close"]);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const exportando = ref(false);

/** Aviso de importes filtrados por validación (propietarios protegidos). */
const notaValidacion = computed(() => props.resumen?.notaValidacion === true);
const rolesProtegidos = computed(() =>
  (props.rolesValidacion ?? [])
    .map((rol) => String(rol).toUpperCase())
    .join(" / "),
);
/** `true` si la tabla "Por tipo" incluye los servicios PLUS. */
const incluyePlus = computed(() =>
  typeof props.resumen?.incluyePlusPorTipo === "boolean"
    ? props.resumen.incluyePlusPorTipo
    : props.configuracion?.incluirPlusPorTipo !== false,
);

/** Variables CSS para el rayado de filas (configurables en `config.js`). */
const estiloRayado = computed(() => ({
  "--dv-resumen-fila-par":
    props.configuracion?.filaParColor || "#C5C5C5",
  "--dv-resumen-fila-par-dark":
    props.configuracion?.filaParColorOscuro || "#29304D",
}));

const totales = computed(() => filasResumen(props.resumen?.totales ?? {}));

const tipos = computed(() =>
  filasPorTipo({
    porTipo: props.resumen?.porTipo ?? [],
    tipos: props.configuracion?.tipos ?? [],
    incluirOtros: props.configuracion?.incluirOtrosTipos !== false,
    etiquetas: props.etiquetasResultados ?? {},
  }),
);

/** Importe con la moneda y los decimales de `config.resumenes`. */
function importe(valor) {
  if (valor === null || valor === undefined) return "─";

  const decimales = Number(props.configuracion?.decimales ?? 2);
  const moneda = props.configuracion?.moneda ?? "€";
  const numero = new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(Number(valor) || 0);

  return `${numero} ${moneda}`;
}

function cantidad(valor) {
  return new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(valor) || 0);
}

function entero(valor) {
  return new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);
}

async function exportar() {
  if (exportando.value) return;

  exportando.value = true;

  try {
    await descargarResumenXlsx({
      desde: props.resumen?.desde ?? "",
      hasta: props.resumen?.hasta ?? "",
      filas: totales.value,
      tipos: tipos.value,
    });
  } catch (error) {
    await swalAlert(
      "error",
      "No se pudo exportar el resumen",
      error?.message || "Inténtalo de nuevo.",
    );
  } finally {
    exportando.value = false;
  }
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Resumen de servicios"
    :subtitle="`Del ${props.desdeTexto} al ${props.hastaTexto}${
      props.usuarioLabel ? ` · ${props.usuarioLabel}` : ''
    }`"
    size="xl"
    @close="emit('close')"
  >
    <div class="row g-4">
      <div class="col-12">
        <h5 class="mb-3">Totales</h5>
        <div class="table-responsive theme-scrollbar">
          <table
            class="table table-bordernone align-middle mb-0 dv-resumen-tabla"
            :style="estiloRayado"
          >
            <thead>
              <tr>
                <th>Detalle</th>
                <th class="text-end">Servicios</th>
                <th class="text-end">Cantidad total</th>
                <th class="text-end">Valor</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fila in totales" :key="fila.detalle">
                <td class="f-w-600">{{ fila.detalle }}</td>
                <td class="text-end">{{ entero(fila.servicios) }}</td>
                <td class="text-end">{{ cantidad(fila.cantidad) }}</td>
                <td class="text-end">{{ importe(fila.valor) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <small v-if="notaValidacion" class="d-block mt-2 text-muted">
          <i class="fa-solid fa-circle-info me-1" aria-hidden="true"></i>
          Solo se suman los importes de servicios validados de los propietarios
          con rol {{ rolesProtegidos }}.
        </small>
      </div>

      <div class="col-12">
        <h5 class="mb-3">Por tipo</h5>
        <div class="table-responsive theme-scrollbar dv-resumen-tipos">
          <table
            class="table table-bordernone align-middle mb-0 dv-resumen-tabla"
            :style="estiloRayado"
          >
            <thead>
              <tr>
                <th>Detalle</th>
                <th class="text-end">Servicios</th>
                <th class="text-end">Cantidad total</th>
                <th class="text-end">Valor</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fila in tipos" :key="fila.detalle">
                <td class="f-w-600">{{ fila.detalle }}</td>
                <td class="text-end">{{ entero(fila.servicios) }}</td>
                <td class="text-end">{{ cantidad(fila.cantidad) }}</td>
                <td class="text-end">{{ importe(fila.valor) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <small class="text-muted d-block mt-2">
          <i class="fa-solid fa-circle-info me-1" aria-hidden="true"></i> Solo
          se cuentan los servicios no anulados.
          {{ incluyePlus ? "Incluye servicios PLUS." : "Sin PLUS." }}
        </small>
      </div>
    </div>

    <div class="d-flex justify-content-end gap-2 mt-4">
      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="exportando"
        @click="cerrarModal"
      >
        Cerrar
      </button>
      <button
        class="btn btn-primary"
        type="button"
        :disabled="exportando"
        @click="exportar"
      >
        <i class="fa-solid fa-file-excel me-2" aria-hidden="true"></i>
        {{ exportando ? "Exportando..." : "Exportar a Excel" }}
      </button>
    </div>
  </ModalShell>
</template>
