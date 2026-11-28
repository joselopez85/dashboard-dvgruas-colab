<script setup>
import { dashboardMock } from '@/data/dashboard.mock';

const tasks = dashboardMock.tasks;
</script>

<template>
  <div class="col-xxl-3 col-xl-4 col-sm-6 box-col-6">
    <div class="card">
      <div class="card-header card-no-border pb-0">
        <div class="header-top">
          <h3>Tareas pendientes</h3>
        </div>
      </div>
      <div class="card-body todo-list filled-checkbox">
        <ul>
          <li
            v-for="(task, index) in tasks"
            :key="task.title"
            class="d-flex"
            :class="task.tone"
          >
            <div class="flex-shrink-0">
              <div class="form-check checkbox checkbox-solid-primary">
                <input
                  :id="`dv-task-${index}`"
                  v-model="task.done"
                  class="form-check-input"
                  type="checkbox"
                />
                <label class="form-check-label" :for="`dv-task-${index}`"> </label>
              </div>
            </div>
            <div class="flex-grow-1">
              <a href="javascript:void(0)">
                <h5 class="f-w-500">{{ task.title }}</h5>
              </a>
              <h6>{{ task.detail }}</h6>
            </div>
            <span>{{ task.time }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
