/**
 * Cliente HTTP de la API de dv-platform.
 *
 * Switch de entorno:
 * - Desarrollo: `/api` (Vite lo proxya a http://127.0.0.1:3012).
 * - Producción (build estático): https://api.dvgruas.cc/api
 *
 * `VITE_API_URL` permite sobrescribir la URL base (por ejemplo, para probar
 * el subdominio desde desarrollo).
 */
const PROD_API_URL = 'https://api.dvgruas.cc/api';
const DEV_API_URL = '/api';

function normalizeBaseUrl(url) {
  return String(url || '').replace(/\/+$/, '');
}

export const API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_URL ||
    (import.meta.env.PROD ? PROD_API_URL : DEV_API_URL),
);

/** Error de la API con status y código de negocio. */
export class ApiError extends Error {
  constructor(message, { status = 0, code = '', body = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

let accessToken = null;
let unauthorizedHandler = null;

/** Guarda el token que se enviará en `Authorization: Bearer`. */
export function setAccessToken(token) {
  accessToken = token || null;
}

/**
 * Registra el manejador que se ejecuta cuando una petición autenticada
 * devuelve 401 (sesión caducada o revocada).
 * @param {Function|null} handler
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function parseResponseBody(response) {
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  const text = await response.text();
  return text || null;
}

/**
 * Realiza una petición a la API.
 *
 * @param {string} path Ruta relativa a la base (ej. `/auth/login`).
 * @param {{
 *   method?: string,
 *   body?: any,
 *   headers?: Object,
 *   signal?: AbortSignal,
 *   auth?: boolean,
 * }} [options]
 * @returns {Promise<any>}
 */
export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    signal,
    auth = true,
  } = options;

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (auth && accessToken) {
    finalHeaders.Authorization = `Bearer ${accessToken}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: finalHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;

    throw new ApiError(
      'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
      { code: 'NETWORK_ERROR' },
    );
  }

  const payload = await parseResponseBody(response);

  if (!response.ok) {
    if (response.status === 401 && auth && accessToken) {
      unauthorizedHandler?.();
    }

    const message =
      (payload && typeof payload === 'object' && (payload.message || payload.error)) ||
      `Error ${response.status}`;

    throw new ApiError(message, {
      status: response.status,
      code:
        (payload && typeof payload === 'object' && payload.code) ||
        `HTTP_${response.status}`,
      body: payload,
    });
  }

  return payload;
}

const postPublic = (path, body) =>
  apiRequest(path, { method: 'POST', body, auth: false });

export const authService = {
  /**
   * POST /auth/login
   * @returns {Promise<{ token: string, user: Object }>}
   */
  login({ email, password, remember = false }) {
    return postPublic('/auth/login', {
      email,
      password,
      remember: Boolean(remember),
    });
  },

  /** GET /auth/me → `{ user }` */
  me() {
    return apiRequest('/auth/me');
  },

  /** POST /auth/logout */
  logout() {
    return apiRequest('/auth/logout', { method: 'POST' });
  },

  /**
   * POST /auth/cambiar-password
   * Cambia la contraseña temporal por una definitiva.
   */
  changePassword({ actual, nueva }) {
    return apiRequest('/auth/cambiar-password', {
      method: 'POST',
      body: { actual, nueva },
    });
  },

  /**
   * POST /auth/solicitar-acceso
   * Envía una contraseña temporal a un colaborador ya registrado.
   */
  requestAccess(email) {
    return postPublic('/auth/solicitar-acceso', { email });
  },

  /**
   * POST /auth/solicitar-recuperacion
   * Envía un enlace de recuperación (no revela si el email existe).
   */
  requestRecovery(email) {
    return postPublic('/auth/solicitar-recuperacion', { email });
  },

  /** GET /auth/validar-recuperacion → `{ valido }` */
  validateRecovery({ email, token }) {
    const query = new URLSearchParams({ email, token }).toString();
    return apiRequest(`/auth/validar-recuperacion?${query}`, { auth: false });
  },

  /** POST /auth/restablecer-password */
  resetPassword({ email, token, password }) {
    return postPublic('/auth/restablecer-password', {
      email,
      token,
      password,
    });
  },
};

/**
 * Añade a `URLSearchParams` solo los valores informados.
 * @param {URLSearchParams} params
 * @param {Object} valores
 */
function appendQuery(params, valores = {}) {
  Object.entries(valores).forEach(([clave, valor]) => {
    if (valor === undefined || valor === null || valor === '') return;
    params.set(clave, String(valor));
  });
}

export const catalogosService = {
  /** GET /catalogos/clientes */
  clientes() {
    return apiRequest('/catalogos/clientes');
  },

  /** GET /catalogos/roles */
  roles() {
    return apiRequest('/catalogos/roles');
  },

  /** GET /catalogos/estados */
  estados() {
    return apiRequest('/catalogos/estados');
  },

  /** GET /catalogos/servicio-estados (alias de estados) */
  servicioEstados() {
    return apiRequest('/catalogos/servicio-estados');
  },

  /** GET /catalogos/resultados */
  resultados() {
    return apiRequest('/catalogos/resultados');
  },

  /** GET /catalogos/def-admitidas (tarifas, vehículos y referencias) */
  defAdmitidas() {
    return apiRequest('/catalogos/def-admitidas');
  },

  /**
   * GET /catalogos/tarifas-dv
   * Tarifas por usuario y resultado. Solo ADMIN (`crud_tarifas`): el selector
   * del modal PLUS las cruza con el usuario y el resultado elegidos.
   */
  tarifasDv() {
    return apiRequest('/catalogos/tarifas-dv');
  },

  /**
   * GET /catalogos/tarifas-tipo
   * Tipos de tarifa de usuario (`cod` y `descripcion`). Accesible con
   * `crud_tarifas`, `crud_usuarios` o `menu_access` con `users`.
   */
  tarifasTipo() {
    return apiRequest('/catalogos/tarifas-tipo');
  },

  /** GET /catalogos/tipos-vehiculos */
  tiposVehiculos() {
    return apiRequest('/catalogos/tipos-vehiculos');
  },

  /**
   * GET /catalogos/usuarios
   * Selector de usuarios disponible para cualquier sesión autenticada.
   */
  usuarios(query = '') {
    const params = new URLSearchParams();
    appendQuery(params, { q: query });
    const suffix = params.toString() ? `?${params}` : '';
    return apiRequest(`/catalogos/usuarios${suffix}`);
  },

  /**
   * GET /catalogos/geocoding
   * Autocompletado de localidades (`tipo=L`) o provincias (`tipo=P`).
   */
  geocoding(query, tipo = 'L') {
    const params = new URLSearchParams();
    appendQuery(params, { q: query, tipo });
    return apiRequest(`/catalogos/geocoding?${params}`);
  },
};

export const serviciosService = {
  /**
   * GET /servicios
   * @param {{
   *   pagina?: number,
   *   limite?: number,
   *   q?: string,
   *   cliente?: string,
   *   plataforma?: string,
   *   expediente?: string,
   *   id_interno?: string,
   *   matricula?: string,
   *   usuario?: string,
   *   tipo?: string,
   *   estado?: string,
   *   mes?: string,
   *   desde?: string,
   *   hasta?: string,
   *   importe_min?: number,
   *   importe_max?: number,
   *   valor_real_min?: number,
   *   valor_real_max?: number,
   * }} filtros
   * @param {AbortSignal} [signal]
   */
  listar(filtros = {}, signal) {
    const params = new URLSearchParams();
    appendQuery(params, filtros);
    return apiRequest(`/servicios?${params}`, { signal });
  },

  /**
   * GET /servicios/sugerencias
   * Sugerencias ligeras del buscador de la cabecera.
   * @param {string} q Texto a buscar (expediente, cliente o matrícula).
   * @param {number} [limite]
   */
  sugerencias(q = '', limite = 8) {
    const params = new URLSearchParams();
    appendQuery(params, { q, limite });
    return apiRequest(`/servicios/sugerencias?${params}`);
  },

  /**
   * GET /servicios/duplicados
   * Busca servicios existentes por expediente o id. interno (cualquier estado).
   * @param {{ expediente?: string, id_interno?: string }} filtros
   */
  duplicados({ expediente = '', id_interno = '' } = {}) {
    const params = new URLSearchParams();
    appendQuery(params, { expediente, id_interno });
    return apiRequest(`/servicios/duplicados?${params}`);
  },

  /**
   * GET /servicios/resumen
   * Totales por rango de `fecha_finalizado` y, opcionalmente, por usuario.
   * @param {{ desde: string, hasta: string, usuario?: string }} filtros
   */
  resumen(filtros = {}) {
    const params = new URLSearchParams();
    appendQuery(params, filtros);
    return apiRequest(`/servicios/resumen?${params}`);
  },

  /** POST /servicios (alta completa) */
  crear(payload) {
    return apiRequest('/servicios', { method: 'POST', body: payload });
  },

  /**
   * POST /servicios/plus
   * Alta de un servicio PLUS (no se calcula ni se tarifica). El backend
   * devuelve `{ servicio }` con la fila creada.
   */
  crearPlus(payload) {
    return apiRequest('/servicios/plus', { method: 'POST', body: payload });
  },

  /** PATCH /servicios/:id (id numérico o id_servicio) */
  actualizar(id, cambios) {
    return apiRequest(`/servicios/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: cambios,
    });
  },

  /** PATCH /servicios/:id/valor-servicio */
  cambiarValorServicio(id, valorServicio) {
    return apiRequest(
      `/servicios/${encodeURIComponent(id)}/valor-servicio`,
      {
        method: 'PATCH',
        body: { valor_servicio: valorServicio },
      },
    );
  },

  /** GET /servicios/:id (id numérico o id_servicio) */
  obtener(id) {
    return apiRequest(`/servicios/${encodeURIComponent(id)}`);
  },

  /** POST /servicios/calcular-servicio */
  calcular(idServicio, forzar = true) {
    return apiRequest('/servicios/calcular-servicio', {
      method: 'POST',
      body: { id_servicio: idServicio, forzar },
    });
  },

  /**
   * POST /servicios/resolver-servicio
   * Resuelve tipo de vehículo y puntos de recorrido del servicio (en orden).
   */
  resolver(idServicio) {
    return apiRequest('/servicios/resolver-servicio', {
      method: 'POST',
      body: { id_servicio: idServicio },
    });
  },

  /**
   * POST /servicios/facturar
   * Pasa a FACTU los servicios del rango, del id indicado o de la selección
   * (`ids_servicio`) que cumplan las condiciones y guarda el número y método
   * de factura/pago.
   * @param {{
   *   desde?: string,
   *   hasta?: string,
   *   usuario?: string,
   *   id_servicio?: string|number,
   *   ids_servicio?: string[],
   *   numero_factura: string,
   *   metodo?: string,
   * }} datos
   */
  facturar(datos = {}) {
    return apiRequest('/servicios/facturar', {
      method: 'POST',
      body: datos,
    });
  },

  /** POST /servicios/tarificar-servicio */
  tarificar(idServicio, { forzar = true } = {}) {
    return apiRequest('/servicios/tarificar-servicio', {
      method: 'POST',
      body: {
        id_servicio: idServicio,
        forzar,
      },
    });
  },

  /** POST /servicios/aceptar-mes */
  aceptarMes(mes) {
    return apiRequest('/servicios/aceptar-mes', {
      method: 'POST',
      body: { mes, campoFecha: 'fecha_finalizado' },
    });
  },

  /**
   * POST /servicios/aceptar-servicios
   * Acepta los servicios seleccionados con las mismas reglas que aceptar-mes.
   * @param {string[]} idsServicio `id_servicio` seleccionados (1–200, únicos).
   */
  aceptarSeleccion(idsServicio = []) {
    return apiRequest('/servicios/aceptar-servicios', {
      method: 'POST',
      body: { ids_servicio: idsServicio },
    });
  },

  /** POST /servicios/:id/aceptar */
  aceptar(id) {
    return apiRequest(
      `/servicios/${encodeURIComponent(id)}/aceptar`,
      { method: 'POST', body: {} },
    );
  },

  /** POST /servicios/:id/comentarios */
  agregarComentario(id, texto) {
    return apiRequest(
      `/servicios/${encodeURIComponent(id)}/comentarios`,
      { method: 'POST', body: { texto } },
    );
  },

  /** POST /servicios/:id/validar-importes */
  validarImportes(id) {
    return apiRequest(
      `/servicios/${encodeURIComponent(id)}/validar-importes`,
      { method: 'POST', body: {} },
    );
  },

  /**
   * POST /servicios/validar-importes
   * Valida los importes de los servicios seleccionados con las reglas del
   * detalle (rol del propietario, estado y no validado).
   * @param {string[]} idsServicio `id_servicio` seleccionados (1–200, únicos).
   */
  validarImportesSeleccion(idsServicio = []) {
    return apiRequest('/servicios/validar-importes', {
      method: 'POST',
      body: { ids_servicio: idsServicio },
    });
  },

  /** POST /servicios/tarificar-kms */
  tarificarKms(id, kmsTarifa, kmsManual) {
    return apiRequest('/servicios/tarificar-kms', {
      method: 'POST',
      body: {
        id: Number(id),
        kmsTarifa,
        kmsManual: Number(kmsManual),
      },
    });
  },

  /** GET /servicios/origen?expediente=...&plataforma=... */
  origen(expediente, plataforma) {
    const params = new URLSearchParams();
    appendQuery(params, { expediente, plataforma });
    return apiRequest(`/servicios/origen?${params}`);
  },
};

