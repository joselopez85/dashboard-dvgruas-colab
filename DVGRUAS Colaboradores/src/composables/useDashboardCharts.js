import { nextTick, onBeforeUnmount } from 'vue';
import { BRAND } from '@/config/theme';
import { dashboardMock } from '@/data/dashboard.mock';
import { loadScripts } from './useScript';

/**
 * Inicializa los gráficos y el calendario del dashboard.
 *
 * Se usan las librerías de la plantilla (ApexCharts, Morris y datepicker),
 * pero la configuración vive aquí para poder inicializar/destruir los
 * gráficos al navegar y para usar los datos de DV Grúas.
 */
const CHART_SCRIPTS = [
  '/assets/js/chart/apex-chart/apex-chart.js',
  '/assets/js/chart/morris-chart/raphael.js',
  '/assets/js/chart/morris-chart/morris.js',
  '/assets/js/datepicker/date-picker/datepicker.js',
  '/assets/js/datepicker/date-picker/datepicker.en.js',
];

function sparklineOptions(el, series, color) {
  return {
    series: [{ name: 'Datos', data: series }],
    chart: {
      type: 'area',
      height: 90,
      sparkline: { enabled: true },
      toolbar: { show: false },
      animations: { enabled: false },
    },
    colors: [color],
    stroke: { curve: 'smooth', width: 2 },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.35,
        opacityTo: 0.05,
        stops: [0, 90, 100],
      },
    },
    tooltip: { enabled: false },
    grid: { show: false },
    xaxis: { labels: { show: false } },
    yaxis: { labels: { show: false } },
    target: el,
  };
}

