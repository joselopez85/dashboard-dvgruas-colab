/**
 * Configuración y utilidades de la pantalla de servicios.
 *
 * Los mapas locales son un espejo de `def_admitidas` y `resultados` del
 * backend. La API sigue siendo la fuente de verdad: cuando carga el catálogo,
 * sus valores sustituyen a estos por si cambian en el servidor.
 */
import { config as appConfig } from '../../config';

export const TAMANOS_PAGINA = [50, 100, 200];

/** Ruta pública de los iconos de cliente. */
export const RUTA_ICONOS_CLIENTES = '/assets/images/clientes/';

/** Normaliza un nombre de cliente para cruzar iconos y evitar duplicados. */
export function normalizarNombreCliente(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

/** Mapa normalizado `nombre cliente -> archivo` de `config.iconos_clientes`. */
const ICONOS_CLIENTES = Object.entries(
  appConfig.iconos_clientes ?? {},
).reduce((mapa, [nombre, archivo]) => {
  const clave = normalizarNombreCliente(nombre);
  const valor = String(archivo ?? '').trim();

  if (clave && valor) mapa[clave] = valor;
  return mapa;
}, {});

/**
 * URL del icono del cliente o cadena vacía si no tiene uno configurado.
 * @param {string} nombreCliente
 * @returns {string}
 */
export function iconoCliente(nombreCliente) {
  const archivo = ICONOS_CLIENTES[normalizarNombreCliente(nombreCliente)];
  return archivo ? `${RUTA_ICONOS_CLIENTES}${archivo}` : '';
}

/**
 * Iniciales para el círculo de clientes sin icono.
 * Usa las dos primeras letras de la primera palabra: `ABZ ASISTENCIA` -> `AB`.
 * @param {string} nombreCliente
 * @returns {string}
 */
export function inicialesCliente(nombreCliente) {
  const palabras = normalizarNombreCliente(nombreCliente)
    .split(' ')
    .map((palabra) => palabra.replace(/[^A-Z0-9]/g, ''))
    .filter(Boolean);

  if (palabras.length === 0) return '?';

  const primera = palabras[0];

  if (primera.length >= 2) return primera.slice(0, 2);

  const segunda = palabras[1] ?? '';
  return `${primera[0]}${segunda[0] ?? primera[0]}`.toUpperCase();
}

/** Colores pastel del círculo de iniciales, estables por cliente. */
const COLORES_INICIALES = [
  { fondo: '#eef1fb', texto: '#293d8f' },
  { fondo: '#e5fcf6', texto: '#0b4f3a' },
  { fondo: '#fff1e3', texto: '#8a4a0f' },
  { fondo: '#f3ecfb', texto: '#5b3a8f' },
  { fondo: '#fdecec', texto: '#8f2f2f' },
  { fondo: '#eaf6fb', texto: '#1f5f7a' },
];

/** Estilo determinista del círculo de iniciales. */
export function colorInicialesCliente(nombreCliente) {
  const texto = normalizarNombreCliente(nombreCliente);
  let hash = 0;

  for (let indice = 0; indice < texto.length; indice += 1) {
    hash = (hash * 31 + texto.charCodeAt(indice)) >>> 0;
  }

  const color = COLORES_INICIALES[hash % COLORES_INICIALES.length];

  return {
    backgroundColor: color.fondo,
    color: color.texto,
  };
}

export const RESULTADOS_FALLBACK = {
  AJU: 'Servicio de ajuste',
  ANU: 'Anulado',
  CUS: 'Custodia/día',
  EXT: 'Extracción de vehículo',
  FCC: 'Fallido con coste',
  OTR: 'Otros',
  PEJ: 'Peaje',
  REM: 'Remolque',
  RIS: 'Reparación In Situ',
  SAD: 'Servicio adicional',
  TE30: '30 minutos tiempo de espera',
  TEST: 'Tiempo de espera total',
  TR30: '30 minutos tiempo de trabajo',
  TTRT: 'Tiempo de trabajo total',
  UND: 'Indefinido',
};

export const VEHICULOS_FALLBACK = {
  M: 'Moto',
  T: 'Turismo',
  F: 'Furgoneta',
  S: 'Sobredimensionado',
};

export const TARIFAS_FALLBACK = {
  N: 'Nocturno',
  D: 'Diurno',
  F: 'Festivo',
};

export const ESTADOS_FALLBACK = {
  ACEPT: 'Aceptado',
  ANUL: 'Anulado',
  CALCFIJO: 'Fijo calculado',
  CALCU: 'Calculado',
  CONFR: 'Confirmado',
  FACTU: 'Facturado',
  INFO: 'Informativo',
  'N-A': 'N/A',
  SINCA: 'Sin calcular',
};

/**
 * Lee las opciones del rol y del propio usuario conectado.
 * @param {Object} [permissions] `user.permissions`
 * @param {Object} [userOptions] `user.options`
 */
export function permisosServicios(permissions = {}, userOptions = {}) {
  const opciones = permissions ?? {};
  const usuario = userOptions ?? {};

  return {
    crud: opciones.crud_servicios === true,
    verValorReal: opciones.ver_valor_real === true,
    verValorKms: opciones.ver_valor_kms === true,
    verValorFijo: opciones.ver_valor_fijo === true,
    verImporte: usuario.ver_valor_servicio !== false,
    valorCol:
      typeof opciones.valor_servicio_col === 'string' &&
      opciones.valor_servicio_col
        ? opciones.valor_servicio_col
        : 'valor_servicio',
    verSelectUsuarios: opciones.ver_select_usuarios === true,
    verTodosOperarios: opciones.ver_servicios_todos_operarios === true,
    verTodosCoordinadores:
      opciones.ver_servicios_todos_coordinadores === true,
    // Los roles antiguos no tenían las claves: se mantiene el permiso de
    // edición como respaldo hasta que el rol se actualice.
    calcula:
      opciones.calcula_servicios === true ||
      (opciones.calcula_servicios === undefined &&
        opciones.crud_servicios === true),
    tarifica:
      opciones.tarifica_servicios === true ||
      (opciones.tarifica_servicios === undefined &&
        opciones.crud_servicios === true),
    puedeValidarImportes:
      opciones.puede_validar_importes_servicio === true,
    puedeCambiarValorServicio:
      opciones.puede_cambiar_valor_servicio === true,
    puedeAceptarServicio:
      opciones.puede_aceptar_servicio === true,
  };
}

/** Recorta un texto a `maximo` caracteres incluyendo los puntos suspensivos. */
export function truncarTexto(valor, maximo = 15) {
  const texto = String(valor ?? '');

  if (texto.length <= maximo) return texto;

  return `${texto.slice(0, Math.max(0, maximo - 3))}...`;
}

/** Mapa `id_usuario -> nombre completo` para tablas y detalle. */
export function mapaNombresUsuarios(usuarios = []) {
  return (usuarios ?? []).reduce((mapa, usuario) => {
    if (usuario?.id) {
      mapa[usuario.id] = String(usuario.nombre ?? '').trim();
    }
    return mapa;
  }, {});
}

/** Mapa `id_usuario -> rol` para reglas de validación. */
export function mapaRolesUsuarios(usuarios = []) {
  return (usuarios ?? []).reduce((mapa, usuario) => {
    if (usuario?.id) {
      mapa[usuario.id] = String(usuario.rol ?? '').toUpperCase();
    }
    return mapa;
  }, {});
}

/** Mapa `id_usuario -> tarifa` para las reglas de `vistas.tarifas`. */
export function mapaTarifasUsuarios(usuarios = []) {
  return (usuarios ?? []).reduce((mapa, usuario) => {
    if (usuario?.id) {
      mapa[usuario.id] = String(usuario.tarifa ?? '')
        .toUpperCase()
        .trim();
    }
    return mapa;
  }, {});
}

/**
 * Normaliza el nombre de una columna o campo de la vista: mayúsculas, sin
 * tildes y con los espacios alrededor de `/` colapsados.
 */
export function normalizarClaveVista(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ');
}

/**
 * Reglas de `config.servicios.vistas.tarifas` que aplican al usuario del
 * servicio (o de la copia de coordinador).
 */
export function reglasVistaTarifa(usuarioId, tarifasUsuarios = {}) {
  const tarifa = normalizarClaveVista(tarifasUsuarios?.[usuarioId]);

  if (!tarifa) return {};

  const tarifas = appConfig.servicios?.vistas?.tarifas ?? {};
  const clave = Object.keys(tarifas).find(
    (item) => normalizarClaveVista(item) === tarifa,
  );

  return clave ? tarifas[clave] : {};
}

/** `true` si la tarifa oculta esa columna en la tabla. */
export function ocultaColumnaTarifa(reglas, columna) {
  const buscado = normalizarClaveVista(columna);

  return (reglas?.OcultasEnColumnas ?? []).some(
    (item) => normalizarClaveVista(item) === buscado,
  );
}

/** `true` si la tarifa oculta ese campo en el detalle. */
export function ocultaDetalleTarifa(reglas, campo) {
  const buscado = normalizarClaveVista(campo);

  return (reglas?.OcultasEnDetalles ?? []).some(
    (item) => normalizarClaveVista(item) === buscado,
  );
}

/**
 * `true` si el rol del usuario autenticado fuerza a mostrar un campo del
 * detalle aunque la tarifa del servicio lo oculte.
 */
export function revelaDetalleTarifa(rolUsuario, campo) {
  const configuracion = appConfig.servicios?.vistas?.revelarTarifas ?? {};
  const rol = normalizarClaveVista(rolUsuario);
  const permitidos = (configuracion.roles ?? []).map(normalizarClaveVista);

  if (!permitidos.includes(rol)) return false;

  const buscado = normalizarClaveVista(campo);

  return (configuracion.enDetallesMostrar ?? []).some(
    (item) => normalizarClaveVista(item) === buscado,
  );
}

/**
 * `true` si la tarifa del propietario del servicio es FIJO.
 *
 * @param {Object} servicio
 * @param {Object} [tarifasUsuarios] Mapa `usuario_id -> tarifa`.
 */
export function esTarifaFijo(servicio, tarifasUsuarios = {}) {
  const tarifa = normalizarClaveVista(
    tarifasUsuarios?.[servicio?.usuario_id],
  );

  return tarifa === 'FIJO';
}

/** Nombre del usuario ejecutor en mayúsculas. */
export function nombreUsuario(usuarioId, nombres = {}) {
  return String(nombres?.[usuarioId] ?? usuarioId ?? '').toUpperCase();
}

/**
 * `true` si el servicio ya tiene la validación de importes.
 *
 * El backend guarda `validacion = { fecha_validacion, usuario_validador }`;
 * también se admite `validado: true` por compatibilidad.
 */
export function importeValidado(servicio) {
  const validacion = servicio?.otros_parametros?.validacion;

  if (validacion === true) return true;
  if (!validacion || typeof validacion !== "object") return false;

  return Boolean(
    validacion.validado === true ||
      validacion.fecha_validacion ||
      validacion.usuario_validador,
  );
}

/** Información de kms del operario guardada en otros_parametros. */
export function kmsOperarioInfo(servicio) {
  return servicio?.otros_parametros?.kms_operario_info ?? null;
}

/** Formato de importe en euros (es-ES). */export function formatoImporte(valor) {
  const numero = Number(valor);

  if (!Number.isFinite(numero)) return '—';

  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
  }).format(numero);
}

