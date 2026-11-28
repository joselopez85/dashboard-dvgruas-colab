<script setup>
import { computed } from 'vue';

const props = defineProps({
  filters: { type: Object, required: true },
  clients: { type: Array, default: () => [] },
  loadingClients: { type: Boolean, default: false },
  clientsError: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

const autocalculateClients = computed(() =>
  props.clients.filter((client) => client?.opciones?.autocalculate === true),
);
</script>

<template>
  <div class="dv-worker-fields">
    <div class="form-group mb-2">
      <label class="col-form-label" for="dv-calculator-client">
        Cliente a calcular
      </label>
      <select
        id="dv-calculator-client"
        v-model="filters.cliente"
        class="form-select"
        :disabled="disabled || loadingClients || Boolean(clientsError)"
      >
        <option value="">Todos los clientes auto-calculables</option>
        <option
          v-for="client in autocalculateClients"
          :key="client.codigo"
          :value="client.cliente"
        >
          {{ client.cliente }}
        </option>
      </select>

      <small v-if="loadingClients" class="text-muted d-block">
        Cargando clientes...
      </small>
      <small v-else-if="clientsError" class="text-danger d-block">
        {{ clientsError }}
      </small>
      <small v-else class="text-muted d-block">
        {{ autocalculateClients.length }} clientes con auto-cálculo activo. Si
        eliges «Todos», el worker recorre los servicios de todos ellos.
      </small>
    </div>

    <ul class="dv-worker-params list-unstyled mb-0">
      <li><span>id_servicio</span><code>null</code></li>
      <li><span>forzar</span><code>false</code></li>
    </ul>
  </div>
</template>
