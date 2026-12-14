<script setup>
defineProps({
  filters: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <div class="dv-worker-fields">
    <p class="text-muted mb-2">
      Este worker completa los datos que necesita el calculador. Se ejecutan
      dos procesos en orden con un solo botón:
    </p>
    <ol class="mb-3">
      <li>
        <b>Tipo de vehículo</b>: catálogo <code>tipos_vehiculos</code> y, si
        falta, IA gratuita (OpenRouter). Escribe <code>servicios.tipo_vhc</code>.
      </li>
      <li>
        <b>Puntos de recorrido</b>: provincia de recogida y destino con
        <code>geocoding</code>, nombres canónicos y, si hace falta, IA y MapBox.
      </li>
    </ol>
    <p class="text-muted mb-0">
      Si el primer paso falla, el segundo no se ejecuta. Ambos comparten sus
      locks con el scheduler: si hay otro proceso usando el recurso, la API
      rechaza el lanzamiento.
    </p>
  </div>
</template>