/** Convierte un mapa de catálogo en `{ codigo: etiqueta }`. */
export function mapaResultados(filas, fallback = RESULTADOS_FALLBACK) {
  if (!Array.isArray(filas) || filas.length === 0) return { ...fallback };

  return filas.reduce((mapa, fila) => {
    if (fila?.cod_resultado) {
      mapa[fila.cod_resultado] = fila.detalle || fila.cod_resultado;
    }
    return mapa;
  }, {});
}

/** Convierte las filas de `servicio_estados` en `{ cod: etiqueta corta }`. */
export function mapaEstados(filas, fallback = ESTADOS_FALLBACK) {
  if (!Array.isArray(filas) || filas.length === 0) return { ...fallback };

  return filas.reduce((mapa, fila) => {
    if (fila?.cod) {
      mapa[fila.cod] = fallback[fila.cod] || fila.descripcion || fila.cod;
    }
    return mapa;
  }, {});
}

/** Colores de estado definidos en `servicio_estados.opciones.color`. */
export function mapaColoresEstados(filas) {
  if (!Array.isArray(filas)) return {};

  return filas.reduce((mapa, fila) => {
    const color = fila?.opciones?.color;

    if (fila?.cod && typeof color === 'string' && color.trim()) {
      mapa[fila.cod] = color.trim();
    }

    return mapa;
  }, {});
}

