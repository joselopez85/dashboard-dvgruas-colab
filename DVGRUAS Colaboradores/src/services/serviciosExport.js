import {
  esCopiaCoordinador,
  esServicioPlus,
  formatearFechaApi,
  importeValidado,
  kmsOperarioInfo,
  ocultaColumnaTarifa,
  reglasVistaTarifa,
} from '@/config/servicios';

/** Registros por archivo/bloque de exportación. */
export const TAMANO_BLOQUE_EXPORTACION = 1000;

/** Límite máximo que acepta `GET /servicios`. */
export const LIMITE_API_EXPORTACION = 200;

const COLUMNAS_BASE = [
  { key: 'expediente', label: 'Expediente', width: 20 },
  { key: 'id_interno', label: 'Id. interno', width: 38 },
  { key: 'cliente', label: 'Cliente', width: 24 },
  { key: 'matricula', label: 'Matrícula', width: 14 },
  { key: 'tipo_vhc', label: 'Tipo VHC', width: 18 },
  {
    key: 'recogida_localidad',
    label: 'Localidad recogida',
    width: 22,
  },
  {
    key: 'recogida_provincia',
    label: 'Provincia recogida',
    width: 20,
  },
  { key: 'destino_localidad', label: 'Localidad destino', width: 22 },
  { key: 'destino_provincia', label: 'Provincia destino', width: 20 },
  { key: 'usuario', label: 'Usuario', width: 12 },
  { key: 'nombre_usuario', label: 'Nombre usuario', width: 28 },
  { key: 'resultado', label: 'Resultado', width: 26 },
  { key: 'estado', label: 'Estado', width: 18 },
  { key: 'fecha', label: 'Fecha', width: 20 },
  { key: 'cantidad', label: 'Cantidad', width: 10 },
  { key: 'valor_fijo', label: 'Valor fijo', width: 13 },
  { key: 'kms', label: 'Kms', width: 9 },
  { key: 'valor_kms', label: 'Valor kms', width: 13 },
];

const COLUMNAS_FINALES = [
  { key: 'tarifa', label: 'Tarifa', width: 12 },
  { key: 'tipo', label: 'Tipo', width: 10 },
];

const COLUMNAS_FACTURACION = [
  { key: 'en_factura', label: 'En factura', width: 12 },
  { key: 'num_factura_pago', label: 'Num. factura/pago', width: 22 },
  { key: 'fecha_facturacion', label: 'Fecha facturación', width: 20 },
  { key: 'metodo_pago', label: 'Método de pago', width: 20 },
];

/**
 * Columnas exportables. `Importe` solo se incluye si el usuario puede verlo.
 * @param {Object} permisos Resultado de `permisosServicios`.
 * @returns {Array<{key: string, label: string, width: number}>}
 */
export function columnasExportacion(permisos = {}) {
  const columnas = [...COLUMNAS_BASE];

  if (permisos.verImporte) {
    columnas.push({
      key: 'importe',
      label: 'Importe',
      width: 13,
    });
  }

  return [...columnas, ...COLUMNAS_FINALES, ...COLUMNAS_FACTURACION];
}

/** `true` si el servicio no tiene un objeto `facturacion` válido. */
function facturacionDeFila(fila) {
  const facturacion = fila?.otros_parametros?.facturacion;

  return facturacion &&
    typeof facturacion === 'object' &&
    !Array.isArray(facturacion)
    ? facturacion
    : null;
}

/** Texto de facturación o `─` si no existe/está vacío. */
function textoFacturacion(valor) {
  const texto = String(valor ?? '').trim();

  return texto || '─';
}

/** Fecha de facturación en `dd-mm-yyyy HH:mm:ss` o `─` si no existe. */
function fechaFacturacion(valor) {
  const texto = String(valor ?? '').trim();

  return texto ? formatearFechaApi(texto) : '─';
}

/** Valor de `en_factura`: Sí / No / ─ si null o ausente. */
function valorEnFactura(valor) {
  if (valor === true) return 'Sí';
  if (valor === false) return 'No';

  return '─';
}

/**
 * Convierte las filas de la API en valores exportables, aplicando las mismas
 * reglas de visibilidad de la tabla (tarifa, importes pendientes de validar).
 *
 * @param {Array<Object>} filas
 * @param {{
 *   permisos?: Object,
 *   etiquetas?: Object,
 *   tarifasUsuarios?: Object,
 *   requiereValidacionImporte?: boolean,
 * }} contexto
 * @returns {Array<Object>}
 */
