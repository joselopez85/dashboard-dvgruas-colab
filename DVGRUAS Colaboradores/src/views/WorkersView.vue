<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageTitle from '@/components/ui/PageTitle.vue';
import WorkerCard from '@/components/workers/WorkerCard.vue';
import WorkerModal from '@/components/workers/WorkerModal.vue';
import WorkerRegistrosModal from '@/components/workers/WorkerRegistrosModal.vue';
import { WORKERS } from '@/config/workers';
import { catalogosService } from '@/services/api';
import { useAuth } from '@/stores/auth';
import {
  cancelWorkerJob,
  disconnectAllWorkerJobs,
  isWorkerRunning,
  resetWorkerJob,
} from '@/stores/workers';

const router = useRouter();
const { user, hasMenuAccess } = useAuth();

const activeWorker = ref(null);
const registrosAbierto = ref(false);
const puedeEliminarRegistros = computed(
  () => String(user.value?.role ?? '').toUpperCase() === 'ADMIN',
);
const clients = ref([]);
const clientsLoading = ref(false);
const clientsError = ref('');

async function loadClients() {
  clientsLoading.value = true;
  clientsError.value = '';

  try {
    const response = await catalogosService.clientes();
    clients.value = Array.isArray(response) ? response : [];
  } catch (error) {
    clientsError.value =
      error?.message || 'No se pudo cargar el catálogo de clientes.';
  } finally {
    clientsLoading.value = false;
  }
}

function openWorker(worker) {
  resetWorkerJob(worker.id);
  activeWorker.value = worker;
}

function closeModal() {
  activeWorker.value = null;
}

onMounted(() => {
  if (!hasMenuAccess('workers')) {
    router.replace({ name: 'dashboard' });
    return;
  }

  loadClients();
});

onBeforeUnmount(() => {
  // Salir de la pantalla equivale a cerrar el modal: si hay un worker vivo,
  // se solicita su cancelación antes de dejar de escuchar.
  WORKERS.forEach((worker) => {
    if (isWorkerRunning(worker.id)) {
      cancelWorkerJob(worker.id).catch(() => { });
    }
  });

  disconnectAllWorkerJobs();
});
</script>

<template>
  <PageTitle title="Workers" subtitle="Lanza los procesos de extracción, resolución, cálculo y tarificación con sus filtros."
    :breadcrumb="['Operativa', 'Workers']" />

  <div class="container-fluid">
    <div class="dv-workers-toolbar mb-3">
      <p class="mb-0 text-muted small">
        Historial de ejecuciones guardadas en <code>dashboard_jobs</code>.
      </p>
      <button
        class="btn btn-outline-primary"
        type="button"
        @click="registrosAbierto = true"
      >
        <i class="fa-solid fa-clock-rotate-left me-2" aria-hidden="true"></i>
        Registros de jobs
      </button>
    </div>

    <div class="row g-4">
      <div v-for="worker in WORKERS" :key="worker.id" class="col-xl-4 col-md-6">
        <WorkerCard :worker="worker" :running="isWorkerRunning(worker.id)" @open="openWorker(worker)" />
      </div>
    </div>

    <div class="dv-worker-note mt-4 d-flex align-items-start gap-2">
      <i class="iconly-Info-circle icli mt-1" aria-hidden="true"></i>
      <p class="mb-0">
        Cada ejecución comparte los locks del scheduler: si otro proceso está
        usando el mismo recurso, la API rechaza la ejecución y no se crea ningún job. Verás el aviso en el
        modal y en la consola de registros.
      </p>
    </div>
  </div>

  <WorkerModal v-if="activeWorker" :key="activeWorker.id" :worker="activeWorker" :clients="clients"
    :clients-loading="clientsLoading" :clients-error="clientsError" @close="closeModal" />

  <WorkerRegistrosModal
    v-if="registrosAbierto"
    :puede-eliminar="puedeEliminarRegistros"
    @close="registrosAbierto = false"
  />
</template>
