<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import PageTitle from '@/components/ui/PageTitle.vue';
import KpiCards from '@/components/dashboard/KpiCards.vue';
import ServiciosMesModal from '@/components/dashboard/ServiciosMesModal.vue';
import ActivityChartCard from '@/components/dashboard/ActivityChartCard.vue';
import ActividadDiariaCard from '@/components/dashboard/ActividadDiariaCard.vue';
import ActividadAnioModal from '@/components/dashboard/ActividadAnioModal.vue';
import RecentServicesTable from '@/components/dashboard/RecentServicesTable.vue';
import ServiciosPorDiaCard from '@/components/dashboard/ServiciosPorDiaCard.vue';
import ServiceTypesPieCard from '@/components/dashboard/ServiceTypesPieCard.vue';
import ServiciosPorClienteCard from '@/components/dashboard/ServiciosPorClienteCard.vue';
import { dashboardMock } from '@/data/dashboard.mock';
import { useDashboardCharts } from '@/composables/useDashboardCharts';
import { useDashboardServiciosKpi } from '@/composables/useDashboardServiciosKpi';
import { useDashboardActividadAnual } from '@/composables/useDashboardActividadAnual';
import { useAuth } from '@/stores/auth';
import { usePanelConfig } from '@/stores/panelConfig';

const { page } = dashboardMock;
const { user } = useAuth();
const { panel: panelConfig } = usePanelConfig();
const {
  periodo,
  kpi: kpiServicios,
  kpiImporte,
  diasMes,
  seriesDiariasActividad,
  seriesDiariasAceptados,
  seriesDiariasImportesActividad,
  distribucionGrafico,
  serviciosPorCliente,
  cargando: cargandoKpis,
  error: errorKpis,
  cargar: cargarServiciosKpi,
  cambiarPeriodo,
} = useDashboardServiciosKpi();
const {
  anio: anioActividad,
  actividad,
  opcionesActividad,
  cargando: cargandoActividad,
  error: errorActividad,
  cargar: cargarActividad,
  cambiarAnio,
} = useDashboardActividadAnual();
const {
  init,
  actualizarKpi,
  actualizarActividad,
  actualizarActividadDiaria,
  actualizarDistribucion,
} = useDashboardCharts();
const periodoModalAbierto = ref(false);
const anioModalAbierto = ref(false);
const actividadSolicitada = ref(false);

const kpis = computed(() => [
  kpiServicios.value,
  kpiImporte.value,
]);

const limiteInicialServiciosCliente = computed(() =>
  Math.max(
    Number(panelConfig.value.serviciosPorCliente?.limiteInicial ?? 6) || 6,
    1,
  ),
);

/** Datos diarios del mismo mes/año que los KPI. */
const actividadDiaria = computed(() => {
  const servicios = Array.isArray(seriesDiariasActividad.value)
    ? seriesDiariasActividad.value
    : [];
  const aceptados = Array.isArray(seriesDiariasAceptados.value)
    ? seriesDiariasAceptados.value
    : [];
  const importes = Array.isArray(
    seriesDiariasImportesActividad.value,
  )
    ? seriesDiariasImportesActividad.value
    : [];
  const dias = Math.max(Number(diasMes.value) || 0, 1);

  return {
    months: Array.from({ length: dias }, (_, indice) => String(indice + 1)),
    services: servicios,
    accepted: aceptados,
    amounts: importes,
  };
});

const opcionesActividadDiaria = computed(() => ({
  ...opcionesActividad.value,
  etiquetasDias: true,
  mostrarAceptados: true,
}));

/** Título visible del panel según el rol de la sesión. */
const tituloPanel = computed(() => {
  const rol = String(user.value?.role ?? '').trim().toUpperCase();
  const titulos = panelConfig.value.titulo ?? {};

  return titulos[rol] || titulos.DEFAULT || page.title;
});

