# DV Grúas · Colaboradores

Plataforma web privada para los colaboradores de **DV Grúas y Asistencia SL**
(Cataluña, España). El objetivo es que cada colaborador pueda consultar los
servicios realizados y el precio de cada uno.

Esta primera fase monta la **estructura visual y de navegación** con Vue 3 y la
plantilla Admiro. La API real se desarrollará después en
`F:\Dev\AutoIARace\dv-platform`.

## Estado actual

- Login real contra la API (`usuarios`), con “Recordarme” que guarda solo el
  email en `localStorage` y sesión persistente en `localStorage`/`sessionStorage`.
- Recuperación de contraseña: recibir contraseña temporal, solicitar enlace,
  restablecerla desde `/reset-password` y cambio obligatorio de la temporal en
  `/cambiar-password`.
- Rutas del dashboard protegidas y menú filtrado por
  `user.permissions.menu_access`.
- Pantalla `/workers` con Extractor, Calculador y Tarificador: modal de filtros,
  ejecución, cancelación y logs en vivo (SSE + fallback a polling).
- Pantalla `/servicios`: listado paginado con filtros, alta, edición, anulación y
  acciones de cálculo/tarificación. Vista de operarios y coordinadores según
  permisos del rol.
- Dashboard completo adaptado a DV Grúas con datos de ejemplo.
- Cliente HTTP preparado para desarrollo (`/api` por proxy) y producción
  (`https://api.dvgruas.cc/api`).
- Bloqueo de indexación mediante `robots.txt` y metadatos `noindex`.

## Requisitos

- Node.js `^22.18.0` o `>=24.12.0`.
- npm.

## Instalación y comandos

```bash
npm install
npm run dev      # servidor de desarrollo
npm run build    # build de producción en dist/
npm run preview  # previsualiza el build
```

## Estructura

```text
src/
├── App.vue                    # AppHead + loader + RouterView
├── main.js                    # arranque de Vue, router y estilos
├── router/index.js            # rutas, sesión y permisos
├── layouts/
│   ├── AuthLayout.vue         # login, contraseñas y 404
│   └── DashboardLayout.vue    # header + sidebar + contenido + footer
├── views/
│   ├── LoginView.vue
│   ├── RequestPasswordView.vue    # recibir contraseña temporal
│   ├── ForgotPasswordView.vue     # solicitar enlace de recuperación
│   ├── ResetPasswordView.vue      # fijar nueva contraseña
│   ├── ChangePasswordView.vue     # cambio obligatorio de la temporal
│   ├── DashboardView.vue
│   ├── ServiciosView.vue
│   ├── WorkersView.vue
│   └── NotFoundView.vue
├── components/
│   ├── auth/AuthShell.vue     # estructura de las pantallas de auth
│   ├── head/AppHead.vue       # gestión dinámica del <head>
│   ├── layout/                # header, footer, sidebar, loader...
│   ├── dashboard/             # bloques del dashboard
│   ├── workers/               # cards, modal, formularios y logger
│   ├── servicios/             # tabla, filtros, alta/edición y acciones
│   ├── ui/                    # PageTitle, DatepickerInput, ModalShell...
│   └── illustrations/Error404.vue
├── composables/
│   ├── useHead.js
│   ├── useScript.js
│   ├── useDashboardCharts.js
│   ├── useDatepicker.js       # datepicker de Admiro + locale español
│   ├── useSwal.js             # SweetAlert2 (toasts y confirmaciones)
│   ├── useModalStack.js       # pila de modales y bloqueo de scroll
│   ├── useModalClose.js       # cierre animado desde los modales hijos
│   └── useSidebar.js
├── config/
│   ├── app.js                 # nombre, empresa, textos globales
│   ├── menu.js                # menú lateral dinámico + permisos
│   ├── headerMenu.js          # menú de usuario
│   ├── footer.js
│   ├── workers.js             # definición y payload de los workers
│   ├── servicios.js           # mapas, permisos y payloads de servicios
│   └── theme.js               # paleta DV + colores de gráficos
├── data/dashboard.mock.js     # datos de ejemplo
├── services/api.js            # cliente HTTP de dv-platform
├── stores/
│   ├── auth.js                # sesión real contra la API
│   └── workers.js             # ejecución, SSE/polling y logs
└── styles/
    ├── theme.css              # paleta DV y overrides de Admiro
    └── app.css                # ajustes propios de layout
```