export const usuariosService = {
  /** GET /usuarios */
  listar() {
    return apiRequest('/usuarios');
  },

  /** GET /usuarios/remotos/:plataforma (efiweb | invesfleet) */
  remotos(plataforma) {
    return apiRequest(`/usuarios/remotos/${encodeURIComponent(plataforma)}`);
  },

  /** GET /usuarios/:id (por id_us_interno) */
  obtener(idUsInterno) {
    return apiRequest(`/usuarios/${encodeURIComponent(idUsInterno)}`);
  },

  /** POST /usuarios */
  crear(datos = {}) {
    return apiRequest('/usuarios', {
      method: 'POST',
      body: datos,
    });
  },

  /** PATCH /usuarios/:id (por id_us_interno) */
  actualizar(idUsInterno, cambios = {}) {
    return apiRequest(`/usuarios/${encodeURIComponent(idUsInterno)}`, {
      method: 'PATCH',
      body: cambios,
    });
  },

  /**
   * POST /usuarios/:id/reset-password
   * Elimina la contraseña y revoca las sesiones del usuario.
   */
  restablecerPassword(idUsInterno) {
    return apiRequest(
      `/usuarios/${encodeURIComponent(idUsInterno)}/reset-password`,
      { method: 'POST', body: {} },
    );
  },
};