function formatoEjeMoneda(valor, opciones = {}) {
  const numero = new Intl.NumberFormat('es-ES', {
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

  return `${numero} ${opciones.moneda ?? '€'}`;
}

function formatoTooltipServicios(valor) {
  return new Intl.NumberFormat('es-ES', {
    useGrouping: true,
    maximumFractionDigits: 0,
  }).format(Math.round(Number(valor) || 0));
}

function formatoTooltipImporte(valor, opciones = {}) {
  const decimales = Number(opciones.decimales ?? 2);
  const moneda = opciones.moneda ?? '€';

  return `${new Intl.NumberFormat('es-ES', {
    useGrouping: true,
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(Number(valor) || 0)} ${moneda}`;
}

function buildGroupBarOptions(
  activity = dashboardMock.activity,
  opciones = {},
) {
  const mostrarImportes = opciones.mostrarImportes !== false;
  const mostrarAceptados = opciones.mostrarAceptados === true;
  const etiquetasDias = opciones.etiquetasDias === true;
  const colores = opciones.colores ?? {};
  const colorServicios = colores.servicios ?? BRAND.primary;
  const colorAceptados = colores.aceptados ?? '#3EB95F';
  const colorImportes = colores.importes ?? BRAND.accent;
  const series = [
    { name: 'Servicios', data: activity.services ?? [] },
  ];

  if (mostrarAceptados) {
    series.push({ name: 'Aceptados', data: activity.accepted ?? [] });
  }

  if (mostrarImportes) {
    series.push({ name: 'Importes', data: activity.amounts ?? [] });
  }

  const indiceImportes = series.findIndex(
    (serie) => serie.name === 'Importes',
  );
  const valoresConteo = [
    ...(Array.isArray(activity.services) ? activity.services : []),
    ...(mostrarAceptados && Array.isArray(activity.accepted)
      ? activity.accepted
      : []),
  ]
    .map((valor) => Number(valor))
    .filter((valor) => Number.isFinite(valor));
  const maxConteo = Math.max(1, ...valoresConteo);
  const ejeConteo = {
    labels: { style: { fontWeight: 500, colors: '#AAA3A0' } },
  };

  if (mostrarAceptados) {
    ejeConteo.min = 0;
    ejeConteo.max = maxConteo;
  }

  const yaxis = [{ seriesName: 'Servicios', ...ejeConteo }];

  if (mostrarAceptados) {
    yaxis.push({
      seriesName: 'Aceptados',
      show: false,
      ...ejeConteo,
    });
  }

  if (mostrarImportes) {
    yaxis.push({
      seriesName: 'Importes',
      opposite: true,
      labels: {
        style: { fontWeight: 500, colors: '#AAA3A0' },
        formatter: (value) => formatoEjeMoneda(value, opciones),
      },
    });
  }

  const coloresSeries = [colorServicios];

  if (mostrarAceptados) coloresSeries.push(colorAceptados);
  if (mostrarImportes) coloresSeries.push(colorImportes);

  return {
    series,
    colors: coloresSeries,
    chart: {
      type: 'bar',
      height: 325,
      toolbar: { show: false },
      fontFamily: 'Nunito Sans, sans-serif',
    },
    plotOptions: {
      bar: { horizontal: false, columnWidth: '40%' },
    },
    stroke: { show: true, width: 2, colors: ['transparent'] },
    grid: {
      show: true,
      borderColor: '#E5E5E5',
      position: 'back',
    },
    dataLabels: { enabled: false },
    tooltip: {
      enabled: true,
      y: {
        formatter(valor, contexto) {
          if (indiceImportes >= 0 && contexto?.seriesIndex === indiceImportes) {
            return formatoTooltipImporte(valor, opciones);
          }

          return formatoTooltipServicios(valor);
        },
      },
    },
    xaxis: {
      categories: activity.months ?? dashboardMock.activity.months,
      labels: {
        style: {
          fontWeight: 500,
          colors: '#AAA3A0',
          ...(etiquetasDias ? { fontSize: '10px' } : {}),
        },
        ...(etiquetasDias
          ? {
              formatter: (valor) => {
                const dia = Number(valor);
                const ultimo = activity.months?.length ?? 0;

                if (!Number.isFinite(dia)) return valor;
                if (dia === 1 || dia % 2 === 1 || dia === ultimo) {
                  return String(dia);
                }

                return '';
              },
            }
          : {}),
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis,
    legend: { show: false },
  };
}

export function useDashboardCharts() {
  const instances = [];
  const kpiCharts = new Map();
  let donut = null;
  let actividadChart = null;
  let actividadDiariaChart = null;
  let initialized = false;
  let cancelled = false;

  function destroy() {
    instances.forEach((chart) => {
      try {
        chart.destroy();
      } catch {
        /* el gráfico ya no existe */
      }
    });
    instances.length = 0;
    kpiCharts.clear();
    actividadChart = null;
    actividadDiariaChart = null;

    if (donut?.el) {
      donut.el.innerHTML = '';
    }
    donut = null;

    const legend = document.querySelector('#legend');
    if (legend) legend.innerHTML = '';
    initialized = false;
  }

  function renderActividad(
    activity = dashboardMock.activity,
    opciones = {},
  ) {
    if (typeof window.ApexCharts !== 'function') return;

    const barEl = document.querySelector('#groupBarChart');
    if (!barEl) return;

    const options = buildGroupBarOptions(activity, opciones);

    if (actividadChart) {
      try {
        actividadChart.updateSeries(options.series, true);
        return;
      } catch {
        // Si el número de series cambia, se recrea el gráfico.
        try {
          actividadChart.destroy();
        } catch {
          /* ya destruido */
        }

        const indice = instances.indexOf(actividadChart);
        if (indice >= 0) instances.splice(indice, 1);
        actividadChart = null;
      }
    }

    const chart = new window.ApexCharts(barEl, options);
    chart.render();
    instances.push(chart);
    actividadChart = chart;
  }

  function renderActividadDiaria(
    activity = { months: [], services: [], amounts: [] },
    opciones = {},
  ) {
    if (typeof window.ApexCharts !== 'function') return;

    const barEl = document.querySelector('#dailyBarChart');
    if (!barEl) return;

    const options = buildGroupBarOptions(activity, opciones);

    if (actividadDiariaChart) {
      try {
        actividadDiariaChart.updateOptions(
          { xaxis: options.xaxis, yaxis: options.yaxis },
          false,
          false,
        );
        actividadDiariaChart.updateSeries(options.series, true);
        return;
      } catch {
        try {
          actividadDiariaChart.destroy();
        } catch {
          /* ya destruido */
        }

        const indice = instances.indexOf(actividadDiariaChart);
        if (indice >= 0) instances.splice(indice, 1);
        actividadDiariaChart = null;
      }
    }

    const chart = new window.ApexCharts(barEl, options);
    chart.render();
    instances.push(chart);
    actividadDiariaChart = chart;
  }

  function renderDistribucion(segmentos = []) {
    const pieEl = document.querySelector('#pie-chart');
    if (!pieEl) {
      if (donut?.el) donut.el.innerHTML = '';
      donut = null;
      return;
    }

    const datos = (Array.isArray(segmentos) ? segmentos : [])
      .filter((segmento) => Number(segmento?.value) > 0)
      .map((segmento) => ({
        label: segmento.label,
        value: Number(segmento.value),
        color: segmento.color,
      }));

    if (datos.length === 0) {
      if (donut?.el) donut.el.innerHTML = '';
      donut = null;
      return;
    }

    if (!window.Morris?.Donut) return;

    if (donut?.setData) {
      donut.setData(datos);
      return;
    }

    if (donut?.el) donut.el.innerHTML = '';

    donut = window.Morris.Donut({
      element: 'pie-chart',
      data: datos,
      colors: datos.map((item) => item.color),
    });
  }

  async function init(opciones = {}) {
    if (initialized) return;
    await loadScripts(CHART_SCRIPTS);
    await nextTick();

    // La vista pudo desmontarse mientras se cargaban las librerías.
    if (cancelled) return;

    if (typeof window.ApexCharts !== 'function') {
      console.warn('[DV Dashboard] ApexCharts no está disponible.');
      return;
    }

    initialized = true;

    // Tarjetas KPI con sparklines
    const kpis = Array.isArray(opciones.kpis)
      ? opciones.kpis
      : dashboardMock.kpis;

    kpis.forEach((kpi) => {
      const el = document.getElementById(kpi.chartId);
      if (!el) return;
      const options = sparklineOptions(el, kpi.series, kpi.color);
      delete options.target;
      const chart = new window.ApexCharts(el, options);
      chart.render();
      instances.push(chart);
      kpiCharts.set(kpi.id, chart);
    });

    // Gráfico de barras: actividad mensual
    renderActividad(
      opciones.actividad ?? dashboardMock.activity,
      opciones.actividadOpciones ?? {},
    );

    renderActividadDiaria(
      opciones.actividadDiaria ?? {
        months: [],
        services: [],
        amounts: [],
      },
      opciones.actividadDiariaOpciones ?? {},
    );

    // Donut: distribución por tipo de servicio
    renderDistribucion(opciones.distribucion ?? []);

    // Calendario (datepicker de la plantilla)
    const $ = window.jQuery;
    if ($?.fn?.datepicker) {
      const $calendar = $('.datepicker-here');
      $calendar.each(function () {
        const instance = $(this).data('datepicker');
        if (instance) {
          try {
            $(this).datepicker('destroy');
          } catch {
            /* sin instancia previa */
          }
        }
        $(this).datepicker({ language: 'en' });
      });
    }
  }

  onBeforeUnmount(() => {
    cancelled = true;
    destroy();
  });

  /** Actualiza la serie de un KPI sin recrear el gráfico. */
  function actualizarKpi(id, series) {
    const chart = kpiCharts.get(id);
    if (!chart || !Array.isArray(series)) return;

    try {
      chart.updateSeries([{ name: 'Datos', data: series }], false);
    } catch {
      /* el gráfico aún no está listo */
    }
  }

  return {
    init,
    destroy,
    actualizarKpi,
    actualizarActividad: renderActividad,
    actualizarActividadDiaria: renderActividadDiaria,
    actualizarDistribucion: renderDistribucion,
  };
}
