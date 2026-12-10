/**
 * Definición de los workers que se pueden ejecutar desde el dashboard.
 *
 * `id` es la clave interna de la pantalla y del store de ejecución.
 * `tipoBase` es el tipo de job de la API; el extractor añade la plataforma
 * (`extractor:efi`, `extractor:invesfleet`...).
 */
export const WORKER_PLATFORMS = [
  { name: 'EFIWEB', value: 'efi' },
  { name: 'INVESFLEET', value: 'invesfleet' },
  { name: 'INVES RACC', value: 'racc-flota' },
  { name: 'RACE IAS B17-B18', value: 'race-ias' },
  { name: 'RACE IAS 25', value: 'race-ias25' },
];

/** Valor especial del selector para lanzar todas las plataformas. */
export const WORKER_PLATFORM_ALL = 'all';

export const WORKERS = [
  {
    id: 'extractor',
    tipoBase: 'extractor',
    title: 'Extractor',
    icon: 'cloud-header',
    accent: 'primary',
    summary:
      'Descarga los servicios de las plataformas externas para un rango de fechas.',
    details: [
      'Plataformas EFIWEB, Invesfleet, RACC y RACE IAS',
      'Sincroniza los expedientes del periodo indicado',
      'Comparte el lock de extracción con el scheduler',
    ],
  },
  {
    id: 'calculador',
    tipoBase: 'calculadora',
    title: 'Calculador',
    icon: 'Chart',
    accent: 'accent',
    summary:
      'Calcula el valor real y los kilómetros de los servicios pendientes.',
    details: [
      'Solo clientes con autocalculate activo',
      'Ejecuta el cálculo sin forzar estados',
      'Comparte el lock de cálculo con el scheduler',
    ],
  },
  {
    id: 'tarificador',
    tipoBase: 'tarificador',
    title: 'Tarificador',
    icon: 'Wallet',
    accent: 'secondary',
    summary:
      'Tarifica los servicios calculados y aplica el valor del operario.',
    details: [
      'Operarios o copias de coordinador',
      'Respeta las tarifas ya aplicadas',
      'Comparte el lock de tarificación con el scheduler',
    ],
  },
];

export function getWorker(id) {
  return WORKERS.find((worker) => worker.id === id) ?? null;
}

/** Valores iniciales de los filtros de cada worker. */
export function defaultFilters(id) {
  if (id === 'extractor') {
    return {
      plataforma: '',
      fini: '',
      ffin: '',
    };
  }

  if (id === 'calculador') {
    return { cliente: '' };
  }

  if (id === 'tarificador') {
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

  if (worker.id === 'extractor') {
    const todas = filters.plataforma === WORKER_PLATFORM_ALL;

    return {
      tipo: todas ? 'extractor:all' : `extractor:${filters.plataforma}`,
      fini: filters.fini,
      ffin: filters.ffin,
    };
  }

  if (worker.id === 'calculador') {
    const payload = { tipo: 'calculadora', id_servicio: null, forzar: false };

    if (filters.cliente) payload.cliente = filters.cliente;

    return payload;
  }

  if (worker.id === 'tarificador') {
    return {
      tipo: 'tarificador',
      id_servicio: null,
      forzar: false,
    };
  }

  return null;
}
