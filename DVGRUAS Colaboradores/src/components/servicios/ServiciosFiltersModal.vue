<script setup>
import { computed, reactive, ref } from 'vue';
import DatepickerInput from '@/components/ui/DatepickerInput.vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import RangeSliderInput from '@/components/ui/RangeSliderInput.vue';
import Select2Input from '@/components/ui/Select2Input.vue';
import { useModalClose } from '@/composables/useModalClose';
import { compareDates } from '@/composables/useDatepicker';
import {
  crearFiltrosVacios,
  rangosFiltrosServicios,
} from '@/config/servicios';

const props = defineProps({
  filtros: { type: Object, default: () => ({}) },
  clientes: { type: Array, default: () => [] },
  estados: { type: Array, default: () => [] },
  usuarios: { type: Array, default: () => [] },
  usuariosLoading: { type: Boolean, default: false },
  resultados: { type: Array, default: () => [] },
  mostrarFiltroImporte: { type: Boolean, default: false },
  mostrarFiltroValorReal: { type: Boolean, default: false },
  rangos: { type: Object, default: () => ({}) },
});

const emit = defineEmits(['close', 'apply']);

const borrador = reactive({ ...crearFiltrosVacios(), ...props.filtros });
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

/** Opciones del Select2 de usuario: valor = id, texto = nombre + id. */
const usuariosOpciones = computed(() => {
  const lista = (props.usuarios ?? []).map((usuario) => ({
    value: usuario.id,
    // `nombre` ya incluye nombre y apellidos; `id` es el código de operario.
    label: `${usuario.nombre || usuario.id} · ${usuario.id}`,
  }));

  if (
    borrador.usuario &&
    !lista.some((opcion) => opcion.value === borrador.usuario)
  ) {
    lista.push({
      value: borrador.usuario,
      label: borrador.usuario,
    });
  }

  return [
    { value: '', label: 'Todos los usuarios' },
    ...lista,
  ];
});

/** Opciones del Select2 de resultado: valor = `cod_resultado`. */
const resultadosOpciones = computed(() => {
  const lista = (props.resultados ?? []).map((resultado) => ({
    value: resultado.cod_resultado,
    label: `${resultado.cod_resultado} - ${resultado.detalle}`,
  }));

  if (
    borrador.tipo &&
    !lista.some((opcion) => opcion.value === borrador.tipo)
  ) {
    lista.push({
      value: borrador.tipo,
      label: borrador.tipo,
    });
  }

  return [
    { value: '', label: 'Todos los resultados' },
    ...lista,
  ];
});

const rangosConfig = computed(() => {
  const base = rangosFiltrosServicios();
  const normalizar = (rango, fallback) => {
    const min = Number(rango?.min);
    const max = Number(rango?.max);
    const step = Number(rango?.step);

    return {
      min: Number.isFinite(min) ? min : fallback.min,
      max: Number.isFinite(max) ? max : fallback.max,
      step: Number.isFinite(step) && step > 0 ? step : fallback.step,
    };
  };

  return {
    importe: normalizar(props.rangos?.importe, base.importe),
    valorReal: normalizar(
      props.rangos?.valorReal ?? props.rangos?.valor_real,
      base.valorReal,
    ),
  };
});

const rangoImporteValor = computed({
  get() {
    if (
      borrador.importe_min === null &&
      borrador.importe_max === null
    ) {
      return null;
    }

    const base = rangosConfig.value.importe;
    const min =
      borrador.importe_min === null || borrador.importe_min === undefined
        ? base.min
        : Number(borrador.importe_min);
    const max =
      borrador.importe_max === null || borrador.importe_max === undefined
        ? base.max
        : Number(borrador.importe_max);

    return [min, max];
  },
  set(valor) {
    if (!Array.isArray(valor)) {
      borrador.importe_min = null;
      borrador.importe_max = null;
      return;
    }

    borrador.importe_min = Number(valor[0]);
    borrador.importe_max = Number(valor[1]);
  },
});

const rangoValorRealValor = computed({
  get() {
    if (
      borrador.valor_real_min === null &&
      borrador.valor_real_max === null
    ) {
      return null;
    }

    const base = rangosConfig.value.valorReal;
    const min =
      borrador.valor_real_min === null ||
      borrador.valor_real_min === undefined
        ? base.min
        : Number(borrador.valor_real_min);
    const max =
      borrador.valor_real_max === null ||
      borrador.valor_real_max === undefined
        ? base.max
        : Number(borrador.valor_real_max);

    return [min, max];
  },
  set(valor) {
    if (!Array.isArray(valor)) {
      borrador.valor_real_min = null;
      borrador.valor_real_max = null;
      return;
    }

    borrador.valor_real_min = Number(valor[0]);
    borrador.valor_real_max = Number(valor[1]);
  },
});

function limpiar() {
  Object.assign(borrador, crearFiltrosVacios());
  error.value = '';
}

function validarRango(minimo, maximo, nombre) {
  if (minimo === null || minimo === undefined) return true;
  if (maximo === null || maximo === undefined) return true;

  const min = Number(minimo);
  const max = Number(maximo);

  if (Number.isFinite(min) && Number.isFinite(max) && min > max) {
    error.value = `El rango de ${nombre} no es válido: el mínimo no puede superar el máximo.`;
    return false;
  }

  return true;
}

function alCambiarDesde(valor) {
  borrador.desde = valor;
  if (valor) borrador.mes = '';
}

function alCambiarHasta(valor) {
  borrador.hasta = valor;
  if (valor) borrador.mes = '';
}