export function construirFilasExportacion(filas = [], contexto = {}) {
  const {
    permisos = {},
    etiquetas = {},
    tarifasUsuarios = {},
    requiereValidacionImporte = false,
  } = contexto;

  const etiqueta = (mapa, codigo) => {
    if (!codigo) return '';
    return mapa?.[codigo] || codigo;
  };

  return filas.map((fila) => {
    const reglas = reglasVistaTarifa(fila?.usuario_id, tarifasUsuarios);
    const oculto = (columna) => ocultaColumnaTarifa(reglas, columna);
    const pendiente =
      requiereValidacionImporte && !importeValidado(fila);
    const infoKms = kmsOperarioInfo(fila);
    const valorFijoOculto = oculto('VALOR FIJO');
    const kmsOculto = oculto('KMS/VALOR');
    const columnaImporte = permisos.valorCol || 'valor_servicio';
    const facturacion = facturacionDeFila(fila);
    const tipo = esCopiaCoordinador(fila)
      ? 'COPIA'
      : esServicioPlus(fila)
        ? 'PLUS'
        : '';

    return {
      expediente: fila?.expediente ?? '',
      id_interno: fila?.id_interno ?? '',
      cliente: fila?.cliente ?? fila?.nombre_cliente ?? '',
      matricula: fila?.matricula ?? '',
      tipo_vhc: etiqueta(etiquetas?.vehiculos, fila?.tipo_vhc),
      recogida_localidad: fila?.recogida_localidad ?? '',
      recogida_provincia: fila?.recogida_provincia ?? '',
      destino_localidad: fila?.destino_localidad ?? '',
      destino_provincia: fila?.destino_provincia ?? '',
      usuario: fila?.usuario_id ?? '',
      nombre_usuario:
        etiquetas?.usuarios?.[fila?.usuario_id] ?? '',
      resultado: etiqueta(etiquetas?.resultados, fila?.tipo_servicio),
      estado: etiqueta(etiquetas?.estados, fila?.estado_servicio),
      fecha: formatearFechaApi(fila?.fecha_expediente),
      cantidad: Number(fila?.cantidad ?? 0),
      valor_fijo:
        valorFijoOculto || pendiente
          ? '—'
          : Number(fila?.valor_fijo ?? 0),
      kms: kmsOculto ? '—' : Number(infoKms?.kms_operario ?? 0),
      valor_kms:
        kmsOculto || pendiente
          ? '—'
          : Number(infoKms?.valor_kms_operario ?? 0),
      importe: pendiente
        ? '—'
        : Number(fila?.[columnaImporte] ?? 0),
      tarifa: fila?.dnf || '—',
      tipo,
      en_factura: valorEnFactura(fila?.en_factura),
      num_factura_pago: facturacion
        ? textoFacturacion(facturacion.numero)
        : '─',
      fecha_facturacion: facturacion
        ? fechaFacturacion(facturacion.fecha)
        : '─',
      metodo_pago: facturacion
        ? textoFacturacion(facturacion.metodo)
        : '─',
    };
  });
}

/** Escapa un valor para CSV entre comillas, con decimales españoles. */
function valorCsv(valor) {
  if (valor === null || valor === undefined) return '""';

  const texto =
    typeof valor === 'number'
      ? String(valor).replace('.', ',')
      : String(valor);

  return `"${texto.replace(/"/g, '""')}"`;
}

/**
 * Genera un CSV compatible con Excel español (BOM UTF-8 y separador `;`).
 * @param {Array<Object>} columnas
 * @param {Array<Object>} filas
 * @returns {string}
 */
export function generarCsv(columnas = [], filas = []) {
  const lineas = [
    columnas.map((columna) => valorCsv(columna.label)).join(';'),
  ];

  filas.forEach((fila) => {
    lineas.push(
      columnas
        .map((columna) => valorCsv(fila[columna.key]))
        .join(';'),
    );
  });

  return `\uFEFF${lineas.join('\r\n')}`;
}

/** Descarga un texto como archivo. */
export function descargarTexto(texto, nombre, tipo) {
  const blob = new Blob([texto], { type: tipo });
  descargarBlob(blob, nombre);
}

/** Descarga un Blob usando un enlace temporal. */
export function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');

  enlace.href = url;
  enlace.download = nombre;
  enlace.style.display = 'none';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Genera y descarga un XLSX. La librería se carga bajo demanda para no
 * aumentar el bundle principal.
 *
 * @param {Array<Object>} columnas
 * @param {Array<Object>} filas
 * @param {string} nombre
 */
export async function descargarXlsx(columnas = [], filas = [], nombre) {
  const { default: writeExcelFile } = await import(
    'write-excel-file/universal'
  );
  const datos = [
    columnas.map((columna) => ({
      value: columna.label,
      fontWeight: 'bold',
    })),
    ...filas.map((fila) =>
      columnas.map((columna) => {
        const valor = fila[columna.key];
        return valor === '' || valor === null || valor === undefined
          ? null
          : valor;
      }),
    ),
  ];

  const columnasAncho = columnas.map((columna) => ({
    width: columna.width ?? 14,
  }));
  const blob = await writeExcelFile(datos, {
    columns: columnasAncho,
    sheet: 'Servicios',
  }).toBlob();

  descargarBlob(blob, nombre);
}

/** Marca de fecha local `yyyyMMdd_HHmm` para el nombre del archivo. */
function marcaFecha() {
  const fecha = new Date();
  const dos = (valor) => String(valor).padStart(2, '0');

  return [
    `${fecha.getFullYear()}${dos(fecha.getMonth() + 1)}${dos(
      fecha.getDate(),
    )}`,
    `${dos(fecha.getHours())}${dos(fecha.getMinutes())}`,
  ].join('_');
}

/**
 * Nombre del archivo exportado. Si hay varios bloques se añade el número.
 * @param {'csv'|'xlsx'} formato
 * @param {number} bloque
 * @param {number} totalBloques
 */
export function nombreArchivoExportacion(
  formato,
  bloque = 1,
  totalBloques = 1,
) {
  const extension = formato === 'csv' ? 'csv' : 'xlsx';
  const sufijo = totalBloques > 1 ? `_bloque-${bloque}` : '';

  return `servicios_${marcaFecha()}${sufijo}.${extension}`;
}
