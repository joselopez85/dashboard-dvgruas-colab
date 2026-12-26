<script setup>
const props = defineProps({
  busqueda: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  puedeGestionar: { type: Boolean, default: false },
  total: { type: Number, default: 0 },
  mostrados: { type: Number, default: 0 },
});

const emit = defineEmits(['update:busqueda', 'refresh', 'nuevo', 'remoto']);
</script>

<template>
  <div class="dv-servicios-toolbar">
    <div class="dv-servicios-toolbar__left">
      <div class="dv-servicios-search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input
          id="dv-usuarios-busqueda"
          class="form-control"
          type="text"
          placeholder="Buscar por nombre, id, email o DNI"
          aria-label="Buscar usuarios"
          autocomplete="off"
          :value="busqueda"
          :disabled="loading"
          @input="emit('update:busqueda', $event.target.value)"
        />
        <button
          v-if="busqueda"
          class="dv-servicios-search__clear"
          type="button"
          aria-label="Limpiar búsqueda"
          :disabled="loading"
          @click="emit('update:busqueda', '')"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>

      <span class="dv-servicios-toolbar__count">
        {{
          busqueda
            ? `${mostrados} de ${total} usuario${total === 1 ? '' : 's'}`
            : `${total} usuario${total === 1 ? '' : 's'}`
        }}
      </span>
    </div>

    <div class="dv-servicios-toolbar__actions">
      <button
        class="btn btn-outline-secondary"
        type="button"
        title="Recargar"
        aria-label="Recargar usuarios"
        :disabled="loading"
        @click="emit('refresh')"
      >
        <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
        <span class="visually-hidden">Recargar</span>
      </button>

      <button
        class="btn btn-outline-primary"
        type="button"
        title="Consultar usuarios registrados en EFIWEB e Invesfleet"
        @click="emit('remoto')"
      >
        <i class="fa-solid fa-cloud-arrow-down me-2" aria-hidden="true"></i>
        Usuarios remotos
      </button>

      <button
        v-if="puedeGestionar"
        class="btn btn-primary"
        type="button"
        :disabled="loading"
        @click="emit('nuevo')"
      >
        <i class="fa-solid fa-user-plus me-2" aria-hidden="true"></i>
        Crear usuario
      </button>
    </div>
  </div>
</template>
