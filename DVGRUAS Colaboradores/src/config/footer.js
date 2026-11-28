import { APP } from './app';

export function getFooterConfig() {
  return {
    copyright: `© ${new Date().getFullYear()} ${APP.company}. Uso interno.`,
    note: 'Plataforma privada para colaboradores.',
  };
}
