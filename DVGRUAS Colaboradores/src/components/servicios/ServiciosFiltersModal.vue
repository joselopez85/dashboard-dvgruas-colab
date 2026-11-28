<script setup>
import { reactive, ref } from 'vue';
import DatepickerInput from '@/components/ui/DatepickerInput.vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { compareDates } from '@/composables/useDatepicker';
import { crearFiltrosVacios } from '@/config/servicios';

const props = defineProps({
  filtros: { type: Object, default: () => ({}) },
  clientes: { type: Array, default: () => [] },
  estados: { type: Array, default: () => [] },
  usuarios: { type: Array, default: () => [] },
  usuariosLoading: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'apply']);

const borrador = reactive({ ...crearFiltrosVacios(), ...props.filtros });
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

function limpiar() {
  Object.assign(borrador, crearFiltrosVacios());
  error.value = '';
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
      error.value = 'La fecha fin no puede ser anterior a la fecha inicio.';
      return;
    }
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
          <select
            id="dv-filtro-usuario"
            v-model="borrador.usuario"
            class="form-select"
            :disabled="usuariosLoading"
          >
            <option value="">Todos los usuarios</option>
            <option v-for="usuario in usuarios" :key="usuario.id" :value="usuario.id">
              {{ usuario.nombre }} · {{ usuario.id }}
            </option>
          </select>
          <small v-if="usuariosLoading" class="form-text text-muted">
            Cargando usuarios...
          </small>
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
          label="Fecha inicio"
          @update:model-value="alCambiarDesde"
        />
      </div>

      <div class="col-md-6">
        <DatepickerInput
          id="dv-filtro-hasta"
          :model-value="borrador.hasta"
          label="Fecha fin"
          @update:model-value="alCambiarHasta"
        />
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-filtro-mes">Mes / año</label>
          <input
            id="dv-filtro-mes"
            class="form-control"
            type="month"
            :value="borrador.mes"
            @input="alCambiarMes($event.target.value)"
          />
          <small class="form-text text-muted">
            Si eliges un mes, se ignoran las fechas de inicio y fin.
          </small>
        </div>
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
