<script setup>
import { computed, reactive, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import UsuarioEmailsEfiModal from '@/components/usuarios/UsuarioEmailsEfiModal.vue';
import UsuarioEmpleadosModal from '@/components/usuarios/UsuarioEmpleadosModal.vue';
import { useModalClose } from '@/composables/useModalClose';
import {
  alert as swalAlert,
  confirm,
  toastSuccess,
} from '@/composables/useSwal';
import { usuariosService } from '@/services/api';
import {
  formularioACambiosUsuario,
  formularioACrearUsuario,
  formularioUsuarioVacio,
  nombreCompletoUsuario,
  usuarioAFormulario,
  validarFormularioUsuario,
} from '@/config/usuarios';

const props = defineProps({
  modo: { type: String, default: 'crear' },
  usuario: { type: Object, default: null },
  inicial: { type: Object, default: null },
  roles: { type: Array, default: () => [] },
  tarifas: { type: Array, default: () => [] },
  usuarios: { type: Array, default: () => [] },
  guardando: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'submit', 'actualizado']);

const esEdicion = computed(() => props.modo === 'editar');
const formulario = reactive(
  props.modo === 'editar' && props.usuario
    ? usuarioAFormulario(props.usuario)
    : {
        ...formularioUsuarioVacio(),
        ...(props.inicial ?? {}),
        otros_mails_efi: [...(props.inicial?.otros_mails_efi ?? [])],
        employees: [...(props.inicial?.employees ?? [])],
        opcionesBase: { ...(props.inicial?.opcionesBase ?? {}) },
      },
);
const errores = reactive({});
const mensajeValidacion = ref('');
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);
const emailsAbierto = ref(false);
const empleadosAbierto = ref(false);
const restableciendo = ref(false);

const tituloModal = computed(() =>
  esEdicion.value ? 'Editar usuario' : 'Crear usuario',
);
const subtituloModal = computed(() => {
  if (!esEdicion.value) return 'Alta de un nuevo usuario.';

  return (
    [formulario.id_usuario, nombreCompletoUsuario(formulario)]
      .filter(Boolean)
      .join(' · ') || 'Edición de usuario'
  );
});

const rolesOpciones = computed(() => {
  const lista = (props.roles ?? []).map((rol) => ({
    value: String(rol?.cod ?? ''),
    label: `${rol?.cod ?? ''} - ${rol?.descripcion ?? ''}`.trim(),
  }));

  if (
    formulario.rol_usuario &&
    !lista.some((opcion) => opcion.value === formulario.rol_usuario)
  ) {
    lista.push({
      value: formulario.rol_usuario,
      label: formulario.rol_usuario,
    });
  }

  return lista;
});

const tarifasOpciones = computed(() => {
  const lista = (props.tarifas ?? []).map((tarifa) => ({
    value: String(tarifa?.cod ?? ''),
    label: `${tarifa?.cod ?? ''} - ${tarifa?.descripcion ?? ''}`.trim(),
  }));

  if (
    formulario.tarifa_us &&
    !lista.some((opcion) => opcion.value === formulario.tarifa_us)
  ) {
    lista.push({
      value: formulario.tarifa_us,
      label: formulario.tarifa_us,
    });
  }

  return lista;
});

const mostrarEmpleados = computed(
  () => String(formulario.rol_usuario ?? '').toUpperCase() === 'COOR',
);

const empleadosAsignados = computed(() => {
  const mapa = new Map(
    (props.usuarios ?? []).map((usuario) => [
      String(usuario.id_usuario),
      usuario,
    ]),
  );

  return (formulario.employees ?? []).map((id) => {
    const usuario = mapa.get(String(id));

    return {
      id: String(id),
      nombre:
        (usuario && nombreCompletoUsuario(usuario)) || String(id),
    };
  });
});

function limpiarErrores() {
  Object.keys(errores).forEach((campo) => delete errores[campo]);
  mensajeValidacion.value = '';
}

function limpiarError(campo) {
  if (campo in errores) delete errores[campo];
}

function generarIdInterno() {
  let uuid = '';

  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    uuid = crypto.randomUUID();
  } else {
    uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
      /[xy]/g,
      (caracter) => {
        const aleatorio = (Math.random() * 16) | 0;
        const valor = caracter === 'x' ? aleatorio : (aleatorio & 0x3) | 0x8;
        return valor.toString(16);
      },
    );
  }

  formulario.id_us_interno = uuid;
  limpiarError('id_us_interno');
}

