import { loadScripts } from './useScript';

/**
 * Datepicker de la plantilla Admiro (Air Datepicker).
 *
 * La plantilla solo incluye el locale inglés. Aquí registramos el español en
 * tiempo de ejecución (sin modificar `public/assets/`) y usamos el formato
 * `dd-mm-yyyy`, que es el que espera la API en `fini` y `ffin`.
 */
const DATEPICKER_SCRIPTS = [
  '/assets/js/datepicker/date-picker/datepicker.js',
  '/assets/js/datepicker/date-picker/datepicker.en.js',
];

const ES_LOCALE = {
  days: [
    'Domingo',
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
  ],
  daysShort: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  daysMin: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
  months: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
  monthsShort: [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ],
  today: 'Hoy',
  clear: 'Limpiar',
  dateFormat: 'dd-mm-yyyy',
  timeFormat: 'hh:ii',
  firstDay: 1,
};

let loader = null;

/**
 * Carga el datepicker y registra el locale español.
 * @returns {Promise<any>} jQuery
 */
export function loadDatepicker() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Sin DOM'));

  if (!loader) {
    loader = loadScripts(DATEPICKER_SCRIPTS)
      .then(() => {
        const $ = window.jQuery;

        if (!$?.fn?.datepicker) {
          throw new Error('El datepicker no está disponible.');
        }

        $.fn.datepicker.language.es = ES_LOCALE;
        return $;
      })
      .catch((error) => {
        loader = null;
        throw error;
      });
  }

  return loader;
}

/** Formatea una fecha como `dd-mm-yyyy`. */
export function formatDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${day}-${month}-${date.getFullYear()}`;
}

/** Fecha de hoy en `dd-mm-yyyy`. */
export function todayValue() {
  return formatDate(new Date());
}

/**
 * Convierte `dd-mm-yyyy` en Date.
 * @param {string} value
 * @returns {Date|null}
 */
export function parseDate(value) {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(value || '').trim());

  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }

  return date;
}

/** Compara dos fechas `dd-mm-yyyy`. Devuelve null si alguna no es válida. */
export function compareDates(from, to) {
  const first = parseDate(from);
  const second = parseDate(to);

  if (!first || !second) return null;

  return first.getTime() - second.getTime();
}
