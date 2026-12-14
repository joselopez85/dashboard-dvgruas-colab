<script setup>
import { computed, ref } from 'vue';
import ModalShell from '@/components/ui/ModalShell.vue';
import WorkerLogger from '@/components/workers/WorkerLogger.vue';
import { useModalClose } from '@/composables/useModalClose';
import { confirm } from '@/composables/useSwal';
import { serviciosService } from '@/services/api';

const props = defineProps({
  filas: { type: Array, default: () => [] },
  permisos: { type: Object, required: true },
});

const emit = defineEmits(['close', 'done']);

const ejecutando = ref(false);
const accion = ref('');
const actual = ref(0);
const resultados = ref([]);
const error = ref('');

const registros = ref([]);
const estadoProceso = ref('idle');
const inicioProceso = ref(null);
const finProceso = ref(null);
const shell = ref(null);
const cerrarModal = useModalClose(shell, emit);

const total = computed(() => props.filas.length);
const puedeCalcular = computed(() => props.permisos.calcula === true);
const puedeTarificar = computed(() => props.permisos.tarifica === true);
const puedeResolver = computed(() => props.permisos.calcula === true);

/** Etiquetas y textos por acción. */
const ETIQUETAS_ACCION = {
  resolver: {
    boton: 'Resolver',
    gerundio: 'Resolviendo',
    confirmar: 'resolver',
  },
  calcular: {
    boton: 'Calcular',
    gerundio: 'Calculando',
    confirmar: 'calcular',
  },
  tarificar: {
    boton: 'Tarificar',
    gerundio: 'Tarificando',
    confirmar: 'tarificar',
  },
};
const porcentaje = computed(() =>
  total.value === 0 ? 0 : Math.round((actual.value / total.value) * 100),
);
const correctos = computed(
  () => resultados.value.filter((item) => item.ok).length,
);
const fallidos = computed(
  () => resultados.value.filter((item) => !item.ok).length,
);

// WorkerLogger espera el mismo contrato que un job: estado + texto de logs.
const trabajoLog = computed(() => ({
  status: estadoProceso.value,
  logs: registros.value.join('\n'),
  startedAt: inicioProceso.value,
  finishedAt: finProceso.value,
}));

function idDe(fila) {
  return fila?.id_servicio ?? fila?.id;
}

function registrar(linea) {
  const hora = new Date().toLocaleTimeString('es-ES');
  registros.value.push(`[${hora}] ${linea}`);
}

function analizarResultado(tipo, respuesta) {
  const resumen = respuesta?.resultado ?? {};
  const conError = Number(resumen.con_error ?? 0);

  if (tipo === 'resolver') {
    const tipoVhc = resumen.tipo_vhc ?? {};
    const puntos = resumen.puntos ?? {};
    const sinResolverTipo = Number(tipoVhc.noResueltos ?? 0);
    const sinResolverPuntos = Number(puntos.noResueltos ?? 0);
    const partes = [
      `tipo VHC: ${tipoVhc.total ?? '-'} servicio(s), ${sinResolverTipo} sin resolver`,
      `puntos: ${puntos.actualizados ?? '-'} actualizados, ${sinResolverPuntos} sin resolver`,
    ];

    if (tipoVhc.iaLlamadas) partes.push(`${tipoVhc.iaLlamadas} IA`);
    if (conError) partes.push(`${conError} con error`);

    return {
      detalle: partes.join(' · '),
      conError,
      aviso: sinResolverTipo > 0 || sinResolverPuntos > 0,
    };
  }

  if (tipo === 'calcular') {
    const totalResultado = resumen.total ?? '-';
    const actualizados = resumen.actualizados ?? '-';
    const partes = [`${actualizados}/${totalResultado} actualizados`];

    if (resumen.incidencias) partes.push(`${resumen.incidencias} incidencias`);
    if (resumen.con_error) partes.push(`${resumen.con_error} con error`);
    if (resumen.pendientes_tipo_vhc) {
      partes.push(`${resumen.pendientes_tipo_vhc} pendientes de tipo VHC`);
    }

    return { detalle: partes.join(', '), conError, aviso: false };
  }

  const totalResultado = resumen.total ?? '-';
  const tarificados = resumen.tarificados ?? '-';
  const partes = [`${tarificados}/${totalResultado} tarificados`];

  if (resumen.omitidos) partes.push(`${resumen.omitidos} omitidos`);
  if (resumen.con_error) partes.push(`${resumen.con_error} con error`);

  return { detalle: partes.join(', '), conError, aviso: false };
}