function guardarEmails(lista) {
  formulario.otros_mails_efi = [...lista];
  limpiarError('otros_mails_efi');
}

function guardarEmpleados(ids) {
  formulario.employees = [...ids];
  limpiarError('employees');
}

async function enviar() {
  if (props.guardando || restableciendo.value) return;

  limpiarErrores();

  const validacion = validarFormularioUsuario(formulario, {
    esEdicion: esEdicion.value,
    usuarios: props.usuarios,
  });

  if (!validacion.ok) {
    Object.assign(errores, validacion.errores);
    mensajeValidacion.value = validacion.mensaje;
    await swalAlert(
      'warning',
      'Revisa el formulario',
      validacion.mensaje || 'Hay campos obligatorios sin completar.',
    );
    return;
  }

  const payload = esEdicion.value
    ? formularioACambiosUsuario(formulario)
    : formularioACrearUsuario(formulario);

  emit('submit', payload);
}

async function restablecerPassword() {
  if (props.guardando || restableciendo.value) return;

  const nombre =
    nombreCompletoUsuario(props.usuario ?? formulario) ||
    formulario.id_usuario;

  const aceptado = await confirm({
    icon: 'warning',
    title: '¿Restablecer la contraseña?',
    html: `Se eliminará la contraseña de <strong>${nombre}</strong> y se cerrarán sus sesiones. El usuario tendrá que solicitar una nueva contraseña desde “Recibir contraseña”.`,
    confirmText: 'Sí, restablecer',
    cancelText: 'Cancelar',
    danger: true,
  });

  if (!aceptado) return;

  restableciendo.value = true;

  try {
    await usuariosService.restablecerPassword(formulario.id_us_interno);
    toastSuccess(
      'Contraseña eliminada',
      'El usuario deberá solicitar una nueva contraseña.',
    );
    emit('actualizado', {
      ...(props.usuario ?? {}),
      tiene_password: false,
      pass_temporal: false,
    });
  } catch (error) {
    await swalAlert(
      'error',
      'No se pudo restablecer la contraseña',
      error?.body?.message ||
        error?.message ||
        'Inténtalo de nuevo.',
    );
  } finally {
    restableciendo.value = false;
  }
}
</script>

