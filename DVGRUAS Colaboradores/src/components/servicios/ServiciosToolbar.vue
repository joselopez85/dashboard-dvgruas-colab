<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps({
  seleccionados: { type: Number, default: 0 },
  permisos: { type: Object, required: true },
  loading: { type: Boolean, default: false },
  busqueda: { type: String, default: "" },
  filtrosAplicados: { type: Boolean, default: false },
  puedeAceptarServicios: { type: Boolean, default: false },
  puedeAceptarMes: { type: Boolean, default: false },
  puedeValidarImportes: { type: Boolean, default: false },
  mesSeleccionado: { type: String, default: "" },
  mostrarCopias: { type: Boolean, default: true },
  mostrarPlus: { type: Boolean, default: true },
  puedeCrearPlus: { type: Boolean, default: false },
  puedeResumenes: { type: Boolean, default: false },
  puedeFacturar: { type: Boolean, default: false },
  bloquearAcciones: { type: Boolean, default: false },
});

const emit = defineEmits([
  "update:busqueda",
  "update:mostrarCopias",
  "update:mostrarPlus",
  "nuevo",
  "nuevo-plus",
  "aceptar",
  "aceptar-mes",
  "aceptar-forzado",
  "anular",
  "acciones",
  "validar-importes",
  "resumenes",
  "facturar",
  "facturar-seleccion",
  "filtros",
  "refresh",
  "exportar",
]);

const menuRef = ref(null);
const menuAbierto = ref(false);

const puedeAcciones = computed(
  () =>
    (props.permisos.calcula || props.permisos.tarifica) &&
    !props.bloquearAcciones,
);
const sinSeleccion = computed(() => props.loading || props.seleccionados === 0);
const hayGestion = computed(
  () =>
    props.puedeAceptarServicios ||
    props.puedeAceptarMes ||
    props.puedeValidarImportes ||
    props.puedeResumenes ||
    props.puedeFacturar ||
    props.permisos.crud ||
    puedeAcciones.value,
);

function toggleMenu() {
  if (!hayGestion.value || props.loading) return;
  menuAbierto.value = !menuAbierto.value;
}

function ejecutar(accion) {
  menuAbierto.value = false;
  emit(accion);
}

function onDocumentClick(event) {
  if (menuRef.value && !menuRef.value.contains(event.target)) {
    menuAbierto.value = false;
  }
}

function onDocumentKeydown(event) {
  if (event.key === "Escape") menuAbierto.value = false;
}

onMounted(() => {
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onDocumentKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClick);
  document.removeEventListener("keydown", onDocumentKeydown);
});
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
          placeholder="Expediente, cliente o matrícula"
          aria-label="Buscar por expediente, cliente o matrícula"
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

      <div class="form-check form-switch dv-servicios-toolbar__plus">
        <input
          id="dv-servicios-plus"
          class="form-check-input"
          type="checkbox"
          :checked="mostrarPlus"
          :disabled="loading"
          @change="emit('update:mostrarPlus', $event.target.checked)"
        />
        <label class="form-check-label" for="dv-servicios-plus">
          Mostrar PLUS
        </label>
      </div>

      <span v-if="seleccionados" class="dv-servicios-toolbar__count">
        {{ seleccionados }} seleccionado{{ seleccionados === 1 ? "" : "s" }}
      </span>
    </div>

    <div class="dv-servicios-toolbar__actions">
      <button
        class="btn btn-outline-secondary"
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
          class="btn btn-outline-primary"
          type="button"
          title="Nuevo servicio PLUS (importe manual)"
          :disabled="loading"
          @click="emit('nuevo-plus')"
        >
          <i class="fa-solid fa-circle-plus me-2" aria-hidden="true"></i>
          Nuevo Plus
        </button>
      </template>

      <div v-if="hayGestion" ref="menuRef" class="dropdown dv-gestion-dropdown">
        <button
          class="btn dv-btn-gestion dv-gestion-toggle"
          type="button"
          aria-haspopup="menu"
          :aria-expanded="menuAbierto"
          :disabled="loading"
          @click.stop="toggleMenu"
        >
          <i class="fa-solid fa-sliders" aria-hidden="true"></i>
          <span>Gestionar</span>
          <i
            class="fa-solid fa-chevron-down dv-gestion-caret"
            aria-hidden="true"
          ></i>
        </button>

        <ul
          v-if="menuAbierto"
          class="dropdown-menu dropdown-menu-end show"
          role="menu"
        >
          <li v-if="puedeAceptarServicios">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="sinSeleccion"
              @click="ejecutar('aceptar')"
            >
              <i
                class="fa-solid fa-circle-check me-2 text-success"
                aria-hidden="true"
              ></i>
              Aceptar seleccionados
            </button>
          </li>

          <li v-if="puedeAceptarMes">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="loading || !mesSeleccionado"
              :title="
                mesSeleccionado
                  ? 'Aceptar todos los servicios del mes'
                  : 'Selecciona Mes / año en Filtros'
              "
              @click="ejecutar('aceptar-mes')"
            >
              <i
                class="fa-solid fa-calendar-check me-2 text-success"
                aria-hidden="true"
              ></i>
              Aceptar mes completo
            </button>
          </li>

          <li v-if="puedeAceptarMes">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="sinSeleccion"
              title="Aceptar los servicios seleccionados con las reglas de aceptación masiva"
              @click="ejecutar('aceptar-forzado')"
            >
              <i
                class="fa-solid fa-user-check me-2 text-success"
                aria-hidden="true"
              ></i>
              Aceptar servicio (forzado)
            </button>
          </li>

          <li
            v-if="
              (puedeAceptarServicios || puedeAceptarMes) &&
              (permisos.crud || puedeAcciones)
            "
          >
            <hr class="dropdown-divider" />
          </li>

          <li v-if="permisos.crud">
            <button
              class="dropdown-item text-danger"
              type="button"
              role="menuitem"
              :disabled="sinSeleccion"
              @click="ejecutar('anular')"
            >
              <i class="fa-solid fa-ban me-2" aria-hidden="true"></i>
              Anular seleccionados
            </button>
          </li>

          <li v-if="puedeAcciones">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="sinSeleccion"
              @click="ejecutar('acciones')"
            >
              <i class="fa-solid fa-bolt me-2" aria-hidden="true"></i>
              Resolver / Calcular / tarificar
            </button>
          </li>

          <li v-if="puedeValidarImportes">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="sinSeleccion"
              title="Validar los importes de los servicios seleccionados"
              @click="ejecutar('validar-importes')"
            >
              <i
                class="fa-solid fa-money-check-dollar me-2 text-success"
                aria-hidden="true"
              ></i>
              Validar importes
            </button>
          </li>

          <li v-if="puedeResumenes">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="loading"
              @click="ejecutar('resumenes')"
            >
              <i class="fa-solid fa-file-lines me-2" aria-hidden="true"></i>
              Resúmenes
            </button>
          </li>

          <li v-if="puedeFacturar">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="loading"
              @click="ejecutar('facturar')"
            >
              <i
                class="fa-solid fa-file-invoice-dollar me-2"
                aria-hidden="true"
              ></i>
              Facturar/Pagar por fecha
            </button>
          </li>

          <li v-if="puedeFacturar">
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              :disabled="sinSeleccion"
              @click="ejecutar('facturar-seleccion')"
            >
              <i
                class="fa-solid fa-file-invoice me-2"
                aria-hidden="true"
              ></i>
              Facturar/Pagar servicio
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
