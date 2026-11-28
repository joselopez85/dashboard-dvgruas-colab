/**
 * Datos de ejemplo del dashboard.
 *
 * TODO API dv-platform: sustituir este archivo por las respuestas del
 * endpoint de servicios. La forma de los datos está pensada para que cada
 * componente reciba exactamente lo que necesita.
 */
export const dashboardMock = {
  page: {
    title: 'Panel de colaborador',
    subtitle: 'Resumen de tu actividad en DV Grúas.',
    breadcrumb: ['Inicio', 'Panel'],
  },

  kpis: [
    {
      id: 'services',
      title: 'Servicios realizados',
      subtitle: 'Marzo 2026',
      chartId: 'bitcoin-chart',
      color: '#293D8F',
      series: [18, 24, 20, 31, 27, 35, 30, 38, 34, 42, 39, 46],
      stats: [
        { icon: 'iconly-Document', value: '42 servicios' },
        { icon: 'iconly-Time-Square', value: '126 h' },
        { icon: 'iconly-Location', value: '1.240 km' },
        { icon: 'iconly-Star', value: '4,8' },
      ],
    },
    {
      id: 'amount',
      title: 'Importe generado',
      subtitle: 'Marzo 2026',
      chartId: 'ripple-chart',
      color: '#ED8B31',
      series: [1200, 1450, 1320, 1780, 1650, 2100, 1980, 2240, 2050, 2480, 2610, 2980],
      stats: [
        { icon: 'iconly-Wallet', value: '3.480 €' },
        { icon: 'iconly-Buy', value: '2.980 €' },
        { icon: 'iconly-Chart', value: '82,86 €' },
        { icon: 'iconly-Shield-Done', value: '3 revisar' },
      ],
    },
    {
      id: 'kms',
      title: 'Kilómetros',
      subtitle: 'Marzo 2026',
      chartId: 'ethereum-chart',
      color: '#182451',
      series: [820, 910, 870, 1020, 990, 1110, 1080, 1160, 1140, 1210, 1190, 1240],
      stats: [
        { icon: 'iconly-Location', value: '1.240 km' },
        { icon: 'iconly-Document', value: '38 servicios' },
        { icon: 'iconly-Chart', value: '32,6 km' },
        { icon: 'iconly-Home', value: 'Base 12' },
      ],
    },
  ],

  activity: {
    months: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    services: [28, 34, 31, 38, 36, 42, 40, 45, 43, 48, 46, 52],
    amounts: [2180, 2640, 2480, 3010, 2890, 3480, 3320, 3760, 3540, 3980, 3810, 4290],
    legends: [
      { label: 'Servicios', color: 'bg-primary' },
      { label: 'Importes (€)', color: 'bg-secondary' },
    ],
    tabs: ['Anual', 'Mensual', 'Semanal'],
  },

  upcomingServices: [
    {
      date: '15 marzo',
      items: [
        {
          time: '09:00',
          title: 'REM · B-1234',
          subtitle: 'RACC · Barcelona',
          tone: 'primary',
        },
        {
          time: '10:30',
          title: 'RIS · 4821',
          subtitle: 'Línea Directa',
          tone: 'secondary',
        },
      ],
    },
    {
      date: '17 marzo',
      items: [
        {
          time: '12:00',
          title: 'FCC · 9021',
          subtitle: 'Allianz · Badalona',
          tone: 'primary',
        },
        {
          time: '08:00',
          title: 'EXT · 7712',
          subtitle: 'Carset · Terrassa',
          tone: 'secondary',
        },
        {
          time: '11:00',
          title: 'REM · 3310',
          subtitle: 'RACE · Sabadell',
          tone: 'primary',
        },
      ],
    },
  ],

  notices: [
    {
      title: 'Nuevas tarifas de EFICALIA para abril',
      date: 'Lun, 10 mar 2026 · 09:00',
      image: '/assets/images/dashboard-1/news-update/1.png',
    },
    {
      title: 'Revisión de servicios con recorrido b-b',
      date: 'Mar, 11 mar 2026 · 12:30',
      image: '/assets/images/dashboard-1/news-update/2.png',
    },
    {
      title: 'Actualización de la app de partes de trabajo',
      date: 'Mié, 12 mar 2026 · 08:15',
      image: '/assets/images/dashboard-1/news-update/3.png',
    },
    {
      title: 'Recordatorio: documentación de vehículos',
      date: 'Jue, 13 mar 2026 · 10:00',
      image: '/assets/images/dashboard-1/news-update/4.png',
    },
    {
      title: 'Cambio de base de salida en L’Hospitalet',
      date: 'Vie, 14 mar 2026 · 16:45',
      image: '/assets/images/dashboard-1/news-update/5.png',
    },
    {
      title: 'Formación interna: atención en carretera',
      date: 'Lun, 17 mar 2026 · 09:30',
      image: '/assets/images/dashboard-1/news-update/6.png',
    },
  ],

  recentServices: [
    {
      client: 'RACC',
      service: 'REM',
      expediente: '2026-03-0231',
      date: '12 mar 2026',
      amount: '180,00 €',
      status: 'Completado',
      statusType: 'success',
      avatar: '/assets/images/dashboard-3/user/7.png',
    },
    {
      client: 'Línea Directa',
      service: 'RIS',
      expediente: '2026-03-0228',
      date: '11 mar 2026',
      amount: '95,50 €',
      status: 'Completado',
      statusType: 'success',
      avatar: '/assets/images/dashboard-3/user/8.png',
    },
    {
      client: 'Allianz',
      service: 'FCC',
      expediente: '2026-03-0224',
      date: '10 mar 2026',
      amount: '140,00 €',
      status: 'Pendiente',
      statusType: 'warning',
      avatar: '/assets/images/dashboard-3/user/9.png',
    },
    {
      client: 'Carset',
      service: 'EXT',
      expediente: '2026-03-0219',
      date: '09 mar 2026',
      amount: '210,75 €',
      status: 'Revisar',
      statusType: 'danger',
      avatar: '/assets/images/dashboard-3/user/10.png',
    },
    {
      client: 'RACE',
      service: 'REM',
      expediente: '2026-03-0215',
      date: '08 mar 2026',
      amount: '165,00 €',
      status: 'Completado',
      statusType: 'success',
      avatar: '/assets/images/dashboard-3/user/11.png',
    },
    {
      client: 'EFICALIA',
      service: 'AP',
      expediente: '2026-03-0209',
      date: '07 mar 2026',
      amount: '70,00 €',
      status: 'En curso',
      statusType: 'info',
      avatar: '/assets/images/dashboard-3/user/12.png',
    },
  ],

  latestServices: [
    {
      client: 'RACC',
      type: 'Asistencia en carretera',
      detail: 'REM · 32 km',
      date: 'Hoy',
      avatar: '/assets/images/dashboard-3/user/13.png',
    },
    {
      client: 'Línea Directa',
      type: 'Reparación in situ',
      detail: 'RIS · 14 km',
      date: 'Ayer',
      avatar: '/assets/images/dashboard-3/user/14.png',
    },
    {
      client: 'Allianz',
      type: 'Fallo de batería',
      detail: 'FCC · 21 km',
      date: 'Hace 2 días',
      avatar: '/assets/images/dashboard-3/user/15.png',
    },
    {
      client: 'Carset',
      type: 'Extracción',
      detail: 'EXT · 27 km',
      date: 'Hace 2 días',
      avatar: '/assets/images/dashboard-3/user/16.png',
    },
    {
      client: 'RACE',
      type: 'Remolque a base',
      detail: 'REM · 18 km',
      date: 'Hace 3 días',
      avatar: '/assets/images/dashboard-3/user/17.png',
    },
    {
      client: 'EFICALIA',
      type: 'Apertura de base',
      detail: 'AP · 0 km',
      date: 'Hace 4 días',
      avatar: '/assets/images/dashboard-3/user/18.png',
    },
    {
      client: 'RACC',
      type: 'Remolque a destino',
      detail: 'REM · 41 km',
      date: 'Hace 5 días',
      avatar: '/assets/images/dashboard-3/user/19.png',
    },
  ],

  serviceTypes: [
    { label: 'REM', value: 42 },
    { label: 'RIS', value: 26 },
    { label: 'FCC', value: 18 },
    { label: 'EXT', value: 9 },
    { label: 'ANU', value: 5 },
  ],

  tasks: [
    {
      title: 'Revisar servicio con recorrido b-b',
      detail: 'Expediente 2026-03-0224',
      time: '2 h',
      tone: 'line-primary',
      done: false,
    },
    {
      title: 'Completar kms del servicio 2026-03-0219',
      detail: 'Falta la distancia de vuelta',
      time: '4 h',
      tone: 'line-secondary',
      done: true,
    },
    {
      title: 'Confirmar importe con Carset',
      detail: 'Servicio EXT del 09/03',
      time: '6 h',
      tone: 'line-danger',
      done: false,
    },
    {
      title: 'Subir parte firmado',
      detail: 'Cliente Allianz',
      time: '8 h',
      tone: 'line-info',
      done: false,
    },
    {
      title: 'Revisar clasificación UND',
      detail: 'Sin tipo detectado',
      time: '1 h',
      tone: 'line-warning',
      done: false,
    },
  ],

  assignments: [
    {
      client: 'RACC',
      service: 'REM',
      startDate: '12 mar 2026',
      status: 'Completado',
      statusType: 'success',
      amount: '180,00 €',
      avatar: '/assets/images/dashboard-3/user/1.png',
    },
    {
      client: 'Línea Directa',
      service: 'RIS',
      startDate: '11 mar 2026',
      status: 'Completado',
      statusType: 'success',
      amount: '95,50 €',
      avatar: '/assets/images/dashboard-3/user/2.png',
    },
    {
      client: 'Allianz',
      service: 'FCC',
      startDate: '10 mar 2026',
      status: 'Pendiente',
      statusType: 'warning',
      amount: '140,00 €',
      avatar: '/assets/images/dashboard-3/user/3.png',
    },
    {
      client: 'Carset',
      service: 'EXT',
      startDate: '09 mar 2026',
      status: 'Revisar',
      statusType: 'danger',
      amount: '210,75 €',
      avatar: '/assets/images/dashboard-3/user/4.png',
    },
    {
      client: 'RACE',
      service: 'REM',
      startDate: '08 mar 2026',
      status: 'Completado',
      statusType: 'success',
      amount: '165,00 €',
      avatar: '/assets/images/dashboard-3/user/5.png',
    },
    {
      client: 'EFICALIA',
      service: 'AP',
      startDate: '07 mar 2026',
      status: 'En curso',
      statusType: 'info',
      amount: '70,00 €',
      avatar: '/assets/images/dashboard-3/user/6.png',
    },
  ],
};
