<script setup>
import { dashboardMock } from '@/data/dashboard.mock';

const services = dashboardMock.recentServices;
</script>

<template>
  <div class="col-xxl-6 col-xl-7 order-xxl-0 order-xl-1 col-sm-6 box-col-12">
    <div class="card">
      <div class="card-header card-no-border pb-0">
        <h3>Servicios recientes</h3>
      </div>
      <div class="card-body pt-0 details-table">
        <div class="table-responsive theme-scrollbar">
          <table class="table display table-bordernone mt-0" style="width: 100%">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Expediente</th>
                <th>Fecha</th>
                <th>Importe</th>
                <th class="text-center">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="service in services" :key="service.expediente">
                <td>
                  <div class="d-flex align-items-center gap-3">
                    <div class="flex-shrink-0 comman-round">
                      <img :src="service.avatar" alt="" />
                    </div>
                    <div class="flex-grow-1">
                      <h6>{{ service.client }}</h6>
                    </div>
                  </div>
                </td>
                <td>
                  <h6 class="f-w-600">{{ service.service }}</h6>
                </td>
                <td class="f-w-600">{{ service.expediente }}</td>
                <td class="f-w-600">{{ service.date }}</td>
                <td class="f-w-600">{{ service.amount }}</td>
                <td class="text-center">
                  <span class="dv-status" :class="`dv-status--${service.statusType}`">
                    {{ service.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
