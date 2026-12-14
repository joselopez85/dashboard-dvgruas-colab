<script setup>
import { computed } from 'vue';
import SideMenu from './SideMenu.vue';
import { sidebarMenu } from '@/config/menu';
import { useAuth } from '@/stores/auth';

const { hasMenuAccess } = useAuth();

const emit = defineEmits(['navegar']);

/**
 * Filtra el menú según `permissions.menu_access` del usuario conectado.
 * Los items sin `access` son visibles para todos los usuarios con sesión.
 */
const sections = computed(() =>
  sidebarMenu
    .map((section) => ({
      ...section,
      items: section.items
        .map((item) => ({
          ...item,
          children: item.children?.filter(
            (child) => !child.access || hasMenuAccess(child.access),
          ),
        }))
        .filter(
          (item) =>
            (!item.access || hasMenuAccess(item.access)) &&
            (!item.children || item.children.length > 0),
        ),
    }))
    .filter((section) => section.items.length > 0),
);
</script>

<template>
  <aside class="page-sidebar">
    <div class="main-sidebar" id="main-sidebar">
      <ul class="sidebar-menu" id="simple-bar">
        <template v-for="section in sections" :key="section.title">
          <li class="sidebar-main-title">
            <div>
              <h5 class="sidebar-title f-w-700">{{ section.title }}</h5>
            </div>
          </li>
          <SideMenu :items="section.items" @navegar="emit('navegar')" />
        </template>
      </ul>
    </div>
  </aside>
</template>
