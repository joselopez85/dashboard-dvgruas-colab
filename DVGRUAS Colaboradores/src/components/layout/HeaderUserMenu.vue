<script setup>
import { RouterLink } from 'vue-router';
import { headerUserMenu } from '@/config/headerMenu';

const emit = defineEmits(['action', 'select']);

function iconUrl(icon) {
  return `/assets/svg/iconly-sprite.svg#${icon}`;
}

function handleAction(action) {
  emit('action', action);
}
</script>

<template>
  <div class="custom-menu show overflow-hidden">
    <ul class="profile-body">
      <li
        v-for="item in headerUserMenu"
        :key="item.label"
        class="d-flex"
        :class="{ 'mt-2 pt-2 border-top': item.divider }"
      >
        <RouterLink
          v-if="item.to"
          class="d-flex align-items-center w-100"
          :to="item.to"
          @click="emit('select')"
        >
          <svg class="svg-color">
            <use :href="iconUrl(item.icon)"></use>
          </svg>
          <span class="ms-2">{{ item.label }}</span>
        </RouterLink>

        <a
          v-else
          class="d-flex align-items-center w-100"
          href="javascript:void(0)"
          @click.prevent="handleAction(item.action)"
        >
          <svg class="svg-color">
            <use :href="iconUrl(item.icon)"></use>
          </svg>
          <span class="ms-2">{{ item.label }}</span>
        </a>
      </li>
    </ul>
  </div>
</template>
