<script setup>
const props = defineProps({
  kpis: { type: Array, required: true },
  cargandoKpis: { type: Boolean, default: false },
  errorKpis: { type: String, default: "" },
});

const emit = defineEmits(["cambiar-periodo"]);

const cardIcons = ["iconly-Document", "iconly-Wallet", "iconly-Location"];
</script>

<template>
  <div
    v-for="(kpi, index) in props.kpis"
    :key="kpi.id"
    class="col-xxl-6 col-xl-6 col-md-6"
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
              <div class="d-flex align-items-center gap-1">
                <p class="mb-0">{{ kpi.subtitle }}</p>

                <button
                  v-if="kpi.id === 'services' || kpi.id === 'amount'"
                  class="btn btn-link btn-sm p-0 dv-kpi-periodo-btn"
                  type="button"
                  title="Cambiar mes del cálculo"
                  aria-label="Cambiar mes del cálculo"
                  :disabled="props.cargandoKpis"
                  @click="emit('cambiar-periodo')"
                >
                  <i class="fa-solid fa-calendar-days" aria-hidden="true"></i>
                </button>

                <span
                  v-if="
                    (kpi.id === 'services' || kpi.id === 'amount') &&
                    props.cargandoKpis
                  "
                  class="spinner-border spinner-border-sm text-primary"
                  role="status"
                  aria-label="Cargando datos del mes"
                ></span>
              </div>
              <small
                v-if="
                  (kpi.id === 'services' || kpi.id === 'amount') &&
                  props.errorKpis
                "
                class="text-danger d-block"
              >
                {{ props.errorKpis }}
              </small>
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
        <small v-if="kpi.note" class="d-block text-muted dv-kpi-note">
          {{ kpi.note }}
        </small>
        <div class="crypto-dashborad-chart">
          <div :id="kpi.chartId"></div>
        </div>
      </div>
    </div>
  </div>
</template>
