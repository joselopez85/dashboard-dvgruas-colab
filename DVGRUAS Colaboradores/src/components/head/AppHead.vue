<script setup>
import { watch } from 'vue';
import { useRoute } from 'vue-router';
import { APP } from '@/config/app';
import { buildTitle, getDefaultRobots, headState } from '@/composables/useHead';

/**
 * Componente dinámico del <head>.
 *
 * - Usa route.meta.title / route.meta.description como valores por defecto.
 * - Las vistas pueden sobrescribirlos con useHead().
 * - Permite añadir hojas de estilo y scripts extra sin tocar index.html.
 */
const route = useRoute();

function upsertMeta(key, content, attribute = 'name') {
  if (!content) return;
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function applyMeta() {
  const title = buildTitle(headState.title || route.meta.title);
  const description =
    headState.description ||
    route.meta.description ||
    APP.defaultDescription;
  const robots = headState.robots || getDefaultRobots();

  document.title = title;
  upsertMeta('description', description);
  upsertMeta('robots', robots);
  upsertMeta('googlebot', robots);

  upsertMeta('og:title', title, 'property');
  upsertMeta('og:description', description, 'property');
  upsertMeta('og:type', 'website', 'property');
  upsertMeta('og:site_name', APP.name, 'property');
}

function clearManagedTags(selector) {
  document.head
    .querySelectorAll(selector)
    .forEach((element) => element.remove());
}

function applyLinks(links = []) {
  clearManagedTags('link[data-dv-head]');
  for (const link of links) {
    const element = document.createElement('link');
    element.dataset.dvHead = 'true';
    for (const [key, value] of Object.entries(link)) {
      if (value != null) element.setAttribute(key, value);
    }
    document.head.appendChild(element);
  }
}

function applyScripts(scripts = []) {
  clearManagedTags('script[data-dv-head]');
  for (const script of scripts) {
    const element = document.createElement('script');
    element.dataset.dvHead = 'true';
    element.async = false;
    for (const [key, value] of Object.entries(script)) {
      if (value != null) element.setAttribute(key, value);
    }
    document.head.appendChild(element);
  }
}

watch(
  () => [
    headState.title,
    headState.description,
    headState.robots,
    route.meta.title,
    route.meta.description,
  ],
  applyMeta,
  { immediate: true },
);

watch(() => headState.links, applyLinks, { immediate: true, deep: true });
watch(() => headState.scripts, applyScripts, { immediate: true, deep: true });
</script>

<template>
  <!-- Componente sin render: solo gestiona el head del documento. -->
</template>