Los assets de la plantilla están en `public/assets/` y **no deben editarse**.
Se sirven con rutas absolutas, por ejemplo `/assets/images/logo/logo1.png`.

## Cómo funciona

### Layouts

- `AuthLayout.vue` envuelve login y 404.
- `DashboardLayout.vue` compone `AppHeader`, `AppSidebar`, `<RouterView />` y
  `AppFooter`.

### `<head>` dinámico

`AppHead.vue` se monta una vez en `App.vue`. Usa:

1. `headState` de `src/composables/useHead.js`.
2. `route.meta.title` y `route.meta.description` como valores por defecto.

Una vista puede sobrescribir el head:

```js
import { useHead } from '@/composables/useHead';

useHead({
  title: 'Mi página',
  description: 'Descripción de la página',
  links: [{ rel: 'stylesheet', href: '/assets/css/extra.css' }],
});
```

### Menús dinámicos

- Menú lateral: `src/config/menu.js`.
- Menú de usuario: `src/config/headerMenu.js`.
- Footer: `src/config/footer.js`.

Para añadir una entrada al sidebar basta con añadir un objeto:

```js
{
  label: 'Tarifas',
  to: '/tarifas',
  icon: 'Wallet', // símbolo del sprite iconly
}
```

También admite `children` para submenús:

```js
{
  label: 'Servicios',
  icon: 'Document',
  children: [
    { label: 'Todos', to: '/servicios' },
    { label: 'Pendientes', to: '/servicios?estado=pendiente' },
  ],
}
```

Los iconos disponibles están en `/assets/svg/iconly-sprite.svg`. El valor de
`icon` es el nombre del símbolo, por ejemplo `Home-dashboard`.

Para restringir un item a ciertos roles, añade `access` con la opción de
`menu_access`:

```js
{
  label: 'Workers',
  to: '/workers',
  icon: 'Work',
  access: 'workers',
}
```

### API y entornos

`src/services/api.js` elige la URL base según el modo de Vite:

| Modo | URL base | Cómo funciona |
|---|---|---|
| Desarrollo (`npm run dev`) | `/api` | `vite.config.js` proxya a `http://127.0.0.1:3012` |
| Producción (`npm run build`) | `https://api.dvgruas.cc/api` | Llamadas directas por HTTPS |

`VITE_API_URL` sobrescribe ambas (ver `.env.example`). El cliente envía la
cookie de sesión (`credentials: 'include'`) y `Authorization: Bearer`.

### Autenticación

- Login real contra `POST /auth/login`; el token se guarda en
  `dv_auth_session` (localStorage con “Recordarme”, sessionStorage sin él).
- “Recordarme” guarda **solo el email** en `dv_remember_email` para precargar
  el formulario. Nunca se guarda la contraseña.
- `ensureSession()` valida el token con `GET /auth/me` antes de navegar.
- El menú lateral filtra los items con `access` según
  `user.permissions.menu_access`. La ruta `/workers` exige `workers`.
- Rate limit: lo aplica la API (login 10/15 min; solicitudes 5/h).
- `POST /auth/solicitar-acceso` devuelve `yaTienePassword`. Si es `true`, la API
  no regenera la contraseña y `/recibir-password` bloquea el botón y enlaza a
  “He olvidado mi contraseña”.
- `POST /auth/solicitar-recuperacion` devuelve `sinPassword`. Si es `true`, la
  API no envía enlace y `/recuperar-password` bloquea el botón y enlaza a
  “Recibir contraseña”.
- Contraseña temporal: `user.mustChangePassword` obliga a `/cambiar-password`.
  La API solo permite `me`, `logout` y `cambiar-password` con esa sesión
  (`403 CAMBIO_PASSWORD_REQUERIDO` en el resto).
- La contraseña temporal se guarda solo en memoria para precargar el campo
  actual; nunca en localStorage.

Flujos de contraseña:

| Ruta | Acción |
|---|---|
| `/recibir-password` | `POST /auth/solicitar-acceso` (contraseña temporal) |
| `/recuperar-password` | `POST /auth/solicitar-recuperacion` (enlace por correo) |
| `/reset-password?email=&token=` | valida el token y fija la nueva contraseña |
| `/cambiar-password` | cambio obligatorio de la contraseña temporal |

### Workers

