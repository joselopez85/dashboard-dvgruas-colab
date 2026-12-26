<script setup>
import { computed, ref, watch } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';

const props = defineProps({
  total: { type: Number, default: 0 },
  filtrosAplicados: { type: Boolean, default: false },
  busqueda: { type: String, default: '' },
  mostrarCopias: { type: Boolean, default: true },
  mostrarPlus: { type: Boolean, default: true },
  exportando: { type: Boolean, default: false },
  progreso: {
    type: Object,
    default: () => ({ cargados: 0, total: 0 }),
  },
  error: { type: String, default: '' },
});

const emit = defineEmits(['close', 'export']);

const TAMANO_BLOQUE = 1000;

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const formato = ref('xlsx');
const bloque = ref(1);

const totalBloques = computed(() =>
  Math.max(1, Math.ceil(props.total / TAMANO_BLOQUE)),
);

const registroDesde = computed(() =>
  props.total === 0 ? 0 : (bloque.value - 1) * TAMANO_BLOQUE + 1,
);
const registroHasta = computed(() =>
  Math.min(props.total, bloque.value * TAMANO_BLOQUE),
);

const porcentaje = computed(() => {
  const totalProgreso = Number(props.progreso?.total ?? 0);
  if (totalProgreso <= 0) return 0;

  return Math.min(
    100,
    Math.round(
      (Number(props.progreso?.cargados ?? 0) / totalProgreso) * 100,
    ),
  );
});

const puedeExportar = computed(
  () => props.total > 0 && !props.exportando,
);

const generandoArchivo = computed(
  () =>
    props.exportando &&
    Number(props.progreso?.total ?? 0) > 0 &&
    Number(props.progreso?.cargados ?? 0) >=
      Number(props.progreso?.total ?? 0),
);

const resumenFiltros = computed(() => {
  const conFiltros =
    props.filtrosAplicados || Boolean(String(props.busqueda ?? '').trim());

  return conFiltros
    ? 'Se exportará únicamente el listado que cumple los filtros actuales.'
    : 'Se exportará el listado completo de servicios.';
});

watch(
  () => props.total,
  () => {
    if (bloque.value > totalBloques.value) bloque.value = 1;
  },
);

function exportar() {
  if (!puedeExportar.value) return;
  emit('export', {
    formato: formato.value,
    bloque: bloque.value,
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Exportar servicios"
    subtitle="Descarga el listado en CSV o Excel."
    size="md"
    :busy="exportando"
    @close="emit('close')"
  >
    <div class="dv-export">
      <p class="mb-2">
        Se exportarán <strong>{{ total }}</strong>
        servicio{{ total === 1 ? '' : 's' }}.
      </p>
      <p class="text-muted small mb-3">{{ resumenFiltros }}</p>
      <p v-if="!mostrarCopias" class="text-muted small mb-3">
        No se incluirán las copias de coordinador.
      </p>
      <p v-if="!mostrarPlus" class="text-muted small mb-3">
        No se incluirán los servicios PLUS.
      </p>

      <div v-if="totalBloques > 1" class="alert alert-warning" role="alert">
        <div class="d-flex gap-2">
          <i class="fa-solid fa-triangle-exclamation mt-1" aria-hidden="true"></i>
          <div class="flex-grow-1">
            <p class="mb-2">
              Hay {{ total }} registros. Para no sobrecargar la base de datos,
              la exportación se hace en bloques de {{ TAMANO_BLOQUE }}.
            </p>
            <div class="d-flex flex-wrap align-items-center gap-2">
              <button
                class="btn btn-sm btn-outline-secondary"
                type="button"
                :disabled="exportando || bloque <= 1"
                aria-label="Bloque anterior"
                @click="bloque -= 1"
              >
                <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
              </button>

              <select
                v-model.number="bloque"
                class="form-select form-select-sm w-auto"
                :disabled="exportando"
                aria-label="Bloque de exportación"
              >
                <option
                  v-for="numero in totalBloques"
                  :key="numero"
                  :value="numero"
                >
                  Bloque {{ numero }} de {{ totalBloques }}
                </option>
              </select>

              <button
                class="btn btn-sm btn-outline-secondary"
                type="button"
                :disabled="exportando || bloque >= totalBloques"
                aria-label="Bloque siguiente"
                @click="bloque += 1"
              >
                <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
              </button>

              <span class="small">
                Registros {{ registroDesde }}–{{ registroHasta }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <fieldset class="mb-0" :disabled="exportando">
        <legend class="col-form-label pt-0">Formato</legend>

        <div class="form-check mb-2">
          <input
            id="dv-export-xlsx"
            v-model="formato"
            class="form-check-input"
            type="radio"
            value="xlsx"
          />
          <label class="form-check-label" for="dv-export-xlsx">
            Excel (.xlsx)
          </label>
        </div>

        <div class="form-check">
          <input
            id="dv-export-csv"
            v-model="formato"
            class="form-check-input"
            type="radio"
            value="csv"
          />
          <label class="form-check-label" for="dv-export-csv">
            CSV (.csv)
          </label>
        </div>
      </fieldset>

      <div v-if="exportando" class="mt-4" role="status">
        <div class="progress" style="height: 8px">
          <div
            class="progress-bar"
            role="progressbar"
            :style="{ width: `${porcentaje}%` }"
            :aria-valuenow="porcentaje"
            aria-valuemin="0"
            aria-valuemax="100"
          ></div>
        </div>
        <small class="text-muted d-block mt-2">
          {{
            generandoArchivo
              ? 'Generando el archivo...'
              : `Cargando ${progreso.cargados} de ${progreso.total} registros...`
          }}
        </small>
      </div>

      <div v-if="error" class="alert alert-danger mt-3 mb-0" role="alert">
        {{ error }}
      </div>

      <p class="text-muted small mb-0 mt-3">
        Los importes ocultos por tarifa o pendientes de validar se exportan
        como «—». Las columnas de facturación sin dato se exportan como «─».
      </p>
    </div>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="exportando"
        @click="cerrarModal"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cancelar
      </button>
      <button
        class="btn btn-primary"
        type="button"
        :disabled="!puedeExportar"
        @click="exportar"
      >
        <span
          v-if="exportando"
          class="spinner-border spinner-border-sm me-2"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-file-export me-2" aria-hidden="true"></i>
        {{ exportando ? 'Exportando...' : 'Exportar' }}
      </button>
    </template>
  </ModalShell>
</template>
