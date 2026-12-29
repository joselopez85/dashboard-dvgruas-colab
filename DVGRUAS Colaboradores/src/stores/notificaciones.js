import { reactive } from 'vue';
import { notificacionesService } from '@/services/api';

/**
 * Estado compartido de notificaciones: contador y últimas no leídas para la
 * campana de la cabecera.
 */
const state = reactive({
  contador: {
    total: 0,
    no_leidas: 0,
    leidas: 0,
    gestionadas: 0,
  },
  recientes: [],
  cargando: false,
  error: '',
});

let peticion = 0;

export function useNotificacionesState() {
  return state;
}

/**
 * Recarga contador y últimas notificaciones no leídas.
 * @param {{silencioso?: boolean}} [opciones]
 */
export async function cargarNotificaciones({ silencioso = false } = {}) {
  const numero = ++peticion;

  if (!silencioso) state.cargando = true;
  state.error = '';

  try {
    const [contador, lista] = await Promise.all([
      notificacionesService.contador(),
      notificacionesService.listar({
        estado: 'no_leidas',
        limite: 5,
      }),
    ]);

    if (numero !== peticion) return;

    state.contador = {
      total: Number(contador?.total) || 0,
      no_leidas: Number(contador?.no_leidas) || 0,
      leidas: Number(contador?.leidas) || 0,
      gestionadas: Number(contador?.gestionadas) || 0,
    };
    state.recientes = Array.isArray(lista?.items) ? lista.items : [];
  } catch (error) {
    if (numero !== peticion) return;

    state.error =
      error?.body?.message ||
      error?.message ||
      'No se pudieron cargar las notificaciones.';
  } finally {
    if (numero === peticion) state.cargando = false;
  }
}

/** Fuerza una recarga silenciosa (tras marcar leída/gestionada, etc.). */
export function refrescarNotificaciones() {
  return cargarNotificaciones({ silencioso: true });
}
