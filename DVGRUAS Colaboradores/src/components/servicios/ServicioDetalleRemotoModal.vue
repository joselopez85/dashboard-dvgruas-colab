<script setup>
import { computed, onMounted, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { formatearFechaApi, formatoImporte } from '@/config/servicios';
import { serviciosService } from '@/services/api';

const props = defineProps({
  servicio: { type: Object, required: true },
});

const emit = defineEmits(['close']);

const cargando = ref(true);
const error = ref('');
const datos = ref(null);
const mostrarJson = ref(false);

const expediente = computed(() =>
  String(props.servicio?.expediente ?? '').trim(),
);
const plataforma = computed(() =>
  String(props.servicio?.plataforma ?? '')
    .toUpperCase()
    .trim(),
);

function leer(...claves) {
  for (const clave of claves) {
    const valor = datos.value?.[clave];

    if (valor !== undefined && valor !== null && valor !== '') {
      return valor;
    }
  }

  return '-';
}

function texto(valor) {
  if (valor === undefined || valor === null || valor === '') return '-';
  if (typeof valor === 'object') return JSON.stringify(valor, null, 2);

  return String(valor);
}

function fecha(valor) {
  if (valor === undefined || valor === null || valor === '') return '-';
  return formatearFechaApi(valor);
}

function importe(valor) {
  if (valor === undefined || valor === null || valor === '') return '-';
  return formatoImporte(valor);
}

const otros = computed(
  () =>
    datos.value?.otrosParametros ??
    datos.value?.otros_parametros ??
    {},
);

const notasServicio = computed(
  () => datos.value?.notasServicio ?? datos.value?.notas_servicio ?? null,
);

const calculo = computed(() => datos.value?.calculo ?? null);

const grupos = computed(() => [
  {
    titulo: 'Identificación',
    campos: [
      { label: 'Expediente', value: texto(leer('expediente')) },
      { label: 'Id. interno', value: texto(leer('id_interno')) },
      { label: 'Plataforma', value: texto(leer('plataforma')) },
      {
        label: 'Fecha expediente',
        value: fecha(leer('fechaExpediente', 'fecha_expediente')),
      },
      {
        label: 'Fecha finalizado',
        value: fecha(leer('fechaFinalizado', 'fecha_finalizado')),
      },
      {
        label: 'Mes expediente',
        value: texto(leer('mesExpediente', 'mes_expediente')),
      },
      { label: 'Cliente', value: texto(leer('cliente')) },
      {
        label: 'Nombre cliente',
        value: texto(leer('nombreCliente', 'nombre_cliente')),
      },
      { label: 'Usuario', value: texto(leer('usuarioId', 'usuario_id')) },
      {
        label: 'Resultado',
        value: texto(leer('tipo_servicio', 'tipoServicio')),
      },
      {
        label: 'Estado',
        value: texto(leer('estadoServicio', 'estado_servicio')),
      },
    ],
  },
  {
    titulo: 'Recogida y entrega',
    campos: [
      { label: 'Base salida', value: texto(leer('baseSalida', 'base_salida')) },
      {
        label: 'Referencia recogida',
        value: texto(leer('refRecogida', 'ref_recogida')),
      },
      {
        label: 'Localidad recogida',
        value: texto(leer('recogidaLocalidad', 'recogida_localidad')),
      },
      {
        label: 'Provincia recogida',
        value: texto(leer('recogidaProvincia', 'recogida_provincia')),
      },
      {
        label: 'Referencia entrega',
        value: texto(leer('refEntrega', 'ref_entrega')),
      },
      {
        label: 'Localidad destino',
        value: texto(leer('destinoLocalidad', 'destino_localidad')),
      },
      {
        label: 'Provincia destino',
        value: texto(leer('destinoProvincia', 'destino_provincia')),
      },
    ],
  },
  {
    titulo: 'Vehículo',
    campos: [
      { label: 'Vehículo', value: texto(leer('vehiculo')) },
      { label: 'Matrícula', value: texto(leer('matricula')) },
      { label: 'Tipo vehículo', value: texto(leer('tipo_vhc')) },
      { label: 'Recorrido', value: texto(leer('recorrido')) },
    ],
  },
  {
    titulo: 'Cálculo de la plataforma',
    campos: [
      {
        label: 'Valor real',
        value: importe(calculo.value?.valor_real),
      },
      { label: 'Kms', value: texto(calculo.value?.kms) },
      {
        label: 'Estado',
        value: texto(calculo.value?.estado_servicio),
      },
    ],
  },
  {
    titulo: 'Importes',
    campos: [
      {
        label: 'Valor servicio',
        value: texto(leer('valorServicio', 'valor_servicio')),
      },
      { label: 'Valor fijo', value: texto(leer('valor_fijo')) },
      { label: 'Valor kms', value: texto(leer('valor_kms')) },
      { label: 'Cantidad', value: texto(leer('cantidad')) },
      { label: 'DNF', value: texto(leer('dnf')) },
    ],
  },
]);

const notas = computed(() => [
  {
    label: 'Observaciones',
    value: texto(otros.value?.observaciones),
  },
  {
    label: 'Nota pública',
    value: texto(otros.value?.notaPublica ?? otros.value?.nota_publica),
  },
  {
    label: 'Nota interna',
    value: texto(otros.value?.notaInterna ?? otros.value?.nota_interna),
  },
]);

const jsonCompleto = computed(() =>
  datos.value ? JSON.stringify(datos.value, null, 2) : '',
);

async function cargar() {
  cargando.value = true;
  error.value = '';
  datos.value = null;

  if (!expediente.value || !plataforma.value) {
    cargando.value = false;
    error.value = 'El servicio no tiene expediente o plataforma.';
    return;
  }

  try {
    datos.value = await serviciosService.origen(
      expediente.value,
      plataforma.value,
    );
  } catch (err) {
    error.value =
      err?.status === 404
        ? 'No se encontró el servicio en la plataforma de origen.'
        : err?.body?.message ||
          err?.message ||
          'No se pudo consultar la plataforma de origen.';
  } finally {
    cargando.value = false;
  }
}

onMounted(cargar);
</script>

<template>
  <ModalShell
    title="Origen remoto"
    :subtitle="`${plataforma || '-'} · ${expediente || '-'}`"
    size="xl"
    @close="emit('close')"
  >
    <div v-if="cargando" class="text-center py-5">
      <span
        class="spinner-border text-primary"
        role="status"
        aria-label="Consultando la plataforma de origen"
      ></span>
      <p class="text-muted mt-3 mb-0">
        Consultando la plataforma de origen...
      </p>
    </div>

    <div v-else-if="error" class="alert alert-warning" role="alert">
      <div class="d-flex flex-wrap align-items-center gap-3">
        <span class="flex-grow-1">{{ error }}</span>
        <button
          class="btn btn-sm btn-outline-primary"
          type="button"
          @click="cargar"
        >
          <i class="fa-solid fa-rotate-right me-1" aria-hidden="true"></i>
          Reintentar
        </button>
      </div>
    </div>

    <template v-else>
      <section
        v-for="grupo in grupos"
        :key="grupo.titulo"
        class="dv-detalle__section"
      >
        <h6 class="dv-detalle__title">{{ grupo.titulo }}</h6>
        <dl class="dv-detalle__grid">
          <template v-for="campo in grupo.campos" :key="campo.label">
            <dt>{{ campo.label }}</dt>
            <dd>{{ campo.value }}</dd>
          </template>
        </dl>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Notas</h6>
        <div class="dv-detalle__notas">
          <div v-for="nota in notas" :key="nota.label">
            <span class="dv-detalle__nota-label">{{ nota.label }}</span>
            <p>{{ nota.value }}</p>
          </div>
        </div>
      </section>

      <section v-if="notasServicio" class="dv-detalle__section">
        <h6 class="dv-detalle__title">Notas del servicio</h6>
        <pre class="dv-detalle__json">{{ texto(notasServicio) }}</pre>
      </section>

      <section class="dv-detalle__section">
        <button
          class="btn btn-sm btn-outline-secondary"
          type="button"
          @click="mostrarJson = !mostrarJson"
        >
          <i
            class="fa-solid me-2"
            :class="mostrarJson ? 'fa-chevron-up' : 'fa-chevron-down'"
            aria-hidden="true"
          ></i>
          {{ mostrarJson ? 'Ocultar datos completos' : 'Ver datos completos' }}
        </button>
        <pre v-if="mostrarJson" class="dv-detalle__json mt-3">{{
          jsonCompleto
        }}</pre>
      </section>
    </template>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        @click="emit('close')"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>
</template>
