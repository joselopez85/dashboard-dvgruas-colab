<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import {
  generarNumeroFactura,
  metodosPagoFacturacion,
  validarMetodoPago,
  validarNumeroFactura,
} from '@/config/servicios';

const props = defineProps({
  modo: { type: String, default: 'crear' },
  numeroInicial: { type: String, default: '' },
  metodoInicial: { type: String, default: '' },
  expediente: { type: String, default: '' },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const numero = ref(props.numeroInicial || '');
const metodo = ref(String(props.metodoInicial ?? '').trim());
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const esCrear = computed(() => props.modo === 'crear');
const metodosOpciones = computed(() => {
  const lista = metodosPagoFacturacion();
  const actual = String(props.metodoInicial ?? '').trim();

  if (actual && !lista.includes(actual)) return [...lista, actual];

  return lista;
});

const titulo = computed(() =>
  esCrear.value ? 'Facturar servicio' : 'Cambiar número de factura/pago',
);

const subtitulo = computed(() =>
  props.expediente
    ? `Servicio ${props.expediente}.`
    : 'Número de factura o pago del servicio.',
);

function autogenerar() {
  numero.value = generarNumeroFactura();
  error.value = '';
}

function guardar() {
  error.value = '';

  const validacion = validarNumeroFactura(numero.value);

  if (!validacion.ok) {
    error.value = validacion.mensaje;
    return;
  }

  const metodoValidado = validarMetodoPago(
    metodo.value,
    metodosOpciones.value,
  );

  if (!metodoValidado.ok) {
    error.value = metodoValidado.mensaje;
    return;
  }

  emit('guardar', {
    numero: validacion.valor,
    metodo: metodoValidado.valor,
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    :title="titulo"
    :subtitle="subtitulo"
    size="md"
    :busy="props.guardando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="guardar">
      <div class="col-12">
        <div class="form-group">
          <label class="col-form-label" for="dv-factura-numero">
            Número de factura o pago *
          </label>
          <div class="input-group">
            <input
              id="dv-factura-numero"
              v-model.trim="numero"
              class="form-control"
              type="text"
              maxlength="50"
              autocomplete="off"
              placeholder="Ej. FAC-20261214-001"
              :disabled="props.guardando"
              required
            />
            <button
              class="btn btn-outline-primary"
              type="button"
              title="Generar número de factura o pago"
              aria-label="Generar número de factura o pago"
              :disabled="props.guardando"
              @click="autogenerar"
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
          <label class="col-form-label" for="dv-factura-metodo">
            Método de pago *
          </label>
          <select
            id="dv-factura-metodo"
            v-model="metodo"
            class="form-select"
            :disabled="props.guardando"
            required
          >
            <option value="" disabled>Selecciona un método de pago</option>
            <option
              v-for="opcion in metodosOpciones"
              :key="opcion"
              :value="opcion"
            >
              {{ opcion }}
            </option>
          </select>
        </div>
      </div>

      <div v-if="error" class="col-12">
        <div class="alert alert-danger mb-0" role="alert">{{ error }}</div>
      </div>

      <div class="col-12 d-flex justify-content-end gap-2">
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="props.guardando"
          @click="cerrarModal"
        >
          Cancelar
        </button>
        <button
          class="btn btn-primary"
          type="submit"
          :disabled="props.guardando"
        >
          <span
            v-if="props.guardando"
            class="spinner-border spinner-border-sm me-2"
            role="status"
            aria-hidden="true"
          ></span>
          {{ esCrear ? 'Facturar' : 'Cambiar' }}
        </button>
      </div>
    </form>
  </ModalShell>
</template>
