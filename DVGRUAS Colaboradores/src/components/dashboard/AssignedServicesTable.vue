<script setup>
import { dashboardMock } from '@/data/dashboard.mock';

const assignments = dashboardMock.assignments;
</script>

<template>
  <div class="col-xxl-6 col-xl-7 order-xxl-0 order-xl-3 col-md-6 box-col-7 box-order-2">
    <div class="card">
      <div class="card-header card-no-border pb-0">
        <h3>Servicios asignados</h3>
      </div>
      <div class="card-body pt-0 assignment-table">
        <div class="table-responsive theme-scrollbar">
          <table class="table display table-bordernone pt-0" style="width: 100%">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Fecha</th>
                <th class="text-center">Estado</th>
                <th class="text-center">Importe</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="assignment in assignments" :key="assignment.client + assignment.startDate">
                <td>
                  <div class="d-flex align-items-center gap-3">
                    <div class="flex-shrink-0 comman-round">
                      <img :src="assignment.avatar" alt="" />
                    </div>
                    <div class="flex-grow-1">
                      <h6>{{ assignment.client }}</h6>
                    </div>
                  </div>
                </td>
                <td>
                  <h6 class="f-w-600">{{ assignment.service }}</h6>
                </td>
                <td class="f-w-600">{{ assignment.startDate }}</td>
                <td class="text-center">
                  <span class="dv-status" :class="`dv-status--${assignment.statusType}`">
                    {{ assignment.status }}
                  </span>
                </td>
                <td class="f-w-600 text-center">{{ assignment.amount }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
