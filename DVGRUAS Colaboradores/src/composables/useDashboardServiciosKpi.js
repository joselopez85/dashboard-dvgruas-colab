import { computed, ref } from "vue";
import {
  esCopiaCoordinador,
  esServicioPlus,
  importeValidado,
} from "@/config/servicios";
import { BRAND } from "@/config/theme";
import { dashboardService, serviciosService } from "@/services/api";
import { useAuth } from "@/stores/auth";
import { usePanelConfig } from "@/stores/panelConfig";

const LIMITE_API = 200;

/** Periodo actual en formato `YYYY-MM`. */
export function periodoActual(fecha = new Date()) {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}`;
}

/** Etiqueta legible del periodo, por ejemplo `Diciembre 2026`. */
export function etiquetaPeriodo(periodo) {
  const [anio, mes] = String(periodo ?? "")
    .split("-")
    .map((valor) => Number(valor));

  if (!anio || !mes) return periodo;

  const texto = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(new Date(anio, mes - 1, 1));

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Etiqueta corta del periodo, por ejemplo `Dic. de 2026`. */
export function etiquetaPeriodoCorta(periodo) {
  const MESES_CORTOS = [
    "Ene.",
    "Feb.",
    "Mar.",
    "Abr.",
    "May.",
    "Jun.",
    "Jul.",
    "Ago.",
    "Sep.",
    "Oct.",
    "Nov.",
    "Dic.",
  ];
  const [anio, mes] = String(periodo ?? "").split("-");
  const indice = Number(mes) - 1;
  const nombre = MESES_CORTOS[indice] ?? mes;

  return `${nombre} de ${anio}`;
}

/** Días naturales del mes de `YYYY-MM`. */
function diasDelMes(periodo) {
  const [anio, mes] = String(periodo)
    .split("-")
    .map((valor) => Number(valor));

  return new Date(anio, mes, 0).getDate();
}

/** Normaliza una serie diaria a la longitud del mes. */
function normalizarPorDia(valor, dias) {
  return Array.from({ length: dias }, (_, indice) =>
    Number(Array.isArray(valor) ? valor[indice] : 0) || 0,
  );
}

/** `true` si el servicio tiene `otros_parametros.aceptacion`. */
function esServicioAceptado(fila) {
  const aceptacion = fila?.otros_parametros?.aceptacion;

  if (aceptacion === true || aceptacion === "true") return true;
  if (!aceptacion || typeof aceptacion !== "object") return false;

  return Object.keys(aceptacion).length > 0;
}

/** Respuesta válida del endpoint agregado mensual. */
function esResumenValido(datos) {
  return Boolean(
    datos &&
      datos.servicios &&
      Array.isArray(datos.servicios.porDia) &&
      datos.importes &&
      Array.isArray(datos.importes.porDia),
  );
}

/** Devuelve siempre un array de campos válidos. */
function listaCampos(valor) {
  const lista = Array.isArray(valor) ? valor : [valor];

  return lista.map((campo) => String(campo ?? "").trim()).filter(Boolean);
}

/** Formato monetario con el símbolo configurado en `panel.importes`. */
function formatearMoneda(valor, opciones = {}) {
  const decimales = Number(opciones.decimales ?? 2);
  const moneda = opciones.moneda ?? "€";
  const numero = new Intl.NumberFormat("es-ES", {
    useGrouping: true,
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(Number(valor) || 0);

  return `${numero} ${moneda}`;
}

/** KPI de servicios realizados del periodo. */
function crearKpi(periodo, series, total, promedio = 0) {
  const promedioTexto = new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: 2,
  }).format(promedio);

  return {
    id: "services",
    title: "Servicios realizados",
    subtitle: etiquetaPeriodo(periodo),
    chartId: "bitcoin-chart",
    color: BRAND.primary,
    series,
    stats: [
      {
        icon: "iconly-Document",
        value: `${total} servicio${total === 1 ? "" : "s"}`,
      },
      {
        icon: "iconly-Chart",
        value: `${promedioTexto} promedio`,
      },
    ],
  };
}

function kpiVacio(periodo) {
  return crearKpi(periodo, [0], 0);
}

/** KPI de importe generado del periodo. */
function crearKpiImporte(periodo, series, total, promedio, opciones = {}) {
  const sinPermiso = opciones.sinPermiso === true;
  const valor = (importe) =>
    sinPermiso ? "—" : formatearMoneda(importe, opciones);

  return {
    id: "amount",
    title: "Importe generado",
    subtitle: etiquetaPeriodo(periodo),
    chartId: "ripple-chart",
    color: BRAND.accent,
    series,
    note: opciones.nota ?? "",
    stats: [
      {
        icon: "iconly-Wallet",
        value: valor(total),
      },
      {
        icon: "iconly-Chart",
        value: sinPermiso ? "—" : `Promedio: ${valor(promedio)}`,
      },
    ],
  };
}

function kpiImporteVacio(
  periodo,
  sinPermiso = false,
  opciones = {},
) {
  return crearKpiImporte(periodo, [0], 0, 0, {
    ...opciones,
    sinPermiso,
  });
}

/**
 * KPIs de servicios e importes por mes.
 *
 * Los servicios excluyen PLUS, copias y `panel.servicios.excluirEstados`.
 * Los importes aplican `panel.importes` según el rol autenticado.
 */
export function useDashboardServiciosKpi() {
  const { user } = useAuth();
  const { panel: panelConfig, rolesValidacion } = usePanelConfig();
  const sinPermisoImporte = () =>
    user.value?.options?.ver_valor_servicio === false;
  const periodo = ref(periodoActual());
  const kpi = ref(kpiVacio(periodo.value));
  const kpiImporte = ref(
    kpiImporteVacio(
      periodo.value,
      sinPermisoImporte(),
      panelConfig.value.importes,
    ),
  );
  const diasIniciales = diasDelMes(periodo.value);
  const diasMes = ref(diasIniciales);
  const seriesDiariasServicios = ref(Array(diasIniciales).fill(0));
  const seriesDiariasActividad = ref(Array(diasIniciales).fill(0));
  const seriesDiariasAceptados = ref(Array(diasIniciales).fill(0));
  const seriesDiariasImportes = ref(Array(diasIniciales).fill(0));
  const seriesDiariasImportesActividad = ref(
    Array(diasIniciales).fill(0),
  );
  const distribucionTipos = ref([]);
  const serviciosPorCliente = ref([]);
  const cargando = ref(false);
  const error = ref("");
  const cache = new Map();

  /** Segmentos listos para el donut y la leyenda. */
  const distribucionGrafico = computed(() => {
    const opciones = panelConfig.value.distribucion ?? {};
    const colores = Array.isArray(opciones.colores) && opciones.colores.length
      ? opciones.colores
      : ["#293D8F", "#ED8B31", "#3EB95F", "#02A2B9", "#E74B2B"];
    const maxSegmentos = Math.max(
      1,
      Number(opciones.maxSegmentos ?? 7),
    );
    const agruparResto = opciones.agruparResto !== false;
    const datos = (Array.isArray(distribucionTipos.value)
      ? distribucionTipos.value
      : []
    )
      .map((item) => ({
        tipo: String(item?.tipo ?? "-UND-"),
        cantidad: Number(item?.cantidad) || 0,
      }))
      .filter((item) => item.cantidad > 0)
      .sort(
        (a, b) =>
          b.cantidad - a.cantidad || a.tipo.localeCompare(b.tipo, "es"),
      );
    const principales =
      agruparResto && datos.length > maxSegmentos
        ? datos.slice(0, maxSegmentos)
        : datos;
    const resto = datos
      .slice(principales.length)
      .reduce((suma, item) => suma + item.cantidad, 0);
    const segmentos = principales.map((item, indice) => ({
      tipo: item.tipo,
      cantidad: item.cantidad,
      label: `${item.tipo} (${item.cantidad})`,
      value: item.cantidad,
      color: colores[indice % colores.length],
    }));

    if (resto > 0) {
      segmentos.push({
        tipo: "OTROS",
        cantidad: resto,
        label: `Otros (${resto})`,
        value: resto,
        color: opciones.colorOtros ?? "#8A94A6",
      });
    }

    return segmentos;
  });

  function claveCache(mes) {
    return `${user.value?.id ?? "anon"}|${mes}`;
  }

  async function cargar(mes = periodo.value, { forzar = false } = {}) {
    const periodoValido = /^\d{4}-\d{2}$/.test(String(mes))
      ? mes
      : periodoActual();

    periodo.value = periodoValido;
    error.value = "";

    const clave = claveCache(periodoValido);
    if (!forzar && cache.has(clave)) {
      const guardado = cache.get(clave);
      const diasGuardados =
        Number(guardado.diasMes) || diasDelMes(periodoValido);

      kpi.value = guardado.kpi;
      kpiImporte.value = guardado.importe;
      diasMes.value = diasGuardados;
      seriesDiariasServicios.value = Array.isArray(
        guardado.seriesDiariasServicios,
      )
        ? guardado.seriesDiariasServicios
        : Array(diasGuardados).fill(0);
      seriesDiariasAceptados.value = Array.isArray(
        guardado.seriesDiariasAceptados,
      )
        ? guardado.seriesDiariasAceptados
        : Array(diasGuardados).fill(0);
      seriesDiariasActividad.value = Array.isArray(
        guardado.seriesDiariasActividad,
      )
        ? guardado.seriesDiariasActividad
        : Array(diasGuardados).fill(0);
      seriesDiariasImportes.value = Array.isArray(
        guardado.seriesDiariasImportes,
      )
        ? guardado.seriesDiariasImportes
        : Array(diasGuardados).fill(0);
      seriesDiariasImportesActividad.value = Array.isArray(
        guardado.seriesDiariasImportesActividad,
      )
        ? guardado.seriesDiariasImportesActividad
        : Array(diasGuardados).fill(0);
      distribucionTipos.value = Array.isArray(guardado.distribucionTipos)
        ? guardado.distribucionTipos
        : [];
      serviciosPorCliente.value = Array.isArray(guardado.serviciosPorCliente)
        ? guardado.serviciosPorCliente
        : [];
      return guardado;
    }

    cargando.value = true;

    try {
      // Endpoint agregado: evita descargar todas las filas del mes.
      let resumen = null;

      try {
        const datos = await dashboardService.resumenMes(periodoValido);
        if (esResumenValido(datos)) resumen = datos;
      } catch (err) {
        // 404 mientras el backend aún no tiene el endpoint: fallback.
        if (err?.status !== 404) throw err;
      }

      if (resumen) {
        const dias = diasDelMes(periodoValido);
        const hoy = new Date();
        const esMesActual = periodoValido === periodoActual(hoy);
        const diasPromedio = esMesActual ? hoy.getDate() : dias;
        const serviciosDia = normalizarPorDia(
          resumen.servicios.porDia,
          dias,
        );
        const aceptadosDia = normalizarPorDia(
          resumen.servicios?.aceptados?.porDia,
          dias,
        );
        const actividadDia = normalizarPorDia(
          resumen.servicios?.porDiaFinalizado,
          dias,
        );
        const importesDia = normalizarPorDia(
          resumen.importes.porDia,
          dias,
        );
        const importesActividadDia = normalizarPorDia(
          resumen.importes?.porDiaFinalizado,
          dias,
        );
        // Los KPI y sus sparklines usan el campo de fecha configurado
        // (`panel.servicios.campoFechaKpi` y `panel.importes.campoFechaKpi`).
        // Por defecto, `fecha_finalizado`; la card 'Servicios por día' siempre
        // usa la serie de finalización.
        const usaFinalizadoServicios =
          panelConfig.value.servicios?.campoFechaKpi !== "fecha_expediente" &&
          Array.isArray(resumen.servicios?.porDiaFinalizado);
        const usaFinalizadoImportes =
          panelConfig.value.importes?.campoFechaKpi !== "fecha_expediente" &&
          Array.isArray(resumen.importes?.porDiaFinalizado);
        const serieServiciosKpi = usaFinalizadoServicios
          ? actividadDia
          : serviciosDia;
        const serieImportesKpi = usaFinalizadoImportes
          ? importesActividadDia
          : importesDia;
        const serie = esMesActual
          ? serieServiciosKpi.slice(0, hoy.getDate())
          : serieServiciosKpi;
        const serieImporte = esMesActual
          ? serieImportesKpi.slice(0, hoy.getDate())
          : serieImportesKpi;
        const sumaSerie = (valores) =>
          valores.reduce((total, valor) => total + valor, 0);
        const totalServicios = sumaSerie(serieServiciosKpi);
        const totalImporte = sumaSerie(serieImportesKpi);
        const promedio =
          diasPromedio > 0 ? totalServicios / diasPromedio : 0;
        const promedioImporte =
          diasPromedio > 0 ? totalImporte / diasPromedio : 0;
        const opcionesImportes = panelConfig.value.importes ?? {};
        const rol = String(user.value?.role ?? "").toUpperCase();
        const rolesProtegidos = new Set(
          (rolesValidacion.value ?? []).map((item) =>
            String(item).toUpperCase(),
          ),
        );
        const exigeValidacion =
          opcionesImportes.exigirValidacionEnRolesProtegidos !== false &&
          rolesProtegidos.has(rol);
        const puedeVerImporte =
          resumen.importes.visible !== false &&
          user.value?.options?.ver_valor_servicio !== false;
        const datosKpi = crearKpi(
          periodoValido,
          serie.length ? serie : [0],
          totalServicios,
          promedio,
        );
        const datosImporte = crearKpiImporte(
          periodoValido,
          serieImporte.length ? serieImporte : [0],
          totalImporte,
          promedioImporte,
          {
            ...opcionesImportes,
            sinPermiso: !puedeVerImporte,
            nota:
              puedeVerImporte && exigeValidacion
                ? "Solo importes validados"
                : "",
          },
        );
        const serviciosPorClienteDatos = Array.isArray(resumen.serviciosPorCliente)
          ? resumen.serviciosPorCliente
              .map((fila) => ({
                cliente: String(fila?.cliente ?? "").trim() || "Sin cliente",
                cantidad: Number(fila?.cantidad) || 0,
              }))
              .filter((fila) => fila.cantidad > 0)
          : [];
        const resultado = {
          kpi: datosKpi,
          importe: datosImporte,
          diasMes: dias,
          seriesDiariasServicios: serviciosDia,
          seriesDiariasActividad: actividadDia,
          seriesDiariasAceptados: aceptadosDia,
          seriesDiariasImportes: importesDia,
          seriesDiariasImportesActividad: importesActividadDia,
          distribucionTipos: Array.isArray(resumen.porTipo)
            ? resumen.porTipo.map((fila) => ({
                tipo: String(fila?.tipo ?? "-UND-"),
                cantidad: Number(fila?.cantidad) || 0,
              }))
            : [],
          serviciosPorCliente: serviciosPorClienteDatos,
        };

        cache.set(clave, resultado);
        kpi.value = datosKpi;
        kpiImporte.value = datosImporte;
        diasMes.value = dias;
        seriesDiariasServicios.value = serviciosDia;
        seriesDiariasActividad.value = actividadDia;
        seriesDiariasAceptados.value = aceptadosDia;
        seriesDiariasImportes.value = importesDia;
        seriesDiariasImportesActividad.value = importesActividadDia;
        distribucionTipos.value = resultado.distribucionTipos;
        serviciosPorCliente.value = serviciosPorClienteDatos;
        return resultado;
      }

      const opcionesServicios = panelConfig.value.servicios ?? {};
      const opcionesImportes = panelConfig.value.importes ?? {};
      const rol = String(user.value?.role ?? "").toUpperCase();
      const esAdmin = rol === "ADMIN";
      const adminVeTodos = opcionesServicios.adminVeTodos !== false && esAdmin;
      const estadosExcluidos = new Set(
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
        mes: periodoValido,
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

      const validas = filas.filter((fila) => {
        const estado = String(fila?.estado_servicio ?? "").toUpperCase();

        return (
          !esServicioPlus(fila) &&
          (incluirCopias || !esCopiaCoordinador(fila)) &&
          !estadosExcluidos.has(estado)
        );
      });

      // Distribución por tipo: incluye ANUL y excluye PLUS.
      const mapaDistribucion = new Map();

      filas.forEach((fila) => {
        if (esServicioPlus(fila)) return;
        if (!incluirCopias && esCopiaCoordinador(fila)) return;

        const tipo = String(fila?.tipo_servicio ?? "-UND-");
        mapaDistribucion.set(tipo, (mapaDistribucion.get(tipo) ?? 0) + 1);
      });

      const distribucion = [...mapaDistribucion.entries()]
        .map(([tipo, cantidad]) => ({ tipo, cantidad }))
        .sort(
          (a, b) =>
            b.cantidad - a.cantidad ||
            a.tipo.localeCompare(b.tipo, "es"),
        );

      const dias = diasDelMes(periodoValido);
      const porDia = Array(dias).fill(0);
      const porDiaActividad = Array(dias).fill(0);
      const porDiaAceptados = Array(dias).fill(0);

      /** Día del mes de `periodoValido`; 0 si la fecha no es de ese mes. */
      const diaDelPeriodo = (fecha) => {
        const texto = String(fecha ?? "").slice(0, 10);

        if (!texto.startsWith(`${periodoValido}-`)) return 0;

        const dia = Number(texto.slice(8, 10));

        return dia >= 1 && dia <= dias ? dia : 0;
      };

      validas.forEach((fila) => {
        const dia = diaDelPeriodo(fila?.fecha_expediente);

        if (dia) porDia[dia - 1] += 1;

        const diaFin = diaDelPeriodo(fila?.fecha_finalizado);

        if (diaFin) {
          porDiaActividad[diaFin - 1] += 1;

          if (esServicioAceptado(fila)) {
            porDiaAceptados[diaFin - 1] += 1;
          }
        }
      });

      // En el mes actual solo se dibujan los días transcurridos.
      const hoy = new Date();
      const esMesActual = periodoValido === periodoActual(hoy);
      const serieKpiBase =
        panelConfig.value.servicios?.campoFechaKpi === "fecha_expediente"
          ? porDia
          : porDiaActividad;
      const serie = esMesActual
        ? serieKpiBase.slice(0, hoy.getDate())
        : serieKpiBase;
      const diasPromedio = esMesActual ? hoy.getDate() : dias;
      const totalServicios = serieKpiBase.reduce(
        (total, valor) => total + valor,
        0,
      );
      const promedio =
        diasPromedio > 0 ? totalServicios / diasPromedio : 0;

      const datosKpi = crearKpi(
        periodoValido,
        serie.length ? serie : [0],
        totalServicios,
        promedio,
      );

      // Importe generado
      const puedeVerImporte = user.value?.options?.ver_valor_servicio !== false;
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
          "valor_servicio",
      );

      const filasImporte = puedeVerImporte
        ? filas.filter((fila) => {
            const estado = String(fila?.estado_servicio ?? "").toUpperCase();

            if (estadosImporte.has(estado)) return false;
            if (
              excluirPlusCopias &&
              (esServicioPlus(fila) || esCopiaCoordinador(fila))
            ) {
              return false;
            }
            if (exigeValidacion && !importeValidado(fila)) return false;

            return true;
          })
        : [];

      const importePorDia = Array(dias).fill(0);
      const importePorDiaActividad = Array(dias).fill(0);

      filasImporte.forEach((fila) => {
        const importe = camposImporte.reduce(
          (suma, campo) => suma + (Number(fila?.[campo]) || 0),
          0,
        );
        const dia = diaDelPeriodo(fila?.fecha_expediente);

        if (dia) importePorDia[dia - 1] += importe;

        const diaFin = diaDelPeriodo(fila?.fecha_finalizado);

        if (diaFin) importePorDiaActividad[diaFin - 1] += importe;
      });

      const serieImporteBase =
        panelConfig.value.importes?.campoFechaKpi === "fecha_expediente"
          ? importePorDia
          : importePorDiaActividad;
      const serieImporte = esMesActual
        ? serieImporteBase.slice(0, hoy.getDate())
        : serieImporteBase;
      const totalImporte = serieImporteBase.reduce(
        (total, valor) => total + valor,
        0,
      );
      const promedioImporte =
        diasPromedio > 0 ? totalImporte / diasPromedio : 0;
      const datosImporte = crearKpiImporte(
        periodoValido,
        serieImporte.length ? serieImporte : [0],
        totalImporte,
        promedioImporte,
        {
          ...opcionesImportes,
          sinPermiso: !puedeVerImporte,
          nota:
            puedeVerImporte && exigeValidacion ? "Sólo importes validados" : "",
        },
      );

      const campoFechaServiciosCliente =
        panelConfig.value.servicios?.campoFechaKpi === "fecha_expediente"
          ? "fecha_expediente"
          : "fecha_finalizado";
      const mapaServiciosPorCliente = new Map();

      validas.forEach((fila) => {
        if (
          !esAdmin &&
          String(fila?.usuario_id ?? "") !== String(user.value?.id ?? "")
        ) {
          return;
        }

        if (!diaDelPeriodo(fila?.[campoFechaServiciosCliente])) return;

        const cliente = String(fila?.cliente ?? "").trim() || "Sin cliente";

        mapaServiciosPorCliente.set(
          cliente,
          (mapaServiciosPorCliente.get(cliente) ?? 0) + 1,
        );
      });

      const serviciosPorClienteFallback = [
        ...mapaServiciosPorCliente.entries(),
      ]
        .map(([cliente, cantidad]) => ({ cliente, cantidad }))
        .sort(
          (a, b) =>
            b.cantidad - a.cantidad ||
            a.cliente.localeCompare(b.cliente, "es"),
        );

      const resultado = {
        kpi: datosKpi,
        importe: datosImporte,
        diasMes: dias,
        seriesDiariasServicios: porDia,
        seriesDiariasActividad: porDiaActividad,
        seriesDiariasAceptados: porDiaAceptados,
        seriesDiariasImportes: importePorDia,
        seriesDiariasImportesActividad: importePorDiaActividad,
        distribucionTipos: distribucion,
        serviciosPorCliente: serviciosPorClienteFallback,
      };
      cache.set(clave, resultado);
      kpi.value = datosKpi;
      kpiImporte.value = datosImporte;
      diasMes.value = dias;
      seriesDiariasServicios.value = porDia;
      seriesDiariasActividad.value = porDiaActividad;
      seriesDiariasAceptados.value = porDiaAceptados;
      seriesDiariasImportes.value = importePorDia;
      seriesDiariasImportesActividad.value = importePorDiaActividad;
      distribucionTipos.value = distribucion;
      serviciosPorCliente.value = serviciosPorClienteFallback;
      return resultado;
    } catch (err) {
      error.value =
        err?.message || "No se pudieron cargar los servicios del mes.";
      const diasError = diasDelMes(periodoValido);

      kpi.value = kpiVacio(periodoValido);
      kpiImporte.value = kpiImporteVacio(periodoValido, sinPermisoImporte());
      diasMes.value = diasError;
      seriesDiariasServicios.value = Array(diasError).fill(0);
      seriesDiariasActividad.value = Array(diasError).fill(0);
      seriesDiariasAceptados.value = Array(diasError).fill(0);
      seriesDiariasImportes.value = Array(diasError).fill(0);
      seriesDiariasImportesActividad.value = Array(diasError).fill(0);
      distribucionTipos.value = [];
      serviciosPorCliente.value = [];
      return {
        kpi: kpi.value,
        importe: kpiImporte.value,
        diasMes: diasError,
        seriesDiariasServicios: seriesDiariasServicios.value,
        seriesDiariasActividad: seriesDiariasActividad.value,
        seriesDiariasAceptados: seriesDiariasAceptados.value,
        seriesDiariasImportes: seriesDiariasImportes.value,
        seriesDiariasImportesActividad:
          seriesDiariasImportesActividad.value,
        distribucionTipos: [],
        serviciosPorCliente: [],
      };
    } finally {
      cargando.value = false;
    }
  }

  function cambiarPeriodo(mes) {
    return cargar(mes);
  }

  return {
    periodo,
    kpi,
    kpiImporte,
    diasMes,
    seriesDiariasServicios,
    seriesDiariasActividad,
    seriesDiariasAceptados,
    seriesDiariasImportes,
    seriesDiariasImportesActividad,
    distribucionTipos,
    distribucionGrafico,
    serviciosPorCliente,
    cargando,
    error,
    cargar,
    cambiarPeriodo,
  };
}
