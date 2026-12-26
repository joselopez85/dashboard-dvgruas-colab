<script setup>
import { computed, ref } from "vue";
import ModalShell from "@/components/ui/ModalShell.vue";
import { useModalClose } from "@/composables/useModalClose";
import { config } from "../../../config";

const props = defineProps({
  medioActual: { type: String, default: "" },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(["close", "guardar"]);

const opciones = Object.entries(config.medios?.vehiculos ?? {}).map(
  ([value, label]) => ({ value, label }),
);

const medio = ref(
  opciones.some((opcion) => opcion.value === props.medioActual)
    ? props.medioActual
    : "",
);
const error = ref("");
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const mediosOpciones = computed(() => opciones);

function cerrar() {
  if (props.guardando) return;
  cerrarModal();
}

function guardar() {
  error.value = "";

  if (!medio.value) {
    error.value = "Selecciona un medio.";
    return;
  }

  emit("guardar", medio.value);
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Cambiar medio"
    subtitle="Selecciona el medio utilizado en el servicio."
    size="md"
    :busy="props.guardando"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="guardar">
      <div class="col-12">
        <div class="form-group mb-0">
          <label class="col-form-label" for="dv-medio-select">
            Medio *
          </label>
          <select
            id="dv-medio-select"
            v-model="medio"
            class="form-select"
            :disabled="props.guardando"
            required
          >
            <option value="" disabled>Selecciona un medio</option>
            <option
              v-for="opcion in mediosOpciones"
              :key="opcion.value"
              :value="opcion.value"
            >
              {{ opcion.label }}
            </option>
          </select>
        </div>
      </div>

      <div v-if="error" class="col-12">
        <div class="alert alert-danger mb-0" role="alert">{{ error }}</div>
      </div>

      <div class="col-12 d-flex justify-content-end gap-2">
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="props.guardando"
          @click="cerrar"
        >
          Cancelar
        </button>
        <button
          class="btn btn-primary"
          type="submit"
          :disabled="props.guardando"
        >
          <span
            v-if="props.guardando"
            class="spinner-border spinner-border-sm me-2"
            role="status"
            aria-hidden="true"
          ></span>
          Guardar
        </button>
      </div>
    </form>
  </ModalShell>
</template>
