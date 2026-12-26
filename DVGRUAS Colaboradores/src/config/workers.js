/**
 * Definición de los workers que se pueden ejecutar desde el dashboard.
 *
 * `id` es la clave interna de la pantalla y del store de ejecución.
 * `tipoBase` es el tipo de job de la API; el extractor añade la plataforma
 * (`extractor:efi`, `extractor:invesfleet`...).
 */
export const WORKER_PLATFORMS = [
  { name: "INVESFLEET", value: "invesfleet" },
  { name: "EFIWEB", value: "efi" },
  { name: "INVES RACC", value: "racc-flota" },
  { name: "RACE IAS AT, B17, B18", value: "race-ias" },
  { name: "RACE IAS 25", value: "race-ias25" },
];

/** Valor especial del selector para lanzar todas las plataformas. */
export const WORKER_PLATFORM_ALL = "all";

export const WORKERS = [
  {
    id: "extractor",
    tipoBase: "extractor",
    title: "1. Extractor",
    icon: "cloud-header",
    accent: "primary",
    summary:
      "Descarga los servicios de las plataformas externas para un rango de fechas.",
    details: [
      "Plataformas EFIWEB, Invesfleet, RACC y RACE IAS",
      "Sincroniza los expedientes del periodo indicado",
      "Comparte el lock de extracción con el scheduler",
    ],
  },
  {
    id: "resolver",
    title: "2. Resolver",
    icon: "Discovery",
    accent: "success",
    summary:
      "Completa el tipo de vehículo y los puntos de recorrido antes del cálculo.",
    details: [
      "Tipo de vehículo desde el catálogo; IA gratuita si falta",
      "Provincia y nombres canónicos de recogida y destino",
      "Ejecuta primero el tipo de vehículo y después los puntos",
      "Comparte los locks de resolución y geografía con el scheduler",
    ],
    // Jobs que se lanzan en secuencia con un solo botón.
    pasos: [
      { job: "resolver-tipo-vhc", etiqueta: "Tipo de vehículo" },
      { job: "resolver-puntos-recorrido", etiqueta: "Puntos de recorrido" },
    ],
  },
  {
    id: "calculador",
    tipoBase: "calculadora",
    title: "3. Calculador",
    icon: "Chart",
    accent: "accent",
    summary:
      "Calcula el valor real y los kilómetros de los servicios pendientes.",
    details: [
      "Solo clientes con autocalculate activo",
      "Ejecuta el cálculo sin forzar estados",
      "Comparte el lock de cálculo con el scheduler",
    ],
  },
  {
    id: "tarificador",
    tipoBase: "tarificador",
    title: "4. Tarificador",
    icon: "Wallet",
    accent: "secondary",
    summary:
      "Tarifica los servicios calculados y aplica el valor del operario.",
    details: [
      "Operarios o copias de coordinador",
      "Respeta las tarifas ya aplicadas",
      "Comparte el lock de tarificación con el scheduler",
    ],
  },
];

export function getWorker(id) {
  return WORKERS.find((worker) => worker.id === id) ?? null;
}

/** Valores iniciales de los filtros de cada worker. */
export function defaultFilters(id) {
  if (id === "extractor") {
    return {
      plataforma: "",
      fini: "",
      ffin: "",
    };
  }

  if (id === "calculador") {
    return { cliente: "" };
  }

  if (id === "tarificador") {
    return {};
  }

  return {};
}

/**
 * Convierte los filtros de la UI en el payload de `POST /api/jobs`.
 * `id_servicio` y `forzar` se envían ya preparados.
 */
export function buildJobPayload(worker, filters) {
  if (!worker) return null;

  if (worker.id === "extractor") {
    const todas = filters.plataforma === WORKER_PLATFORM_ALL;

    return {
      tipo: todas ? "extractor:all" : `extractor:${filters.plataforma}`,
      fini: filters.fini,
      ffin: filters.ffin,
    };
  }

  if (worker.id === "calculador") {
    const payload = { tipo: "calculadora", id_servicio: null, forzar: false };

    if (filters.cliente) payload.cliente = filters.cliente;

    return payload;
  }

  if (worker.id === "tarificador") {
    return {
      tipo: "tarificador",
      id_servicio: null,
      forzar: false,
    };
  }

  return null;
}

