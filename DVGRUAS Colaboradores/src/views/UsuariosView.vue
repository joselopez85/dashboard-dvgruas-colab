<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageTitle from '@/components/ui/PageTitle.vue';
import UsuariosTable from '@/components/usuarios/UsuariosTable.vue';
import UsuariosToolbar from '@/components/usuarios/UsuariosToolbar.vue';
import UsuarioDetalleModal from '@/components/usuarios/UsuarioDetalleModal.vue';
import UsuarioFormModal from '@/components/usuarios/UsuarioFormModal.vue';
import UsuariosRemotoModal from '@/components/usuarios/UsuariosRemotoModal.vue';
import { alert as swalAlert, toastSuccess } from '@/composables/useSwal';
import {
  nombreCompletoUsuario,
  usuarioRemotoAFormulario,
} from '@/config/usuarios';
import { catalogosService, usuariosService } from '@/services/api';
import { useAuth } from '@/stores/auth';

const router = useRouter();
const { user, hasMenuAccess, refreshUser } = useAuth();

const usuarios = ref([]);
const cargando = ref(false);
const errorCarga = ref('');
const busqueda = ref('');

const roles = ref([]);
const tarifas = ref([]);
const catalogosError = ref('');

const formAbierto = ref(false);
const modoFormulario = ref('crear');
const usuarioEditando = ref(null);
const usuarioPreset = ref(null);
const guardando = ref(false);

const detalleAbierto = ref(false);
const detalleUsuario = ref(null);
const remotoAbierto = ref(false);

// Toolbar flotante al perder de vista la original.
const toolbarSentinel = ref(null);
const toolbarFlotante = ref(false);
const toolbarOculta = ref(false);
let rafToolbar = null;

let peticionUsuarios = 0;

const puedeGestionar = computed(
  () => user.value?.permissions?.crud_usuarios === true,
);

const usuariosFiltrados = computed(() => {
  const termino = busqueda.value.trim().toLowerCase();

  if (!termino) return usuarios.value;

  return usuarios.value.filter((usuario) => {
    const texto = [
      usuario.id_usuario,
      usuario.id_us_interno,
      usuario.nombre,
      usuario.apellidos,
      usuario.email,
      usuario.dni,
      usuario.rol_usuario,
      usuario.rol_descripcion,
      usuario.tarifa_us,
      usuario.tarifa_descripcion,
    ]
      .map((valor) => String(valor ?? '').toLowerCase())
      .join(' ');

    return texto.includes(termino);
  });
});

async function cargarUsuarios() {
  const numero = ++peticionUsuarios;

  cargando.value = true;
  errorCarga.value = '';

  try {
    const datos = await usuariosService.listar();

    if (numero !== peticionUsuarios) return;
    usuarios.value = Array.isArray(datos) ? datos : [];
  } catch (error) {
    if (numero !== peticionUsuarios) return;

    errorCarga.value =
      error?.body?.message ||
      error?.message ||
      'No se pudieron cargar los usuarios.';
  } finally {
    if (numero === peticionUsuarios) cargando.value = false;
  }
}

async function cargarCatalogos() {
  catalogosError.value = '';

  try {
    const [rolesDatos, tarifasDatos] = await Promise.all([
      catalogosService.roles(),
      catalogosService.tarifasTipo(),
    ]);

    roles.value = Array.isArray(rolesDatos) ? rolesDatos : [];
    tarifas.value = Array.isArray(tarifasDatos) ? tarifasDatos : [];

    if (roles.value.length === 0 || tarifas.value.length === 0) {
      catalogosError.value = 'Los catálogos de roles o tarifas llegaron vacíos.';
    }
  } catch (error) {
    catalogosError.value =
      error?.body?.message ||
      error?.message ||
      'No se pudieron cargar los catálogos de roles y tarifas.';
  }
}

async function asegurarCatalogos() {
  if (roles.value.length === 0 || tarifas.value.length === 0) {
    await cargarCatalogos();
  }

  if (roles.value.length === 0 || tarifas.value.length === 0) {
    await swalAlert(
      'error',
      'No se pudieron cargar los catálogos',
      catalogosError.value || 'Inténtalo de nuevo.',
    );
    return false;
  }

  return true;
}

