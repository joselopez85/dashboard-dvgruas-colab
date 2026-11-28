<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';

const props = defineProps({
  content: { type: String, default: '' },
  maxWidth: { type: Number, default: 280 },
});

const trigger = ref(null);
const abierto = ref(false);
const posicion = ref({ top: 0, left: 0 });

const visible = computed(() => abierto.value && Boolean(props.content));

function calcularPosicion() {
  const el = trigger.value;
  if (!el) return;

  const rect = el.getBoundingClientRect();
  const ancho = Math.min(props.maxWidth, window.innerWidth - 16);
  const left = Math.min(
    Math.max(8, rect.left),
    Math.max(8, window.innerWidth - ancho - 8),
  );
  const top = Math.min(
    rect.bottom + 8,
    Math.max(8, window.innerHeight - 160),
  );

  posicion.value = { top, left };
}

async function abrir() {
  if (!props.content) return;

  calcularPosicion();
  abierto.value = true;
  await nextTick();
  calcularPosicion();
  document.addEventListener('mousedown', cerrarFuera);
  document.addEventListener('keydown', cerrarTecla);
  window.addEventListener('scroll', cerrar, true);
  window.addEventListener('resize', cerrar);
}

function cerrar() {
  abierto.value = false;
  document.removeEventListener('mousedown', cerrarFuera);
  document.removeEventListener('keydown', cerrarTecla);
  window.removeEventListener('scroll', cerrar, true);
  window.removeEventListener('resize', cerrar);
}

function cerrarFuera(event) {
  if (!trigger.value?.contains(event.target)) cerrar();
}

function cerrarTecla(event) {
  if (event.key === 'Escape') cerrar();
}

onBeforeUnmount(cerrar);
</script>

<template>
  <span
    ref="trigger"
    class="dv-click-tooltip-trigger"
    tabindex="0"
    @click.stop="abrir"
    @keydown.enter.prevent="abrir"
    @keydown.space.prevent="abrir"
  >
    <slot />
  </span>

  <Teleport to="body">
    <div
      v-if="visible"
      class="dv-click-tooltip"
      role="tooltip"
      :style="{ top: `${posicion.top}px`, left: `${posicion.left}px`, maxWidth: `${maxWidth}px` }"
    >
      {{ content }}
    </div>
  </Teleport>
</template>