`/workers` muestra una card por worker. Al abrir el modal se eligen los filtros
y se pulsa **► Ejecutar**:

| Worker | Filtros | Job |
|---|---|---|
| Extractor | Plataforma + fecha inicio/fin (`dd-mm-yyyy`, hoy por defecto) | `extractor:<plataforma>` |
| Calculador | Cliente auto-calculable (o todos) | `calculadora` |
| Tarificador | Checkbox “Coordinador?” | `tarificador` |

Mientras se ejecuta, el botón pasa a **Cancelar ejecución**; cerrar el modal
pide confirmación y cancela. Los logs aparecen en el mismo modal:

- SSE: `GET /jobs/:id/stream` con cookie de sesión.
- Fallback: polling cada 1,5 s con `Authorization: Bearer` si el SSE no
  entrega datos en 5 s.
- Estados: ejecutando, completado, error y cancelado. `conflicto` solo aparece
  en jobs antiguos: el backend actual rechaza el lanzamiento con
  `409 LOCK_OCUPADO` antes de crear el job.

Todos los avisos y confirmaciones usan SweetAlert2 (`src/composables/useSwal.js`),
cargado desde los assets de la plantilla.

> **Backend:** `/jobs` requiere `menu_access` con `workers` (ADMIN entra
> siempre) y acepta `cliente`, `es_coordinador`, `forzar` e `id_servicio`.
> `solicitar-acceso` devuelve `yaTienePassword`. El frontend ya consume ambos
> contratos.

### Servicios

`/servicios` sustituye el listado de ejemplo por la API real. Se muestra con
`menu_access` `services` o `coord_services`.

- **Listado**: `GET /servicios` con paginación de 50/100/200 y filtros en modal
  por expediente, id interno, matrícula, rango de fechas, mes, usuario, estado y
  cliente. La toolbar incluye una búsqueda rápida con debounce que envía `q`
  (coincidencias en expediente o matrícula). La columna Cliente lleva una
  miniatura provisional (`/assets/images/user/user.png`) que se sustituirá por
  los logos definitivos.
- **Columnas**: Expediente, Cliente (`servicios.cliente`), Matrícula, Usuario,
  Resultado, Estado, Fecha, Cantidad (`servicios.cantidad`), Valor fijo, Kms /
  valor (importe y kms), Importe (`valor_servicio_col`) y Tarifa. Tarifa
  muestra el código (`dnf`) y la descripción en el `title`. Si
  `user.options.ver_valor_servicio` es `false`, la columna Importe se oculta.
  Los códigos se traducen con `resultados`, `servicio-estados` y
  `def-admitidas`; si no cruzan: `-UND-`, `-Sin estado-` y `-Desc-`.
- **Columnas fijas**: Expediente y Cliente quedan visibles al hacer scroll
  horizontal (`position: sticky`).
- **Vista por tarifa del usuario del servicio**: `config.servicios.vistas.tarifas`
  aplica la tarifa del propietario del servicio o copia (no la del usuario
  autenticado). `OcultasEnColumnas` pinta `─` en el valor de esa fila y
  `OcultasEnDetalles` pinta `─` en el detalle, sin icono de edición. Los nombres
  se comparan normalizados (mayúsculas, sin tildes y `KMS / VALOR` = `KMS/VALOR`).
- **Revelar tarifas** (`vistas.revelarTarifas`): los roles de `roles` ven en el
  detalle los campos de `enDetallesMostrar` aunque la tarifa del servicio los
  oculte. La tabla no se ve afectada.
- **Color por estado**: el texto de toda la fila usa
  `servicio_estados.opciones.color`. Sin estado o sin color se usa
  `var(--dv-primary)`.
- **Servicios validados**: las filas con `otros_parametros.validacion` usan el
  fondo `var(--dv-validated-bg)` (`#e5fcf6`); la selección conserva su color. El
  guiño solo anima el `box-shadow` y vuelve al fondo que tuviera la fila.
- **Clientes**: el select usa solo los nombres de `GET /catalogos/clientes`. La
  respuesta se normaliza (array, `items` o `data`) y el formulario los solicita
  si aún no están cargados.
- **Usuarios inactivos**: en el selector de usuario, `Inactivo` y el resto de la
  fila usan `config.inactiveUsers.color` (o `textColor`).
