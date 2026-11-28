/**
 * Cargador de scripts de la plantilla.
 *
 * Los scripts se cargan una sola vez por URL y en orden secuencial. Así los
 * gráficos y widgets del template no se cargan en el login ni se duplican al
 * navegar entre páginas.
 */
const pending = new Map();

export function loadScript(src) {
  if (typeof document === 'undefined') return Promise.resolve();

  if (pending.has(src)) return pending.get(src);

  const existing = document.querySelector(`script[data-dv-src="${src}"]`);
  if (existing) {
    const resolved = Promise.resolve();
    pending.set(src, resolved);
    return resolved;
  }

  const promise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.dvSrc = src;
    script.onload = () => resolve();
    script.onerror = () => {
      pending.delete(src);
      script.remove();
      reject(new Error(`No se pudo cargar el script: ${src}`));
    };
    document.body.appendChild(script);
  });

  pending.set(src, promise);
  return promise;
}

export async function loadScripts(sources = []) {
  for (const src of sources) {
    await loadScript(src);
  }
}