/**
 * Pasos de una tarjeta que ejecuta varios jobs en secuencia (Resolver).
 * Cada paso se envía como `POST /jobs` con `{ tipo, ...extra }`.
 *
 * @param {Object} worker
 * @param {Object} [extra] Parámetros extra (p. ej. `{ id_servicio }`).
 * @returns {Array<{workerId: string, etiqueta: string, payload: Object}>|null}
 */
export function buildWorkerSteps(worker, extra = {}) {
  if (!Array.isArray(worker?.pasos)) return null;

  return worker.pasos.map((paso) => ({
    workerId: paso.job,
    etiqueta: paso.etiqueta ?? paso.job,
    payload: { tipo: paso.job, ...extra },
  }));
}

/** Tipos de job disponibles para el filtro del historial. */
export const JOB_TIPOS = [
  { value: "extractor:all", label: "Extractor (todas las plataformas)" },
  { value: "extractor:invesfleet", label: "Extractor Invesfleet" },
  { value: "extractor:efi", label: "Extractor EFIWEB" },
  { value: "extractor:racc-flota", label: "Extractor RACC-FLOTA" },
  { value: "extractor:race-ias", label: "Extractor RACE IAS" },
  { value: "extractor:race-ias25", label: "Extractor RACE IAS 25" },
  { value: "resolver-tipo-vhc", label: "Resolver: tipo de vehículo" },
  {
    value: "resolver-puntos-recorrido",
    label: "Resolver: puntos de recorrido",
  },
  { value: "calculadora", label: "Calculadora" },
  { value: "tarificador", label: "Tarificador" },
  { value: "scheduler:once", label: "Scheduler (--once)" },
  { value: "scheduler:dry-run", label: "Scheduler (--dry-run)" },
];

/** Estados de ejecución de los jobs. */
export const JOB_ESTADOS = [
  { value: "pendiente", label: "Pendiente" },
  { value: "ejecutando", label: "En ejecución" },
  { value: "completado", label: "Completado" },
  { value: "error", label: "Error" },
  { value: "cancelado", label: "Cancelado" },
  { value: "conflicto", label: "Conflicto" },
];

/** `true` si el job está pendiente o en ejecución. */
export function esJobActivo(estado) {
  return ["pendiente", "ejecutando"].includes(
    String(estado ?? "").trim().toLowerCase(),
  );
}

/** Clase CSS del badge de estado de un job. */
export function claseEstadoJob(estado) {
  const valor = String(estado ?? "").trim().toLowerCase();
  const mapa = {
    pendiente: "dv-status--warning",
    ejecutando: "dv-status--info",
    completado: "dv-status--success",
    error: "dv-status--danger",
    cancelado: "dv-status--warning",
    conflicto: "dv-status--warning",
  };

  return mapa[valor] ?? "dv-status--muted";
}

/** Etiqueta legible de un estado de job. */
export function etiquetaEstadoJob(estado) {
  const valor = String(estado ?? "").trim().toLowerCase();
  return (
    JOB_ESTADOS.find((item) => item.value === valor)?.label ||
    String(estado ?? "─")
  );
}

/** Fecha/hora de un job en `dd-mm-yyyy HH:mm:ss` o `─` si no existe. */
export function formatearFechaHoraJob(valor) {
  const texto = String(valor ?? "").trim();

  if (!texto) return "─";

  const coincidencia = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/,
  );

  if (!coincidencia) return texto;

  const [, anio, mes, dia, hh = "00", mm = "00", ss = "00"] = coincidencia;
  return `${dia}-${mes}-${anio} ${hh}:${mm}:${ss}`;
}
