/**
 * Menú de usuario del header.
 *
 * - `to`     navega a una ruta.
 * - `action` ejecuta una acción conocida por HeaderUserMenu.vue.
 */
export const headerUserMenu = [
  { label: 'Panel', to: '/', icon: 'Home-dashboard' },
  { label: 'Servicios', to: '/servicios', icon: 'Document' },
  { label: 'Cerrar sesión', action: 'logout', icon: 'Login', divider: true },
];
