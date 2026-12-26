<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import {
  nombreCompletoUsuario,
  tarifasEmpleadoCoor,
} from '@/config/usuarios';

const props = defineProps({
  usuarios: { type: Array, default: () => [] },
  asignados: { type: Array, default: () => [] },
  idUsuarioActual: { type: String, default: '' },
});

const emit = defineEmits(['close', 'save']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const seleccionados = ref(
  (props.asignados ?? []).map((id) => String(id ?? '').trim()).filter(Boolean),
);
const arrastrandoId = ref('');
const sobreAsignados = ref(false);
const sobreDisponibles = ref(false);

const usuariosPorId = computed(() => {
  const mapa = new Map();

  (props.usuarios ?? []).forEach((usuario) => {
    const id = String(usuario?.id_usuario ?? '').trim();
    if (id) mapa.set(id, usuario);
  });

  return mapa;
});

const tarifasPermitidas = computed(() => tarifasEmpleadoCoor());

const candidatos = computed(() =>
  (props.usuarios ?? []).filter((usuario) => {
    const id = String(usuario?.id_usuario ?? '').trim();
    const tarifa = String(usuario?.tarifa_us ?? '').toUpperCase();

    if (!id) return false;
    if (props.idUsuarioActual && id === String(props.idUsuarioActual)) {
      return false;
    }

    return (
      usuario?.activo === true && tarifasPermitidas.value.includes(tarifa)
    );
  }),
);

const asignadosUsuarios = computed(() =>
  seleccionados.value.map((id) => {
    const usuario = usuariosPorId.value.get(id);

    return (
      usuario ?? {
        id_usuario: id,
        nombre: '',
        apellidos: '',
        tarifa_us: '',
      }
    );
  }),
);

const disponiblesUsuarios = computed(() =>
  candidatos.value.filter(
    (usuario) =>
      !seleccionados.value.includes(String(usuario.id_usuario)),
  ),
);

function moverAAsignados(id) {
  const texto = String(id ?? '').trim();

  if (!texto || seleccionados.value.includes(texto)) return;
  seleccionados.value.push(texto);
}

function moverADisponibles(id) {
  const texto = String(id ?? '').trim();

  seleccionados.value = seleccionados.value.filter((item) => item !== texto);
}

function iniciarArrastre(event, usuario) {
  const id = String(usuario?.id_usuario ?? '').trim();
  if (!id) return;

  arrastrandoId.value = id;

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  }
}

function terminarArrastre() {
  arrastrandoId.value = '';
  sobreAsignados.value = false;
  sobreDisponibles.value = false;
}

function soltarEnAsignados() {
  if (arrastrandoId.value) moverAAsignados(arrastrandoId.value);
  terminarArrastre();
}

function soltarEnDisponibles() {
  if (arrastrandoId.value) moverADisponibles(arrastrandoId.value);
  terminarArrastre();
}

function guardar() {
  emit('save', [...seleccionados.value]);
  cerrarModal();
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Empleados del coordinador"
    subtitle="Solo usuarios activos con tarifa FIJO o ACOR."
    size="lg"
    @close="emit('close')"
  >
    <div class="row g-3">
      <div class="col-md-6">
        <h6 class="dv-facturacion-lista-titulo">
          Disponibles ({{ disponiblesUsuarios.length }})
        </h6>
        <ul
          class="dv-empleados-lista"
          :class="{ 'is-dragover': sobreDisponibles }"
          @dragover.prevent="sobreDisponibles = true"
          @dragleave="sobreDisponibles = false"
          @drop.prevent="soltarEnDisponibles"
        >
          <li
            v-for="usuario in disponiblesUsuarios"
            :key="usuario.id_usuario"
            class="dv-empleados-item"
            draggable="true"
            @dragstart="iniciarArrastre($event, usuario)"
            @dragend="terminarArrastre"
          >
            <span class="dv-empleados-item__info">
              <span class="f-w-600">
                {{ nombreCompletoUsuario(usuario) || usuario.id_usuario }}
              </span>
              <small class="d-block text-muted">
                {{ usuario.id_usuario }} · {{ usuario.tarifa_us || '─' }}
              </small>
            </span>
            <button
              class="btn btn-sm btn-outline-primary"
              type="button"
              :title="`Asignar ${usuario.id_usuario}`"
              :aria-label="`Asignar ${usuario.id_usuario}`"
              @click="moverAAsignados(usuario.id_usuario)"
            >
              <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </button>
          </li>

          <li v-if="disponiblesUsuarios.length === 0" class="dv-empleados-vacio">
            No hay empleados disponibles.
          </li>
        </ul>
      </div>

      <div class="col-md-6">
        <h6 class="dv-facturacion-lista-titulo">
          Asignados ({{ asignadosUsuarios.length }})
        </h6>
        <ul
          class="dv-empleados-lista"
          :class="{ 'is-dragover': sobreAsignados }"
          @dragover.prevent="sobreAsignados = true"
          @dragleave="sobreAsignados = false"
          @drop.prevent="soltarEnAsignados"
        >
          <li
            v-for="usuario in asignadosUsuarios"
            :key="usuario.id_usuario"
            class="dv-empleados-item"
            draggable="true"
            @dragstart="iniciarArrastre($event, usuario)"
            @dragend="terminarArrastre"
          >
            <span class="dv-empleados-item__info">
              <span class="f-w-600">
                {{ nombreCompletoUsuario(usuario) || usuario.id_usuario }}
              </span>
              <small class="d-block text-muted">
                {{ usuario.id_usuario }} · {{ usuario.tarifa_us || '─' }}
              </small>
            </span>
            <button
              class="btn btn-sm btn-outline-secondary"
              type="button"
              :title="`Quitar ${usuario.id_usuario}`"
              :aria-label="`Quitar ${usuario.id_usuario}`"
              @click="moverADisponibles(usuario.id_usuario)"
            >
              <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </button>
          </li>

          <li v-if="asignadosUsuarios.length === 0" class="dv-empleados-vacio">
            Sin empleados asignados.
          </li>
        </ul>
      </div>
    </div>

    <p class="text-muted small mb-0 mt-3">
      <i class="fa-solid fa-circle-info me-1" aria-hidden="true"></i>
      Arrastra entre las listas o usa las flechas. Un coordinador debe tener al
      menos un empleado.
    </p>

    <template #footer>
      <button
        class="btn btn-outline-secondary"
        type="button"
        @click="cerrarModal"
      >
        Cancelar
      </button>
      <button
        class="btn btn-primary"
        type="button"
        :disabled="asignadosUsuarios.length === 0"
        @click="guardar"
      >
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Aplicar
      </button>
    </template>
  </ModalShell>
</template>