/** Color del estado; si no existe, usa el primario del CSS. */
export function colorEstado(colores, codigo) {
  return colores?.[codigo] || 'var(--dv-primary)';
}

/** Fondo translúcido (14 %) a partir del color del estado. */
export function fondoEstado(color) {
  const coincidencia = String(color ?? '')
    .trim()
    .match(/^#([0-9a-f]{6})$/i);

  if (!coincidencia) return 'rgba(41, 61, 143, 0.14)';

  const entero = Number.parseInt(coincidencia[1], 16);
  const rojo = (entero >> 16) & 255;
  const verde = (entero >> 8) & 255;
  const azul = entero & 255;

  return `rgba(${rojo}, ${verde}, ${azul}, 0.14)`;
}

/** Estilo del badge de estado: color de texto y fondo translúcido. */
export function estiloBadgeEstado(colores, codigo) {
  const color = colorEstado(colores, codigo);

  return {
    color,
    backgroundColor: fondoEstado(color),
  };
}

/**
 * Normaliza la respuesta de `/catalogos/clientes` a nombres únicos.
 * Acepta un array de objetos, de strings o una respuesta envuelta.
 * @param {*} datos
 * @returns {string[]}
 */
export function normalizarClientes(datos) {
  const filas = Array.isArray(datos)
    ? datos
    : Array.isArray(datos?.items)
      ? datos.items
      : Array.isArray(datos?.data)
        ? datos.data
        : [];

  const nombres = filas
    .map((item) =>
      typeof item === 'string' ? item.trim() : String(item?.cliente ?? '').trim(),
    )
    .filter(Boolean);

  return [...new Set(nombres)].sort((a, b) => a.localeCompare(b, 'es'));
}


/** Convierte un objeto `{ clave: etiqueta }` del backend en mapa estable. */
export function mapaObjeto(objeto, fallback = {}) {
  if (!objeto || typeof objeto !== 'object') return { ...fallback };
  return { ...fallback, ...objeto };
}

/** `true` si el servicio es del cliente RACC. */
export function esClienteRacc(nombreCliente) {
  return String(nombreCliente ?? '').trim().toUpperCase() === 'RACC';
}

/**
 * Clave de fila de la tabla: el `id_servicio` (o el `id` numérico) es único,
 * también para las copias de coordinador.
 * @param {Object} fila
 */
export function claveServicio(fila) {
  return String(fila?.id_servicio ?? fila?.id ?? '');
}

/** `true` si el servicio es una copia creada para un coordinador. */
export function esCopiaCoordinador(servicio) {
  return servicio?.notas_servicio?.servicioDuplicado === true;
}

/**
 * `true` si el servicio es un PLUS (importe manual).
 * Se marca desde el backend en `notas_servicio.es_plus` y lo excluye del
 * cálculo y de la tarificación.
 */
export function esServicioPlus(servicio) {
  return servicio?.notas_servicio?.es_plus === true;
}

/**
 * `true` si el usuario autenticado puede crear/editar servicios PLUS.
 * Se exige `crud_servicios` y un rol de `config.servicios.plus.rolesPuedenCrear`.
 */
export function puedeCrearServicioPlus(rolUsuario, permisos = {}) {
  if (permisos.crud !== true) return false;

  const roles = (appConfig.servicios?.plus?.rolesPuedenCrear ?? []).map(
    (rol) => String(rol).toUpperCase().trim(),
  );

  return roles.includes(String(rolUsuario ?? '').toUpperCase().trim());
}

/** Extrae la OT válida del expediente (`OT` + 7 u 8 dígitos). */
export function extraerOtRacc(expediente) {
  const coincidencia = String(expediente ?? '').match(/OT\s?(\d{7,8})/i);
  return coincidencia ? `OT${coincidencia[1]}` : '';
}

// ---------------------------------------------------------------------------
// Fechas
// ---------------------------------------------------------------------------

function dosDigitos(valor) {
  return String(valor).padStart(2, '0');
}

/** Fecha y hora local actual en formato de la API (`yyyy-mm-dd HH:ii:ss`). */
export function ahoraDatetimeApi() {
  const fecha = new Date();
  return [
    `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(
      fecha.getDate(),
    )}`,
    `${dosDigitos(fecha.getHours())}:${dosDigitos(
      fecha.getMinutes(),
    )}:${dosDigitos(fecha.getSeconds())}`,
  ].join(' ');
}

/**
 * Expediente irrepetible para un servicio PLUS.
 * Formato: `<prefijo>-yyyyMMdd-HHmmss-XXXX` (4 caracteres aleatorios). El
 * prefijo se configura en `config.servicios.plus.expedientePrefijo`.
 */
export function generarExpedientePlus() {
  const prefijo = appConfig.servicios?.plus?.expedientePrefijo ?? 'PLUS';
  const fecha = new Date();
  const marca = [
    `${fecha.getFullYear()}${dosDigitos(fecha.getMonth() + 1)}${dosDigitos(
      fecha.getDate(),
    )}`,
    `${dosDigitos(fecha.getHours())}${dosDigitos(
      fecha.getMinutes(),
    )}${dosDigitos(fecha.getSeconds())}`,
  ].join('-');
  const aleatorio = Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()
    .padEnd(4, '0');

  return `${prefijo}-${marca}-${aleatorio}`;
}

/**
 * Número de factura/pago generado: `<prefijo>-yyyyMMdd-HHmmss-XXXX`.
 * El prefijo se configura en `config.servicios.facturacion.prefijoNumero`.
 */
export function generarNumeroFactura() {
  const prefijo = appConfig.servicios?.facturacion?.prefijoNumero ?? 'FAC';
  const fecha = new Date();
  const marca = [
    `${fecha.getFullYear()}${dosDigitos(fecha.getMonth() + 1)}${dosDigitos(
      fecha.getDate(),
    )}`,
    `${dosDigitos(fecha.getHours())}${dosDigitos(
      fecha.getMinutes(),
    )}${dosDigitos(fecha.getSeconds())}`,
  ].join('-');
  const aleatorio = Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()
    .padEnd(4, '0');

  return `${prefijo}-${marca}-${aleatorio}`;
}

/**
 * Métodos de pago configurados en `config.servicios.facturacion.metodosPago`.
 * @returns {string[]}
 */
export function metodosPagoFacturacion() {
  const lista = appConfig.servicios?.facturacion?.metodosPago;

  if (!Array.isArray(lista)) return [];

  return lista
    .map((metodo) => String(metodo ?? '').trim())
    .filter(Boolean);
}

/**
 * Valida el método de pago contra la lista permitida.
 * @param {*} valor
 * @param {string[]} [permitidos]
 * @returns {{ok: boolean, valor?: string, mensaje?: string}}
 */
export function validarMetodoPago(
  valor,
  permitidos = metodosPagoFacturacion(),
) {
  const texto = String(valor ?? '').trim();

  if (!texto) {
    return {
      ok: false,
      mensaje: 'Selecciona un método de pago.',
    };
  }

  const lista = (Array.isArray(permitidos) ? permitidos : []).map((metodo) =>
    String(metodo ?? '').trim(),
  );

  if (!lista.includes(texto)) {
    return {
      ok: false,
      mensaje: 'Selecciona un método de pago válido.',
    };
  }

  return { ok: true, valor: texto };
}

/**
 * Valida el número de factura/pago: obligatorio, longitud máxima y solo
 * letras, números y `- _ / .` (sin HTML ni JavaScript).
 * @param {*} valor
 * @returns {{ok: boolean, valor?: string, mensaje?: string}}
 */
export function validarNumeroFactura(valor) {
  const texto = String(valor ?? '').trim();

  if (!texto) {
    return {
      ok: false,
      mensaje: 'Introduce el número de factura o pago.',
    };
  }

  const maximo =
    Number(appConfig.servicios?.facturacion?.maxCaracteresNumero) || 50;

  if (texto.length > maximo) {
    return {
      ok: false,
      mensaje: `El número no puede superar ${maximo} caracteres.`,
    };
  }

  if (
    !/^[A-Za-z0-9._/-]+$/.test(texto) ||
    /<|>|javascript\s*:|vbscript\s*:|on\w+\s*=/i.test(texto)
  ) {
    return {
      ok: false,
      mensaje: 'Solo se admiten letras, números y - _ / . (sin HTML ni JS).',
    };
  }

  return { ok: true, valor: texto };
}

/** `true` si el servicio está en estado FACTU. */
export function servicioFacturado(servicio) {
  return (
    String(servicio?.estado_servicio ?? '')
      .toUpperCase()
      .trim() === 'FACTU'
  );
}

/** Número de factura/pago guardado en `otros_parametros.facturacion.numero`. */
export function numeroFacturaDeServicio(servicio) {
  const numero = servicio?.otros_parametros?.facturacion?.numero;

  return typeof numero === 'string' ? numero.trim() : '';
}

/** Método de pago guardado en `otros_parametros.facturacion.metodo`. */
export function metodoPagoDeServicio(servicio) {
  const metodo = servicio?.otros_parametros?.facturacion?.metodo;

  return typeof metodo === 'string' ? metodo.trim() : '';
}

/**
 * `true` si el servicio se puede facturar: está en estado ACEPT y no tiene
 * `en_factura`. Incluye PLUS y copias de coordinador.
 */
export function esServicioFacturable(servicio) {
  if (servicioFacturado(servicio)) return false;
  if (servicio?.en_factura === true) return false;

  return (
    String(servicio?.estado_servicio ?? '')
      .toUpperCase()
      .trim() === 'ACEPT'
  );
}

/**
 * Convierte un valor de `datetime-local` a `yyyy-mm-dd HH:ii:ss`.
 * @param {string} valor
 */
export function inputADatetimeApi(valor) {
  const texto = String(valor ?? '').trim();
  if (!texto) return '';

  return texto.replace('T', ' ');
}

/**
 * Convierte una fecha de la API (`yyyy-mm-dd HH:ii:ss`) a `datetime-local`.
 * @param {string} valor
 */
export function datetimeApiAInput(valor) {
  const coincidencia = String(valor ?? '')
    .trim()
    .match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);

  if (!coincidencia) return '';

  return `${coincidencia[1]}T${coincidencia[2]}:${coincidencia[3]}:${
    coincidencia[4] ?? '00'
  }`;
}

