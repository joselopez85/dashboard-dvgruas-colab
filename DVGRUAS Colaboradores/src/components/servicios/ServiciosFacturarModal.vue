<script setup>
import { computed, reactive, ref } from 'vue';
import DatepickerInput from '@/components/ui/DatepickerInput.vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import Select2Input from '@/components/ui/Select2Input.vue';
import { useModalClose } from '@/composables/useModalClose';
import { compareDates } from '@/composables/useDatepicker';
import {
  fechaCortaAApi,
  generarNumeroFactura,
  metodosPagoFacturacion,
  validarMetodoPago,
  validarNumeroFactura,
} from '@/config/servicios';
import { rangoDefectoResumen } from '@/services/serviciosResumen';

const props = defineProps({
  modo: { type: String, default: 'rango' },
  idsSeleccionados: { type: Array, default: () => [] },
  usuarios: { type: Array, default: () => [] },
  rolesExcluirPropietario: { type: Array, default: () => [] },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['close', 'generar']);

const defecto = rangoDefectoResumen();
const borrador = reactive({
  desde: defecto.desde,
  hasta: defecto.hasta,
  usuario: '',
  numero: '',
  metodo: '',
});

const errorLocal = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const esSeleccion = computed(() => props.modo === 'seleccion');
const metodosPago = computed(() => metodosPagoFacturacion());
const titulo = computed(() =>
  esSeleccion.value
    ? 'Facturar/Pagar servicios seleccionados'
    : 'Facturar/Pagar por fecha',
);
const subtitulo = computed(() =>
  esSeleccion.value
    ? 'Pasa a FACTU los servicios seleccionados en estado ACEPT y sin facturar.'
    : 'Pasa a FACTU los servicios del rango en estado ACEPT y sin facturar.',
);

const normalizar = (valor) => String(valor ?? '').toUpperCase().trim();

/** Usuarios propietarios facturables (todos menos los roles excluidos). */
const usuariosOpciones = computed(() => {
  const excluidos = (props.rolesExcluirPropietario ?? []).map(normalizar);
  const lista = (props.usuarios ?? [])
    .filter((usuario) => {
      const rol = normalizar(usuario?.rol ?? usuario?.role);

      return rol && !excluidos.includes(rol);
    })
    .map((usuario) => ({
      value: usuario.id,
      label: `${usuario.nombre || usuario.id} · ${usuario.id}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'));

  return [{ value: '', label: 'Todos los usuarios' }, ...lista];
});

function autogenerarNumero() {
  borrador.numero = generarNumeroFactura();
}

function generar() {
  errorLocal.value = '';

  let desde = '';
  let hasta = '';

  if (esSeleccion.value) {
    if (props.idsSeleccionados.length === 0) {
      errorLocal.value = 'Selecciona al menos un servicio.';
      return;
    }
  } else {
    if (!borrador.desde || !borrador.hasta) {
      errorLocal.value = 'Introduce las dos fechas (dd-mm-yyyy).';
      return;
    }

    desde = fechaCortaAApi(borrador.desde);
    hasta = fechaCortaAApi(borrador.hasta);

    if (!desde || !hasta) {
      errorLocal.value = 'Introduce dos fechas válidas (dd-mm-yyyy).';
      return;
    }

    const diferencia = compareDates(borrador.desde, borrador.hasta);

    if (diferencia === null) {
      errorLocal.value = 'Introduce dos fechas válidas (dd-mm-yyyy).';
      return;
    }

    if (diferencia > 0) {
      errorLocal.value =
        'La fecha fin hasta no puede ser anterior a la fecha fin desde.';
      return;
    }
  }

  const numero = validarNumeroFactura(borrador.numero);

  if (!numero.ok) {
    errorLocal.value = numero.mensaje;
    return;
  }

  const metodo = validarMetodoPago(borrador.metodo, metodosPago.value);

  if (!metodo.ok) {
    errorLocal.value = metodo.mensaje;
    return;
  }

  if (esSeleccion.value) {
    emit('generar', {
      modo: 'seleccion',
      ids_servicio: [...props.idsSeleccionados],
      numero_factura: numero.valor,
      metodo: metodo.valor,
    });
    return;
  }

  emit('generar', {
    modo: 'rango',
    desde,
    hasta,
    usuario: borrador.usuario || '',
    numero_factura: numero.valor,
    metodo: metodo.valor,
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    :title="titulo"
    :subtitle="subtitulo"
    size="md"
    :busy="props.cargando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="generar">
      <div v-if="esSeleccion" class="col-12">
        <div class="alert alert-info mb-0" role="status">
          <strong>{{ props.idsSeleccionados.length }}</strong>
          servicio{{ props.idsSeleccionados.length === 1 ? '' : 's' }}
          seleccionado{{ props.idsSeleccionados.length === 1 ? '' : 's' }}. Solo
          se facturarán/pagarán los que estén en estado <strong>ACEPT</strong>,
          sin facturar y con propietario facturable.
        </div>
      </div>

      <template v-if="!esSeleccion">
        <div class="col-md-6">
          <DatepickerInput
            id="dv-facturar-desde"
            v-model="borrador.desde"
            label="Fecha fin desde *"
            :disabled="props.cargando"
          />
        </div>

        <div class="col-md-6">
          <DatepickerInput
            id="dv-facturar-hasta"
            v-model="borrador.hasta"
            label="Fecha fin hasta *"
            :disabled="props.cargando"
          />
        </div>

        <div class="col-12">
          <div class="form-group">
            <label class="col-form-label" for="dv-facturar-usuario">
              Usuario
            </label>
            <Select2Input
              id="dv-facturar-usuario"
              v-model="borrador.usuario"
              :options="usuariosOpciones"
              placeholder="Todos los usuarios"
              :disabled="props.cargando"
            />
            <small class="form-text text-muted">
              Solo se muestran usuarios que no son ADMIN.
            </small>
          </div>
        </div>
      </template>

      <div class="col-12">
        <div class="form-group">
          <label class="col-form-label" for="dv-facturar-numero">
            Número de factura o pago *
          </label>
          <div class="input-group">
            <input
              id="dv-facturar-numero"
              v-model.trim="borrador.numero"
              class="form-control"
              type="text"
              maxlength="50"
              autocomplete="off"
              placeholder="Ej. FAC-20261214-001"
              :disabled="props.cargando"
              required
            />
            <button
              class="btn btn-outline-primary"
              type="button"
              title="Generar número de factura o pago"
              aria-label="Generar número de factura o pago"
              :disabled="props.cargando"
              @click="autogenerarNumero"
            >
              <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
            </button>
          </div>
          <small class="form-text text-muted">
            Solo letras, números y - _ / .
          </small>
        </div>
      </div>

      <div class="col-12">
        <div class="form-group">
          <label class="col-form-label" for="dv-facturar-metodo">
            Método de pago *
          </label>
          <select
            id="dv-facturar-metodo"
            v-model="borrador.metodo"
            class="form-select"
            :disabled="props.cargando"
            required
          >
            <option value="" disabled>Selecciona un método de pago</option>
            <option
              v-for="metodo in metodosPago"
              :key="metodo"
              :value="metodo"
            >
              {{ metodo }}
            </option>
          </select>
          <small class="form-text text-muted">
            Se guarda en la sección Pagos de cada servicio.
          </small>
        </div>
      </div>

      <div v-if="errorLocal || props.error" class="col-12">
        <div class="alert alert-danger mb-0" role="alert">
          {{ errorLocal || props.error }}
        </div>
      </div>

      <div class="col-12 d-flex justify-content-end gap-2">
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="props.cargando"
          @click="cerrarModal"
        >
          Cancelar
        </button>
        <button
          class="btn btn-primary"
          type="submit"
          :disabled="props.cargando"
        >
          <span
            v-if="props.cargando"
            class="spinner-border spinner-border-sm me-2"
            role="status"
            aria-hidden="true"
          ></span>
          <i
            v-else
            class="fa-solid fa-file-invoice-dollar me-2"
            aria-hidden="true"
          ></i>
          Facturar/Pagar
        </button>
      </div>
    </form>
  </ModalShell>
</template>
