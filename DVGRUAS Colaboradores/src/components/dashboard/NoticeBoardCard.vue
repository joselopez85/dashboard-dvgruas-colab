<script setup>
import { dashboardMock } from '@/data/dashboard.mock';

const notices = dashboardMock.notices;
</script>

<template>
  <div class="col-xxl-3 col-xl-4 col-sm-6 box-col-5 box-order-1">
    <div class="card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <h3>Avisos</h3>
        </div>
      </div>
      <div class="card-body notice-board">
        <ul>
          <li v-for="notice in notices" :key="notice.title" class="d-flex gap-2">
            <div class="flex-shrink-0">
              <img class="img-fluid" :src="notice.image" alt="" />
            </div>
            <div class="flex-grow-1">
              <h6>{{ notice.title }}</h6>
              <p class="text-truncate">{{ notice.date }}</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