/** Normaliza cualquier fecha de la API a `yyyy-mm-dd HH:ii:ss`. */
export function normalizarFechaHoraApi(valor) {
  return inputADatetimeApi(datetimeApiAInput(valor));
}

/** Muestra una fecha de la API como `dd-mm-yyyy HH:ii:ss`. */
export function formatearFechaApi(valor) {
  const coincidencia = String(valor ?? '')
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);

  if (!coincidencia) return valor || '—';

  const [, anio, mes, dia, hh = '00', mm = '00', ss = '00'] = coincidencia;
  return `${dia}-${mes}-${anio} ${hh}:${mm}:${ss}`;
}

/** Convierte `dd-mm-yyyy` (datepicker) en `yyyy-mm-dd`. */
export function fechaCortaAApi(valor) {
  const coincidencia = String(valor ?? '')
    .trim()
    .match(/^(\d{2})-(\d{2})-(\d{4})$/);

  if (!coincidencia) return '';
  const [, dia, mes, anio] = coincidencia;
  return `${anio}-${mes}-${dia}`;
}

// ---------------------------------------------------------------------------
// Filtros
// ---------------------------------------------------------------------------

/** Filtros vacíos de la pantalla. */
export function crearFiltrosVacios() {
  return {
    expediente: '',
    id_interno: '',
    matricula: '',
    desde: '',
    hasta: '',
    mes: '',
    usuario: '',
    tipo: '',
    estado: '',
    cliente: '',
    importe_min: null,
    importe_max: null,
    valor_real_min: null,
    valor_real_max: null,
  };
}

