<script setup>
import { dashboardMock } from '@/data/dashboard.mock';

const groups = dashboardMock.upcomingServices;
</script>

<template>
  <div class="col-xxl-3 col-xl-4 col-sm-6 order-sm-1 order-xl-0 box-col-5">
    <div class="card upcoming-card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <h3>Próximos servicios</h3>
        </div>
      </div>
      <div class="card-body upcoming-class pt-0">
        <template v-for="group in groups" :key="group.date">
          <div class="activity-day">
            <h6>{{ group.date }}</h6>
          </div>
          <ul>
            <li
              v-for="item in group.items"
              :key="item.time + item.title"
              class="d-flex align-items-center gap-2"
            >
              <div class="flex-shrink-0">
                <h5>{{ item.time }}</h5>
              </div>
              <div class="flex-grow-1 border-2" :class="`b-l-${item.tone}`">
                <h6>{{ item.title }}</h6>
                <p>{{ item.subtitle }}</p>
              </div>
              <i
                class="fa-solid fa-circle pull-right"
                :class="`circle-dot-${item.tone}`"
              ></i>
            </li>
          </ul>
        </template>
      </div>
    </div>
  </div>
</template>