async function aplicarPeriodo(mes) {
  periodoModalAbierto.value = false;
  await cambiarPeriodo(mes);
  await nextTick();
  actualizarActividadDiaria(
    actividadDiaria.value,
    opcionesActividadDiaria.value,
  );
  actualizarDistribucion(distribucionGrafico.value);
}

async function aplicarAnio(valorAnio) {
  anioModalAbierto.value = false;
  await cambiarAnio(valorAnio);
  await nextTick();
  actualizarActividad(actividad.value, opcionesActividad.value);
}

/** Carga la actividad mensual solo la primera vez que la card es visible. */
async function cargarActividadVisible() {
  if (actividadSolicitada.value) return;

  actividadSolicitada.value = true;
  await cargarActividad();
  await nextTick();
  actualizarActividad(actividad.value, opcionesActividad.value);
}

watch(
  () => kpiServicios.value.series,
  (series) => actualizarKpi('services', series),
);

watch(
  () => kpiImporte.value.series,
  (series) => actualizarKpi('amount', series),
);

onMounted(async () => {
  await init({
    kpis: kpis.value,
    actividad: actividad.value,
    actividadOpciones: opcionesActividad.value,
    actividadDiaria: actividadDiaria.value,
    actividadDiariaOpciones: opcionesActividadDiaria.value,
    distribucion: distribucionGrafico.value,
  }).catch((error) => {
    console.error('[DV Dashboard] Error al inicializar los gráficos:', error);
  });

  await cargarServiciosKpi();
  await nextTick();
  actualizarKpi('services', kpiServicios.value.series);
  actualizarKpi('amount', kpiImporte.value.series);
  actualizarActividad(actividad.value, opcionesActividad.value);
  actualizarActividadDiaria(
    actividadDiaria.value,
    opcionesActividadDiaria.value,
  );
  actualizarDistribucion(distribucionGrafico.value);
});
</script>

<template>
  <PageTitle
    :title="tituloPanel"
    :subtitle="page.subtitle"
    :breadcrumb="page.breadcrumb"
  />

  <div class="container-fluid dashboard-3">
    <div class="row">
      <KpiCards
        :kpis="kpis"
        :cargando-kpis="cargandoKpis"
        :error-kpis="errorKpis"
        @cambiar-periodo="periodoModalAbierto = true"
      />
    </div>

    <div class="row">
      <ActividadDiariaCard
        :periodo="periodo"
        :opciones="opcionesActividadDiaria"
        :cargando="cargandoKpis"
        :error="errorKpis"
        @cambiar-periodo="periodoModalAbierto = true"
      />
    </div>

    <div class="row">
      <RecentServicesTable />
      <ServiciosPorDiaCard
        :periodo="periodo"
        :cantidades="seriesDiariasActividad"
        :cargando="cargandoKpis"
        :error="errorKpis"
        @cambiar-periodo="periodoModalAbierto = true"
      />
      <ServiceTypesPieCard
        :periodo="periodo"
        :segmentos="distribucionGrafico"
        :cargando="cargandoKpis"
        :error="errorKpis"
        @cambiar-periodo="periodoModalAbierto = true"
      />
    </div>

    <div class="row">
      <ActivityChartCard
        :anio="anioActividad"
        :opciones="opcionesActividad"
        :cargando="cargandoActividad"
        :error="errorActividad"
        @cambiar-anio="anioModalAbierto = true"
        @visible="cargarActividadVisible"
      />
      <ServiciosPorClienteCard
        :periodo="periodo"
        :clientes="serviciosPorCliente"
        :limite-inicial="limiteInicialServiciosCliente"
        :cargando="cargandoKpis"
        :error="errorKpis"
        @cambiar-periodo="periodoModalAbierto = true"
      />
    </div>
  </div>

  <ServiciosMesModal
    v-if="periodoModalAbierto"
    :periodo="periodo"
    @close="periodoModalAbierto = false"
    @apply="aplicarPeriodo"
  />

  <ActividadAnioModal
    v-if="anioModalAbierto"
    :anio="anioActividad"
    @close="anioModalAbierto = false"
    @apply="aplicarAnio"
  />
</template>
