<script setup>
defineProps({
  filters: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <div class="dv-worker-fields">
    <div class="form-check checkbox-solid-info dv-worker-check mb-3">
      <input id="dv-tarificador-coordinador" v-model="filters.es_coordinador" class="form-check-input" type="checkbox"
        :disabled="disabled" />
      <label class="form-check-label" for="dv-tarificador-coordinador">
        Sólo coordinadores?
      </label>
      <small class="d-block text-muted">
        Si está marcado, tarifica solo las copias de los coordinadores.
      </small>
    </div>

    <ul class="dv-worker-params list-unstyled mb-0">
      <li><span>id_servicio</span><code>null</code></li>
      <li><span>forzar</span><code>false</code></li>
    </ul>
  </div>
</template>
