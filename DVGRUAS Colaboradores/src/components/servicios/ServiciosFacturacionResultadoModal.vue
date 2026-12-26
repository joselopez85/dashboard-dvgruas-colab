<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';

const props = defineProps({
  resultado: { type: Object, required: true },
  modo: { type: String, default: 'rango' },
  metodoPago: { type: String, default: '' },
  seleccionados: { type: Number, default: 0 },
  desdeTexto: { type: String, default: '' },
  hastaTexto: { type: String, default: '' },
  usuarioLabel: { type: String, default: '' },
});

const emit = defineEmits(['close']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const esSeleccion = computed(() => props.modo === 'seleccion');
const total = computed(() => Number(props.resultado?.total) || 0);

const afectados = computed(() => {
  const lista = props.resultado?.afectados;

  return Array.isArray(lista) ? lista : [];
});

const noAfectados = computed(() => {
  const lista = props.resultado?.no_afectados;

  return Array.isArray(lista) ? lista : [];
});

const totalSeleccionados = computed(() => {
  const suma = afectados.value.length + noAfectados.value.length;

  if (suma > 0) return suma;

  return Number(props.seleccionados) || 0;
});

const subtitulo = computed(() => {
  if (total.value === 0) return 'Ningún servicio pasado a FACTU.';
  if (total.value === 1) return '1 servicio pasado a FACTU.';

  return `${total.value} servicios pasados a FACTU.`;
});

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
    :subtitle="subtitulo"
    size="md"
    @close="emit('close')"
  >
    <dl class="dv-facturacion-resumen mb-0">
      <template v-if="esSeleccion">
        <dt>Servicios seleccionados</dt>
        <dd>{{ totalSeleccionados }}</dd>
        <dt>Servicios afectados</dt>
        <dd>{{ total }}</dd>
        <dt>Servicios no afectados</dt>
        <dd>{{ noAfectados.length }}</dd>
      </template>
      <template v-else>
        <dt>Servicios afectados</dt>
        <dd>{{ total }}</dd>
        <dt>Usuario afectado</dt>
        <dd>{{ props.usuarioLabel || 'Todos los usuarios' }}</dd>
        <dt>Rango de fechas</dt>
        <dd>Del {{ props.desdeTexto }} al {{ props.hastaTexto }}</dd>
      </template>
      <dt>Método de pago</dt>
      <dd>{{ props.metodoPago || '—' }}</dd>
    </dl>

    <template v-if="esSeleccion">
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
              {{ item.motivo || 'No afectado' }}
            </span>
          </li>
        </ul>
        <p v-else class="text-muted mb-0">
          Todos los servicios seleccionados se han facturado/pagado.
        </p>
      </div>
    </template>

    <div
      v-if="!esSeleccion && alertas.length"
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