async function ejecutar(tipo) {
  if (ejecutando.value || total.value === 0) return;
  if (tipo === 'resolver' && !puedeResolver.value) return;
  if (tipo === 'calcular' && !puedeCalcular.value) return;
  if (tipo === 'tarificar' && !puedeTarificar.value) return;

  const meta = ETIQUETAS_ACCION[tipo];
  const texto =
    tipo === 'resolver'
      ? 'Se resolverá el tipo de vehículo y los puntos de recorrido de cada servicio, en orden. No calcula ni tarifica.'
      : 'Se ejecutará el proceso en bucle con forzar=true y se mostrará el resultado de cada servicio.';
  const aceptado = await confirm({
    icon: 'question',
    title: `¿${meta.boton} ${total.value} servicio${
      total.value === 1 ? '' : 's'
    }?`,
    text: texto,
    confirmText: `Sí, ${meta.confirmar}`,
    cancelText: 'Cancelar',
  });

  if (!aceptado) return;

  ejecutando.value = true;
  accion.value = tipo;
  actual.value = 0;
  resultados.value = [];
  error.value = '';
  registros.value = [];
  inicioProceso.value = Date.now();
  finProceso.value = null;
  estadoProceso.value = 'running';
  const idsCorrectos = [];

  registrar(
    `Inicio: ${meta.confirmar} ${total.value} servicio${
      total.value === 1 ? '' : 's'
    }${tipo === 'resolver' ? '' : ' con forzar=true'}.`,
  );

  for (const [indice, fila] of props.filas.entries()) {
    const id = idDe(fila);
    const nombre = fila.expediente || String(id);

    registrar(`[${indice + 1}/${total.value}] ${meta.gerundio} ${nombre}...`);

    try {
      let respuesta;

      if (tipo === 'resolver') {
        respuesta = await serviciosService.resolver(id);
      } else if (tipo === 'calcular') {
        respuesta = await serviciosService.calcular(id, true);
      } else {
        respuesta = await serviciosService.tarificar(id, { forzar: true });
      }

      const { detalle, conError, aviso } = analizarResultado(tipo, respuesta);
      const ok = conError === 0;

      resultados.value.push({
        expediente: nombre,
        ok,
        aviso,
        mensaje: detalle,
      });
      if (ok) idsCorrectos.push(idDe(fila));
      registrar(`${ok ? 'OK' : 'ERROR'} ${nombre} - ${detalle}.`);
    } catch (fallo) {
      const mensaje = fallo?.message || 'No se pudo procesar el servicio.';

      resultados.value.push({
        expediente: nombre,
        ok: false,
        aviso: false,
        mensaje,
      });
      registrar(`ERROR ${nombre} - ${mensaje}`);

      // Los locks son globales: si el recurso está ocupado, el resto fallará.
      if (
        fallo?.code === 'CALCULO_EN_CURSO' ||
        fallo?.code === 'TARIFICACION_EN_CURSO' ||
        fallo?.code === 'RESOLUCION_EN_CURSO' ||
        fallo?.code === 'GEOGRAFIA_EN_CURSO'
      ) {
        error.value =
          'Hay otro proceso en curso. Se detiene el bucle para no repetir errores.';
        registrar('Bucle detenido por un lock ocupado.');
        break;
      }
    } finally {
      actual.value += 1;
    }
  }

  ejecutando.value = false;
  finProceso.value = Date.now();
  estadoProceso.value = fallidos.value > 0 ? 'error' : 'completed';

  registrar(
    `Fin: ${correctos.value} correcto${
      correctos.value === 1 ? '' : 's'
    }, ${fallidos.value} error${fallidos.value === 1 ? '' : 'es'}.`,
  );

  emit('done', {
    accion: tipo,
    total: resultados.value.length,
    correctos: correctos.value,
    fallidos: fallidos.value,
    ids: idsCorrectos,
  });
}

