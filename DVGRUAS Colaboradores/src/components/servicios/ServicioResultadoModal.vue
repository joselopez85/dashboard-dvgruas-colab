<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { config } from '../../../config';

const props = defineProps({
  resultadoActual: { type: String, default: '' },
  resultados: { type: Array, default: () => [] },
  guardando: { type: Boolean, default: false },
  puedeResolver: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'guardar']);

const resultado = ref(props.resultadoActual || '');
const resolver = ref(false);
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const excluirResultados = computed(
  () => config.servicios?.nuevos?.excluirResultados ?? [],
);

const resultadosOpciones = computed(() => {
  const base = props.resultados ?? [];
  let lista = base
    .filter((item) => !excluirResultados.value.includes(item.cod_resultado))
    .map((item) => ({
      value: item.cod_resultado,
      label: `${item.cod_resultado} - ${item.detalle}`,
    }));

  // Salvaguarda: si la configuración excluye todos los códigos, se muestran
  // todos para no dejar el select vacío.
  if (lista.length === 0 && base.length > 0) {
    lista = base.map((item) => ({
      value: item.cod_resultado,
      label: `${item.cod_resultado} - ${item.detalle}`,
    }));
  }

  // El resultado actual debe seguir visible aunque esté excluido.
  if (
    props.resultadoActual &&
    !lista.some((opcion) => opcion.value === props.resultadoActual)
  ) {
    const actual = base.find(
      (item) => item.cod_resultado === props.resultadoActual,
    );

    lista.push({
      value: props.resultadoActual,
      label: actual
        ? `${actual.cod_resultado} - ${actual.detalle}`
        : props.resultadoActual,
    });
  }

  return lista;
});

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

function guardar() {
  error.value = '';

  if (!resultado.value) {
    error.value = 'Selecciona un resultado.';
    return;
  }

  if (resultado.value === props.resultadoActual) {
    error.value = 'Selecciona un resultado distinto al actual.';
    return;
  }

  emit('guardar', {
    tipo_servicio: resultado.value,
    resolver: props.puedeResolver && resolver.value === true,
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar resultado"
    subtitle="Selecciona el nuevo resultado del servicio."
    size="md"
    :busy="props.guardando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="guardar">
      <div class="col-12">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-resultado-select">
            Resultado *
          </label>
          <select
            id="dv-resultado-select"
            v-model="resultado"
            class="form-select"
            :disabled="props.guardando"
            required
          >
            <option value="" disabled>Selecciona un resultado</option>
            <option
              v-for="opcion in resultadosOpciones"
              :key="opcion.value"
              :value="opcion.value"
            >
              {{ opcion.label }}
            </option>
          </select>
        </div>
      </div>

      <div v-if="props.puedeResolver" class="col-12">
        <div class="form-check form-switch">
          <input
            id="dv-resultado-resolver"
            v-model="resolver"
            class="form-check-input"
            type="checkbox"
            :disabled="props.guardando"
          />
          <label class="form-check-label" for="dv-resultado-resolver">
            ¿Ejecutar job Resolver al cambiar el resultado?
          </label>
        </div>
        <small class="form-text text-muted">
          Si se marca, se ejecutará el job Resolver (tipo de vehículo y puntos
          de recorrido) sobre este servicio tras guardar el nuevo resultado.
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
          Guardar
        </button>
      </div>
    </form>
  </ModalShell>
</template>
