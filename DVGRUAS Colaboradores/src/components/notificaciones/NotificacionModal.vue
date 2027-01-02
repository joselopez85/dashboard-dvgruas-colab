<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { toastError } from '@/composables/useSwal';
import { formatearFechaHoraUsuario } from '@/config/usuarios';
import { sanitizarHtmlNotificacion } from '@/config/notificaciones';
import { notificacionesService } from '@/services/api';

const props = defineProps({
  notificacion: { type: Object, required: true },
});

const emit = defineEmits(['close', 'updated', 'gestionada']);

const modalRef = ref(null);
const actual = ref({ ...props.notificacion });
const marcandoLeida = ref(false);
const procesando = ref(false);

const mensajeSeguro = computed(() =>
  sanitizarHtmlNotificacion(actual.value?.mensaje),
);

const tipoTexto = computed(() =>
  actual.value?.tipo === 'ALERT' ? 'Alerta' : 'Información',
);

const tipoClase = computed(() =>
  actual.value?.tipo === 'ALERT' ? 'dv-status--danger' : 'dv-status--info',
);

const estadoTexto = computed(() => {
  if (actual.value?.gestionada) return 'Gestionada';
  if (actual.value?.leida) return 'Leída';
  return 'Pendiente';
});

const estadoClase = computed(() => {
  if (actual.value?.gestionada) return 'dv-status--success';
  if (actual.value?.leida) return 'dv-status--info';
  return 'dv-status--warning';
});

function destinoTexto() {
  const partes = [];

  if (actual.value?.para) partes.push(`Usuario ${actual.value.para}`);
  if (actual.value?.rol) partes.push(`Rol ${actual.value.rol}`);

  return partes.length ? partes.join(' · ') : 'Todos';
}

function aplicar(resultado) {
  if (resultado?.notificacion) {
    actual.value = { ...resultado.notificacion };
  }

  emit('updated', { ...actual.value });
  return actual.value;
}

async function marcarLeidaAlAbrir() {
  if (actual.value?.leida || actual.value?.id === undefined) return;

  marcandoLeida.value = true;

  try {
    const resultado = await notificacionesService.actualizar(
      actual.value.id,
      { leida: true },
    );
    aplicar(resultado);
  } catch (error) {
    toastError(
      'No se pudo marcar como leída',
      error?.body?.message ||
        error?.message ||
        'La notificación se muestra igualmente.',
    );
  } finally {
    marcandoLeida.value = false;
  }
}

async function gestionar() {
  if (!actual.value || procesando.value || actual.value.gestionada) return;

  procesando.value = true;

  try {
    const resultado = await notificacionesService.actualizar(
      actual.value.id,
      { gestionada: true },
    );
    const notificacion = aplicar(resultado);

    emit('gestionada', notificacion);
    // ModalShell ignora `requestClose` mientras `busy` sea true.
    procesando.value = false;
    await nextTick();
    modalRef.value?.requestClose();
  } catch (error) {
    toastError(
      'No se pudo gestionar la notificación',
      error?.body?.message ||
        error?.message ||
        'Inténtalo de nuevo.',
    );
  } finally {
    procesando.value = false;
  }
}

function cerrar() {
  modalRef.value?.requestClose();
}

onMounted(() => {
  marcarLeidaAlAbrir();
});
</script>

<template>
  <ModalShell
    ref="modalRef"
    :title="actual.titulo || 'Notificación'"
    size="lg"
    :busy="procesando"
    @close="emit('close')"
  >
    <template #subtitle>
      <span class="dv-notificacion-modal-meta">
        <span class="dv-status" :class="tipoClase">{{ tipoTexto }}</span>
        <span>{{ formatearFechaHoraUsuario(actual.fecha_creacion) }}</span>
        <span>Destino: {{ destinoTexto() }}</span>
        <span class="dv-status" :class="estadoClase">
          {{ estadoTexto }}
        </span>
      </span>
    </template>

    <div
      class="dv-notificacion-mensaje-completo"
      v-html="mensajeSeguro"
    ></div>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="procesando"
        @click="cerrar"
      >
        Cerrar
      </button>
      <button
        v-if="!actual.gestionada"
        class="btn btn-success"
        type="button"
        :disabled="procesando || marcandoLeida"
        @click="gestionar"
      >
        <i class="fa-solid fa-check me-1" aria-hidden="true"></i>
        Gestionar
      </button>
      <span v-else class="text-muted small">
        <i class="fa-solid fa-circle-check me-1" aria-hidden="true"></i>
        Notificación gestionada
      </span>
    </template>
  </ModalShell>
</template>
