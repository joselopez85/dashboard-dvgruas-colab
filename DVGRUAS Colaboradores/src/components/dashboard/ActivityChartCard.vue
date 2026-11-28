<script setup>
import { ref } from 'vue';
import { dashboardMock } from '@/data/dashboard.mock';

const activity = dashboardMock.activity;
const activeTab = ref(activity.tabs[activity.tabs.length - 2] ?? activity.tabs[0]);
</script>

<template>
  <div class="col-xl-6 order-xxl-0 order-xl-4 col-lg-12 box-col-7">
    <div class="card performance-card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <h3>Actividad mensual</h3>
          <div class="d-flex">
            <ul class="performance-header">
              <li v-for="legend in activity.legends" :key="legend.label" class="me-3">
                <span class="circle me-1" :class="legend.color"></span>
                <p class="mb-0">{{ legend.label }}</p>
              </li>
            </ul>
            <ul class="simple-wrapper nav nav-pills">
              <li v-for="tab in activity.tabs" :key="tab" class="nav-item">
                <a
                  class="nav-link"
                  :class="{ active: activeTab === tab }"
                  href="javascript:void(0)"
                  @click.prevent="activeTab = tab"
                >
                  {{ tab }}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div class="card-body pb-0">
        <div id="groupBarChart"></div>
      </div>
    </div>
  </div>
</template>
