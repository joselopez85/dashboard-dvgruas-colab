<script setup>
import { onMounted, ref } from 'vue';

const visible = ref(true);

onMounted(() => {
  window.setTimeout(() => {
    visible.value = false;
  }, 450);
});
</script>

<template>
  <Transition name="dv-loader">
    <div v-if="visible" class="loader-wrapper">
      <div class="loader">
        <span></span><span></span><span></span><span></span><span></span>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.dv-loader-leave-active {
  transition: opacity 0.35s ease;
}

.dv-loader-leave-to {
  opacity: 0;
}
</style>
