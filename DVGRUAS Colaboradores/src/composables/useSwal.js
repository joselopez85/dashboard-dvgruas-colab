import { loadScript } from '@/composables/useScript';

/**
 * Wrapper único de SweetAlert2 para todo el proyecto.
 *
 * La librería vive en los assets de la plantilla y se carga de forma perezosa
 * la primera vez que se usa (no se incluye en el login ni en el dashboard si
 * no se necesita). El CSS se carga globalmente desde index.html.
 */
const SWAL_SCRIPT = '/assets/js/sweetalert/sweetalert2.min.js';

let loader = null;

const BRAND = {
  primary: '#293D8F',
  secondary: '#182451',
  danger: '#c7452c',
  neutral: '#6c757d',
};

function getSwal() {
  if (typeof window === 'undefined') return Promise.resolve(null);

  if (window.Sweetalert2) return Promise.resolve(window.Sweetalert2);

  if (!loader) {
    loader = loadScript(SWAL_SCRIPT)
      .then(() => window.Sweetalert2 ?? null)
      .catch(() => {
        loader = null;
        return null;
      });
  }

  return loader;
}

async function fallbackToast(icon, title, text) {
  const message = [title, text].filter(Boolean).join('\n');
  if (icon === 'error' || icon === 'warning') {
    window.alert(message);
  } else {
    console.info(`[${icon}] ${message}`);
  }
}

/**
 * Muestra un toast no bloqueante (por defecto en la esquina superior derecha).
 * @param {'success'|'error'|'warning'|'info'|'question'} icon
 * @param {string} title
 * @param {string} [text]
 * @param {{position?: string}} [options] Permite cambiar la posición
 *   (p. ej. `bottom-end`).
 */
export async function toast(icon, title, text = '', options = {}) {
  const Swal = await getSwal();

  if (!Swal) {
    fallbackToast(icon, title, text);
    return;
  }

  return Swal.fire({
    toast: true,
    position: options.position || 'top-end',
    icon,
    title,
    text,
    timer: 4500,
    timerProgressBar: true,
    showConfirmButton: false,
    customClass: { popup: 'dv-swal-toast' },
  });
}

export const toastSuccess = (title, text, options) =>
  toast('success', title, text, options);
export const toastError = (title, text, options) =>
  toast('error', title, text, options);
export const toastInfo = (title, text, options) =>
  toast('info', title, text, options);
export const toastWarning = (title, text, options) =>
  toast('warning', title, text, options);

/**
 * Diálogo de confirmación.
 * @param {{
 *   title: string,
 *   text?: string,
 *   html?: string,
 *   icon?: string,
 *   confirmText?: string,
 *   cancelText?: string,
 *   danger?: boolean,
 * }} options
 * @returns {Promise<boolean>}
 */
export async function confirm({
  title,
  text = '',
  html,
  icon = 'question',
  confirmText = 'Aceptar',
  cancelText = 'Cancelar',
  danger = false,
}) {
  const Swal = await getSwal();

  if (!Swal) {
    return window.confirm([title, text].filter(Boolean).join('\n\n'));
  }

  const result = await Swal.fire({
    icon,
    title,
    text: html ? undefined : text,
    html,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: danger,
    confirmButtonColor: danger ? BRAND.danger : BRAND.primary,
    cancelButtonColor: BRAND.neutral,
  });

  return Boolean(result.isConfirmed);
}

/**
 * Aviso modal (sin cancelar).
 * @param {string} icon
 * @param {string} title
 * @param {string} [text]
 */
export async function alert(icon, title, text = '') {
  const Swal = await getSwal();

  if (!Swal) {
    window.alert([title, text].filter(Boolean).join('\n\n'));
    return;
  }

  return Swal.fire({
    icon,
    title,
    text,
    confirmButtonText: 'Entendido',
    confirmButtonColor: BRAND.primary,
  });
}

export { BRAND as SWAL_BRAND };