- **Detalles**: el botón de la última columna abre `ServicioDetalleModal.vue`
  con identificación, cliente y usuario, recogida/entrega, vehículo, importes,
  notas y `otros_parametros`.
- **Vistas**: el select aparece solo con `ver_select_usuarios`; sus opciones
  dependen de `ver_servicios_todos_operarios` y
  `ver_servicios_todos_coordinadores`. La vista de coordinadores usa
  `vista=coordinadores`.
- **Alta** (`POST /servicios`, `crud_servicios`): formulario completo con
  plataforma, cliente, usuario (tabla de selección), referencias, localidades
  con autocompletado, vehículo, resultado, notas y **Copiar de origen**. Estado,
  Cantidad, Tarifa y Valor ya no se editan: salen de
  `config.servicios.nuevos` al crear/duplicar y se conservan al editar. El alta
  guarda `otros_parametros.usuario_creador` con id y nombre del usuario.
- **Duplicar**: botón por fila. Abre el mismo formulario con los datos del
  servicio, añade `-001` a Expediente e Id. interno y guarda con `POST`.
- **Coordinadores**: si el usuario propietario tiene
  `usuarios.opciones.coordinadores`, el formulario muestra el checkbox de copia
  y envía `copiar_coordinadores`. En Editar, si el servicio ya tiene copias, el
  usuario no se puede cambiar; se muestra un aviso y hay que anular el servicio
  o pedir al gestor de BD que elimine la copia.
- **Edición** (`PATCH /servicios/:id_servicio`): botón en cada fila; solo para
  estados de `config.servicios.edicion.estadosEditanServicios`. Expediente e
  Id. interno no se pueden modificar.
- **Columnas principales**: incluye Cantidad, Valor fijo y la columna Kms /
  valor, ordenadas por `id` descendente. Expediente y Cliente quedan fijas al
  hacer scroll horizontal, se recortan a 15 caracteres (12 + `...`) y muestran
  completos en tooltip al clic; el usuario muestra su nombre también al clic.
- **Validación de importes**: los roles de
  `rolesNecesitanValidacionParaVerImporte` ven `?` hasta que
  `otros_parametros.validacion` (backend: `fecha_validacion` +
  `usuario_validador`; también `validado: true`). El botón **Validar importes**
  solo aparece si el rol del usuario está en `importes.rolesPuedenValidarImportes`
  y el rol del propietario del servicio está en
  `importes.mostrarBotonSoloEnRoles`. Valida solo la fila visible: el padre en la
  vista normal o la copia seleccionada en la vista de coordinadores, sin
  propagación. Si el servicio está validado, el detalle muestra arriba una
  franja verde con icono de información: **Importes del servicio confirmados**.
- **Aceptar servicios**: botón masivo en toolbar, visible con
  `puede_aceptar_servicio` y al menos un servicio seleccionado elegible (estado y
  validación). Los no elegibles se omiten y se reportan. Cada aceptación guarda
  `otros_parametros.aceptacion`.
- **Detalle**: edición de Cantidad (padre o copia, cada copia con su propia
  cantidad), usuario ejecutor con nombre, validación de
  importes y sección **Importes Kilómetros** cuando el servicio tiene
  `otros_parametros.kms_operario_info`. Muestra kms por ruta, a descontar,
  operario, valor, tarifa, valor por km y es km 0; el icono de edición de
  `kms_calculado` llama a `/servicios/tarificar-kms` si el rol del usuario
  autenticado está en `tiposTarifaCambiarImporteKms`. **Valor del servicio (a
  pagar)** se edita con `puede_cambiar_valor_servicio` mediante un modal
  currency (€, >= 0, 2 decimales) y `PATCH /servicios/:id/valor-servicio`
  (padre o copia de coordinador).
- **Auto-tarificación**: si al guardar un campo de `cambiosEn` (hoy Cantidad) la
  tarifa del propietario está en `soloEnTarifas`, se ejecuta
  `/servicios/tarificar-servicio` con `forzar`; en copias con
  `es_coordinador`. El modal se cierra y se avisa; TOT/manual se reporta como no
  tarificada.
- **Errores del formulario**: duplicados y validaciones se muestran con
  SweetAlert, sin franjas dentro del modal.
- **Detalle**: botón de la fila. Muestra todo el servicio y permite aceptar
  (`ACEPT`) si el rol autenticado tiene `puede_aceptar_servicio` y, si aplica,
  el importe está validado; también añadir comentarios internos privados del
  autor. Al aceptar se guarda `otros_parametros.aceptacion` con
  `fecha_aceptacion` y `usuario_aceptador`.
