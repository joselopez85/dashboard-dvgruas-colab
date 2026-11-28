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

function buildGroupBarOptions() {
  const { activity } = dashboardMock;
  return {
    series: [
      { name: 'Servicios', data: activity.services },
      { name: 'Importes (€)', data: activity.amounts },
    ],
    colors: [BRAND.primary, BRAND.accent],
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
    tooltip: { enabled: true },
    xaxis: {
      categories: activity.months,
      labels: { style: { fontWeight: 500, colors: '#AAA3A0' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: [
      {
        seriesName: 'Servicios',
        labels: { style: { fontWeight: 500, colors: '#AAA3A0' } },
      },
      {
        seriesName: 'Importes (€)',
        opposite: true,
        labels: {
          style: { fontWeight: 500, colors: '#AAA3A0' },
          formatter: (value) => `${Math.round(value)} €`,
        },
      },
    ],
    legend: { show: false },
  };
}

export function useDashboardCharts() {
  const instances = [];
  let donut = null;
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

    if (donut?.el) {
      donut.el.innerHTML = '';
    }
    donut = null;

    const legend = document.querySelector('#legend');
    if (legend) legend.innerHTML = '';
    initialized = false;
  }

  async function init() {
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
    dashboardMock.kpis.forEach((kpi) => {
      const el = document.getElementById(kpi.chartId);
      if (!el) return;
      const options = sparklineOptions(el, kpi.series, kpi.color);
      delete options.target;
      const chart = new window.ApexCharts(el, options);
      chart.render();
      instances.push(chart);
    });

    // Gráfico de barras: actividad mensual
    const barEl = document.querySelector('#groupBarChart');
    if (barEl) {
      const chart = new window.ApexCharts(barEl, buildGroupBarOptions());
      chart.render();
      instances.push(chart);
    }

    // Donut: distribución por tipo de servicio
    const pieEl = document.querySelector('#pie-chart');
    if (pieEl && window.Morris?.Donut) {
      const colors = [
        BRAND.primary,
        BRAND.accent,
        '#3EB95F',
        '#02A2B9',
        '#E74B2B',
      ];
      donut = window.Morris.Donut({
        element: 'pie-chart',
        data: dashboardMock.serviceTypes,
        colors,
      });

      const legend = document.querySelector('#legend');
      if (legend) {
        legend.innerHTML = '';
        dashboardMock.serviceTypes.forEach((item, index) => {
          const row = document.createElement('span');
          row.innerHTML = `<i style="background-color:${colors[index % colors.length]}">&nbsp;</i>${item.label}`;
          legend.appendChild(row);
        });
      }
    }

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

  return { init, destroy };
}
