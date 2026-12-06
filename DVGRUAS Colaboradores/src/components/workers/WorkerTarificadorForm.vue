<script setup>
defineProps({
  filters: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <div class="dv-worker-fields">
    <ul class="dv-worker-params list-unstyled mb-0">
      <li><span>id_servicio</span><code>null</code></li>
      <li><span>forzar</span><code>false</code></li>
    </ul>
  </div>
</template>
