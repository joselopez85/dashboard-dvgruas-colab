/**
 * Menú lateral dinámico.
 *
 * Cada sección tiene un título y una lista de items. Un item puede tener
 * `children` para crear un submenú. Los iconos son símbolos del sprite de
 * la plantilla: /assets/svg/iconly-sprite.svg#<icon>
 *
 * Ejemplo de item con submenú:
 * {
 *   label: 'Servicios',
 *   icon: 'Document',
 *   children: [
 *     { label: 'Todos', to: '/servicios' },
 *     { label: 'Pendientes', to: '/servicios?estado=pendiente' },
 *   ],
 * }
 */
export const sidebarMenu = [
  {
    title: 'General',
    items: [
      {
        label: 'Panel',
        to: '/',
        icon: 'Home-dashboard',
        exact: true,
      },
      {
        label: 'Notificaciones',
        to: '/notificaciones',
        icon: 'notification',
      },
    ],
  },
  {
    title: 'Operativa',
    items: [
      {
        label: 'Servicios',
        to: '/servicios',
        icon: 'Document',
        access: ['services', 'coord_services'],
      },
      {
        label: 'Workers',
        to: '/workers',
        icon: 'Work',
        access: 'workers',
      },
    ],
  },
  {
    title: 'Administración',
    items: [
      {
        label: 'Usuarios',
        to: '/usuarios',
        icon: 'Profile',
        access: 'users',
      },
      {
        label: 'Scheduler',
        to: '/scheduler',
        icon: 'Calendar',
        access: 'scheduler',
      },
    ],
  },
];
