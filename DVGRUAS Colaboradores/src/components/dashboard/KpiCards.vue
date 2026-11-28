<script setup>
import { dashboardMock } from '@/data/dashboard.mock';

const kpis = dashboardMock.kpis;
const cardIcons = ['iconly-Document', 'iconly-Wallet', 'iconly-Location'];
</script>

<template>
  <div
    v-for="(kpi, index) in kpis"
    :key="kpi.id"
    class="col-xxl-4 col-xl-4 col-md-6"
  >
    <div class="card graphic-design overflow-hidden">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <div class="d-flex align-items-center gap-2">
            <div class="flex-shrink-0">
              <div class="icon">
                <i :class="cardIcons[index % cardIcons.length] + ' icli'"></i>
              </div>
            </div>
            <div class="flex-grow-1">
              <h5>{{ kpi.title }}</h5>
              <p class="mb-0">{{ kpi.subtitle }}</p>
            </div>
          </div>
        </div>
      </div>
      <div class="card-body p-0">
        <ul>
          <li v-for="stat in kpi.stats" :key="stat.icon + stat.value">
            <i :class="stat.icon + ' icli me-1'"></i>
            <h5>{{ stat.value }}</h5>
          </li>
        </ul>
        <div class="crypto-dashborad-chart">
          <div :id="kpi.chartId"></div>
        </div>
      </div>
    </div>
  </div>
</template>