async function abrirCrear() {
  if (!puedeGestionar.value) return;
  if (!(await asegurarCatalogos())) return;

  modoFormulario.value = 'crear';
  usuarioEditando.value = null;
  usuarioPreset.value = null;
  formAbierto.value = true;
}

async function abrirEditar(usuario) {
  if (!puedeGestionar.value || !usuario) return;
  if (!(await asegurarCatalogos())) return;

  modoFormulario.value = 'editar';
  usuarioEditando.value = { ...usuario };
  usuarioPreset.value = null;
  formAbierto.value = true;
}

async function copiarUsuarioRemoto({ plataforma, usuario }) {
  if (!puedeGestionar.value || !usuario) return;
  if (!(await asegurarCatalogos())) return;

  remotoAbierto.value = false;
  modoFormulario.value = 'crear';
  usuarioEditando.value = null;
  usuarioPreset.value = usuarioRemotoAFormulario(plataforma, usuario);
  formAbierto.value = true;
}

function cerrarFormulario() {
  formAbierto.value = false;
  usuarioPreset.value = null;
}

function abrirDetalle(usuario) {
  if (!usuario) return;

  detalleUsuario.value = usuario;
  detalleAbierto.value = true;
}

async function guardarUsuario(payload) {
  if (guardando.value) return;

  const esEdicion = modoFormulario.value === 'editar';
  const idUsInterno = usuarioEditando.value?.id_us_interno ?? '';
  guardando.value = true;

  try {
    if (esEdicion) {
      const respuesta = await usuariosService.actualizar(idUsInterno, payload);
      const actualizado = respuesta?.usuario ?? respuesta ?? payload;

      toastSuccess('Usuario actualizado', 'Los cambios se han guardado.');

      if (String(user.value?.idUsInterno ?? '') === String(idUsInterno)) {
        try {
          await refreshUser();
        } catch {
          // Si la sesión actual ya no es válida, el cliente HTTP la limpia.
        }
      }

      usuarios.value = usuarios.value.map((usuario) =>
        String(usuario.id_us_interno) === String(idUsInterno)
          ? { ...usuario, ...payload, ...actualizado }
          : usuario,
      );
    } else {
      const respuesta = await usuariosService.crear(payload);
      const creado = respuesta?.usuario ?? null;
      const nombre =
        nombreCompletoUsuario(creado ?? payload) || payload.id_usuario;
      const emailEnviado = respuesta?.emailEnviado === true;

      toastSuccess(
        'Usuario creado',
        emailEnviado
          ? `Se ha creado ${nombre} y se ha enviado su contraseña temporal.`
          : `Se ha creado ${nombre}.`,
      );
    }

    formAbierto.value = false;
    usuarioPreset.value = null;
    await cargarUsuarios();
  } catch (error) {
    await swalAlert(
      'error',
      esEdicion
        ? 'No se pudo actualizar el usuario'
        : 'No se pudo crear el usuario',
      error?.body?.message ||
        error?.message ||
        'Inténtalo de nuevo.',
    );
  } finally {
    guardando.value = false;
  }
}

async function alActualizarUsuario(actualizado) {
  if (!actualizado?.id_us_interno) return;

  usuarios.value = usuarios.value.map((usuario) =>
    String(usuario.id_us_interno) === String(actualizado.id_us_interno)
      ? { ...usuario, ...actualizado }
      : usuario,
  );

  if (
    usuarioEditando.value &&
    String(usuarioEditando.value.id_us_interno) ===
      String(actualizado.id_us_interno)
  ) {
    usuarioEditando.value = { ...usuarioEditando.value, ...actualizado };
  }

  await cargarUsuarios();
}

function actualizarToolbarFlotante() {
  const centinela = toolbarSentinel.value;

  if (!centinela) return;

  const flotante = centinela.getBoundingClientRect().top < 0;

  toolbarFlotante.value = flotante;

  if (!flotante) toolbarOculta.value = false;
}

