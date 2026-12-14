<script setup>
import { computed, reactive, ref } from 'vue';
import DatepickerInput from '@/components/ui/DatepickerInput.vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import Select2Input from '@/components/ui/Select2Input.vue';
import { useModalClose } from '@/composables/useModalClose';
import { compareDates } from '@/composables/useDatepicker';
import { fechaCortaAApi } from '@/config/servicios';
import {
  opcionesUsuariosResumen,
  rangoDefectoResumen,
} from '@/services/serviciosResumen';

const props = defineProps({
  usuarios: { type: Array, default: () => [] },
  usuarioActual: { type: Object, default: null },
  rolesSelector: { type: Array, default: () => [] },
  cargando: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['close', 'generar']);

const defecto = rangoDefectoResumen();
const borrador = reactive({
  desde: defecto.desde,
  hasta: defecto.hasta,
});

const errorLocal = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const selector = computed(() =>
  opcionesUsuariosResumen({
    usuarios: props.usuarios,
    usuarioActual: props.usuarioActual,
    roles: props.rolesSelector,
  }),
);

const usuario = ref(selector.value.defecto);

function generar() {
  errorLocal.value = '';

  if (!borrador.desde || !borrador.hasta) {
    errorLocal.value = 'Introduce las dos fechas (dd-mm-yyyy).';
    return;
  }

  const desde = fechaCortaAApi(borrador.desde);
  const hasta = fechaCortaAApi(borrador.hasta);

  if (!desde || !hasta) {
    errorLocal.value =
      'Introduce dos fechas válidas (dd-mm-yyyy).';
    return;
  }

  const diferencia = compareDates(borrador.desde, borrador.hasta);

  if (diferencia === null) {
    errorLocal.value = 'Introduce dos fechas válidas (dd-mm-yyyy).';
    return;
  }

  if (diferencia > 0) {
    errorLocal.value =
      'La fecha fin hasta no puede ser anterior a la fecha fin desde.';
    return;
  }

  emit('generar', {
    desde,
    hasta,
    usuario: selector.value.visible ? usuario.value || '' : '',
  });
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Resúmenes"
    subtitle="Totales de servicios por fecha de finalización."
    size="md"
    :busy="props.cargando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="generar">
      <div class="col-md-6">
        <DatepickerInput
          id="dv-resumen-desde"
          v-model="borrador.desde"
          label="Fecha fin desde *"
          :disabled="props.cargando"
        />
      </div>

      <div class="col-md-6">
        <DatepickerInput
          id="dv-resumen-hasta"
          v-model="borrador.hasta"
          label="Fecha fin hasta *"
          :disabled="props.cargando"
        />
      </div>

      <div v-if="selector.visible" class="col-12">
        <div class="form-group">
          <label class="col-form-label" for="dv-resumen-usuario">
            Usuario
          </label>
          <Select2Input
            id="dv-resumen-usuario"
            v-model="usuario"
            :options="selector.opciones"
            placeholder="Selecciona un usuario"
            :disabled="props.cargando"
          />
          <small class="form-text text-muted">
            {{
              props.usuarioActual?.role === 'ADMIN'
                ? 'Sin selección se resumen todos los usuarios.'
                : 'Puedes resumir tus servicios y los de tu empleado.'
            }}
          </small>
        </div>
      </div>

      <div v-if="errorLocal || props.error" class="col-12">
        <div class="alert alert-danger mb-0" role="alert">
          {{ errorLocal || props.error }}
        </div>
      </div>

      <div class="col-12 d-flex justify-content-end gap-2">
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="props.cargando"
          @click="cerrarModal"
        >
          Cancelar
        </button>
        <button class="btn btn-primary" type="submit" :disabled="props.cargando">
          <span
            v-if="props.cargando"
            class="spinner-border spinner-border-sm me-2"
            role="status"
            aria-hidden="true"
          ></span>
          Generar resumen
        </button>
      </div>
    </form>
  </ModalShell>
</template>
