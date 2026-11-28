import { computed, reactive } from 'vue';
import {
  authService,
  setAccessToken,
  setUnauthorizedHandler,
} from '@/services/api';

/**
 * Sesión de la plataforma.
 *
 * - El login es real contra `POST /api/auth/login` (tabla `usuarios`).
 * - El token se guarda en localStorage (`Recordarme`) o sessionStorage. La
 *   cookie `dv_session` la fija la API y es la que usa el SSE de los workers.
 * - "Recordarme" guarda SOLO el email en localStorage para precargar el
 *   formulario en futuras sesiones. Nunca se guarda la contraseña.
 * - Con una contraseña temporal (`mustChangePassword`), la contraseña se
 *   conserva en memoria solo hasta cambiarla; jamás en localStorage.
 */
const SESSION_KEY = 'dv_auth_session';
const REMEMBER_EMAIL_KEY = 'dv_remember_email';

/** Contraseña temporal del login actual. Solo en memoria. */
let pendingPassword = '';

function parseJson(raw) {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readSession() {
  if (typeof window === 'undefined') return null;

  return (
    parseJson(localStorage.getItem(SESSION_KEY)) ??
    parseJson(sessionStorage.getItem(SESSION_KEY))
  );
}

function clearStorages() {
  if (typeof window === 'undefined') return;

  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

const initialSession = readSession();

if (initialSession?.token) {
  setAccessToken(initialSession.token);
}

const state = reactive({
  user: initialSession?.user ?? null,
  token: initialSession?.token ?? null,
  remember: typeof window !== 'undefined' && Boolean(localStorage.getItem(SESSION_KEY)),
  loading: false,
  error: '',
  initialized: false,
});

let sessionPromise = null;

function persistSession() {
  clearStorages();

  if (state.user && state.token) {
    const storage = state.remember ? localStorage : sessionStorage;
    storage.setItem(
      SESSION_KEY,
      JSON.stringify({ user: state.user, token: state.token }),
    );
  }
}

function applySession({ token, user }, remember) {
  state.token = token || null;
  state.user = user ?? null;
  state.remember = Boolean(remember);
  setAccessToken(state.token);
  persistSession();
}

function clearSession() {
  state.user = null;
  state.token = null;
  state.error = '';
  pendingPassword = '';
  setAccessToken(null);
  clearStorages();
}

// Si una petición autenticada devuelve 401, cerramos la sesión local.
setUnauthorizedHandler(() => {
  clearSession();
});

/** Email recordado en el navegador (solo el email). */
export function getRememberedEmail() {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
}

/** Guarda o borra el email recordado. */
export function setRememberedEmail(email) {
  if (typeof window === 'undefined') return;

  if (email) {
    localStorage.setItem(REMEMBER_EMAIL_KEY, email);
  } else {
    localStorage.removeItem(REMEMBER_EMAIL_KEY);
  }
}

/** Devuelve la contraseña temporal guardada en memoria (login actual). */
export function getPendingPassword() {
  return pendingPassword;
}

/** Borra la contraseña temporal de memoria. */
export function clearPendingPassword() {
  pendingPassword = '';
}

/**
 * Marca la contraseña como definitiva en la sesión local sin depender de una
 * petición extra. Se usa tras `POST /auth/cambiar-password` para que un fallo
 * de red en `/auth/me` no deje al usuario atrapado en la pantalla de cambio.
 */
export function markPasswordChanged() {
  if (state.user) {
    state.user.mustChangePassword = false;
    persistSession();
  }

  pendingPassword = '';
}

/**
 * Restaura y valida la sesión contra `GET /auth/me`.
 * Solo se ejecuta una vez por carga de página; el guard del router la espera.
 */
export function ensureSession() {
  if (sessionPromise) return sessionPromise;

  sessionPromise = (async () => {
    if (!state.token) {
      state.initialized = true;
      return;
    }

    try {
      const { user } = await authService.me();
      state.user = user;
      state.initialized = true;
      persistSession();
    } catch (error) {
      // Sesión caducada/revocada o usuario sin acceso.
      if (error?.status === 401 || error?.status === 403) {
        clearSession();
      }
      state.initialized = true;
    }
  })();

  return sessionPromise;
}

/**
 * Inicia sesión con email y contraseña.
 * @param {{ email: string, password: string, remember?: boolean }} credentials
 */
async function login({ email, password, remember = false }) {
  state.error = '';
  state.loading = true;

  try {
    const response = await authService.login({ email, password, remember });
    applySession(response, remember);
    setRememberedEmail(remember ? email : '');

    // Solo se conserva en memoria mientras el usuario debe cambiarla.
    pendingPassword = response.user?.mustChangePassword ? password : '';

    return state.user;
  } catch (error) {
    state.error = error.message || 'No se pudo iniciar sesión.';
    throw error;
  } finally {
    state.loading = false;
  }
}

async function logout() {
  try {
    await authService.logout();
  } catch {
    // Aunque falle la API, cerramos la sesión local.
  } finally {
    clearSession();
  }
}

export function isAuthenticated() {
  return Boolean(state.token && state.user);
}

/** `true` mientras la contraseña sea temporal (`pass_temporal`). */
export function mustChangePassword() {
  return Boolean(state.user?.mustChangePassword);
}

/**
 * Refresca el usuario desde `GET /auth/me` y actualiza la sesión persistida.
 * Se usa tras cambiar la contraseña temporal.
 * @returns {Promise<Object|null>}
 */
async function refreshUser() {
  const { user } = await authService.me();
  state.user = user ?? null;
  persistSession();
  return state.user;
}

/** `true` si el rol del usuario incluye la opción (o alguna de un array) en `menu_access`. */
export function hasMenuAccess(option) {
  if (!option) return true;

  const menu = state.user?.permissions?.menu_access;
  if (!Array.isArray(menu)) return false;

  if (Array.isArray(option)) {
    return option.some((opcion) => menu.includes(opcion));
  }

  return menu.includes(option);
}

export function useAuth() {
  return {
    state,
    user: computed(() => state.user),
    permissions: computed(() => state.user?.permissions ?? {}),
    options: computed(() => state.user?.options ?? {}),
    isAuthenticated: computed(() => isAuthenticated()),
    mustChangePassword: computed(() => mustChangePassword()),
    loading: computed(() => state.loading),
    error: computed(() => state.error),
    login,
    logout,
    refreshUser,
    hasMenuAccess,
  };
}
