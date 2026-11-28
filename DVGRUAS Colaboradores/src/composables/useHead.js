import { reactive, onBeforeUnmount } from 'vue';
import { APP } from '@/config/app';

/**
 * Estado global del <head>. AppHead.vue lo observa y aplica los cambios al
 * documento. Las vistas pueden sobrescribir title/description o añadir
 * hojas de estilo y scripts concretos.
 */
export const headState = reactive({
  title: '',
  description: '',
  robots: '',
  links: [],
  scripts: [],
});

const DEFAULT_ROBOTS =
  'noindex, nofollow, noarchive, nosnippet, noimageindex';

export function resetHead() {
  headState.title = '';
  headState.description = '';
  headState.robots = '';
  headState.links = [];
  headState.scripts = [];
}

/**
 * Aplica una configuración puntual al head de la página actual.
 *
 * @param {object} options
 * @param {string} [options.title]
 * @param {string} [options.description]
 * @param {string} [options.robots]
 * @param {Array}  [options.links]   - [{ rel, href, ...atributos }]
 * @param {Array}  [options.scripts] - [{ src, ...atributos }]
 */
export function useHead(options = {}) {
  headState.title = options.title ?? headState.title;
  headState.description = options.description ?? headState.description;
  headState.robots = options.robots ?? headState.robots;
  headState.links = options.links ?? headState.links;
  headState.scripts = options.scripts ?? headState.scripts;

  onBeforeUnmount(resetHead);
}

export function getDefaultRobots() {
  return DEFAULT_ROBOTS;
}

export function buildTitle(title) {
  if (!title) return APP.defaultTitle;
  if (title.includes(APP.shortName)) return title;
  return `${title} · ${APP.shortName}`;
}
