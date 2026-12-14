<script setup>
import { reactive, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

const props = defineProps({
  items: {
    type: Array,
    required: true,
  },
});

const emit = defineEmits(['navegar']);

const route = useRoute();
const openMap = reactive({});

function iconUrl(icon) {
  return `/assets/svg/iconly-sprite.svg#${icon}`;
}

function isActive(item) {
  if (!item.to) return false;
  if (item.exact) return route.path === item.to;
  return route.path === item.to || route.path.startsWith(`${item.to}/`);
}

function hasActiveChild(item) {
  return (item.children ?? []).some((child) => {
    if (!child.to) return false;
    return route.path === child.to || route.path.startsWith(`${child.to}/`);
  });
}

function isOpen(item) {
  return openMap[item.label] ?? hasActiveChild(item);
}

function toggle(item) {
  openMap[item.label] = !isOpen(item);
}

// Al cambiar de ruta, abrimos el submenú que contiene la página activa.
watch(
  () => route.path,
  () => {
    props.items.forEach((item) => {
      if (hasActiveChild(item)) openMap[item.label] = true;
    });
  },
  { immediate: true },
);
</script>

<template>
  <template v-for="item in items" :key="item.label">
    <li class="sidebar-list">
      <!-- Item con submenú -->
      <template v-if="item.children?.length">
        <a
          class="sidebar-link"
          href="javascript:void(0)"
          :class="{ active: isOpen(item) }"
          @click.prevent="toggle(item)"
        >
          <svg class="stroke-icon">
            <use :href="iconUrl(item.icon)"></use>
          </svg>
          <h6 class="f-w-600">{{ item.label }}</h6>
          <i class="iconly-Arrow-Right-2 icli"></i>
        </a>

        <ul class="sidebar-submenu" :style="{ display: isOpen(item) ? 'block' : 'none' }">
          <li v-for="child in item.children" :key="child.label">
            <RouterLink :to="child.to" @click="emit('navegar')">
              {{ child.label }}
            </RouterLink>
          </li>
        </ul>
      </template>

      <!-- Item simple -->
      <RouterLink
        v-else
        class="sidebar-link"
        :class="{ active: isActive(item) }"
        :to="item.to"
        @click="emit('navegar')"
      >
        <svg class="stroke-icon">
          <use :href="iconUrl(item.icon)"></use>
        </svg>
        <h6 class="f-w-600">{{ item.label }}</h6>
      </RouterLink>
    </li>
  </template>
</template>
