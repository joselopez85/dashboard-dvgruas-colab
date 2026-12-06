<script setup>
import { computed } from 'vue';

const props = defineProps({
  seleccionados: { type: Number, default: 0 },
  permisos: { type: Object, required: true },
  loading: { type: Boolean, default: false },
  busqueda: { type: String, default: '' },
  filtrosAplicados: { type: Boolean, default: false },
  puedeAceptarServicios: { type: Boolean, default: false },
  mostrarCopias: { type: Boolean, default: true },
  puedeCrearPlus: { type: Boolean, default: false },
  bloquearAcciones: { type: Boolean, default: false },
});

const emit = defineEmits([
  'update:busqueda',
  'update:mostrarCopias',
  'nuevo',
  'nuevo-plus',
  'aceptar',
  'anular',
  'acciones',
  'filtros',
  'refresh',
  'exportar',
]);

const puedeAcciones = computed(
  () =>
    (props.permisos.calcula || props.permisos.tarifica) &&
    !props.bloquearAcciones,
);
const sinSeleccion = computed(
  () => props.loading || props.seleccionados === 0,
);
</script>

<template>
  <div class="dv-servicios-toolbar">
    <div class="dv-servicios-toolbar__left">
      <div class="dv-servicios-search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input
          id="dv-servicios-busqueda"
          class="form-control"
          type="text"
          placeholder="Expediente o matrícula"
          aria-label="Buscar por expediente o matrícula"
          autocomplete="off"
          :value="busqueda"
          @input="emit('update:busqueda', $event.target.value)"
        />
        <button
          v-if="busqueda"
          class="dv-servicios-search__clear"
          type="button"
          aria-label="Limpiar búsqueda"
          @click="emit('update:busqueda', '')"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>

      <div class="form-check form-switch dv-servicios-toolbar__copias">
        <input
          id="dv-servicios-copias"
          class="form-check-input"
          type="checkbox"
          :checked="mostrarCopias"
          :disabled="loading"
          @change="emit('update:mostrarCopias', $event.target.checked)"
        />
        <label class="form-check-label" for="dv-servicios-copias">
          Mostrar copias
        </label>
      </div>

      <span v-if="seleccionados" class="dv-servicios-toolbar__count">
        {{ seleccionados }} seleccionado{{ seleccionados === 1 ? '' : 's' }}
      </span>
    </div>

    <div class="dv-servicios-toolbar__actions">
      <button
        class="btn dv-btn-export"
        type="button"
        title="Exportar el listado filtrado"
        :disabled="loading"
        @click="emit('exportar')"
      >
        <i class="fa-solid fa-file-export me-2" aria-hidden="true"></i>
        Exportar
      </button>

      <button
        class="btn btn-outline-primary dv-servicios-filter-btn"
        type="button"
        :disabled="loading"
        :title="filtrosAplicados ? 'Hay filtros aplicados' : 'Abrir filtros'"
        :aria-label="
          filtrosAplicados ? 'Filtros, hay filtros aplicados' : 'Filtros'
        "
        @click="emit('filtros')"
      >
        <i class="fa-solid fa-filter me-2" aria-hidden="true"></i>
        Filtros
        <span
          v-if="filtrosAplicados"
          class="dv-servicios-filter-dot"
          aria-hidden="true"
        ></span>
      </button>

      <button
        class="btn btn-outline-secondary"
        type="button"
        title="Recargar"
        :disabled="loading"
        @click="emit('refresh')"
      >
        <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
        <span class="visually-hidden">Recargar</span>
      </button>

      <template v-if="permisos.crud">
        <button
          class="btn btn-primary"
          type="button"
          :disabled="loading"
          @click="emit('nuevo')"
        >
          <i class="fa-solid fa-file-circle-plus me-2" aria-hidden="true"></i>
          Nuevo expediente
        </button>

        <button
          v-if="puedeCrearPlus"
          class="btn dv-btn-plus"
          type="button"
          title="Nuevo servicio PLUS (importe manual)"
          :disabled="loading"
          @click="emit('nuevo-plus')"
        >
          <i class="fa-solid fa-circle-plus me-2" aria-hidden="true"></i>
          Nuevo Plus
        </button>

        <button
          class="btn btn-outline-danger"
          type="button"
          :disabled="sinSeleccion"
          @click="emit('anular')"
        >
          <i class="fa-solid fa-ban me-2" aria-hidden="true"></i>
          Anular
        </button>
      </template>

      <button
        v-if="puedeAceptarServicios"
        class="btn btn-success"
        type="button"
        :disabled="sinSeleccion"
        @click="emit('aceptar')"
      >
        <i class="fa-solid fa-circle-check me-2" aria-hidden="true"></i>
        Aceptar servicios
      </button>

      <button
        v-if="puedeAcciones"
        class="btn dv-btn-accent"
        type="button"
        :disabled="sinSeleccion"
        @click="emit('acciones')"
      >
        <i class="fa-solid fa-bolt me-2" aria-hidden="true"></i>
        Acciones
      </button>
    </div>
  </div>
</template>
