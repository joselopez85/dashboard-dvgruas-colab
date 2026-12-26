import { config as appConfig } from '../../config';
import { colorInicialesCliente } from '@/config/servicios';

export const RE_ID_INTERNO = /^[A-Za-z0-9-]+$/;
export const RE_ID_USUARIO = /^\d+$/;
export const RE_NOMBRE_USUARIO = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s]+$/;
export const RE_DNI = /^[A-Za-z0-9]+$/;
export const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Tarifas admitidas para empleados de un COOR (config + fallback). */
export function tarifasEmpleadoCoor() {
  const lista = appConfig.usuarios?.tarifasEmpleadoCoor;

  if (Array.isArray(lista) && lista.length > 0) {
    return lista.map((item) => String(item).toUpperCase());
  }

  return ['FIJO', 'ACOR'];
}

/** Texto recortado; trata `null`, vacío y el literal `NULL` como vacío. */
export function limpiarTextoUsuario(valor) {
  const texto = String(valor ?? '').trim();

  return texto.toUpperCase() === 'NULL' ? '' : texto;
}

/** Texto recortado o `─` si está vacío. */
export function textoUsuario(valor) {
  const texto = limpiarTextoUsuario(valor);

  return texto || '─';
}

/** `true` si el email tiene forma válida. */
export function esEmailUsuario(valor) {
  const texto = String(valor ?? '').trim();

  return texto.length > 0 && texto.length <= 200 && RE_EMAIL.test(texto);
}

/** Texto normalizado para comparar unicidad (trim + minúsculas). */
function textoComparacionUsuario(valor) {
  return limpiarTextoUsuario(valor).toLowerCase();
}

/** Valores EFI de un usuario: principal y correos adicionales normalizados. */
function valoresEfiUsuario(usuario = {}) {
  const valores = [];
  const principal = textoComparacionUsuario(usuario?.id_us_efi);

  if (principal) valores.push(principal);

  const otros = Array.isArray(usuario?.opciones?.otros_mails_efi)
    ? usuario.opciones.otros_mails_efi
    : [];

  otros.forEach((email) => {
    const normalizado = textoComparacionUsuario(email);
    if (normalizado && !valores.includes(normalizado)) {
      valores.push(normalizado);
    }
  });

  return valores;
}

/** Fecha/hora de usuario en `dd-mm-yyyy HH:mm` o `─` si no existe. */
export function formatearFechaHoraUsuario(valor) {
  const texto = String(valor ?? '').trim();

  if (!texto) return '─';

  const coincidencia = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/,
  );

  if (!coincidencia) return '─';

  const [, anio, mes, dia, hh = '00', mm = '00'] = coincidencia;

  return `${dia}-${mes}-${anio} ${hh}:${mm}`;
}

