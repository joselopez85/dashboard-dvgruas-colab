import { descargarBlob } from '@/services/serviciosExport';
import { RESULTADOS_FALLBACK } from '@/config/servicios';

/**
 * Utilidades del modal 'Resúmenes' de /servicios.
 *
 * El agregado lo calcula la API (`GET /servicios/resumen`): aquí solo se
 * preparan las opciones de usuario y la exportación a Excel.
 */

/** Fechas por defecto del formulario: del día 1 del mes actual a hoy (dd-mm-yyyy). */
export function rangoDefectoResumen(fecha = new Date()) {
  const dos = (valor) => String(valor).padStart(2, '0');
  const mes = dos(fecha.getMonth() + 1);

  return {
    desde: `01-${mes}-${fecha.getFullYear()}`,
    hasta: `${dos(fecha.getDate())}-${mes}-${fecha.getFullYear()}`,
  };
}

/** Normaliza un rol o tarifa a mayúsculas sin espacios. */
function normalizar(valor) {
  return String(valor ?? '').toUpperCase().trim();
}

/**
 * Opciones del Select2 de usuario según el rol autenticado.
 *
 * - ADMIN: todos los usuarios y la opción "Todos".
 * - COOR: su propio usuario y los de `user.options.employees`.
 * - Resto: el campo no se muestra.
 *
 * @param {Object} params
 * @param {Array<Object>} params.usuarios Catálogo de `/catalogos/usuarios`.
 * @param {Object} params.usuarioActual `user` de la sesión.
 * @param {string[]} params.roles Roles con selector (`config.resumenes`).
 * @returns {{ visible: boolean, opciones: Array<Object>, defecto: string }}
 */
export function opcionesUsuariosResumen({
  usuarios = [],
  usuarioActual = null,
  roles = [],
}) {
  const rol = normalizar(usuarioActual?.role);
  const permitidos = (Array.isArray(roles) ? roles : []).map(normalizar);

  if (!permitidos.includes(rol)) {
    return { visible: false, opciones: [], defecto: '' };
  }

  const catalogo = new Map();

  (Array.isArray(usuarios) ? usuarios : []).forEach((usuario) => {
    if (usuario?.id) catalogo.set(String(usuario.id), usuario);
  });

  const opcion = (id) => {
    const usuario = catalogo.get(String(id));

    return {
      value: String(id),
      label: usuario?.nombre
        ? `${usuario.nombre} · ${id}`
        : String(id),
    };
  };

  if (rol === 'ADMIN') {
    const lista = [...catalogo.keys()].map(opcion).sort((a, b) =>
      a.label.localeCompare(b.label, 'es'),
    );

    return {
      visible: true,
      opciones: [{ value: '', label: 'Todos los usuarios' }, ...lista],
      defecto: '',
    };
  }

  const propios = [usuarioActual?.id].filter(Boolean).map(String);
  const empleados = Array.isArray(usuarioActual?.options?.employees)
    ? usuarioActual.options.employees.map(String).filter(Boolean)
    : [];
  const ids = [...new Set([...propios, ...empleados])];
  // Elimina ids repetidos y ordena: primero el propio, luego los empleados.
  const lista = [
    ...propios.map(opcion),
    ...ids
      .filter((id) => !propios.includes(id))
      .map(opcion)
      .sort((a, b) => a.label.localeCompare(b.label, 'es')),
  ];

  return {
    visible: true,
    opciones: lista,
    defecto: propios[0] ?? '',
  };
}

/** `true` si la respuesta del resumen tiene la forma esperada. */
export function esResumenValido(datos) {
  return Boolean(datos?.totales && Array.isArray(datos.porTipo));
}

/** Filas de la tabla resumen (Detalle / Servicios / Cantidad total / Valor). */
export function filasResumen(totales = {}) {
  const efectivos = totales.efectivos ?? {};
  const anulados = totales.anulados ?? {};
  const plus = totales.plus ?? {};
  const total = totales.total ?? {};

  // El total visible suma solo los valores mostrados (efectivos + PLUS):
  // los anulados se muestran con "─".
  const valorTotal = (Number(efectivos.valor) || 0) +
    (Number(plus.valor) || 0);

  return [
    {
      detalle: 'Servicios efectivos',
      servicios: Number(efectivos.servicios) || 0,
      cantidad: Number(efectivos.cantidad) || 0,
      valor: Number(efectivos.valor) || 0,
    },
    {
      detalle: 'Servicios anulados',
      servicios: Number(anulados.servicios) || 0,
      cantidad: Number(anulados.cantidad) || 0,
      valor: null,
    },
    {
      detalle: 'Servicios PLUS',
      servicios: Number(plus.servicios) || 0,
      cantidad: Number(plus.cantidad) || 0,
      valor: Number(plus.valor) || 0,
    },
    {
      detalle: 'Total de servicios',
      servicios: Number(total.servicios) || 0,
      cantidad: Number(total.cantidad) || 0,
      valor: valorTotal,
    },
  ];
}