function alCambiarMes(valor) {
  borrador.mes = valor;
  if (valor) {
    borrador.desde = '';
    borrador.hasta = '';
  }
}

function aplicar() {
  error.value = '';

  if (borrador.desde && borrador.hasta) {
    const diferencia = compareDates(borrador.desde, borrador.hasta);

    if (diferencia === null) {
      error.value = 'Introduce dos fechas válidas (dd-mm-yyyy).';
      return;
    }

    if (diferencia > 0) {
      error.value =
        'La fecha fin hasta no puede ser anterior a la fecha fin desde.';
      return;
    }
  }

  if (props.mostrarFiltroImporte) {
    if (
      !validarRango(borrador.importe_min, borrador.importe_max, 'importe')
    ) {
      return;
    }
  } else {
    borrador.importe_min = null;
    borrador.importe_max = null;
  }

  if (props.mostrarFiltroValorReal) {
    if (
      !validarRango(
        borrador.valor_real_min,
        borrador.valor_real_max,
        'valor real',
      )
    ) {
      return;
    }
  } else {
    borrador.valor_real_min = null;
    borrador.valor_real_max = null;
  }

  emit('apply', { ...borrador });
  cerrarModal();
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Filtrar servicios"
    subtitle="Los filtros se combinan entre sí."
    size="lg"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="aplicar">
      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-expediente">
            Expediente
          </label>
          <input
            id="dv-filtro-expediente"
            v-model.trim="borrador.expediente"
            class="form-control"
            type="text"
            maxlength="100"
            placeholder="Buscar por expediente"
          />
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-id-interno">
            Id. interno
          </label>
          <input
            id="dv-filtro-id-interno"
            v-model.trim="borrador.id_interno"
            class="form-control"
            type="text"
            maxlength="150"
            placeholder="Buscar por id interno"
          />
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-matricula">
            Matrícula
          </label>
          <input
            id="dv-filtro-matricula"
            v-model.trim="borrador.matricula"
            class="form-control"
            type="text"
            maxlength="20"
            placeholder="Buscar por matrícula"
          />
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-usuario">
            Usuario
          </label>
          <Select2Input
            id="dv-filtro-usuario"
            v-model="borrador.usuario"
            :options="usuariosOpciones"
            placeholder="Todos los usuarios"
            :disabled="usuariosLoading"
          />
          <small v-if="usuariosLoading" class="form-text text-muted">
            Cargando usuarios...
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-resultado">
            Resultado
          </label>
          <Select2Input
            id="dv-filtro-resultado"
            v-model="borrador.tipo"
            :options="resultadosOpciones"
            placeholder="Todos los resultados"
          />
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-estado">
            Estado del servicio
          </label>
          <select
            id="dv-filtro-estado"
            v-model="borrador.estado"
            class="form-select"
          >
            <option value="">Todos los estados</option>
            <option v-for="estado in estados" :key="estado.cod" :value="estado.cod">
              {{ estado.cod }} - {{ estado.descripcion }}
            </option>
          </select>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-cliente">
            Cliente
          </label>
          <select
            id="dv-filtro-cliente"
            v-model="borrador.cliente"
            class="form-select"
          >
            <option value="">Todos los clientes</option>
            <option v-for="cliente in clientes" :key="cliente" :value="cliente">
              {{ cliente }}
            </option>
          </select>
        </div>
      </div>

      <div class="col-md-6">
        <DatepickerInput
          id="dv-filtro-desde"
          :model-value="borrador.desde"
          label="Fecha fin desde"
          @update:model-value="alCambiarDesde"
        />
      </div>

      <div class="col-md-6">
        <DatepickerInput
          id="dv-filtro-hasta"
          :model-value="borrador.hasta"
          label="Fecha fin hasta"
          @update:model-value="alCambiarHasta"
        />
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-mes">
            Mes / año de finalización
          </label>
          <input
            id="dv-filtro-mes"
            class="form-control"
            type="month"
            :value="borrador.mes"
            @input="alCambiarMes($event.target.value)"
          />
          <small class="form-text text-muted">
            Si eliges un mes de finalización, se ignoran las fechas de fin.
          </small>
        </div>
      </div>

      <div v-if="props.mostrarFiltroImporte" class="col-md-6">
        <RangeSliderInput
          id="dv-filtro-importe-rango"
          v-model="rangoImporteValor"
          label="Importe (€)"
          :min="rangosConfig.importe.min"
          :max="rangosConfig.importe.max"
          :step="rangosConfig.importe.step"
        />
      </div>

      <div v-if="props.mostrarFiltroValorReal" class="col-md-6">
        <RangeSliderInput
          id="dv-filtro-valor-real-rango"
          v-model="rangoValorRealValor"
          label="Valor real (VR. REAL)"
          :min="rangosConfig.valorReal.min"
          :max="rangosConfig.valorReal.max"
          :step="rangosConfig.valorReal.step"
        />
      </div>

      <div v-if="error" class="col-12">
        <div class="alert alert-warning mb-0" role="alert">{{ error }}</div>
      </div>
    </form>

    <template #footer>
      <button class="btn btn-outline-secondary" type="button" @click="limpiar">
        <i class="fa-solid fa-broom me-2" aria-hidden="true"></i>
        Limpiar
      </button>
      <button class="btn btn-outline-primary" type="button" @click="cerrarModal">
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cancelar
      </button>
      <button class="btn btn-primary" type="button" @click="aplicar">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Aplicar filtros
      </button>
    </template>
  </ModalShell>
</template>
