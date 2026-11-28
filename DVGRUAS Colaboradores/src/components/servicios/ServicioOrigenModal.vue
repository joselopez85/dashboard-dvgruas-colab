<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { toastError, toastInfo } from '@/composables/useSwal';
import { config } from '../../../config';
import { formatearFechaApi } from '@/config/servicios';
import { serviciosService } from '@/services/api';

const emit = defineEmits(['close', 'completar']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const expediente = ref('');
const plataforma = ref('');
const resultado = ref(null);
const buscando = ref(false);
let temporizador = null;
let peticion = 0;

const plataformas = computed(() => config.plataformas ?? []);

const resumen = computed(() => {
  const origen = resultado.value;
  if (!origen) return null;

  return [
    { label: 'Expediente', value: origen.expediente || '—' },
    { label: 'Id. interno', value: origen.id_interno || '—' },
    { label: 'Plataforma', value: origen.plataforma || '—' },
    { label: 'Cliente', value: origen.nombreCliente || origen.cliente || '—' },
    {
      label: 'Fecha ejecución',
      value: formatearFechaApi(origen.fechaExpediente),
    },
    {
      label: 'Fecha finalizado',
      value: formatearFechaApi(origen.fechaFinalizado),
    },
    {
      label: 'Recogida',
      value: [origen.recogidaLocalidad, origen.recogidaProvincia]
        .filter(Boolean)
        .join(' · ') || '—',
    },
    {
      label: 'Destino',
      value: [origen.destinoLocalidad, origen.destinoProvincia]
        .filter(Boolean)
        .join(' · ') || '—',
    },
    { label: 'Vehículo', value: origen.vehiculo || '—' },
    { label: 'Matrícula', value: origen.matricula || '—' },
    { label: 'Resultado', value: origen.tipo_servicio || '—' },
  ];
});

function limpiarResultado() {
  resultado.value = null;
}

async function buscar() {
  const texto = expediente.value.trim();

  if (!texto || !plataforma.value) {
    limpiarResultado();
    buscando.value = false;
    return;
  }

  const numero = ++peticion;
  buscando.value = true;
  limpiarResultado();

  try {
    const datos = await serviciosService.origen(texto, plataforma.value);

    if (numero !== peticion) return;

    if (datos && typeof datos === 'object' && Object.keys(datos).length > 0) {
      resultado.value = datos;
    } else {
      toastInfo('Sin resultados', 'No se encontró el servicio en el origen.');
    }
  } catch (error) {
    if (numero !== peticion) return;

    toastError(
      'No se encontró el servicio',
      error?.message || 'Revisa el expediente y la plataforma.',
    );
  } finally {
    if (numero === peticion) buscando.value = false;
  }
}

function programarBusqueda() {
  limpiarResultado();
  peticion += 1;

  if (temporizador) clearTimeout(temporizador);

  if (!expediente.value.trim() || !plataforma.value) {
    buscando.value = false;
    return;
  }

  temporizador = setTimeout(buscar, 500);
}

function completar() {
  if (!resultado.value) return;
  emit('completar', resultado.value);
  cerrarModal();
}

function cerrar() {
  cerrarModal();
}

watch([expediente, plataforma], programarBusqueda);

onBeforeUnmount(() => {
  if (temporizador) clearTimeout(temporizador);
});
</script>

<template>
  <ModalShell
    ref="shell"
    title="Copiar de origen"
    subtitle="Busca el servicio en la plataforma y completa los datos."
    size="lg"
    @close="emit('close')"
  >
    <div class="row g-3">
      <div class="col-md-7">
        <div class="form-group">
          <label class="col-form-label" for="dv-origen-expediente">
            Expediente
          </label>
          <input
            id="dv-origen-expediente"
            v-model="expediente"
            class="form-control"
            type="text"
            maxlength="50"
            autocomplete="off"
            placeholder="Ej. OT4657206 o record/servicio"
          />
        </div>
      </div>

      <div class="col-md-5">
        <div class="form-group">
          <label class="col-form-label" for="dv-origen-plataforma">
            Plataforma
          </label>
          <select
            id="dv-origen-plataforma"
            v-model="plataforma"
            class="form-select"
          >
            <option value="">Selecciona una plataforma</option>
            <option
              v-for="item in plataformas"
              :key="item.codigo"
              :value="item.codigo"
            >
              {{ item.nombre }}
            </option>
          </select>
        </div>
      </div>

      <div class="col-12">
        <div v-if="buscando" class="d-flex align-items-center gap-2 text-muted">
          <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          Buscando en el origen...
        </div>

        <div v-else-if="resultado" class="dv-origen__resumen">
          <h6 class="dv-origen__title">
            <i class="fa-solid fa-circle-check me-2" aria-hidden="true"></i>
            Servicio encontrado
          </h6>
          <dl class="dv-origen__grid">
            <template v-for="campo in resumen" :key="campo.label">
              <dt>{{ campo.label }}</dt>
              <dd>{{ campo.value }}</dd>
            </template>
          </dl>
        </div>
      </div>
    </div>

    <template #footer>
      <button class="btn btn-outline-secondary" type="button" @click="cerrar">
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cerrar
      </button>
      <button
        class="btn btn-primary d-inline-flex align-items-center gap-2"
        type="button"
        :disabled="!resultado || buscando"
        @click="completar"
      >
        <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
        Completar información
      </button>
    </template>
  </ModalShell>
</template>