/**
 * Rangos configurables de los sliders de filtros (importe y VR. REAL).
 * @returns {{importe: {min: number, max: number, step: number},
 *     valorReal: {min: number, max: number, step: number}}}
 */
export function rangosFiltrosServicios() {
  const rangos = appConfig.servicios?.filtros?.rangos ?? {};
  const normalizar = (valor, fallback) => {
    const min = Number(valor?.min);
    const max = Number(valor?.max);
    const step = Number(valor?.step);

    return {
      min: Number.isFinite(min) ? min : fallback.min,
      max: Number.isFinite(max) ? max : fallback.max,
      step: Number.isFinite(step) && step > 0 ? step : fallback.step,
    };
  };

  return {
    importe: normalizar(rangos.importe, { min: 0, max: 3000, step: 20 }),
    valorReal: normalizar(rangos.valorReal ?? rangos.valor_real, {
      min: 0,
      max: 3000,
      step: 20,
    }),
  };
}

/**
 * Convierte los filtros de la UI en parámetros de `GET /servicios`.
 * `mes` es excluyente con el rango de fechas.
 * @param {Object} filtros
 * @param {number} pagina
 * @param {number} limite
 */
export function filtrosAParametros(filtros, pagina, limite) {
  const parametros = {
    pagina,
    limite,
    cliente: filtros.cliente,
    expediente: filtros.expediente?.trim(),
    id_interno: filtros.id_interno?.trim(),
    matricula: filtros.matricula?.trim(),
    usuario: filtros.usuario,
    tipo: filtros.tipo,
    estado: filtros.estado,
  };

  if (filtros.mes) {
    parametros.mes_fin = filtros.mes;
  } else {
    const desde = fechaCortaAApi(filtros.desde);
    const hasta = fechaCortaAApi(filtros.hasta);

    if (desde) parametros.desde_fin = `${desde} 00:00:00`;
    if (hasta) parametros.hasta_fin = `${hasta} 23:59:59`;
  }

  const numeroFiltro = (valor) => {
    if (valor === null || valor === undefined || valor === '') return undefined;
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : undefined;
  };

  parametros.importe_min = numeroFiltro(filtros.importe_min);
  parametros.importe_max = numeroFiltro(filtros.importe_max);
  parametros.valor_real_min = numeroFiltro(filtros.valor_real_min);
  parametros.valor_real_max = numeroFiltro(filtros.valor_real_max);

  return parametros;
}