export const dashboardService = {
  /**
   * GET /dashboard/actividad-mensual?anio=YYYY
   * Agregado anual de servicios e importes por mes.
   */
  actividadMensual(anio) {
    const params = new URLSearchParams();
    appendQuery(params, { anio });
    return apiRequest(`/dashboard/actividad-mensual?${params}`);
  },

  /**
   * GET /dashboard/resumen-mes?mes=YYYY-MM
   * Totales y series diarias del mes para los KPI y la actividad diaria.
   */
  resumenMes(mes) {
    const params = new URLSearchParams();
    appendQuery(params, { mes });
    return apiRequest(`/dashboard/resumen-mes?${params}`);
  },
};

export const notificacionesService = {
  /**
   * GET /notificaciones?estado=&tipo=&pagina=&limite=
   * @param {{estado?: string, tipo?: string, pagina?: number, limite?: number}} filtros
   */
  listar(filtros = {}) {
    const params = new URLSearchParams();
    appendQuery(params, filtros);
    const suffix = params.toString() ? `?${params}` : '';
    return apiRequest(`/notificaciones${suffix}`);
  },

  /** GET /notificaciones/contador */
  contador() {
    return apiRequest('/notificaciones/contador');
  },

  /**
   * PATCH /notificaciones/:id
   * @param {number|string} id
   * @param {{leida?: boolean, gestionada?: boolean}} cambios
   */
  actualizar(id, cambios = {}) {
    return apiRequest(`/notificaciones/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: cambios,
    });
  },

  /**
   * PATCH /notificaciones/lote
   * @param {Array<number|string>} ids
   * @param {{leida?: boolean, gestionada?: boolean}} cambios
   */
  actualizarLote(ids = [], cambios = {}) {
    return apiRequest('/notificaciones/lote', {
      method: 'PATCH',
      body: { ids, ...cambios },
    });
  },

  /**
   * POST /notificaciones/eliminar
   * @param {Array<number|string>} ids
   */
  eliminar(ids = []) {
    return apiRequest('/notificaciones/eliminar', {
      method: 'POST',
      body: { ids },
    });
  },
};

export const schedulerService = {
  /** GET /scheduler */
  obtener() {
    return apiRequest('/scheduler');
  },

  /** GET /scheduler/estado */
  estado() {
    return apiRequest('/scheduler/estado');
  },

  /** PUT /scheduler/config */
  guardarConfig(config) {
    return apiRequest('/scheduler/config', {
      method: 'PUT',
      body: config,
    });
  },

  /** POST /scheduler/iniciar */
  iniciar() {
    return apiRequest('/scheduler/iniciar', {
      method: 'POST',
      body: {},
    });
  },

  /** POST /scheduler/detener */
  detener() {
    return apiRequest('/scheduler/detener', {
      method: 'POST',
      body: {},
    });
  },

  /** POST /scheduler/reiniciar */
  reiniciar() {
    return apiRequest('/scheduler/reiniciar', {
      method: 'POST',
      body: {},
    });
  },
};

export const jobsService = {
  /**
   * POST /jobs
   * @param {{ tipo: string, fini?: string, ffin?: string }} payload
   */
  create(payload) {
    return apiRequest('/jobs', { method: 'POST', body: payload });
  },

  /** GET /jobs/:id */
  get(id) {
    return apiRequest(`/jobs/${id}`);
  },

  /**
   * GET /jobs/registros
   * Historial paginado de `dashboard_jobs` (sin `salida`) con filtros por tipo,
   * estado y rango de fechas sobre `inicio`.
   * @param {{
   *   pagina?: number,
   *   limite?: number,
   *   tipo?: string,
   *   estado?: string,
   *   desde?: string,
   *   hasta?: string,
   * }} filtros
   */
  registros(filtros = {}) {
    const params = new URLSearchParams();
    appendQuery(params, filtros);
    const suffix = params.toString() ? `?${params}` : '';
    return apiRequest(`/jobs/registros${suffix}`);
  },

  /** DELETE /jobs/:id (solo ADMIN; jobs terminales) */
  eliminar(id) {
    return apiRequest(`/jobs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  /** POST /jobs/eliminar (solo ADMIN; jobs terminales) */
  eliminarSeleccionados(ids = []) {
    return apiRequest('/jobs/eliminar', {
      method: 'POST',
      body: { ids },
    });
  },

  /** POST /jobs/:id/cancelar */
  cancel(id) {
    return apiRequest(`/jobs/${id}/cancelar`, { method: 'POST' });
  },

  /**
   * URL del SSE de logs. Requiere cookie de sesión: el usuario la recibe al
   * hacer login y se envía con `withCredentials`.
   */
  streamUrl(id) {
    return `${API_BASE_URL}/jobs/${id}/stream`;
  },
};
