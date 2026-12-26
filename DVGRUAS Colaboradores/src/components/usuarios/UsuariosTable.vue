<script setup>
import ClickTooltip from '@/components/ui/ClickTooltip.vue';
import { truncarTexto } from '@/config/servicios';
import {
  colorInicialesUsuario,
  formatearFechaHoraUsuario,
  inicialesUsuario,
  nombreCompletoUsuario,
  textoUsuario,
} from '@/config/usuarios';

defineProps({
  filas: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  puedeGestionar: { type: Boolean, default: false },
});

const emit = defineEmits(['editar', 'detalle']);

function idInternoTexto(usuario) {
  const id = String(usuario?.id_us_interno ?? '').trim();
  return id ? truncarTexto(id, 10) : '─';
}

function idInternoCompleto(usuario) {
  return String(usuario?.id_us_interno ?? '').trim();
}

function nombreVisible(usuario) {
  return nombreCompletoUsuario(usuario) || '─';
}
</script>

<template>
  <div class="dv-servicios-table-wrapper">
    <div
      v-if="loading"
      class="dv-servicios-loading"
      role="status"
      aria-live="polite"
    >
      <span class="spinner-border text-primary" aria-hidden="true"></span>
      <span class="visually-hidden">Cargando usuarios</span>
    </div>

    <div class="table-responsive theme-scrollbar">
      <table class="table table-hover align-middle mb-0 dv-usuarios-gestion-table">
        <thead>
          <tr>
            <th>ID interno</th>
            <th>ID usuario</th>
            <th>Nombre</th>
            <th>DNI</th>
            <th>Fecha creación</th>
            <th class="text-center">Activo</th>
            <th>Rol</th>
            <th>Tarifa</th>
            <th>Último login</th>
            <th class="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="usuario in filas" :key="usuario.id_us_interno">
            <td>
              <ClickTooltip
                v-if="idInternoCompleto(usuario)"
                :content="idInternoCompleto(usuario)"
              >
                <span class="f-w-600 dv-cell-truncate">
                  {{ idInternoTexto(usuario) }}
                </span>
              </ClickTooltip>
              <span v-else>─</span>
            </td>

            <td class="f-w-600">{{ textoUsuario(usuario.id_usuario) }}</td>

            <td>
              <div class="d-flex align-items-center gap-2">
                <template v-if="nombreCompletoUsuario(usuario)">
                  <div
                    class="dv-servicios-avatar dv-servicios-avatar--iniciales"
                    :style="
                      colorInicialesUsuario(usuario.nombre, usuario.apellidos)
                    "
                    aria-hidden="true"
                  >
                    {{ inicialesUsuario(usuario.nombre, usuario.apellidos) }}
                  </div>
                  <span class="f-w-600 dv-usuario-nombre">
                    {{ nombreVisible(usuario) }}
                  </span>
                </template>
                <span v-else>─</span>
              </div>
            </td>

            <td>{{ textoUsuario(usuario.dni) }}</td>

            <td>{{ formatearFechaHoraUsuario(usuario.fecha_creacion) }}</td>

            <td class="text-center">
              <template v-if="typeof usuario.activo === 'boolean'">
                <i
                  class="fa-solid fa-circle dv-usuario-activo"
                  :class="
                    usuario.activo
                      ? 'dv-usuario-activo--on'
                      : 'dv-usuario-activo--off'
                  "
                  :title="usuario.activo ? 'Activo' : 'Inactivo'"
                  :aria-label="usuario.activo ? 'Activo' : 'Inactivo'"
                ></i>
              </template>
              <span v-else>─</span>
            </td>

            <td>{{ textoUsuario(usuario.rol_usuario) }}</td>

            <td>{{ textoUsuario(usuario.tarifa_us) }}</td>

            <td>{{ formatearFechaHoraUsuario(usuario.ultimo_login) }}</td>

            <td class="text-center text-nowrap">
              <button
                v-if="puedeGestionar"
                class="btn btn-sm btn-outline-primary me-2"
                type="button"
                :title="`Editar ${usuario.id_usuario || 'usuario'}`"
                :aria-label="`Editar ${usuario.id_usuario || 'usuario'}`"
                @click="emit('editar', usuario)"
              >
                <i class="fa-solid fa-pen-to-square me-1" aria-hidden="true"></i>
                Editar
              </button>

              <button
                class="btn btn-sm btn-outline-primary"
                type="button"
                :title="`Ver detalle de ${usuario.id_usuario || 'usuario'}`"
                :aria-label="`Ver detalle de ${usuario.id_usuario || 'usuario'}`"
                @click="emit('detalle', usuario)"
              >
                <i class="fa-solid fa-eye me-1" aria-hidden="true"></i>
                Detalle
              </button>
            </td>
          </tr>

          <tr v-if="!loading && filas.length === 0">
            <td colspan="10" class="text-center py-5">
              <p class="mb-1 f-w-600">No hay usuarios que mostrar.</p>
              <p class="mb-0 text-muted">
                Prueba a limpiar la búsqueda o recargar la lista.
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