/** `true` si algún filtro está activo (incluido el valor numérico 0). */
export function hayFiltros(filtros) {
  return Object.values(filtros).some(
    (valor) => valor !== null && valor !== undefined && valor !== '',
  );
}

// ---------------------------------------------------------------------------
// Formulario de alta y edición
// ---------------------------------------------------------------------------

/** Objeto de notas guardado en `otros_parametros`. */
export function notasDeServicio(servicio = {}) {
  const otros = servicio?.otros_parametros;

  if (!otros || typeof otros !== 'object' || Array.isArray(otros)) {
    return { notaPublica: '', observaciones: '', notaInterna: '' };
  }

  return {
    notaPublica: typeof otros.notaPublica === 'string' ? otros.notaPublica : '',
    observaciones:
      typeof otros.observaciones === 'string' ? otros.observaciones : '',
    notaInterna: typeof otros.notaInterna === 'string' ? otros.notaInterna : '',
  };
}

/** Variables de un servicio existente para el formulario de edición. */
export function servicioAVariables(servicio = {}) {
  const notas = notasDeServicio(servicio);

  return {
    expediente: servicio.expediente ?? '',
    id_interno: servicio.id_interno ?? '',
    plataforma: servicio.plataforma ?? '',
    fecha_expediente: normalizarFechaHoraApi(servicio.fecha_expediente),
    fecha_finalizado: normalizarFechaHoraApi(servicio.fecha_finalizado),
    nombre_cliente: servicio.cliente ?? servicio.nombre_cliente ?? '',
    usuario_id: servicio.usuario_id ?? '',
    ref_recogida: servicio.ref_recogida ?? '',
    recogida_localidad: servicio.recogida_localidad ?? '',
    recogida_provincia: servicio.recogida_provincia ?? '',
    ref_entrega: servicio.ref_entrega ?? '',
    destino_localidad: servicio.destino_localidad ?? '',
    destino_provincia: servicio.destino_provincia ?? '',
    vehiculo: servicio.vehiculo ?? '',
    tipo_vhc: servicio.tipo_vhc ?? '',
    matricula: servicio.matricula ?? '',
    tipo_servicio: servicio.tipo_servicio ?? '',
    estado_servicio: servicio.estado_servicio ?? '',
    dnf: servicio.dnf ?? '',
    cantidad: Number(servicio.cantidad ?? 1),
    valor_servicio: Number(servicio.valor_servicio ?? 0),
    nota_publica: notas.notaPublica,
    observaciones: notas.observaciones,
    nota_interna: notas.notaInterna,
  };
}

