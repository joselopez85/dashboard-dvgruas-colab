<script setup>
import { computed, ref, watch } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { etiquetaPeriodo } from '@/composables/useDashboardServiciosKpi';

const props = defineProps({
  periodo: { type: String, required: true },
});

const emit = defineEmits(['close', 'apply']);

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
].map((nombre, indice) => ({
  value: indice + 1,
  label: nombre,
}));

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const hoy = new Date();
const anioActual = hoy.getFullYear();
const mesActual = hoy.getMonth() + 1;

const partes = String(props.periodo ?? '').split('-');
const anio = ref(Number(partes[0]) || anioActual);
const mes = ref(Number(partes[1]) || mesActual);

const anios = computed(() => {
  const lista = [];

  for (let valor = anioActual - 5; valor <= anioActual; valor += 1) {
    lista.push(valor);
  }

  if (!lista.includes(anio.value)) {
    lista.push(anio.value);
    lista.sort((a, b) => a - b);
  }

  return lista;
});

function mesDeshabilitado(valor) {
  return anio.value === anioActual && valor > mesActual;
}

watch(anio, () => {
  if (mesDeshabilitado(mes.value)) mes.value = mesActual;
});

function aplicar() {
  const mesTexto = String(mes.value).padStart(2, '0');
  emit('apply', `${anio.value}-${mesTexto}`);
  cerrarModal();
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Seleccionar periodo"
    subtitle="Mes y año del cálculo de servicios."
    size="sm"
    @close="emit('close')"
  >
    <div class="row g-3">
      <div class="col-7">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-kpi-mes">Mes</label>
          <select
            id="dv-kpi-mes"
            v-model.number="mes"
            class="form-select"
          >
            <option
              v-for="opcion in MESES"
              :key="opcion.value"
              :value="opcion.value"
              :disabled="mesDeshabilitado(opcion.value)"
            >
              {{ opcion.label }}
            </option>
          </select>
        </div>
      </div>

      <div class="col-5">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-kpi-anio">Año</label>
          <select
            id="dv-kpi-anio"
            v-model.number="anio"
            class="form-select"
          >
            <option
              v-for="valor in anios"
              :key="valor"
              :value="valor"
            >
              {{ valor }}
            </option>
          </select>
        </div>
      </div>

      <div class="col-12">
        <small class="text-muted">
          Periodo seleccionado: {{ etiquetaPeriodo(`${anio}-${String(mes).padStart(2, '0')}`) }}
        </small>
      </div>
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