- **Guiño**: al crear, editar o aceptar, la fila se resalta en pastel ~1,2 s.
  Los cambios de cantidad, kms y validar importes dentro del detalle lanzan el
  guiño al cerrar el modal.
- **Anular**: no hay borrado físico; se hace `PATCH estado_servicio='ANUL'` con
  confirmación. Los estados de
  `config.servicios.btnRecuperarServicios.soloEstadosServicio` ocultan Editar y
  muestran **Recuperar**, que confirma y pasa el servicio a
  `btnRecuperarServicios.regresarEstado`: el padre y todas sus copias en la vista
  normal; solo la copia seleccionada en la vista de coordinadores.
- **Selección**: se marca con el checkbox o haciendo clic en cualquier parte de
  la fila. La cabecera selecciona toda la página.
- **Acciones**: Calcular y Tarificar los servicios seleccionados en bucle con
  `forzar=true`. Requieren `calcula_servicios` / `tarifica_servicios` y muestran
  el progreso, el resultado por servicio y los registros del proceso (mismo
  componente que Workers). Al cerrar, refresca la tabla, conserva la selección
  y hace el guiño en las filas procesadas. En coordinadores solo se permite
  tarificar y actúa sobre las copias de `servicios_coordinadores`.
- Editar/Anular quedan deshabilitados en la vista de coordinadores: la API
  actual solo modifica el servicio padre; para las copias se usan Acciones.

Todos los modales comparten `ModalShell.vue` (o replican su comportamiento en
Workers), con backdrop desenfocado (`backdrop-filter`), cierre con Escape,
bloqueo de scroll y fade de entrada/salida.

### Dashboard

El dashboard adapta `dashboard-03.html` de Admiro:

| Bloque | Componente |
|---|---|
| Tarjetas KPI con sparklines | `KpiCards.vue` |
| Próximos servicios | `UpcomingServicesCard.vue` |
| Actividad mensual | `ActivityChartCard.vue` |
| Avisos | `NoticeBoardCard.vue` |
| Servicios recientes | `RecentServicesTable.vue` |
| Últimos servicios | `LatestServicesCard.vue` |
| Distribución por tipo | `ServiceTypesPieCard.vue` |
| Tareas pendientes | `TasksCard.vue` |
| Servicios asignados | `AssignedServicesTable.vue` |
| Calendario | `CalendarCard.vue` |

Los datos de ejemplo están en `src/data/dashboard.mock.js`. Los gráficos y el
calendario se inicializan con `useDashboardCharts.js`, que carga las librerías
de la plantilla solo cuando se monta el dashboard.

### Colores

La paleta está en `src/config/theme.js` y en `src/styles/theme.css`:

| Uso | Color |
|---|---|
| Primario | `#293D8F` |
| Secundario | `#182451` |
| Terciario / acento | `#ED8B31` |

No se modifica `public/assets/css/style.css`. Los overrides viven en
`src/styles/theme.css`.

### Logos e imágenes

De momento se usan los logos e imágenes originales de Admiro, tal como pidió
la especificación:

- `/assets/images/logo/logo1.png`
- `/assets/images/logo/logo-dark.png`
- `/assets/images/profile.png`

Se sustituirán por los definitivos de DV Grúas más adelante.

## Bloqueo de robots

- `public/robots.txt` contiene `Disallow: /`.
- `index.html` incluye `noindex, nofollow, noarchive, nosnippet`.
- `AppHead.vue` mantiene esos metadatos en cada ruta.

## Scripts de la plantilla

Las librerías globales (jQuery, Bootstrap, FontAwesome) se cargan en
`index.html`. Los scripts de página (ApexCharts, Morris, datepicker y
SweetAlert2) se cargan bajo demanda con `src/composables/useScript.js`.

No se carga el panel **Preview Settings**: `customizer.js` no se incluye y no
hay markup del panel. Tampoco se usa `sidebar.js`; su comportamiento está
implementado en Vue.

## Siguientes pasos

1. Sustituir los datos de `dashboard.mock.js` por llamadas reales.
2. Sustituir las miniaturas de cliente y los logos provisionales.
3. Podar los assets de la plantilla que no se usen.
