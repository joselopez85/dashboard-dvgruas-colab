<script setup>
import { computed } from "vue";
import DatepickerInput from "@/components/ui/DatepickerInput.vue";
import { WORKER_PLATFORM_ALL, WORKER_PLATFORMS } from "@/config/workers";

const props = defineProps({
  filters: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  fromError: { type: Boolean, default: false },
  toError: { type: Boolean, default: false },
});

const esTodas = computed(
  () => props.filters.plataforma === WORKER_PLATFORM_ALL,
);

const nombresPlataformas = WORKER_PLATFORMS.map(
  (platform) => platform.name,
).join(", ");
</script>

<template>
  <div class="dv-worker-fields">
    <div class="form-group">
      <label class="col-form-label" for="dv-extractor-platform">
        Plataforma de origen
      </label>
      <select
        id="dv-extractor-platform"
        v-model="filters.plataforma"
        class="form-select"
        :disabled="disabled"
        required
      >
        <option value="" disabled>Selecciona una plataforma</option>
        <option :value="WORKER_PLATFORM_ALL">
          Todas las plataformas activas
        </option>
        <option
          v-for="platform in WORKER_PLATFORMS"
          :key="platform.value"
          :value="platform.value"
        >
          {{ platform.name }}
        </option>
      </select>
      <small v-if="esTodas" class="text-muted">
        Se ejecutarán en secuencia: {{ nombresPlataformas }}.
      </small>
      <small v-else class="text-muted">
        Cada plataforma se sincroniza con su propio comando del extractor.
        <br />
        <b
          >IMPORTANTE: Ejecuta siempre INVESFLEET como primera plataforma para
          evitar servicios duplicados.</b
        >
      </small>
    </div>

    <div class="row">
      <div class="col-sm-6">
        <DatepickerInput
          id="dv-extractor-fini"
          v-model="filters.fini"
          label="Fecha inicio"
          :disabled="disabled"
          :error="fromError"
        />
      </div>
      <div class="col-sm-6">
        <DatepickerInput
          id="dv-extractor-ffin"
          v-model="filters.ffin"
          label="Fecha fin"
          :disabled="disabled"
          :error="toError"
        />
      </div>
    </div>

    <p class="text-muted mb-0">
      La fecha fin no puede ser anterior a la fecha inicio. Por defecto se
      proponen las fechas de hoy.
    </p>
  </div>
</template>