/** Añade `-001` respetando el máximo del campo. */
function sufijarDuplicado(valor, maximo) {
  const sufijo = '-001';
  const texto = String(valor ?? '').trim();
  const base = texto.slice(0, Math.max(0, maximo - sufijo.length));
  return `${base}${sufijo}`;
}

/** Variables del formulario para duplicar un servicio. */
export function variablesDuplicado(servicio = {}) {
  const variables = servicioAVariables(servicio);

  return {
    ...variables,
    expediente: sufijarDuplicado(variables.expediente, 50),
    id_interno: sufijarDuplicado(variables.id_interno, 100),
  };
}

/** Valores por defecto de un servicio nuevo. */
export function defaultsNuevoServicio() {
  const nuevos = appConfig.servicios?.nuevos ?? {};

  return {
    estado: nuevos.estadoDefecto ?? 'SINCA',
    cantidad: Number(nuevos.cantidadDefecto ?? 1),
    dnf: nuevos.tarifaDNFDefecto ?? null,
    valor: Number(nuevos.valorServicioDefecto ?? 0),
  };
}

/** Variables iniciales del formulario de alta. */
export function variablesNuevoServicio() {
  const ahora = ahoraDatetimeApi();
  const defaults = defaultsNuevoServicio();

  return {
    expediente: '',
    id_interno: '',
    plataforma: '',
    fecha_expediente: ahora,
    fecha_finalizado: ahora,
    nombre_cliente: '',
    usuario_id: '',
    ref_recogida: '',
    recogida_localidad: '',
    recogida_provincia: '',
    ref_entrega: '',
    destino_localidad: '',
    destino_provincia: '',
    vehiculo: '',
    tipo_vhc: '',
    matricula: '',
    tipo_servicio: '',
    estado_servicio: defaults.estado,
    dnf: defaults.dnf ?? '',
    cantidad: defaults.cantidad,
    valor_servicio: defaults.valor,
    nota_publica: '',
    observaciones: '',
    nota_interna: '',
  };
}

/**
 * Payload de `POST /servicios`.
 * @param {Object} formulario
 */
export function formularioACrear(formulario) {
  const esRacc = esClienteRacc(formulario.nombre_cliente);
  const fecha = inputADatetimeApi(formulario.fecha_expediente);
  const defaults = defaultsNuevoServicio();

  return {
    expediente: String(formulario.expediente ?? '').trim(),
    id_interno: String(formulario.id_interno ?? '').trim(),
    plataforma: formulario.plataforma,
    fecha_expediente: fecha,
    fecha_finalizado: inputADatetimeApi(formulario.fecha_finalizado),
    mes_expediente: fecha.slice(0, 7),
    nombre_cliente: formulario.nombre_cliente,
    usuario_id: formulario.usuario_id,
    ref_recogida: formulario.ref_recogida,
    recogida_localidad: String(formulario.recogida_localidad ?? '').trim(),
    recogida_provincia: String(formulario.recogida_provincia ?? '').trim(),
    ref_entrega: formulario.ref_entrega,
    destino_localidad: String(formulario.destino_localidad ?? '').trim(),
    destino_provincia: String(formulario.destino_provincia ?? '').trim(),
    vehiculo: formulario.vehiculo,
    tipo_vhc: formulario.tipo_vhc,
    matricula: String(formulario.matricula ?? '').trim() || null,
    tipo_servicio: formulario.tipo_servicio,
    estado_servicio: defaults.estado,
    dnf: defaults.dnf,
    ot_racc: esRacc ? extraerOtRacc(formulario.expediente) : undefined,
    cantidad: defaults.cantidad,
    valor_servicio: defaults.valor,
    nota_publica: formulario.nota_publica,
    observaciones: formulario.observaciones,
    nota_interna: formulario.nota_interna,
  };
}

