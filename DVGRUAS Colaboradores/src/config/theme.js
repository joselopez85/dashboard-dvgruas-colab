/**
 * Paleta de marca de DV Grúas.
 *
 * - primary   #293D8F  color principal y primario
 * - secondary #182451  color secundario
 * - accent    #ED8B31  color terciario / acento
 *
 * Los nombres de variables (--theme-default, --theme-secondary...) son los que
 * usa la plantilla Admiro en su CSS. No se edita el style.css original: los
 * valores se sobrescriben en src/styles/theme.css.
 */
export const BRAND = {
  primary: '#293D8F',
  secondary: '#182451',
  accent: '#ED8B31',
};

/**
 * AdmiroAdminConfig lo leen los scripts de gráficos de la plantilla.
 * Se define antes de cargar cualquier script de página.
 */
if (typeof window !== 'undefined') {
  window.AdmiroAdminConfig = {
    primary: BRAND.primary,
    secondary: BRAND.secondary,
    accent: BRAND.accent,
  };
}
