import { computed, ref } from 'vue';
import {
  esCopiaCoordinador,
  esServicioPlus,
  importeValidado,
} from '@/config/servicios';
import { BRAND } from '@/config/theme';
import { dashboardService, serviciosService } from '@/services/api';
import { useAuth } from '@/stores/auth';
import { usePanelConfig } from '@/stores/panelConfig';

const LIMITE_API = 200;
const MESES = [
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
];

function crearActividadVacia() {
  return {
    months: [...MESES],
    services: Array(12).fill(0),
    amounts: Array(12).fill(0),
  };
}

/** Devuelve siempre un array de campos válidos. */
function listaCampos(valor) {
  const lista = Array.isArray(valor) ? valor : [valor];
  return lista
    .map((campo) => String(campo ?? '').trim())
    .filter(Boolean);
}

/** Índice de mes (0-11) a partir de `fecha_finalizado`. */
function indiceMes(fecha) {
  const texto = String(fecha ?? '').slice(0, 10);
  const mes = Number(texto.slice(5, 7));
  return mes >= 1 && mes <= 12 ? mes - 1 : -1;
}

/** Normaliza una serie de 12 valores. */
function normalizarSerie(valor) {
  return Array.from({ length: 12 }, (_, indice) =>
    Number(Array.isArray(valor) ? valor[indice] : 0) || 0,
  );
}

/** Respuesta válida del endpoint agregado de actividad mensual. */
function esRespuestaAgregada(datos) {
  return Boolean(
    datos &&
      Array.isArray(datos.servicios) &&
      Array.isArray(datos.importes),
  );
}

/**
 * Actividad mensual del año seleccionado:
 * cantidad de servicios e importes por mes.
 */