/**
 * Payload de `PATCH /servicios/:id`. Conserva el resto de claves de
 * `otros_parametros`.
 * @param {Object} formulario
 * @param {Object} original Servicio tal cual llegó de la API.
 */
export function formularioACambios(formulario, original = {}) {
  const esRacc = esClienteRacc(formulario.nombre_cliente);
  const fecha = inputADatetimeApi(formulario.fecha_expediente);
  const otros =
    original?.otros_parametros &&
    typeof original.otros_parametros === 'object' &&
    !Array.isArray(original.otros_parametros)
      ? original.otros_parametros
      : {};
  const notasOriginales = notasDeServicio(original);
  const notasCambiaron =
    formulario.nota_publica !== notasOriginales.notaPublica ||
    formulario.observaciones !== notasOriginales.observaciones ||
    formulario.nota_interna !== notasOriginales.notaInterna;

  const cambios = {
    expediente: String(formulario.expediente ?? '').trim(),
    id_interno: String(formulario.id_interno ?? '').trim(),
    plataforma: formulario.plataforma,
    fecha_expediente: fecha,
    fecha_finalizado: inputADatetimeApi(formulario.fecha_finalizado),
    mes_expediente: fecha.slice(0, 7),
    nombre_cliente: formulario.nombre_cliente,
    usuario_id: formulario.usuario_id,
    ref_recogida: formulario.ref_recogida,
    recogida_localidad: String(formulario.recogida_localidad ?? '').trim(),
    recogida_provincia: String(formulario.recogida_provincia ?? '').trim(),
    ref_entrega: formulario.ref_entrega,
    destino_localidad: String(formulario.destino_localidad ?? '').trim(),
    destino_provincia: String(formulario.destino_provincia ?? '').trim(),
    vehiculo: formulario.vehiculo,
    tipo_vhc: formulario.tipo_vhc || null,
    matricula: String(formulario.matricula ?? '').trim() || null,
    tipo_servicio: formulario.tipo_servicio,
    ot_racc: esRacc ? extraerOtRacc(formulario.expediente) : null,
  };

  // Solo se envía `otros_parametros` si cambian las notas. Así no se
  // sobrescriben comentarios privados de otros usuarios.
  if (notasCambiaron) {
    cambios.otros_parametros = {
      ...otros,
      notaPublica: formulario.nota_publica,
      observaciones: formulario.observaciones,
      notaInterna: formulario.nota_interna,
    };
  }

  return cambios;
}

// ---------------------------------------------------------------------------
// Comentarios internos
// ---------------------------------------------------------------------------

/** Comentarios del usuario actual dentro de `otros_parametros.comentarios`. */
export function comentariosDeServicio(servicio, autorId) {
  const lista = servicio?.otros_parametros?.comentarios;

  if (!Array.isArray(lista) || !autorId) return [];

  return lista.filter(
    (comentario) =>
      comentario &&
      typeof comentario === 'object' &&
      comentario.autorId === autorId &&
      typeof comentario.texto === 'string',
  );
}

/** Copia de `otros_parametros` sin la clave privada de comentarios. */
export function otrosParametrosSinComentarios(servicio) {
  const otros = servicio?.otros_parametros;

  if (!otros || typeof otros !== 'object' || Array.isArray(otros)) return {};

  const { comentarios, ...resto } = otros;
  return resto;
}

/**
 * Valida un comentario interno. No admite HTML ni JavaScript.
 * @param {string} texto
 * @returns {{ ok: boolean, texto: string, mensaje: string }}
 */
export function validarComentario(texto) {
  const limpio = String(texto ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim();

  if (!limpio) {
    return { ok: false, texto: '', mensaje: 'Escribe un comentario.' };
  }

  if (limpio.length > 2000) {
    return {
      ok: false,
      texto: '',
      mensaje: 'El comentario no puede superar los 2.000 caracteres.',
    };
  }

  if (/<|>|javascript\s*:|on\w+\s*=/i.test(limpio)) {
    return {
      ok: false,
      texto: '',
      mensaje: 'No se permite HTML ni JavaScript en los comentarios.',
    };
  }

  return { ok: true, texto: limpio, mensaje: '' };
}
