<script setup>
defineProps({
  worker: { type: Object, required: true },
  running: { type: Boolean, default: false },
});

const emit = defineEmits(['open']);

function iconUrl(icon) {
  return `/assets/svg/iconly-sprite.svg#${icon}`;
}
</script>

<template>
  <div class="card dv-worker-card h-100">
    <div class="card-body d-flex flex-column">
      <div class="d-flex align-items-start gap-3 mb-3">
        <span
          class="dv-round-icon dv-worker-card__icon"
          :class="`dv-worker-card__icon--${worker.accent}`"
        >
          <svg class="stroke-icon" aria-hidden="true">
            <use :href="iconUrl(worker.icon)"></use>
          </svg>
        </span>
        <div class="flex-grow-1">
          <div class="d-flex align-items-center gap-2">
            <h5 class="mb-0">{{ worker.title }}</h5>
            <span v-if="running" class="dv-status dv-status--info">
              En ejecución
            </span>
          </div>
          <p class="text-muted mb-0 mt-1">{{ worker.summary }}</p>
        </div>
      </div>

      <ul class="dv-worker-card__details list-unstyled mb-4">
        <li v-for="detail in worker.details" :key="detail">
          <span class="dv-worker-card__dot" aria-hidden="true"></span>
          {{ detail }}
        </li>
      </ul>

      <div class="mt-auto d-flex justify-content-end">
        <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="button" @click="emit('open')">
          <span aria-hidden="true">►</span>
          Configurar y ejecutar
        </button>
      </div>
    </div>
  </div>
</template>
