<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';

const props = defineProps({
  resultado: { type: Object, required: true },
  etiquetasEstados: { type: Object, default: () => ({}) },
});

const emit = defineEmits(['close']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const afectados = computed(() => {
  const lista = props.resultado?.afectados;

  return Array.isArray(lista) ? lista : [];
});

const noAfectados = computed(() => {
  const lista = props.resultado?.no_afectados;

  return Array.isArray(lista) ? lista : [];
});

const total = computed(() => {
  const valor = Number(props.resultado?.total);

  if (Number.isFinite(valor) && valor > 0) return valor;

  return afectados.value.length + noAfectados.value.length;
});
const aceptados = computed(() => {
  const valor = Number(props.resultado?.aceptados);

  if (Number.isFinite(valor)) return valor;

  return afectados.value.length;
});
const omitidos = computed(() => {
  const valor = Number(props.resultado?.omitidos);

  if (Number.isFinite(valor)) return valor;

  return noAfectados.value.length;
});

const subtitulo = computed(() => {
  if (aceptados.value === 0) return 'Ningún servicio aceptado.';
  if (aceptados.value === 1) return '1 servicio aceptado.';

  return `${aceptados.value} servicios aceptados.`;
});

const MOTIVOS_FIJOS = {
  ya_aceptado: 'Ya aceptado',
  importe_sin_validar: 'Importe sin validar',
  no_encontrado: 'No encontrado',
};

function textoMotivo(motivo) {
  const texto = String(motivo ?? '').trim();

  if (!texto) return 'No afectado';

  const fijo = MOTIVOS_FIJOS[texto.toLowerCase()];

  if (fijo) return fijo;

  const estado = texto.toUpperCase();
  const etiqueta = props.etiquetasEstados?.[estado];

  return etiqueta ? `${etiqueta} (${estado})` : texto;
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Aceptación completada"
    :subtitle="subtitulo"
    size="md"
    @close="emit('close')"
  >
    <dl class="dv-facturacion-resumen mb-0">
      <dt>Servicios seleccionados</dt>
      <dd>{{ total }}</dd>
      <dt>Servicios afectados</dt>
      <dd>{{ aceptados }}</dd>
      <dt>Servicios no afectados</dt>
      <dd>{{ omitidos }}</dd>
    </dl>

    <div class="mt-4">
      <h6 class="dv-facturacion-lista-titulo">Servicios afectados</h6>
      <ul v-if="afectados.length" class="dv-facturacion-lista">
        <li
          v-for="(item, indice) in afectados"
          :key="`afectado-${item.id_servicio || item.id || indice}`"
        >
          <span>
            {{ item.expediente || item.id_servicio || '—' }}
            <small
              v-if="
                item.expediente &&
                item.id_servicio &&
                item.id_servicio !== item.expediente
              "
              class="dv-facturacion-lista__id d-block"
            >
              {{ item.id_servicio }}
            </small>
          </span>
        </li>
      </ul>
      <p v-else class="text-muted mb-0">Ningún servicio afectado.</p>
    </div>

    <div class="mt-4">
      <h6 class="dv-facturacion-lista-titulo">Servicios no afectados</h6>
      <ul v-if="noAfectados.length" class="dv-facturacion-lista">
        <li
          v-for="(item, indice) in noAfectados"
          :key="`no-afectado-${item.id_servicio || item.id || indice}`"
        >
          <span>
            {{ item.expediente || item.id_servicio || '—' }}
            <small
              v-if="
                item.expediente &&
                item.id_servicio &&
                item.id_servicio !== item.expediente
              "
              class="dv-facturacion-lista__id d-block"
            >
              {{ item.id_servicio }}
            </small>
          </span>
          <span class="dv-facturacion-lista__motivo">
            {{ textoMotivo(item.motivo) }}
          </span>
        </li>
      </ul>
      <p v-else class="text-muted mb-0">
        Todos los servicios seleccionados se han aceptado.
      </p>
    </div>

    <div class="d-flex justify-content-end mt-4">
      <button class="btn btn-primary" type="button" @click="cerrarModal">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </div>
  </ModalShell>
</template>