/**
 * Filas de la tabla por tipo, en el orden de `config.resumenes.tipos` y con
 * una fila final para los tipos no listados.
 *
 * El detalle se muestra como `CÓDIGO - Nombre`, usando el catálogo de
 * resultados, el fallback local o la etiqueta de `config.resumenes.tipos`.
 */
export function filasPorTipo({
  porTipo = [],
  tipos = [],
  incluirOtros = true,
  etiquetas = {},
} = {}) {
  const mapa = new Map();

  (Array.isArray(porTipo) ? porTipo : []).forEach((fila) => {
    const tipo = String(fila?.tipo ?? '(sin tipo)');
    mapa.set(tipo, {
      tipo,
      servicios: Number(fila?.servicios) || 0,
      cantidad: Number(fila?.cantidad) || 0,
      valor: Number(fila?.valor) || 0,
    });
  });

  const usados = new Set();
  const filas = (Array.isArray(tipos) ? tipos : []).map((item) => {
    const tipo = String(item?.codigo ?? '');
    const datos = mapa.get(tipo);
    const nombreCatalogo = String(etiquetas?.[tipo] ?? '').trim();
    const nombreFallback = String(RESULTADOS_FALLBACK[tipo] ?? '').trim();
    const nombreConfig = String(item?.etiqueta ?? '').trim();
    const nombre =
      nombreCatalogo ||
      nombreFallback ||
      (nombreConfig && nombreConfig !== tipo ? nombreConfig : '');
    usados.add(tipo);

    return {
      detalle: nombre ? `${tipo} - ${nombre}` : tipo,
      servicios: datos?.servicios ?? 0,
      cantidad: datos?.cantidad ?? 0,
      valor: datos?.valor ?? 0,
    };
  });

  if (incluirOtros) {
    let servicios = 0;
    let cantidad = 0;
    let valor = 0;

    mapa.forEach((datos, tipo) => {
      if (usados.has(tipo)) return;
      servicios += datos.servicios;
      cantidad += datos.cantidad;
      valor += datos.valor;
    });

    if (servicios > 0 || cantidad !== 0) {
      filas.push({
        detalle: 'Otros tipos',
        servicios,
        cantidad,
        valor,
      });
    }
  }

  return filas;
}

/** Nombre del archivo XLSX: `resumen-servicios_<desde>_<hasta>.xlsx`. */
export function nombreArchivoResumen(desde, hasta) {
  return `resumen-servicios_${desde}_${hasta}.xlsx`;
}

/**
 * Exporta los dos resúmenes a un XLSX con dos hojas.
 *
 * @param {Object} params
 * @param {string} params.desde Fecha API (YYYY-MM-DD).
 * @param {string} params.hasta Fecha API (YYYY-MM-DD).
 * @param {Array<Object>} params.filas Totales (Detalle / cantidad / valor).
 * @param {Array<Object>} params.tipos Detalle por tipo.
 */
export async function descargarResumenXlsx({ desde, hasta, filas = [], tipos = [] }) {
  const { default: writeExcelFile } = await import(
    'write-excel-file/universal'
  );

  const cabecera = () => [
    { value: 'Detalle', fontWeight: 'bold' },
    { value: 'Servicios', fontWeight: 'bold' },
    { value: 'Cantidad total', fontWeight: 'bold' },
    { value: 'Valor', fontWeight: 'bold' },
  ];

  const fila = (item) => [
    { value: item?.detalle ?? '' },
    {
      value: Number(item?.servicios) || 0,
      type: Number,
      format: '#,##0',
    },
    {
      value: Number(item?.cantidad) || 0,
      type: Number,
      format: '#,##0.00',
    },
    item?.valor === null || item?.valor === undefined
      ? null
      : { value: Number(item.valor) || 0, type: Number },
  ];

  const datos = (lista) => [cabecera(), ...lista.map(fila)];

  const columnas = [
    { width: 28 },
    { width: 10 },
    { width: 14 },
    { width: 16 },
  ];

  const blob = await writeExcelFile([
    {
      data: datos(filas),
      sheet: 'Resumen',
      columns: columnas,
      stickyRowsCount: 1,
    },
    {
      data: datos(tipos),
      sheet: 'Por tipo',
      columns: columnas,
      stickyRowsCount: 1,
    },
  ]).toBlob();

  descargarBlob(blob, nombreArchivoResumen(desde, hasta));
}