function cerrar() {
  if (ejecutando.value) return;
  cerrarModal();
}
</script>

<template>
  <ModalShell
    ref="shell"
    title="Acciones sobre servicios"
    :subtitle="`${total} servicio${total === 1 ? '' : 's'} seleccionado${
      total === 1 ? '' : 's'
    }.`"
    size="lg"
    :busy="ejecutando"
    @close="emit('close')"
  >
    <div class="d-flex flex-wrap gap-2 mb-3">
      <button
        v-if="puedeResolver"
        class="btn btn-outline-secondary"
        type="button"
        :disabled="ejecutando || total === 0"
        @click="ejecutar('resolver')"
      >
        <i class="fa-solid fa-compass me-2" aria-hidden="true"></i>
        Resolver
      </button>
      <button
        v-if="puedeCalcular"
        class="btn btn-primary"
        type="button"
        :disabled="ejecutando || total === 0"
        @click="ejecutar('calcular')"
      >
        <i class="fa-solid fa-calculator me-2" aria-hidden="true"></i>
        Calcular
      </button>
      <button
        v-if="puedeTarificar"
        class="btn btn-outline-primary"
        type="button"
        :disabled="ejecutando || total === 0"
        @click="ejecutar('tarificar')"
      >
        <i class="fa-solid fa-coins me-2" aria-hidden="true"></i>
        Tarificar
      </button>
    </div>

    <p class="text-muted">
      El proceso se aplica servicio a servicio. <b>Resolver</b> completa el tipo
      de vehículo y después los puntos de recorrido. <b>Calcular</b> y
      <b>Tarificar</b> usan <code>forzar=true</code>. Si uno falla, el bucle
      continúa con el siguiente; los locks ocupados detienen el proceso.
    </p>

    <div v-if="ejecutando || resultados.length" class="mb-3">
      <div class="d-flex justify-content-between mb-1">
        <span class="f-w-600">
          {{
            ejecutando
              ? `${ETIQUETAS_ACCION[accion]?.gerundio ?? 'Procesando'} ${actual}/${total}`
              : 'Resultado'
          }}
        </span>
        <span class="text-muted">{{ porcentaje }}%</span>
      </div>
      <div class="progress dv-servicios-progress" role="progressbar" :aria-valuenow="porcentaje" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-bar" :style="{ width: `${porcentaje}%` }"></div>
      </div>
    </div>

    <div v-if="error" class="alert alert-warning" role="alert">{{ error }}</div>

    <div v-if="resultados.length" class="table-responsive theme-scrollbar">
      <table class="table table-sm align-middle mb-0">
        <thead>
          <tr>
            <th>Expediente</th>
            <th>Resultado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(resultado, index) in resultados" :key="index">
            <td class="f-w-600">{{ resultado.expediente }}</td>
            <td>
              <span
                class="dv-status"
                :class="resultado.ok ? 'dv-status--success' : 'dv-status--danger'"
              >
                {{ resultado.ok ? 'OK' : 'Error' }}
              </span>
              <span
                v-if="resultado.aviso"
                class="dv-status dv-status--warning ms-1"
              >
                Aviso
              </span>
              <small class="d-block text-muted">{{ resultado.mensaje }}</small>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <WorkerLogger
      class="mt-4"
      :job="trabajoLog"
      title="Registros del proceso"
      aria-label="Salida de las acciones sobre servicios"
      idle-text="Aún no hay registros. Elige Resolver, Calcular o Tarificar para ver el proceso."
      active-text="Procesando servicios..."
    />

    <template #footer>
      <span v-if="resultados.length" class="text-muted me-auto">
        {{ correctos }} correcto{{ correctos === 1 ? '' : 's' }} ·
        {{ fallidos }} con error{{ fallidos === 1 ? '' : 'es' }}
      </span>
      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="ejecutando"
        @click="cerrar"
      >
        <i class="fa-solid fa-xmark me-2" aria-hidden="true"></i>
        Cerrar
      </button>
    </template>
  </ModalShell>
</template>