<template>
  <ModalShell
    ref="shell"
    :title="tituloModal"
    :subtitle="subtituloModal"
    size="xl"
    :busy="props.guardando || restableciendo"
    @close="emit('close')"
  >
    <form class="row g-3" @submit.prevent="enviar">
      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-id-interno">
            Id interno *
          </label>
          <div class="input-group">
            <input
              id="dv-usuario-id-interno"
              v-model.trim="formulario.id_us_interno"
              class="form-control"
              :class="{ 'is-invalid': errores.id_us_interno }"
              type="text"
              maxlength="50"
              autocomplete="off"
              placeholder="UUID o identificador"
              :disabled="esEdicion || props.guardando || restableciendo"
              @input="limpiarError('id_us_interno')"
            />
            <button
              v-if="!esEdicion"
              class="btn btn-outline-primary"
              type="button"
              title="Generar UUID"
              aria-label="Generar UUID"
              :disabled="props.guardando || restableciendo"
              @click="generarIdInterno"
            >
              <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
            </button>
          </div>
          <small class="form-text text-muted">
            Solo letras, números y guiones. Máximo 50 caracteres.
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-id-usuario">
            Id usuario *
          </label>
          <input
            id="dv-usuario-id-usuario"
            v-model.trim="formulario.id_usuario"
            class="form-control"
            :class="{ 'is-invalid': errores.id_usuario }"
            type="text"
            maxlength="15"
            inputmode="numeric"
            autocomplete="off"
            placeholder="Ej. 039"
            :disabled="esEdicion || props.guardando || restableciendo"
            @input="limpiarError('id_usuario')"
          />
          <small class="form-text text-muted">
            Solo números; admite ceros a la izquierda. No se puede cambiar al
            editar.
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-nombre">
            Nombre(s) *
          </label>
          <input
            id="dv-usuario-nombre"
            v-model="formulario.nombre"
            class="form-control"
            :class="{ 'is-invalid': errores.nombre }"
            type="text"
            maxlength="50"
            autocomplete="off"
            :disabled="props.guardando || restableciendo"
            @input="limpiarError('nombre')"
          />
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-apellidos">
            Apellido(s) *
          </label>
          <input
            id="dv-usuario-apellidos"
            v-model="formulario.apellidos"
            class="form-control"
            :class="{ 'is-invalid': errores.apellidos }"
            type="text"
            maxlength="50"
            autocomplete="off"
            :disabled="props.guardando || restableciendo"
            @input="limpiarError('apellidos')"
          />
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-dni">DNI</label>
          <input
            id="dv-usuario-dni"
            v-model="formulario.dni"
            class="form-control"
            :class="{ 'is-invalid': errores.dni }"
            type="text"
            maxlength="50"
            autocomplete="off"
            :disabled="props.guardando || restableciendo"
            @input="limpiarError('dni')"
          />
          <small class="form-text text-muted">
            Solo letras y números.
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-email">
            Correo electrónico *
          </label>
          <input
            id="dv-usuario-email"
            v-model.trim="formulario.email"
            class="form-control"
            :class="{ 'is-invalid': errores.email }"
            type="email"
            maxlength="200"
            autocomplete="off"
            :disabled="props.guardando || restableciendo"
            @input="limpiarError('email')"
          />
          <small class="form-text text-warning-emphasis">
            <i class="fa-solid fa-triangle-exclamation me-1" aria-hidden="true"></i>
            Al cambiar el email, este usuario tendrá que volver a iniciar sesión
            desde cero.
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-efi">
            Usuario EFI
          </label>
          <input
            id="dv-usuario-efi"
            v-model.trim="formulario.id_us_efi"
            class="form-control"
            :class="{ 'is-invalid': errores.id_us_efi }"
            type="text"
            maxlength="200"
            autocomplete="off"
            placeholder="Correo, texto o número"
            :disabled="props.guardando || restableciendo"
            @input="limpiarError('id_us_efi')"
          />
          <small class="form-text text-muted">
            Opcional. Si se rellena, no puede repetirse en otro usuario ni en sus
            correos EFI adicionales.
          </small>
          <small class="form-text text-warning-emphasis d-block">
            <i class="fa-solid fa-triangle-exclamation me-1" aria-hidden="true"></i>
            Al cambiar este dato pueden verse afectadas las asignaciones de
            servicios de EFIWEB.
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label">Más usuarios EFI</label>
          <div class="d-flex align-items-start gap-2">
            <div
              class="form-control dv-usuarios-resumen-campo"
              :class="{ 'is-invalid': errores.otros_mails_efi }"
            >
              <template v-if="formulario.otros_mails_efi.length">
                <span
                  v-for="email in formulario.otros_mails_efi"
                  :key="email"
                  class="dv-usuarios-chip"
                >
                  {{ email }}
                </span>
              </template>
              <span v-else class="text-muted">
                Sin correos adicionales
              </span>
            </div>
            <button
              class="btn btn-outline-primary"
              type="button"
              :disabled="props.guardando || restableciendo"
              @click="emailsAbierto = true"
            >
              <i class="fa-solid fa-envelope-open-text me-1" aria-hidden="true"></i>
              Gestionar
            </button>
          </div>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-racc">
            Usuario RACC
          </label>
          <input
            id="dv-usuario-racc"
            v-model.trim="formulario.id_us_racc"
            class="form-control"
            :class="{ 'is-invalid': errores.id_us_racc }"
            type="text"
            maxlength="20"
            autocomplete="off"
            :disabled="props.guardando || restableciendo"
            @input="limpiarError('id_us_racc')"
          />
          <small class="form-text text-warning-emphasis">
            <i class="fa-solid fa-triangle-exclamation me-1" aria-hidden="true"></i>
            Al cambiar este dato pueden verse afectadas las asignaciones de
            servicios de RACC.
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-tarifa">
            Tarifa *
          </label>
          <select
            id="dv-usuario-tarifa"
            v-model="formulario.tarifa_us"
            class="form-select"
            :class="{ 'is-invalid': errores.tarifa_us }"
            :disabled="props.guardando || restableciendo"
            @change="limpiarError('tarifa_us')"
          >
            <option value="" disabled>Selecciona una tarifa</option>
            <option
              v-for="opcion in tarifasOpciones"
              :key="opcion.value"
              :value="opcion.value"
            >
              {{ opcion.label }}
            </option>
          </select>
          <small class="form-text text-warning-emphasis">
            <i class="fa-solid fa-triangle-exclamation me-1" aria-hidden="true"></i>
            Al cambiar la tarifa pueden verse afectados los importes a pagar al
            usuario.
          </small>
        </div>
      </div>

      <div class="col-md-6">
        <div class="form-group">
          <label class="col-form-label" for="dv-usuario-rol">Rol *</label>
          <select
            id="dv-usuario-rol"
            v-model="formulario.rol_usuario"
            class="form-select"
            :class="{ 'is-invalid': errores.rol_usuario }"
            :disabled="props.guardando || restableciendo"
            @change="limpiarError('rol_usuario')"
          >
            <option value="" disabled>Selecciona un rol</option>
            <option
              v-for="opcion in rolesOpciones"
              :key="opcion.value"
              :value="opcion.value"
            >
              {{ opcion.label }}
            </option>
          </select>
        </div>
      </div>

      <div class="col-12">
        <div class="row g-3">
          <div class="col-md-4">
            <div class="form-check form-switch">
              <input
                id="dv-usuario-activo"
                v-model="formulario.activo"
                class="form-check-input"
                type="checkbox"
                :disabled="props.guardando || restableciendo"
              />
              <label class="form-check-label" for="dv-usuario-activo">
                Activo
              </label>
            </div>
          </div>

          <div class="col-md-4">
            <div class="form-check form-switch">
              <input
                id="dv-usuario-ver-valor"
                v-model="formulario.ver_valor_servicio"
                class="form-check-input"
                type="checkbox"
                :disabled="props.guardando || restableciendo"
              />
              <label class="form-check-label" for="dv-usuario-ver-valor">
                Ver valor del servicio?
              </label>
            </div>
          </div>

          <div class="col-md-4">
            <div class="form-check form-switch">
              <input
                id="dv-usuario-tarificar"
                v-model="formulario.tarificar"
                class="form-check-input"
                type="checkbox"
                :disabled="props.guardando || restableciendo"
              />
              <label class="form-check-label" for="dv-usuario-tarificar">
                Tarificar?
              </label>
            </div>
          </div>
        </div>
      </div>

      <div v-if="mostrarEmpleados" class="col-12">
        <div class="form-group">
          <label class="col-form-label">Empleados *</label>
          <div class="d-flex align-items-start gap-2">
            <div
              class="form-control dv-usuarios-resumen-campo"
              :class="{ 'is-invalid': errores.employees }"
            >
              <template v-if="empleadosAsignados.length">
                <span
                  v-for="empleado in empleadosAsignados"
                  :key="empleado.id"
                  class="dv-usuarios-chip"
                >
                  {{ empleado.nombre }}
                </span>
              </template>
              <span v-else class="text-muted">
                Sin empleados asignados
              </span>
            </div>
            <button
              class="btn btn-outline-primary"
              type="button"
              :disabled="props.guardando || restableciendo"
              @click="empleadosAbierto = true"
            >
              <i class="fa-solid fa-users-gear me-1" aria-hidden="true"></i>
              Gestionar
            </button>
          </div>
          <small class="form-text text-muted">
            Solo empleados activos con tarifa FIJO o ACOR. Un coordinador debe
            tener al menos un empleado.
          </small>
        </div>
      </div>

      <div v-if="mensajeValidacion" class="col-12">
        <div class="alert alert-danger mb-0" role="alert">
          {{ mensajeValidacion }}
        </div>
      </div>
    </form>

    <template #footer>
      <button
        v-if="esEdicion"
        class="btn btn-outline-warning me-auto"
        type="button"
        :disabled="props.guardando || restableciendo"
        @click="restablecerPassword"
      >
        <span
          v-if="restableciendo"
          class="spinner-border spinner-border-sm me-2"
          role="status"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-key me-2" aria-hidden="true"></i>
        Restablecer contraseña
      </button>

      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="props.guardando || restableciendo"
        @click="cerrarModal"
      >
        Cancelar
      </button>
      <button
        class="btn btn-primary"
        type="button"
        :disabled="props.guardando || restableciendo"
        @click="enviar"
      >
        <span
          v-if="props.guardando"
          class="spinner-border spinner-border-sm me-2"
          role="status"
          aria-hidden="true"
        ></span>
        <i v-else class="fa-solid fa-floppy-disk me-2" aria-hidden="true"></i>
        {{ esEdicion ? 'Guardar cambios' : 'Crear usuario' }}
      </button>
    </template>
  </ModalShell>

  <UsuarioEmailsEfiModal
    v-if="emailsAbierto"
    :emails="formulario.otros_mails_efi"
    @close="emailsAbierto = false"
    @save="guardarEmails"
  />

  <UsuarioEmpleadosModal
    v-if="empleadosAbierto"
    :usuarios="props.usuarios"
    :asignados="formulario.employees"
    :id-usuario-actual="formulario.id_usuario"
    @close="empleadosAbierto = false"
    @save="guardarEmpleados"
  />
</template>