/** Nombre completo del usuario en mayúsculas (sin espacios sobrantes). */
export function nombreCompletoUsuario(usuario = {}) {
  return [usuario?.nombre, usuario?.apellidos]
    .map((parte) => limpiarTextoUsuario(parte))
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

/** Iniciales para el avatar: primera letra del nombre + primera del apellido. */
export function inicialesUsuario(nombre, apellidos) {
  const partesNombre = String(nombre ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const partesApellido = String(apellidos ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const primera = partesNombre[0]?.[0] ?? partesApellido[0]?.[0] ?? '?';
  const segunda =
    partesApellido[0]?.[0] ??
    partesNombre[1]?.[0] ??
    partesNombre[0]?.[1] ??
    '';

  return `${primera}${segunda}`.toUpperCase() || '?';
}

/** Estilo pastel determinista del avatar del usuario. */
export function colorInicialesUsuario(nombre, apellidos) {
  return colorInicialesCliente(
    `${String(nombre ?? '').trim()} ${String(apellidos ?? '').trim()}`.trim() ||
      '?',
  );
}

/** Formulario vacío para el alta de usuario. */
export function formularioUsuarioVacio() {
  return {
    id_us_interno: '',
    id_usuario: '',
    nombre: '',
    apellidos: '',
    dni: '',
    email: '',
    id_us_efi: '',
    id_us_racc: '',
    rol_usuario: '',
    tarifa_us: '',
    activo: true,
    ver_valor_servicio: true,
    tarificar: true,
    otros_mails_efi: [],
    employees: [],
    opcionesBase: {},
  };
}

/** Convierte un usuario remoto (EFIWEB/Invesfleet) en borrador para alta. */
export function usuarioRemotoAFormulario(plataforma, remoto = {}) {
  const formulario = formularioUsuarioVacio();
  const codigo = String(plataforma ?? '').trim().toLowerCase();
  const texto = (valor) => String(valor ?? '').trim();

  formulario.nombre = texto(remoto?.nombre);
  formulario.apellidos = texto(remoto?.apellidos);

  if (codigo === 'efiweb') {
    const email = texto(remoto?.email);
    const dni = texto(remoto?.dni);

    formulario.email = email;
    formulario.id_us_efi = texto(remoto?.usuario_efi) || email;

    if (dni && dni.length <= 50 && RE_DNI.test(dni)) {
      formulario.dni = dni;
    }

    if (typeof remoto?.activo === 'boolean') {
      formulario.activo = remoto.activo;
    }
  } else if (codigo === 'invesfleet') {
    // En Invesfleet `id_usuario` es un UUID; el código numérico
    // (`codigo_usuario`) es el que encaja con `Id. usuario`.
    const idUsuario = texto(remoto?.codigo) || texto(remoto?.id_usuario);

    if (idUsuario && idUsuario.length <= 15 && RE_ID_USUARIO.test(idUsuario)) {
      formulario.id_usuario = idUsuario;
    }

    if (typeof remoto?.activo === 'boolean') {
      formulario.activo = remoto.activo;
    }
  }

  return formulario;
}

/** Convierte un usuario de la API en el borrador del formulario de edición. */
export function usuarioAFormulario(usuario = {}) {
  const opciones =
    usuario?.opciones &&
    typeof usuario.opciones === 'object' &&
    !Array.isArray(usuario.opciones)
      ? usuario.opciones
      : {};

  return {
    id_us_interno: limpiarTextoUsuario(usuario?.id_us_interno),
    id_usuario: limpiarTextoUsuario(usuario?.id_usuario),
    nombre: limpiarTextoUsuario(usuario?.nombre),
    apellidos: limpiarTextoUsuario(usuario?.apellidos),
    dni: limpiarTextoUsuario(usuario?.dni),
    email: limpiarTextoUsuario(usuario?.email),
    id_us_efi: limpiarTextoUsuario(usuario?.id_us_efi),
    id_us_racc: limpiarTextoUsuario(usuario?.id_us_racc),
    rol_usuario: limpiarTextoUsuario(usuario?.rol_usuario),
    tarifa_us: limpiarTextoUsuario(usuario?.tarifa_us),
    activo: usuario?.activo === true,
    ver_valor_servicio: opciones.ver_valor_servicio !== false,
    tarificar: opciones.no_tarificar !== true,
    otros_mails_efi: Array.isArray(opciones.otros_mails_efi)
      ? opciones.otros_mails_efi
          .map((email) => String(email ?? '').trim())
          .filter(Boolean)
      : [],
    employees: Array.isArray(opciones.employees)
      ? opciones.employees.map((id) => String(id ?? '').trim()).filter(Boolean)
      : [],
    opcionesBase: { ...opciones },
  };
}

/** Construye `opciones` conservando las claves ajenas que ya tuviera el usuario. */
export function construirOpcionesUsuario(formulario = {}) {
  const opciones = {
    ...(formulario.opcionesBase &&
    typeof formulario.opcionesBase === 'object' &&
    !Array.isArray(formulario.opcionesBase)
      ? formulario.opcionesBase
      : {}),
  };

  opciones.ver_valor_servicio = formulario.ver_valor_servicio === true;
  opciones.no_tarificar = formulario.tarificar !== true;
  opciones.otros_mails_efi = (Array.isArray(formulario.otros_mails_efi)
    ? formulario.otros_mails_efi
    : []
  )
    .map((email) => String(email ?? '').trim())
    .filter(Boolean);

  if (String(formulario.rol_usuario ?? '').toUpperCase() === 'COOR') {
    opciones.employees = (Array.isArray(formulario.employees)
      ? formulario.employees
      : []
    )
      .map((id) => String(id ?? '').trim())
      .filter(Boolean);
  } else {
    delete opciones.employees;
  }

  return opciones;
}

function textoNulable(valor) {
  const texto = String(valor ?? '').trim();
  return texto || null;
}

/** Payload de alta `POST /usuarios`. */
export function formularioACrearUsuario(formulario = {}) {
  return {
    id_us_interno: String(formulario.id_us_interno ?? '').trim(),
    id_usuario: String(formulario.id_usuario ?? '').trim(),
    nombre: String(formulario.nombre ?? '').trim(),
    apellidos: String(formulario.apellidos ?? '').trim(),
    dni: textoNulable(formulario.dni),
    email: String(formulario.email ?? '').trim(),
    id_us_efi: textoNulable(formulario.id_us_efi),
    id_us_racc: textoNulable(formulario.id_us_racc),
    rol_usuario: String(formulario.rol_usuario ?? '').trim(),
    tarifa_us: String(formulario.tarifa_us ?? '').trim(),
    activo: formulario.activo === true,
    opciones: construirOpcionesUsuario(formulario),
  };
}

/** Payload de edición `PATCH /usuarios/:id_us_interno`. */
export function formularioACambiosUsuario(formulario = {}) {
  return {
    nombre: String(formulario.nombre ?? '').trim(),
    apellidos: String(formulario.apellidos ?? '').trim(),
    dni: textoNulable(formulario.dni),
    email: String(formulario.email ?? '').trim(),
    id_us_efi: textoNulable(formulario.id_us_efi),
    id_us_racc: textoNulable(formulario.id_us_racc),
    rol_usuario: String(formulario.rol_usuario ?? '').trim(),
    tarifa_us: String(formulario.tarifa_us ?? '').trim(),
    activo: formulario.activo === true,
    opciones: construirOpcionesUsuario(formulario),
  };
}

/**
 * Valida el formulario de usuario.
 * @param {Object} formulario
 * @param {{esEdicion?: boolean, usuarios?: Array<Object>}} [opciones]
 * @returns {{ok: boolean, errores: Object, mensaje: string}}
 */
export function validarFormularioUsuario(
  formulario = {},
  { esEdicion = false, usuarios = [] } = {},
) {
  const errores = {};
  let mensaje = '';
  const marcar = (campo, texto) => {
    errores[campo] = true;
    if (!mensaje) mensaje = texto;
  };
  const idInterno = String(formulario.id_us_interno ?? '').trim();
  const idUsuario = String(formulario.id_usuario ?? '').trim();
  const nombre = String(formulario.nombre ?? '').trim();
  const apellidos = String(formulario.apellidos ?? '').trim();
  const dni = String(formulario.dni ?? '').trim();
  const email = String(formulario.email ?? '').trim();
  const idUsEfi = String(formulario.id_us_efi ?? '').trim();
  const idUsRacc = String(formulario.id_us_racc ?? '').trim();
  const rol = String(formulario.rol_usuario ?? '').trim();
  const tarifa = String(formulario.tarifa_us ?? '').trim();
  const emailsEfi = Array.isArray(formulario.otros_mails_efi)
    ? formulario.otros_mails_efi
    : [];
  const employees = Array.isArray(formulario.employees)
    ? formulario.employees
    : [];

  if (!esEdicion) {
    if (!idInterno) {
      marcar('id_us_interno', 'El id interno es obligatorio.');
    } else if (idInterno.length > 50) {
      marcar(
        'id_us_interno',
        'El id interno no puede superar los 50 caracteres.',
      );
    } else if (!RE_ID_INTERNO.test(idInterno)) {
      marcar(
        'id_us_interno',
        'El id interno solo admite letras, números y guiones.',
      );
    }

    if (!idUsuario) {
      marcar('id_usuario', 'El id de usuario es obligatorio.');
    } else if (idUsuario.length > 15) {
      marcar('id_usuario', 'El id de usuario no puede superar los 15 caracteres.');
    } else if (!RE_ID_USUARIO.test(idUsuario)) {
      marcar('id_usuario', 'El id de usuario solo admite números.');
    }
  }

  if (!nombre) {
    marcar('nombre', 'El nombre es obligatorio.');
  } else if (nombre.length > 50) {
    marcar('nombre', 'El nombre no puede superar los 50 caracteres.');
  } else if (!RE_NOMBRE_USUARIO.test(nombre)) {
    marcar(
      'nombre',
      'El nombre solo admite letras (incluida ñ), números y espacios.',
    );
  }

  if (!apellidos) {
    marcar('apellidos', 'Los apellidos son obligatorios.');
  } else if (apellidos.length > 50) {
    marcar('apellidos', 'Los apellidos no pueden superar los 50 caracteres.');
  } else if (!RE_NOMBRE_USUARIO.test(apellidos)) {
    marcar(
      'apellidos',
      'Los apellidos solo admiten letras (incluida ñ), números y espacios.',
    );
  }

  if (dni) {
    if (dni.length > 50) {
      marcar('dni', 'El DNI no puede superar los 50 caracteres.');
    } else if (!RE_DNI.test(dni)) {
      marcar('dni', 'El DNI solo admite letras y números.');
    }
  }

  if (!email) {
    marcar('email', 'El correo electrónico es obligatorio.');
  } else if (!esEmailUsuario(email)) {
    marcar('email', 'El correo electrónico no es válido.');
  }

  if (idUsEfi) {
    if (idUsEfi.length > 200) {
      marcar('id_us_efi', 'El usuario EFI no puede superar los 200 caracteres.');
    }
  }

  if (idUsRacc) {
    if (idUsRacc.length > 20) {
      marcar('id_us_racc', 'El usuario RACC no puede superar los 20 caracteres.');
    } else if (/[<>]/.test(idUsRacc)) {
      marcar('id_us_racc', 'El usuario RACC no admite HTML.');
    }
  }

  const vistos = new Set();
  const emailInvalido = emailsEfi.find((item) => {
    const texto = String(item ?? '').trim();

    if (!esEmailUsuario(texto) || vistos.has(texto.toLowerCase())) return true;
    vistos.add(texto.toLowerCase());
    return false;
  });

  if (emailInvalido !== undefined) {
    marcar('otros_mails_efi', 'Revisa los emails adicionales de EFI.');
  }

  if (!rol) {
    marcar('rol_usuario', 'Selecciona un rol.');
  }

  if (!tarifa) {
    marcar('tarifa_us', 'Selecciona una tarifa.');
  }

  // Unicidad: id interno, id usuario, email y usuario EFI (principal y
  // adicionales) frente al resto de usuarios, excluyendo al propio en edición.
  const idInternoActual = esEdicion ? idInterno : '';
  const otrosUsuarios = (Array.isArray(usuarios) ? usuarios : []).filter(
    (usuario) =>
      !idInternoActual ||
      String(usuario?.id_us_interno ?? '').trim() !== idInternoActual,
  );

  if (!esEdicion) {
    if (
      idInterno &&
      otrosUsuarios.some(
        (usuario) =>
          String(usuario?.id_us_interno ?? '').trim() === idInterno,
      )
    ) {
      marcar('id_us_interno', 'Ya existe un usuario con ese id interno.');
    }

    if (
      idUsuario &&
      otrosUsuarios.some(
        (usuario) => String(usuario?.id_usuario ?? '').trim() === idUsuario,
      )
    ) {
      marcar('id_usuario', 'Ya existe un usuario con ese id de usuario.');
    }
  }

  const emailNormalizado = email.toLowerCase();

  if (
    emailNormalizado &&
    otrosUsuarios.some(
      (usuario) => textoComparacionUsuario(usuario?.email) === emailNormalizado,
    )
  ) {
    marcar('email', 'Ya existe un usuario con ese correo electrónico.');
  }

  const efiAjenos = new Set();

  otrosUsuarios.forEach((usuario) => {
    valoresEfiUsuario(usuario).forEach((valor) => efiAjenos.add(valor));
  });

  if (idUsEfi && efiAjenos.has(idUsEfi.toLowerCase())) {
    marcar('id_us_efi', 'Ese usuario EFI ya está asignado a otro usuario.');
  }

  if (
    emailsEfi.some((item) => {
      const valor = String(item ?? '').trim().toLowerCase();
      return valor && efiAjenos.has(valor);
    })
  ) {
    marcar(
      'otros_mails_efi',
      'Uno de los correos EFI adicionales ya está asignado a otro usuario.',
    );
  }

  if (String(rol).toUpperCase() === 'COOR') {
    const ids = employees
      .map((id) => String(id ?? '').trim())
      .filter(Boolean);

    if (ids.length === 0) {
      marcar('employees', 'Un coordinador debe tener al menos un empleado.');
    }

    if (!esEdicion || idUsuario) {
      if (ids.includes(idUsuario)) {
        marcar('employees', 'Un coordinador no puede ser empleado de sí mismo.');
      }
    }
  }

  return { ok: Object.keys(errores).length === 0, errores, mensaje };
}
