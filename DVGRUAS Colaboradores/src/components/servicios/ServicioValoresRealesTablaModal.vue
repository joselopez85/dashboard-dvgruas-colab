<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { formatoImporte } from '@/config/servicios';

const props = defineProps({
  expediente: { type: String, default: '' },
  valorReal: { type: [Number, String], default: 0 },
  valorKms: { type: [Number, String], default: 0 },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

function valorInicialReal(valor) {
  const numero = Number(valor);

  if (!Number.isFinite(numero) || numero <= 0) return '';

  return numero.toFixed(2);
}

function valorInicialKms(valor) {
  const numero = Number(valor);

  if (!Number.isFinite(numero) || numero < 0) return '0.00';

  return numero.toFixed(2);
}

const valorReal = ref(valorInicialReal(props.valorReal));
const valorKms = ref(valorInicialKms(props.valorKms));
const ejecutarTarificador = ref(false);
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const total = computed(() => {
  const real = Number(valorReal.value);
  const kms = Number(valorKms.value);

  return (Number.isFinite(real) ? real : 0) + (Number.isFinite(kms) ? kms : 0);
});

const subtitulo = computed(() =>
  props.expediente
    ? `Servicio ${props.expediente}. Actualiza los valores reales y elige si ejecutar el tarificador.`
    : 'Actualiza los valores reales y elige si ejecutar el tarificador.',
);

function dosDecimales(valor) {
  const numero = Number(valor);
  return (
    Number.isFinite(numero) &&
    Math.abs(numero * 100 - Math.round(numero * 100)) < 1e-8
  );
}

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

function guardar() {
  error.value = '';

  const real = Number(valorReal.value);
  const kms = Number(valorKms.value);

  if (
    String(valorReal.value ?? '').trim() === '' ||
    !Number.isFinite(real) ||
    real <= 0
  ) {
    error.value = 'El valor real debe ser un número mayor que 0.';
    return;
  }

  if (!dosDecimales(real)) {
    error.value = 'El valor real admite como máximo 2 decimales.';
    return;
  }

  if (
    String(valorKms.value ?? '').trim() === '' ||
    !Number.isFinite(kms) ||
    kms < 0
  ) {
    error.value = 'El valor kms debe ser un número mayor o igual que 0.';
    return;
  }

  if (!dosDecimales(kms)) {
    error.value = 'El valor kms admite como máximo 2 decimales.';
    return;
  }

  emit('guardar', {
    valor_real: Number(real.toFixed(2)),
    valor_kms: Number(kms.toFixed(2)),
    ejecutar_tarificador: ejecutarTarificador.value === true,
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar valores reales"
    :subtitle="subtitulo"
    size="md"
    :busy="props.guardando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="guardar">
      <div class="col-md-6">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-valores-reales-tabla-real">
            Valor real *
          </label>
          <input
            id="dv-valores-reales-tabla-real"
            v-model="valorReal"
            class="form-control"
            type="number"
            min="0.01"
            step="0.01"
            inputmode="decimal"
            placeholder="0.00"
            :disabled="props.guardando"
          />
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-valores-reales-tabla-kms">
            Valor kms *
          </label>
          <input
            id="dv-valores-reales-tabla-kms"
            v-model="valorKms"
            class="form-control"
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            placeholder="0.00"
            :disabled="props.guardando"
          />
        </div>
      </div>

      <div class="col-12">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-valores-reales-tabla-total">
            Total (VR. REAL)
          </label>
          <div
            id="dv-valores-reales-tabla-total"
            class="form-control dv-valores-reales-total f-w-600"
            aria-readonly="true"
          >
            {{ formatoImporte(total) }}
          </div>
        </div>
      </div>

      <div class="col-12">
        <div class="form-check form-switch">
          <input
            id="dv-valores-reales-tabla-tarificador"
            v-model="ejecutarTarificador"
            class="form-check-input"
            type="checkbox"
            :disabled="props.guardando"
          />
          <label
            class="form-check-label"
            for="dv-valores-reales-tabla-tarificador"
          >
            ¿Ejecutar tarificador forzado en este servicio?
          </label>
        </div>
        <small class="form-text text-muted">
          Si se activa, después de guardar se ejecutará el tarificador con
          forzar=true sobre este servicio.
        </small>
      </div>

      <div class="col-12">
        <small class="form-text text-muted">
          Valor real &gt; 0 y máximo 2 decimales. Valor kms &ge; 0 y máximo 2
          decimales.
        </small>
      </div>

      <div v-if="error" class="col-12">
        <div class="alert alert-danger mb-0" role="alert">{{ error }}</div>
      </div>

      <div class="col-12 d-flex justify-content-end gap-2">
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="props.guardando"
          @click="cerrar"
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
          Cambiar
        </button>
      </div>
    </form>
  </ModalShell>
</template>
