import { computed } from 'vue';
import { config } from '../../config';
import { useAuth } from '@/stores/auth';

/**
 * Configuración del Panel con origen remoto y fallback local.
 *
 * `POST /auth/login` y `GET /auth/me` devuelven `user.dashboardPanel`.
 * Si el backend no lo envía, se usa `config.panel` del `config.js` local.
 */
export function usePanelConfig() {
  const { user } = useAuth();

  const panel = computed(() => {
    const local = config.panel ?? {};
    const remoto = user.value?.dashboardPanel ?? {};

    return {
      ...local,
      ...remoto,
      titulo: {
        ...(local.titulo ?? {}),
        ...(remoto.titulo ?? {}),
      },
      servicios: {
        ...(local.servicios ?? {}),
        ...(remoto.servicios ?? {}),
      },
      importes: {
        ...(local.importes ?? {}),
        ...(remoto.importes ?? {}),
      },
      actividad: {
        ...(local.actividad ?? {}),
        ...(remoto.actividad ?? {}),
        colores: {
          ...(local.actividad?.colores ?? {}),
          ...(remoto.actividad?.colores ?? {}),
        },
      },
      distribucion: {
        ...(local.distribucion ?? {}),
        ...(remoto.distribucion ?? {}),
        colores: Array.isArray(remoto.distribucion?.colores)
          ? remoto.distribucion.colores
          : local.distribucion?.colores ?? [],
      },
      serviciosPorCliente: {
        ...(local.serviciosPorCliente ?? {}),
        ...(remoto.serviciosPorCliente ?? {}),
      },
    };
  });

  /** Roles que requieren importes validados, con fallback local. */
  const rolesValidacion = computed(() => {
    const remotos =
      panel.value.servicios?.rolesNecesitanValidacionParaVerImporte;

    if (Array.isArray(remotos)) return remotos;

    return config.servicios?.rolesNecesitanValidacionParaVerImporte ?? [];
  });

  return { panel, rolesValidacion };
}
