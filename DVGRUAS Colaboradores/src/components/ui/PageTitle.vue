<script setup>
import { RouterLink } from 'vue-router';

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  breadcrumb: { type: Array, default: () => [] },
});
</script>

<template>
  <div class="container-fluid">
    <div class="page-title">
      <div class="row">
        <div class="col-sm-6 col-12">
          <h2>{{ title }}</h2>
          <p class="mb-0 text-title-gray">{{ subtitle }}</p>
        </div>
        <div class="col-sm-6 col-12">
          <ol class="breadcrumb">
            <li class="breadcrumb-item">
              <RouterLink to="/">
                <i class="iconly-Home icli svg-color"></i>
              </RouterLink>
            </li>
            <li
              v-for="(item, index) in breadcrumb"
              :key="item"
              class="breadcrumb-item"
              :class="{ active: index === breadcrumb.length - 1 }"
            >
              {{ item }}
            </li>
          </ol>
        </div>
      </div>
    </div>
  </div>
</template>
