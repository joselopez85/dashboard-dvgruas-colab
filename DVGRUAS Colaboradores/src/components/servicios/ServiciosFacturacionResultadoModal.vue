<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';

const props = defineProps({
  resultado: { type: Object, required: true },
  desdeTexto: { type: String, default: '' },
  hastaTexto: { type: String, default: '' },
  usuarioLabel: { type: String, default: '' },
});

const emit = defineEmits(['close']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const total = computed(() => Number(props.resultado?.total) || 0);

const alertas = computed(() => {
  const lista = props.resultado?.alertas;

  if (!Array.isArray(lista)) return [];

  return lista
    .map((alerta) => {
      if (typeof alerta === 'string') {
        return { texto: alerta };
      }

      const cantidad = Number(alerta?.cantidad) || 0;
      const motivo = String(alerta?.motivo ?? '').trim();
      const detalle = String(alerta?.detalle ?? '').trim();
      const partes = [];

      if (cantidad > 0) partes.push(`${cantidad}`);
      if (motivo) partes.push(motivo);
      if (detalle) partes.push(`(${detalle})`);

      return {
        texto: partes.join(' ') || 'Aviso',
      };
    })
    .filter((alerta) => alerta.texto);
});
</script>

<template>
  <ModalShell
    ref="shell"
    title="Facturación completada"
    :subtitle="
      total === 1
        ? '1 servicio pasado a FACTU.'
        : `${total} servicios pasados a FACTU.`
    "
    size="md"
    @close="emit('close')"
  >
    <dl class="dv-facturacion-resumen mb-0">
      <dt>Servicios afectados</dt>
      <dd>{{ total }}</dd>
      <dt>Usuario afectado</dt>
      <dd>{{ props.usuarioLabel || 'Todos los usuarios' }}</dd>
      <dt>Rango de fechas</dt>
      <dd>Del {{ props.desdeTexto }} al {{ props.hastaTexto }}</dd>
    </dl>

    <div
      v-if="alertas.length"
      class="alert alert-warning mt-3 mb-0"
      role="alert"
    >
      <strong class="d-block mb-1">Alertas</strong>
      <ul class="mb-0 ps-3">
        <li v-for="(alerta, indice) in alertas" :key="indice">
          {{ alerta.texto }}
        </li>
      </ul>
    </div>

    <div class="d-flex justify-content-end mt-4">
      <button class="btn btn-primary" type="button" @click="cerrarModal">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </div>
  </ModalShell>
</template>
