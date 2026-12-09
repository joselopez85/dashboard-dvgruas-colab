<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import { config } from '../../../config';

const props = defineProps({
  usuarios: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  seleccionado: { type: String, default: '' },
});

const emit = defineEmits(['close', 'select', 'search']);

const busqueda = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const colorInactivo = computed(
  () =>
    config.inactiveUsers?.color ||
    config.inactiveUsers?.textColor ||
    '',
);
const usuariosVisibles = computed(() =>
  (props.usuarios ?? []).filter(
    (usuario) => String(usuario.rol ?? '').toUpperCase() !== 'COOR',
  ),
);
let temporizador = null;

function onBuscar() {
  if (temporizador) clearTimeout(temporizador);

  temporizador = setTimeout(() => {
    emit('search', busqueda.value.trim());
  }, 300);
}

function elegir(usuario) {
  emit('select', usuario);
  cerrarModal();
}

onBeforeUnmount(() => {
  if (temporizador) clearTimeout(temporizador);
});
</script>

<template>
  <ModalShell
    ref="shell"
    title="Seleccionar usuario"
    subtitle="Servicio asignado al colaborador."
    size="lg"
    @close="emit('close')"
  >
    <div class="mb-3">
      <label class="col-form-label" for="dv-usuario-buscar">Buscar</label>
      <input
        id="dv-usuario-buscar"
        v-model="busqueda"
        class="form-control"
        type="search"
        placeholder="Id, nombre o email"
        autocomplete="off"
        @input="onBuscar"
      />
    </div>

    <div v-if="error" class="alert alert-warning" role="alert">{{ error }}</div>

    <div class="table-responsive theme-scrollbar">
      <table class="table table-hover align-middle mb-0 dv-usuarios-table">
        <thead>
          <tr>
            <th>Id</th>
            <th>Nombre</th>
            <th>Email</th>
            <th>Rol</th>
            <th class="text-end">Acción</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="usuario in usuariosVisibles"
            :key="usuario.id"
            :style="
              !usuario.activo && colorInactivo ? { color: colorInactivo } : null
            "
          >
            <td class="f-w-600">{{ usuario.id }}</td>
            <td>
              {{ usuario.nombre }}
              <span
                v-if="!usuario.activo"
                class="dv-usuario-inactivo"
                :style="
                  colorInactivo
                    ? { color: '#fff', backgroundColor: colorInactivo }
                    : null
                "
              >
                Inactivo
              </span>
            </td>
            <td class="text-muted">{{ usuario.email || '—' }}</td>
            <td>{{ usuario.rol || '—' }}</td>
            <td class="text-end">
              <button
                class="btn btn-sm"
                :class="
                  usuario.id === seleccionado
                    ? 'btn-primary'
                    : 'btn-outline-primary'
                "
                type="button"
                @click="elegir(usuario)"
              >
                <i class="fa-solid fa-user-check me-1" aria-hidden="true"></i>
                {{ usuario.id === seleccionado ? 'Seleccionado' : 'Elegir' }}
              </button>
            </td>
          </tr>

          <tr v-if="!loading && usuariosVisibles.length === 0">
            <td colspan="5" class="text-center py-4 text-muted">
              No hay usuarios que coincidan con la búsqueda.
            </td>
          </tr>

          <tr v-if="loading">
            <td colspan="5" class="text-center py-4">
              <span class="spinner-border spinner-border-sm text-primary"></span>
              <span class="ms-2">Buscando usuarios...</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <template #footer>
      <button class="btn btn-outline-secondary" type="button" @click="cerrarModal">
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>
</template>