function alHacerScrollToolbar() {
  if (rafToolbar !== null) return;

  rafToolbar = requestAnimationFrame(() => {
    rafToolbar = null;
    actualizarToolbarFlotante();
  });
}

function mostrarToolbar() {
  toolbarOculta.value = false;
  actualizarToolbarFlotante();
}

onMounted(() => {
  if (!hasMenuAccess('users')) {
    router.replace({ name: 'dashboard' });
    return;
  }

  cargarUsuarios();
  cargarCatalogos();

  window.addEventListener('scroll', alHacerScrollToolbar, { passive: true });
  window.addEventListener('resize', alHacerScrollToolbar);
  actualizarToolbarFlotante();
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', alHacerScrollToolbar);
  window.removeEventListener('resize', alHacerScrollToolbar);

  if (rafToolbar !== null) {
    cancelAnimationFrame(rafToolbar);
    rafToolbar = null;
  }
});
</script>

<template>
  <PageTitle
    title="Usuarios"
    subtitle="Gestiona los usuarios, roles y tarifas de la plataforma."
    :breadcrumb="['Operativa', 'Usuarios']"
  />

  <div class="container-fluid">
    <div class="card dv-servicios-card">
      <div
        ref="toolbarSentinel"
        class="dv-toolbar-sentinel"
        aria-hidden="true"
      ></div>
      <div
        class="card-header card-no-border pb-0 dv-servicios-toolbar-header"
        :class="{
          'is-floating': toolbarFlotante && !toolbarOculta,
          'is-oculta': toolbarOculta,
        }"
      >
        <button
          v-if="toolbarFlotante && !toolbarOculta"
          class="btn dv-toolbar-ocultar"
          type="button"
          title="Ocultar barra de herramientas"
          aria-label="Ocultar barra de herramientas"
          @click="toolbarOculta = true"
        >
          <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
        </button>
        <UsuariosToolbar
          :busqueda="busqueda"
          :loading="cargando"
          :puede-gestionar="puedeGestionar"
          :total="usuarios.length"
          :mostrados="usuariosFiltrados.length"
          @update:busqueda="busqueda = $event"
          @refresh="cargarUsuarios"
          @nuevo="abrirCrear"
          @remoto="remotoAbierto = true"
        />
      </div>

      <div class="card-body pt-3">
        <div
          v-if="errorCarga"
          class="alert alert-danger d-flex flex-wrap align-items-center gap-3"
          role="alert"
        >
          <span class="flex-grow-1">{{ errorCarga }}</span>
          <button
            class="btn btn-sm btn-outline-danger"
            type="button"
            @click="cargarUsuarios"
          >
            <i class="fa-solid fa-rotate-right me-2" aria-hidden="true"></i>
            Reintentar
          </button>
        </div>

        <UsuariosTable
          :filas="usuariosFiltrados"
          :loading="cargando"
          :puede-gestionar="puedeGestionar"
          @editar="abrirEditar"
          @detalle="abrirDetalle"
        />
      </div>
    </div>
  </div>

  <button
    v-if="toolbarOculta"
    class="btn dv-toolbar-mostrar"
    type="button"
    title="Mostrar barra de herramientas"
    aria-label="Mostrar barra de herramientas"
    @click="mostrarToolbar"
  >
    <i class="fa-solid fa-bars" aria-hidden="true"></i>
  </button>

  <UsuarioFormModal
    v-if="formAbierto"
    :modo="modoFormulario"
    :usuario="usuarioEditando"
    :inicial="usuarioPreset"
    :roles="roles"
    :tarifas="tarifas"
    :usuarios="usuarios"
    :guardando="guardando"
    @close="cerrarFormulario"
    @submit="guardarUsuario"
    @actualizado="alActualizarUsuario"
  />

  <UsuariosRemotoModal
    v-if="remotoAbierto"
    :puede-gestionar="puedeGestionar"
    @close="remotoAbierto = false"
    @copiar="copiarUsuarioRemoto"
  />

  <UsuarioDetalleModal
    v-if="detalleAbierto && detalleUsuario"
    :usuario="detalleUsuario"
    @close="detalleAbierto = false"
  />
</template>
