<script setup>
import { computed, onMounted, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import {
  nombreCompletoUsuario,
  textoUsuario,
} from '@/config/usuarios';
import { usuariosService } from '@/services/api';

const props = defineProps({
  puedeGestionar: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'copiar']);

const PLATAFORMAS = [
  { codigo: 'efiweb', nombre: 'EFIWEB' },
  { codigo: 'invesfleet', nombre: 'Invesfleet' },
];

const plataforma = ref('efiweb');
const usuarios = ref([]);
const cargando = ref(false);
const error = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const cache = new Map();
let peticion = 0;

const esEfiweb = computed(() => plataforma.value === 'efiweb');
const columnasVisibles = computed(() => {
  const base = esEfiweb.value ? 7 : 6;
  return props.puedeGestionar ? base + 1 : base;
});

async function cargar(codigo, { forzar = false } = {}) {
  const numero = ++peticion;

  error.value = '';
  cargando.value = true;

  if (!forzar && cache.has(codigo)) {
    usuarios.value = cache.get(codigo);
    cargando.value = false;
    return;
  }

  try {
    const datos = await usuariosService.remotos(codigo);

    if (numero !== peticion) return;

    const lista = Array.isArray(datos?.usuarios) ? datos.usuarios : [];
    cache.set(codigo, lista);
    usuarios.value = lista;
  } catch (err) {
    if (numero !== peticion) return;

    usuarios.value = [];
    error.value =
      err?.body?.message ||
      err?.message ||
      'No se pudieron cargar los usuarios remotos.';
  } finally {
    if (numero === peticion) cargando.value = false;
  }
}

function seleccionar(codigo) {
  if (plataforma.value === codigo && !error.value) return;

  plataforma.value = codigo;
  cargar(codigo);
}

function recargar() {
  cargar(plataforma.value, { forzar: true });
}

function copiar(fila) {
  emit('copiar', {
    plataforma: plataforma.value,
    usuario: fila,
  });
}

function etiquetaFila(fila) {
  return (
    nombreCompletoUsuario(fila) ||
    textoUsuario(fila.email) ||
    textoUsuario(fila.id_usuario) ||
    'usuario'
  );
}

onMounted(() => {
  cargar(plataforma.value);
});
</script>

<template>
  <ModalShell
    ref="shell"
    title="Usuarios remotos"
    subtitle="Consulta los usuarios registrados en EFIWEB e Invesfleet."
    size="xl"
    @close="emit('close')"
  >
    <div
      class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3"
    >
      <div class="btn-group" role="group" aria-label="Plataforma">
        <button
          v-for="opcion in PLATAFORMAS"
          :key="opcion.codigo"
          class="btn"
          :class="
            plataforma === opcion.codigo
              ? 'btn-primary'
              : 'btn-outline-primary'
          "
          type="button"
          :aria-pressed="plataforma === opcion.codigo"
          @click="seleccionar(opcion.codigo)"
        >
          {{ opcion.nombre }}
        </button>
      </div>

      <div class="d-flex align-items-center gap-2">
        <span class="text-muted small">
          {{
            cargando
              ? 'Cargando usuarios...'
              : `${usuarios.length} usuario${usuarios.length === 1 ? '' : 's'}`
          }}
        </span>
        <button
          class="btn btn-sm btn-outline-secondary"
          type="button"
          title="Recargar usuarios remotos"
          aria-label="Recargar usuarios remotos"
          :disabled="cargando"
          @click="recargar"
        >
          <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
        </button>
      </div>
    </div>

    <div
      v-if="error"
      class="alert alert-danger d-flex flex-wrap align-items-center gap-3"
      role="alert"
    >
      <span class="flex-grow-1">{{ error }}</span>
      <button
        class="btn btn-sm btn-outline-danger"
        type="button"
        @click="recargar"
      >
        <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
        Reintentar
      </button>
    </div>

    <div v-if="cargando" class="text-center py-5" role="status" aria-live="polite">
      <span class="spinner-border text-primary" aria-hidden="true"></span>
      <span class="visually-hidden">Cargando usuarios remotos</span>
    </div>

    <div
      v-else-if="!error && usuarios.length === 0"
      class="text-center py-5"
    >
      <p class="mb-1 f-w-600">No hay usuarios remotos que mostrar.</p>
      <p class="mb-0 text-muted">
        Prueba a recargar la lista o elige otra plataforma.
      </p>
    </div>

    <div
      v-else-if="!error"
      class="table-responsive theme-scrollbar dv-usuarios-remotos-wrapper"
    >
      <table
        class="table table-hover align-middle mb-0 dv-usuarios-gestion-table dv-usuarios-remotos-table"
      >
        <thead>
          <tr v-if="esEfiweb">
            <th>ID</th>
            <th>Nickname</th>
            <th>Nombre</th>
            <th>Email</th>
            <th>DNI</th>
            <th>Teléfono</th>
            <th class="text-center">Activo</th>
            <th v-if="props.puedeGestionar" class="text-center">Acciones</th>
          </tr>
          <tr v-else>
            <th>Id usuario</th>
            <th>Código</th>
            <th>Nombre</th>
            <th>Apellidos</th>
            <th>Teléfono</th>
            <th>Carnet</th>
            <th v-if="props.puedeGestionar" class="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(fila, indice) in usuarios"
            :key="`${plataforma}-${fila.id ?? fila.id_usuario ?? ''}-${indice}`"
          >
            <template v-if="esEfiweb">
              <td class="f-w-600">{{ textoUsuario(fila.id) }}</td>
              <td>{{ textoUsuario(fila.alias) }}</td>
              <td>
                <span class="f-w-600">
                  {{ nombreCompletoUsuario(fila) || '─' }}
                </span>
              </td>
              <td>{{ textoUsuario(fila.email) }}</td>
              <td>{{ textoUsuario(fila.dni) }}</td>
              <td>{{ textoUsuario(fila.telefono) }}</td>
              <td class="text-center">
                <template v-if="typeof fila.activo === 'boolean'">
                  <i
                    class="fa-solid fa-circle dv-usuario-activo"
                    :class="
                      fila.activo
                        ? 'dv-usuario-activo--on'
                        : 'dv-usuario-activo--off'
                    "
                    :title="fila.activo ? 'Activo' : 'Inactivo'"
                    :aria-label="fila.activo ? 'Activo' : 'Inactivo'"
                  ></i>
                </template>
                <span v-else>─</span>
              </td>
            </template>

            <template v-else>
              <td class="f-w-600">{{ textoUsuario(fila.id_usuario) }}</td>
              <td>{{ textoUsuario(fila.codigo) }}</td>
              <td>{{ textoUsuario(fila.nombre) }}</td>
              <td>{{ textoUsuario(fila.apellidos) }}</td>
              <td>{{ textoUsuario(fila.telefono) }}</td>
              <td>{{ textoUsuario(fila.carnet) }}</td>
            </template>

            <td v-if="props.puedeGestionar" class="text-center">
              <button
                class="btn btn-sm btn-outline-primary"
                type="button"
                title="Copiar en esta plataforma"
                :aria-label="`Copiar en esta plataforma: ${etiquetaFila(fila)}`"
                @click="copiar(fila)"
              >
                <i class="fa-solid fa-user-plus" aria-hidden="true"></i>
              </button>
            </td>
          </tr>

          <tr v-if="usuarios.length === 0">
            <td :colspan="columnasVisibles" class="text-center py-5">
              No hay usuarios remotos que mostrar.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        @click="cerrarModal"
      >
        Cerrar
      </button>
    </template>
  </ModalShell>
</template>
