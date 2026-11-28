<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

const visible = ref(false);

function onScroll() {
  visible.value = window.scrollY > 100;
}

function scrollToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
});
</script>

<template>
  <div
    class="tap-top"
    :style="{ display: visible ? 'block' : 'none' }"
    role="button"
    tabindex="0"
    aria-label="Volver arriba"
    @click="scrollToTop"
    @keydown.enter="scrollToTop"
  >
    <i class="iconly-Arrow-Up icli"></i>
  </div>
</template>
