<script setup>
import { dashboardMock } from '@/data/dashboard.mock';

const services = dashboardMock.latestServices;
</script>

<template>
  <div class="col-xxl-3 col-xl-6 order-xxl-0 order-xl-4 col-lg-6 col-md-7 box-col-6">
    <div class="card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <h3>Últimos servicios</h3>
        </div>
      </div>
      <div class="card-body course-table pt-0">
        <div class="table-responsive">
          <table class="table table-bordernone">
            <tbody>
              <tr v-for="service in services" :key="service.client + service.date">
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <div class="flex-shrink-0 comman-round">
                      <img :src="service.avatar" alt="" />
                    </div>
                    <div class="flex-grow-1">
                      <h5>{{ service.client }}</h5>
                      <p>{{ service.type }}</p>
                    </div>
                  </div>
                </td>
                <td>
                  <h5>{{ service.detail }}</h5>
                </td>
                <td>{{ service.date }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
