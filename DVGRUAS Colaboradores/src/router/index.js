import { createRouter, createWebHistory } from 'vue-router';
import {
  ensureSession,
  hasMenuAccess,
  isAuthenticated,
  mustChangePassword,
} from '@/stores/auth';

import AuthLayout from '@/layouts/AuthLayout.vue';
import DashboardLayout from '@/layouts/DashboardLayout.vue';
import BuscarView from '@/views/BuscarView.vue';
import LoginView from '@/views/LoginView.vue';
import RequestPasswordView from '@/views/RequestPasswordView.vue';
import ForgotPasswordView from '@/views/ForgotPasswordView.vue';
import ResetPasswordView from '@/views/ResetPasswordView.vue';
import ChangePasswordView from '@/views/ChangePasswordView.vue';
import DashboardView from '@/views/DashboardView.vue';
import ServiciosView from '@/views/ServiciosView.vue';
import UsuariosView from '@/views/UsuariosView.vue';
import WorkersView from '@/views/WorkersView.vue';
import SchedulerView from '@/views/SchedulerView.vue';
import NotificacionesView from '@/views/NotificacionesView.vue';
import NotFoundView from '@/views/NotFoundView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/login',
      component: AuthLayout,
      children: [
        {
          path: '',
          name: 'login',
          component: LoginView,
          meta: {
            title: 'Iniciar sesión',
            description: 'Acceso privado para colaboradores de DV Grúas.',
            guestOnly: true,
          },
        },
      ],
    },
    {
      path: '/recibir-password',
      component: AuthLayout,
      children: [
        {
          path: '',
          name: 'request-password',
          component: RequestPasswordView,
          meta: {
            title: 'Recibir contraseña',
            description:
              'Solicita la primera contraseña temporal de colaborador.',
            guestOnly: true,
          },
        },
      ],
    },
    {
      path: '/recuperar-password',
      component: AuthLayout,
      children: [
        {
          path: '',
          name: 'forgot-password',
          component: ForgotPasswordView,
          meta: {
            title: 'Recuperar contraseña',
            description: 'Solicita un enlace para restablecer la contraseña.',
            guestOnly: true,
          },
        },
      ],
    },
    {
      path: '/reset-password',
      component: AuthLayout,
      children: [
        {
          path: '',
          name: 'reset-password',
          component: ResetPasswordView,
          meta: {
            title: 'Nueva contraseña',
            description: 'Restablece la contraseña de tu cuenta.',
          },
        },
      ],
    },
    {
      path: '/cambiar-password',
      component: AuthLayout,
      children: [
        {
          path: '',
          name: 'change-password',
          component: ChangePasswordView,
          meta: {
            requiresAuth: true,
            title: 'Cambiar contraseña',
            description: 'Cambia la contraseña temporal por una definitiva.',
          },
        },
      ],
    },
    {
      path: '/',
      component: DashboardLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: DashboardView,
          meta: {
            title: 'Panel',
            description: 'Resumen de servicios y actividad del colaborador.',
          },
        },
        {
          path: 'notificaciones',
          name: 'notifications',
          component: NotificacionesView,
          meta: {
            title: 'Notificaciones',
            description: 'Avisos e información del sistema.',
          },
        },
        {
          path: 'buscar',
          name: 'search',
          component: BuscarView,
          meta: {
            title: 'Buscar',
            description: 'Búsqueda de servicios por expediente, cliente o matrícula.',
          },
        },
        {
          path: 'servicios',
          name: 'services',
          component: ServiciosView,
          meta: {
            title: 'Servicios',
            description: 'Servicios realizados y sus importes.',
            menuAccess: ['services', 'coord_services'],
          },
        },
        {
          path: 'workers',
          name: 'workers',
          component: WorkersView,
          meta: {
            title: 'Workers',
            description: 'Ejecución de los procesos de extracción y cálculo.',
            menuAccess: 'workers',
          },
        },
        {
          path: 'scheduler',
          name: 'scheduler',
          component: SchedulerView,
          meta: {
            title: 'Scheduler',
            description: 'Configuración, estado y ejecuciones del scheduler.',
            menuAccess: 'scheduler',
          },
        },
        {
          path: 'usuarios',
          name: 'users',
          component: UsuariosView,
          meta: {
            title: 'Usuarios',
            description: 'Gestión de usuarios, roles y tarifas.',
            menuAccess: 'users',
          },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      component: AuthLayout,
      children: [
        {
          path: '',
          name: 'not-found',
          component: NotFoundView,
          meta: {
            title: 'Página no encontrada',
            description: 'La página solicitada no existe.',
          },
        },
      ],
    },
  ],
});

/**
 * Rutas que un usuario con contraseña temporal puede visitar sin que el guard
 * lo devuelva a `/cambiar-password`. `/reset-password` es público y se permite
 * porque el enlace del correo prueba la propiedad de la cuenta.
 */
const FORCED_PASSWORD_ROUTES = new Set(['change-password', 'reset-password']);

router.beforeEach(async (to) => {
  // Valida el token almacenado contra /auth/me antes de decidir el acceso.
  await ensureSession();

  if (to.meta.requiresAuth && !isAuthenticated()) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    };
  }

  if (to.meta.guestOnly && isAuthenticated()) {
    if (mustChangePassword()) {
      return {
        name: 'change-password',
        query:
          typeof to.query.redirect === 'string'
            ? { redirect: to.query.redirect }
            : {},
      };
    }

    return { name: 'dashboard' };
  }

  // Contraseña temporal: bloquea el resto de la aplicación hasta cambiarla.
  if (
    isAuthenticated() &&
    mustChangePassword() &&
    !FORCED_PASSWORD_ROUTES.has(to.name)
  ) {
    return {
      name: 'change-password',
      query: { redirect: to.fullPath },
    };
  }

  if (to.meta.menuAccess && !hasMenuAccess(to.meta.menuAccess)) {
    return { name: 'dashboard' };
  }

  return true;
});

export default router;
