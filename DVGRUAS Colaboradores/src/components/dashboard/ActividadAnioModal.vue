<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { usePanelConfig } from '@/stores/panelConfig';

const props = defineProps({
  anio: { type: Number, required: true },
});

const emit = defineEmits(['close', 'apply']);

const { panel: panelConfig } = usePanelConfig();
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const anioActual = new Date().getFullYear();
const aniosAtras = computed(() =>
  Math.max(
    0,
    Number(panelConfig.value.actividad?.aniosAtras ?? 5),
  ),
);
const seleccionado = ref(props.anio || anioActual);

const anios = computed(() => {
  const lista = [];

  for (
    let valor = anioActual - aniosAtras.value;
    valor <= anioActual;
    valor += 1
  ) {
    lista.push(valor);
  }

  if (!lista.includes(seleccionado.value)) {
    lista.push(seleccionado.value);
    lista.sort((a, b) => a - b);
  }

  return lista;
});

function aplicar() {
  emit('apply', seleccionado.value);
  cerrarModal();
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Seleccionar año"
    subtitle="Año de la actividad mensual."
    size="sm"
    @close="emit('close')"
  >
    <div class="form-group mb-0">
      <label class="col-form-label" for="dv-actividad-anio">Año</label>
      <select
        id="dv-actividad-anio"
        v-model.number="seleccionado"
        class="form-select"
      >
        <option v-for="valor in anios" :key="valor" :value="valor">
          {{ valor }}
        </option>
      </select>
    </div>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        @click="cerrarModal"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cancelar
      </button>
      <button class="btn btn-primary" type="button" @click="aplicar">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Aplicar
      </button>
    </template>
  </ModalShell>
</template>
