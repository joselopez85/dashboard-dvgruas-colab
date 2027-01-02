// Utilidades de presentación de notificaciones del dashboard.

const ETIQUETAS_PERMITIDAS = new Set([
  'b',
  'strong',
  'i',
  'em',
  'u',
  's',
  'br',
  'p',
  'div',
  'span',
  'small',
  'ul',
  'ol',
  'li',
  'pre',
  'code',
  'hr',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
]);

const ETIQUETAS_ELIMINAR = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'link',
  'meta',
  'base',
  'noscript',
  'template',
]);

const TIPOS_NODO = {
  ELEMENTO: 1,
  TEXTO: 3,
};

/**
 * Construye una copia segura de un árbol DOM usando solo etiquetas permitidas
 * y sin atributos (ni estilos, ni eventos, ni enlaces).
 * @param {Document} documento
 * @param {Node} destino
 * @param {NodeListOf<ChildNode>} origen
 */
function copiarNodosSeguros(documento, destino, origen) {
  for (const nodo of origen) {
    if (nodo.nodeType === TIPOS_NODO.TEXTO) {
      destino.appendChild(documento.createTextNode(nodo.nodeValue ?? ''));
      continue;
    }

    if (nodo.nodeType !== TIPOS_NODO.ELEMENTO) continue;

    const etiqueta = String(nodo.tagName ?? '').toLowerCase();

    if (ETIQUETAS_ELIMINAR.has(etiqueta)) continue;

    if (!ETIQUETAS_PERMITIDAS.has(etiqueta)) {
      copiarNodosSeguros(documento, destino, nodo.childNodes);
      continue;
    }

    const nuevo = documento.createElement(etiqueta);

    if (etiqueta === 'br' || etiqueta === 'hr') {
      destino.appendChild(nuevo);
      continue;
    }

    copiarNodosSeguros(documento, nuevo, nodo.childNodes);
    destino.appendChild(nuevo);
  }
}

/**
 * Sanitiza el HTML de una notificación para mostrarlo con `v-html`.
 * Conserva solo formato básico; elimina scripts, estilos, iframes, eventos y
 * enlaces. El texto plano con saltos de línea se mantiene como texto.
 * @param {string|null|undefined} valor
 * @returns {string}
 */
export function sanitizarHtmlNotificacion(valor) {
  const texto = String(valor ?? '');

  if (!texto) return '';
  if (typeof DOMParser === 'undefined') return '';

  const documento = new DOMParser().parseFromString(texto, 'text/html');
  const contenedor = documento.createElement('div');

  copiarNodosSeguros(documento, contenedor, documento.body.childNodes);

  return contenedor.innerHTML;
}