export function useDashboardActividadAnual() {
  const { user } = useAuth();
  const { panel: panelConfig, rolesValidacion } = usePanelConfig();
  const anio = ref(new Date().getFullYear());
  const actividad = ref(crearActividadVacia());
  const cargando = ref(false);
  const error = ref('');
  const cache = new Map();

  const puedeVerImporte = computed(
    () => user.value?.options?.ver_valor_servicio !== false,
  );

  const opcionesActividad = computed(() => {
    const opciones = panelConfig.value.actividad ?? {};
    const importes = panelConfig.value.importes ?? {};
    const rol = String(user.value?.role ?? '').toUpperCase();
    const protegidos = new Set(
      (rolesValidacion.value ?? []).map((item) =>
        String(item).toUpperCase(),
      ),
    );
    const mostrarImportes =
      puedeVerImporte.value ||
      opciones.ocultarImportesSinPermiso === false;

    return {
      colores: {
        servicios: opciones.colores?.servicios ?? BRAND.primary,
        aceptados: opciones.colores?.aceptados ?? '#3EB95F',
        importes: opciones.colores?.importes ?? BRAND.accent,
      },
      moneda: importes.moneda ?? '€',
      decimales: Number(importes.decimales ?? 2),
      mostrarImportes,
      notaValidacion:
        puedeVerImporte.value && protegidos.has(rol)
          ? opciones.notaValidacion ?? ''
          : '',
    };
  });

  function claveCache(valorAnio) {
    return `${user.value?.id ?? 'anon'}|${valorAnio}`;
  }

  async function cargar(valorAnio = anio.value, { forzar = false } = {}) {
    const anioValido = Number(valorAnio) || new Date().getFullYear();

    anio.value = anioValido;
    error.value = '';

    const clave = claveCache(anioValido);
    if (!forzar && cache.has(clave)) {
      actividad.value = cache.get(clave);
      return actividad.value;
    }

    cargando.value = true;

    try {
      // Endpoint agregado: una sola consulta para todo el año.
      let agregada = null;

      try {
        const datos = await dashboardService.actividadMensual(anioValido);
        if (esRespuestaAgregada(datos)) agregada = datos;
      } catch (err) {
        // 404 mientras el backend aún no tiene el endpoint: fallback.
        if (err?.status !== 404) throw err;
      }

      if (agregada) {
        const datosActividad = {
          months: [...MESES],
          services: normalizarSerie(agregada.servicios),
          amounts: normalizarSerie(agregada.importes),
        };

        cache.set(clave, datosActividad);
        actividad.value = datosActividad;
        return datosActividad;
      }

      const opcionesServicios = panelConfig.value.servicios ?? {};
      const opcionesImportes = panelConfig.value.importes ?? {};
      const rol = String(user.value?.role ?? '').toUpperCase();
      const esAdmin = rol === 'ADMIN';
      const adminVeTodos =
        opcionesServicios.adminVeTodos !== false && esAdmin;
      const estadosServicios = new Set(
        (opcionesServicios.excluirEstados ?? []).map((estado) =>
          String(estado).toUpperCase(),
        ),
      );
      const rolesIncluirCopias = new Set(
        (opcionesServicios.rolesIncluirCopias ?? []).map((item) =>
          String(item).toUpperCase(),
        ),
      );
      const incluirCopias = rolesIncluirCopias.has(rol);
      const filtrosBase = {
        desde_fin: `${anioValido}-01-01 00:00:00`,
        hasta_fin: `${anioValido}-12-31 23:59:59`,
        limite: LIMITE_API,
      };

      if (!adminVeTodos && user.value?.id) {
        filtrosBase.usuario = user.value.id;
      }

      const filas = [];
      let pagina = 1;
      let totalApi = 0;

      do {
        const datos = await serviciosService.listar({
          ...filtrosBase,
          pagina,
        });
        const items = Array.isArray(datos?.items) ? datos.items : [];

        filas.push(...items);
        totalApi = Number(datos?.total ?? filas.length);

        if (items.length === 0 || filas.length >= totalApi) break;
        pagina += 1;
      } while (pagina <= 1000);

      const servicios = Array(12).fill(0);
      const importes = Array(12).fill(0);

      filas.forEach((fila) => {
        const mes = indiceMes(fila?.fecha_finalizado);
        const estado = String(
          fila?.estado_servicio ?? '',
        ).toUpperCase();

        if (mes >= 0) {
          const esServicioValido =
            !esServicioPlus(fila) &&
            (incluirCopias || !esCopiaCoordinador(fila)) &&
            !estadosServicios.has(estado);

          if (esServicioValido) servicios[mes] += 1;
        }
      });

      if (puedeVerImporte.value) {
        const rolesExcluirPlusCopias = new Set(
          (opcionesImportes.rolesExcluirPlusCopias ?? []).map((item) =>
            String(item).toUpperCase(),
          ),
        );
        const excluirPlusCopias = rolesExcluirPlusCopias.has(rol);
        const estadosImporte = new Set(
          (
            opcionesImportes.excluirEstados ??
            opcionesServicios.excluirEstados ??
            []
          ).map((estado) => String(estado).toUpperCase()),
        );
        const rolesProtegidos = new Set(
          (rolesValidacion.value ?? []).map((item) =>
            String(item).toUpperCase(),
          ),
        );
        const exigeValidacion =
          opcionesImportes.exigirValidacionEnRolesProtegidos !== false &&
          rolesProtegidos.has(rol);
        const camposImporte = listaCampos(
          opcionesImportes.camposPorRol?.[rol] ??
            opcionesImportes.camposPorRol?.DEFAULT ??
            'valor_servicio',
        );

        filas.forEach((fila) => {
          const mes = indiceMes(fila?.fecha_finalizado);
          const estado = String(
            fila?.estado_servicio ?? '',
          ).toUpperCase();

          if (mes < 0) return;
          if (estadosImporte.has(estado)) return;
          if (
            excluirPlusCopias &&
            (esServicioPlus(fila) || esCopiaCoordinador(fila))
          ) {
            return;
          }
          if (exigeValidacion && !importeValidado(fila)) return;

          importes[mes] += camposImporte.reduce(
            (suma, campo) => suma + (Number(fila?.[campo]) || 0),
            0,
          );
        });
      }

      const datosActividad = {
        months: [...MESES],
        services: servicios,
        amounts: importes,
      };

      cache.set(clave, datosActividad);
      actividad.value = datosActividad;
      return datosActividad;
    } catch (err) {
      error.value =
        err?.message || 'No se pudo cargar la actividad mensual.';
      actividad.value = crearActividadVacia();
      return actividad.value;
    } finally {
      cargando.value = false;
    }
  }

  function cambiarAnio(valorAnio) {
    return cargar(valorAnio);
  }

  return {
    anio,
    actividad,
    opcionesActividad,
    cargando,
    error,
    cargar,
    cambiarAnio,
  };
}
