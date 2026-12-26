<script setup>
import { computed, onMounted, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { toastError, toastSuccess } from '@/composables/useSwal';
import {
  claseEstadoJob,
  etiquetaEstadoJob,
  formatearFechaHoraJob,
} from '@/config/workers';
import { jobsService } from '@/services/api';
import { descargarBlob } from '@/services/serviciosExport';

const props = defineProps({
  job: { type: Object, required: true },
});

const emit = defineEmits(['close']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const cargando = ref(false);
const error = ref('');
const detalle = ref(null);
let peticion = 0;

const jobActual = computed(() => ({
  ...(props.job ?? {}),
  ...(detalle.value ?? {}),
}));

const salida = computed(() => String(jobActual.value?.salida ?? ''));

const parametrosTexto = computed(() => {
  const parametros = jobActual.value?.parametros;

  if (!parametros || typeof parametros !== 'object') return '{}';

  return JSON.stringify(parametros, null, 2);
});

const subtitulo = computed(() => {
  const tipo = jobActual.value?.tipo || 'job';
  const estado = etiquetaEstadoJob(jobActual.value?.estado);

  return `${tipo} · ${estado}`;
});

const titulo = computed(() => `Salida del job #${jobActual.value?.id ?? ''}`);

function texto(valor) {
  const textoValor = String(valor ?? '').trim();
  return textoValor || '─';
}

async function cargar() {
  const numero = ++peticion;
  const id = props.job?.id;

  if (!id) return;

  cargando.value = true;
  error.value = '';

  try {
    const respuesta = await jobsService.get(id);

    if (numero !== peticion) return;
    detalle.value = respuesta ?? null;
  } catch (err) {
    if (numero !== peticion) return;

    error.value =
      err?.body?.message ||
      err?.message ||
      'No se pudo cargar la salida del job.';
  } finally {
    if (numero === peticion) cargando.value = false;
  }
}

async function copiarSalida() {
  if (!salida.value) return;

  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(salida.value);
    } else {
      const area = document.createElement('textarea');
      area.value = salida.value;
      area.setAttribute('readonly', 'true');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const copiado = document.execCommand('copy');
      area.remove();

      if (!copiado) throw new Error('No se pudo copiar.');
    }

    toastSuccess('Salida copiada', 'El registro se ha copiado al portapapeles.');
  } catch (err) {
    toastError(
      'No se pudo copiar',
      err?.message || 'Selecciona el texto manualmente.',
    );
  }
}

function descargarSalida() {
  if (!salida.value) return;

  const id = jobActual.value?.id ?? 'job';
  const tipo = String(jobActual.value?.tipo ?? 'job').replace(
    /[^A-Za-z0-9_-]+/g,
    '_',
  );
  const nombre = `job-${id}-${tipo}.log`;

  descargarBlob(
    new Blob([salida.value], { type: 'text/plain;charset=utf-8' }),
    nombre,
  );
}

onMounted(cargar);
</script>

<template>
  <ModalShell
    ref="shell"
    :title="titulo"
    :subtitle="subtitulo"
    size="xl"
    :busy="cargando"
    @close="emit('close')"
  >
    <template #header-actions>
      <button
        class="btn btn-sm btn-outline-primary"
        type="button"
        :disabled="cargando || !salida"
        @click="copiarSalida"
      >
        <i class="fa-solid fa-copy me-1" aria-hidden="true"></i>
        Copiar salida
      </button>
      <button
        class="btn btn-sm btn-outline-primary"
        type="button"
        :disabled="cargando || !salida"
        @click="descargarSalida"
      >
        <i class="fa-solid fa-download me-1" aria-hidden="true"></i>
        Descargar .log
      </button>
    </template>

    <div v-if="error" class="alert alert-danger d-flex flex-wrap align-items-center gap-3" role="alert">
      <span class="flex-grow-1">{{ error }}</span>
      <button class="btn btn-sm btn-outline-danger" type="button" @click="cargar">
        <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
        Reintentar
      </button>
    </div>

    <div v-if="cargando && !detalle" class="text-center py-5" role="status">
      <span class="spinner-border text-primary" aria-hidden="true"></span>
      <span class="visually-hidden">Cargando salida del job</span>
    </div>

    <template v-else>
      <div class="dv-jobs-meta mb-3">
        <dl class="dv-detalle__grid">
          <dt>ID</dt>
          <dd>#{{ texto(jobActual.id) }}</dd>
          <dt>Tipo</dt>
          <dd>{{ texto(jobActual.tipo) }}</dd>
          <dt>Estado</dt>
          <dd>
            <span class="dv-status" :class="claseEstadoJob(jobActual.estado)">
              {{ etiquetaEstadoJob(jobActual.estado) }}
            </span>
          </dd>
          <dt>Usuario</dt>
          <dd>{{ texto(jobActual.id_usuario || jobActual.id_us_interno) }}</dd>
          <dt>Inicio</dt>
          <dd>{{ formatearFechaHoraJob(jobActual.inicio) }}</dd>
          <dt>Fin</dt>
          <dd>{{ formatearFechaHoraJob(jobActual.fin) }}</dd>
          <dt>Código salida</dt>
          <dd>{{ texto(jobActual.codigo_salida) }}</dd>
          <dt>Longitud salida</dt>
          <dd>{{ Number(jobActual.longitud_salida ?? salida.length) || 0 }} caracteres</dd>
        </dl>
      </div>

      <div v-if="jobActual.error" class="alert alert-danger" role="alert">
        <strong class="d-block mb-1">Error</strong>
        <span class="text-break">{{ jobActual.error }}</span>
      </div>

      <div class="mb-3">
        <h6 class="dv-facturacion-lista-titulo">Parámetros</h6>
        <pre class="dv-detalle__json">{{ parametrosTexto }}</pre>
      </div>

      <h6 class="dv-facturacion-lista-titulo">Salida</h6>
      <pre
        v-if="salida"
        class="dv-worker-logger__output dv-job-salida__output"
        tabindex="0"
        aria-label="Salida del job"
      >{{ salida }}</pre>
      <p v-else class="text-muted mb-0">Sin salida registrada.</p>
    </template>

    <template #footer>
      <button class="btn btn-primary" type="button" @click="cerrarModal">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>
</template>
