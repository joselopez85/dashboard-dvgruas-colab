<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import { useModalClose } from '@/composables/useModalClose';
import {
  formatearFechaHoraUsuario,
  nombreCompletoUsuario,
  textoUsuario,
} from '@/config/usuarios';

const props = defineProps({
  usuario: { type: Object, required: true },
});

const emit = defineEmits(['close']);

const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const opciones = computed(() =>
  props.usuario?.opciones &&
  typeof props.usuario.opciones === 'object' &&
  !Array.isArray(props.usuario.opciones)
    ? props.usuario.opciones
    : {},
);

const nombre = computed(
  () => nombreCompletoUsuario(props.usuario) || '─',
);

const subtitulo = computed(() => {
  const id = textoUsuario(props.usuario?.id_usuario);
  const visible = nombreCompletoUsuario(props.usuario);

  return visible ? `${id} · ${visible}` : id;
});

const emailsEfi = computed(() => {
  const lista = opciones.value.otros_mails_efi;

  return Array.isArray(lista) && lista.length > 0
    ? lista.join(', ')
    : '─';
});

const empleados = computed(() => {
  const lista = opciones.value.employees;
  return Array.isArray(lista) && lista.length > 0 ? lista.join(', ') : '─';
});

const coordinadores = computed(() => {
  const lista = opciones.value.coordinators;
  return Array.isArray(lista) && lista.length > 0 ? lista.join(', ') : '─';
});

const rolTexto = computed(() => {
  const codigo = textoUsuario(props.usuario?.rol_usuario);
  const descripcion = String(props.usuario?.rol_descripcion ?? '').trim();

  if (codigo === '─') return '─';
  return descripcion && descripcion !== codigo
    ? `${codigo} - ${descripcion}`
    : codigo;
});

const tarifaTexto = computed(() => {
  const codigo = textoUsuario(props.usuario?.tarifa_us);
  const descripcion = String(
    props.usuario?.tarifa_descripcion ?? '',
  ).trim();

  if (codigo === '─') return '─';
  return descripcion && descripcion !== codigo
    ? `${codigo} - ${descripcion}`
    : codigo;
});

const opcionesJson = computed(() =>
  JSON.stringify(opciones.value, null, 2),
);

function siNoNada(valor) {
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  return textoUsuario(valor);
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Detalle del usuario"
    :subtitle="subtitulo"
    size="xl"
    @close="emit('close')"
  >
    <div class="dv-detalle">
      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Identificación</h6>
        <dl class="dv-detalle__grid">
          <dt>Id. interno</dt>
          <dd>{{ textoUsuario(props.usuario.id_us_interno) }}</dd>
          <dt>Id. usuario</dt>
          <dd>{{ textoUsuario(props.usuario.id_usuario) }}</dd>
          <dt>Nombre</dt>
          <dd>{{ textoUsuario(props.usuario.nombre) }}</dd>
          <dt>Apellidos</dt>
          <dd>{{ textoUsuario(props.usuario.apellidos) }}</dd>
          <dt>Nombre completo</dt>
          <dd>{{ nombre }}</dd>
          <dt>DNI</dt>
          <dd>{{ textoUsuario(props.usuario.dni) }}</dd>
          <dt>Fecha creación</dt>
          <dd>
            {{ formatearFechaHoraUsuario(props.usuario.fecha_creacion) }}
          </dd>
          <dt>Fecha baja</dt>
          <dd>{{ formatearFechaHoraUsuario(props.usuario.fecha_baja) }}</dd>
          <dt>Último login</dt>
          <dd>
            {{ formatearFechaHoraUsuario(props.usuario.ultimo_login) }}
          </dd>
        </dl>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Acceso y permisos</h6>
        <dl class="dv-detalle__grid">
          <dt>Rol</dt>
          <dd>{{ rolTexto }}</dd>
          <dt>Tarifa</dt>
          <dd>{{ tarifaTexto }}</dd>
          <dt>Activo</dt>
          <dd>{{ siNoNada(props.usuario.activo) }}</dd>
          <dt>Ver valor del servicio?</dt>
          <dd>
            {{ siNoNada(opciones.ver_valor_servicio !== false) }}
          </dd>
          <dt>Tarificar?</dt>
          <dd>{{ siNoNada(opciones.no_tarificar !== true) }}</dd>
          <dt>Tiene contraseña</dt>
          <dd>{{ siNoNada(props.usuario.tiene_password) }}</dd>
          <dt>Contraseña temporal</dt>
          <dd>{{ siNoNada(props.usuario.pass_temporal) }}</dd>
        </dl>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Contacto e integraciones</h6>
        <dl class="dv-detalle__grid">
          <dt>Correo electrónico</dt>
          <dd>{{ textoUsuario(props.usuario.email) }}</dd>
          <dt>Usuario EFI</dt>
          <dd>{{ textoUsuario(props.usuario.id_us_efi) }}</dd>
          <dt>Más usuarios EFI</dt>
          <dd>{{ emailsEfi }}</dd>
          <dt>Usuario RACC</dt>
          <dd>{{ textoUsuario(props.usuario.id_us_racc) }}</dd>
        </dl>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Relaciones</h6>
        <dl class="dv-detalle__grid">
          <dt>Empleados</dt>
          <dd>{{ empleados }}</dd>
          <dt>Coordinadores</dt>
          <dd>{{ coordinadores }}</dd>
        </dl>
      </section>

      <section class="dv-detalle__section">
        <h6 class="dv-detalle__title">Opciones</h6>
        <pre class="dv-detalle__json">{{ opcionesJson }}</pre>
      </section>
    </div>

    <template #footer>
      <button class="btn btn-primary" type="button" @click="cerrarModal">
        <i class="fa-solid fa-check me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>
</template>
