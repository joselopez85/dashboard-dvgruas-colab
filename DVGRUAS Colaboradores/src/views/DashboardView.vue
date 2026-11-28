<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import PageTitle from '@/components/ui/PageTitle.vue';
import KpiCards from '@/components/dashboard/KpiCards.vue';
import UpcomingServicesCard from '@/components/dashboard/UpcomingServicesCard.vue';
import ActivityChartCard from '@/components/dashboard/ActivityChartCard.vue';
import NoticeBoardCard from '@/components/dashboard/NoticeBoardCard.vue';
import RecentServicesTable from '@/components/dashboard/RecentServicesTable.vue';
import LatestServicesCard from '@/components/dashboard/LatestServicesCard.vue';
import ServiceTypesPieCard from '@/components/dashboard/ServiceTypesPieCard.vue';
import TasksCard from '@/components/dashboard/TasksCard.vue';
import AssignedServicesTable from '@/components/dashboard/AssignedServicesTable.vue';
import CalendarCard from '@/components/dashboard/CalendarCard.vue';
import { dashboardMock } from '@/data/dashboard.mock';
import { useDashboardCharts } from '@/composables/useDashboardCharts';

const { page } = dashboardMock;
const { init, destroy } = useDashboardCharts();

onMounted(() => {
  init().catch((error) => {
    console.error('[DV Dashboard] Error al inicializar los gráficos:', error);
  });
});

onBeforeUnmount(destroy);
</script>

<template>
  <PageTitle
    :title="page.title"
    :subtitle="page.subtitle"
    :breadcrumb="page.breadcrumb"
  />

  <div class="container-fluid dashboard-3">
    <div class="row">
      <KpiCards />
      <UpcomingServicesCard />
      <ActivityChartCard />
      <NoticeBoardCard />
      <RecentServicesTable />
      <LatestServicesCard />
      <ServiceTypesPieCard />
      <TasksCard />
      <AssignedServicesTable />
      <CalendarCard />
    </div>
  </div>
</template>
