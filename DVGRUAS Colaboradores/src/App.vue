<script setup>
import { RouterView } from 'vue-router';
import AppHead from '@/components/head/AppHead.vue';
import PageLoader from '@/components/layout/PageLoader.vue';
import TapTop from '@/components/layout/TapTop.vue';
</script>

<template>
  <AppHead />
  <PageLoader />
  <TapTop />
  <RouterView />
</template>
