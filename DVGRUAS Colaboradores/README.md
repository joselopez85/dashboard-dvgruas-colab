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
- Pantalla `/workers` con Extractor, Resolver, Calculador y Tarificador: modal
  de filtros, ejecución, cancelación y logs en vivo (SSE + fallback a polling).
- Pantalla `/servicios`: listado paginado con filtros, alta, edición, anulación y
  acciones de cálculo/tarificación. Las copias de coordinador son filas normales
  del listado, marcadas con la etiqueta **COPIA**.
- Pantalla `/usuarios`: listado, detalle, alta y edición de usuarios, gestión de
  emails EFI y empleados de coordinadores y restablecimiento de contraseña.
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
│   ├── UsuariosView.vue
│   ├── WorkersView.vue
│   └── NotFoundView.vue
├── components/
│   ├── auth/AuthShell.vue     # estructura de las pantallas de auth
│   ├── head/AppHead.vue       # gestión dinámica del <head>
│   ├── layout/                # header, footer, sidebar, loader...
│   ├── dashboard/             # bloques del dashboard
│   ├── workers/               # cards, modal, formularios y logger
│   ├── servicios/             # tabla, filtros, alta/edición y acciones
│   ├── usuarios/              # toolbar, tabla y modales de usuarios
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
  `user.permissions.menu_access`. La ruta `/workers` exige `workers`,
  `/scheduler` exige `scheduler` y `/usuarios` exige `users`.
- En pantallas `<1200px` el menú lateral arranca oculto y se oculta solo al
  pulsar cualquier opción (también con el fondo oscuro o al navegar). La clase
  `sidebar-open` de la plantilla significa *oculto*, por eso el estado de
  `useSidebar` se llama `sidebarOculto`.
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
- La contraseña temporal se genera con 6–8 caracteres alfanuméricos. La nueva
  contraseña exige mínimo 6 caracteres y el formulario lo indica bajo el campo.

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
| Extractor | Plataforma o **Todas las plataformas activas** + fecha inicio/fin (`dd-mm-yyyy`, hoy por defecto) | `extractor:<plataforma>` o `extractor:all` |
| Resolver | Sin filtros (solo explicación) | `resolver-tipo-vhc` y después `resolver-puntos-recorrido` |
| Calculador | Cliente auto-calculable (o todos) | `calculadora` |
| Tarificador | Sin filtros | `tarificador` |

El **Resolver** lanza los dos jobs en secuencia desde el frontend
(`startWorkerSequence`): primero el tipo de vehículo y después los puntos de
recorrido, cada uno con su propio job y lock. Si el primero falla, el segundo no
se ejecuta. Los logs se muestran en vivo, separados por paso, y el modal indica
«Paso X de Y» con el estado del paso en curso.

Mientras se ejecuta, el botón pasa a **Cancelar ejecución**; cerrar el modal
pide confirmación y cancela. `extractor:all` ejecuta las plataformas en
secuencia con un único lock y un único job. Los logs aparecen en el mismo modal:

- SSE: `GET /jobs/:id/stream` con cookie de sesión.
- Fallback: polling cada 1,5 s con `Authorization: Bearer` si el SSE no
  entrega datos en 5 s.
- States: ejecutando, completado, error y cancelado. `conflicto` solo aparece
  en jobs antiguos: el backend actual rechaza el lanzamiento con
  `409 LOCK_OCUPADO` antes de crear el job.

Al terminar, el servidor cierra el SSE con `res.end()`. El store espera antes de
cerrar el `EventSource` para evitar que el proxy de desarrollo registre
`ECONNRESET`; ese error es esperado y también se silencia en `vite.config.js`.

**Registros de jobs**: el botón **Registros de jobs** de `/workers` abre
`WorkerRegistrosModal.vue` con el historial de `dashboard_jobs` paginado y
ordenado de más reciente a más antiguo. Permite filtrar por tipo, estado y rango
de fechas `dd-mm-yyyy` (sobre la fecha de inicio). Cada fila tiene **Ver salida**,
que abre `WorkerJobSalidaModal.vue` con la salida completa (`GET /jobs/:id`),
parámetros, error y botones **Copiar salida** y **Descargar .log**. Solo ADMIN
puede eliminar jobs terminados, de uno en uno o seleccionados; los jobs activos
(`pendiente`/`ejecutando`) no se pueden borrar. El borrado pide confirmación
SweetAlert y recarga el historial.

Todos los avisos y confirmaciones usan SweetAlert2 (`src/composables/useSwal.js`),
cargado desde los assets de la plantilla.

> **Backend:** `/jobs` requiere `menu_access` con `workers` (ADMIN entra
> siempre) y acepta `cliente`, `forzar` e `id_servicio`. El tarificador ya no
> acepta `es_coordinador`. `solicitar-acceso` devuelve `yaTienePassword`.

### Scheduler

Vista `/scheduler` (item **Scheduler** en Administración), accesible con
`menu_access: scheduler`.

- Card de estado: driver (`pm2` en producción, hijo local en desarrollo), PID,
  inicio, último latido, último slot y resumen del último ciclo. Botones
  Iniciar/Detener/Reiniciar con confirmación; Detener corta el ciclo actual.
- Configuración editable: frecuencia de comprobación en segundos, timeout por
  comando en minutos y lista de tareas programadas. Cada tarea tiene nombre,
  activa, modo (`intervalo` en minutos o `slots` diarios en hora Madrid), orden
  de tareas y comandos incluidos/reordenables. Guardar aplica los cambios en la
  siguiente vuelta del scheduler.
- Ejecuciones manuales: lanza `scheduler:dry-run`, `scheduler:once`,
  `extractor:all`, resolver, calculadora o tarificador vía `POST /api/jobs`
  (también requiere `workers`), con `WorkerLogger` y botón Cancelar. Los jobs
  quedan en Workers → Registros de jobs.
- Endpoints: `GET /scheduler`, `GET /scheduler/estado`,
  `PUT /scheduler/config`, `POST /scheduler/iniciar`, `POST /scheduler/detener`,
  `POST /scheduler/reiniciar`.

### Buscar

El campo de búsqueda de la cabecera (solo escritorio) muestra sugerencias de
servicios por expediente, cliente o matrícula (`GET /servicios/sugerencias`) y
navega a `/buscar?q=...` al pulsar Enter o al elegir una sugerencia. `/buscar`
muestra los resultados paginados de `GET /servicios?q=...` con estado, cliente,
matrícula, usuario, resultado y fecha fin, y permite abrir el resultado en
`/servicios?q=...` para operar con el listado completo.

### Servicios

`/servicios` sustituye el listado de ejemplo por la API real. Se muestra con
`menu_access` `services` o `coord_services`.

- **Toolbar flotante**: la toolbar de `/servicios` se queda sticky arriba al
  perder de vista su posición, con un botón para ocultarla. Oculta, aparece un
  botón circular fijo abajo a la derecha (a la izquierda de «Volver arriba»)
  para recuperarla. Al volver al inicio se restablece.
- **Listado**: `GET /servicios` con paginación de 50/100/200 y filtros en modal
  por expediente, id interno, matrícula, rango de fechas, mes, usuario,
  resultado, estado, cliente y rangos de **Importe** y **Valor real** mediante
  range sliders de Admiro (0–3000, step 20, configurables en
  `config.servicios.filtros.rangos`; rango completo = sin filtro). Usuario y
  Resultado usan Select2 con buscador.
  La toolbar incluye una búsqueda rápida con debounce que envía `q`
  (coincidencias en expediente o matrícula). La columna Cliente muestra el
  icono configurado en `config.iconos_clientes`; si no existe, un círculo con
  las dos iniciales del cliente.
- **Columnas**: Expediente, Cliente (`servicios.cliente`), Matrícula, Usuario,
  Resultado, Estado, Fecha fin (`fecha_finalizado`), Cantidad
  (`servicios.cantidad`), **VR. REAL** (`valor_real + valor_kms`, solo para los
  roles configurados con `ver_valor_real`; en PLUS muestra `─`), Valor fijo,
  Kms / valor (importe y kms), Importe (`valor_servicio_col`) y Tarifa. Tarifa
  muestra el código (`dnf`) y la descripción en el `title`. Las columnas
  **Cantidad**, **Valor fijo** y **Kms / valor** se ocultan completas según la
  tarifa del usuario autenticado en
  `tablaServicios.<columna>.ocultarEnTarifasUsuarios`. Si
  `user.options.ver_valor_servicio` es `false`, la columna Importe se oculta.
  Los códigos se traducen con `resultados`, `servicio-estados` y
  `def-admitidas`; si no cruzan: `-UND-`, `-Sin estado-` y `-Desc-`.
- **Columnas fijas**: Expediente y Cliente quedan visibles al hacer scroll
  horizontal solo en escritorio (`position: sticky`, ≥768 px). En móvil no se
  fijan para poder alcanzar el resto de columnas.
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
- **Badges de estado**: la columna **Estado** usa badges con colores vivos y
  texto contrastado (variables `--dv-badge-*`, con hover y variantes light/dark):
  SINCA gris, CALCU/CALCFIJO/INFO naranja, CONFR azul, ANUL rojo, ACEPT verde,
  FACTU fucsia, N-A negro y estados desconocidos gris azulado. No se pintan
  fondos de fila por estado; solo queda el tinte de selección.
- **Servicios validados**: si tienen `otros_parametros.validacion`, el badge
  muestra **Validado** en morado con prioridad sobre el color del estado.
- **Servicios pagados**: si el servicio está en estado `FACTU` con
  `en_factura = true`, el badge muestra **Pagado** con el color de FACTU, salvo
  los validados que muestran **Validado**.
- **Clientes**: el select usa solo los nombres de `GET /catalogos/clientes`. La
  respuesta se normaliza (array, `items` o `data`) y el formulario los solicita
  si aún no están cargados.
- **Usuarios inactivos**: en el selector de usuario, `Inactivo` y el resto de la
  fila usan `config.inactiveUsers.color` (o `textColor`).
- **Detalles**: el botón de la última columna abre `ServicioDetalleModal.vue`
  con identificación, cliente y usuario, recogida/entrega, vehículo, importes,
  notas y `otros_parametros`.
- **Copias de coordinador**: no hay vista ni tabla separada. Cada copia es una
  fila de `servicios` con su propio `id`/`id_servicio`, marcada con
  `notas_servicio.servicioDuplicado === true`. La toolbar tiene el interruptor
  **Mostrar copias** y la tabla pinta **COPIA** en el Expediente. Cualquier
  acción usa el `id`/`id_servicio` de la fila.
- **Alta** (`POST /servicios`, `crud_servicios`): formulario completo con
  plataforma, cliente, usuario (tabla de selección), referencias, localidades
  con autocompletado, vehículo, resultado, notas y **Copiar de origen**. Estado,
  Cantidad, Tarifa y Valor ya no se editan: salen de
  `config.servicios.nuevos` al crear/duplicar y se conservan al editar. El alta
  guarda `otros_parametros.usuario_creador` con id y nombre del usuario.
- **Duplicar**: botón por fila. Abre el mismo formulario con los datos del
  servicio, añade `-001` a Expediente e Id. interno y guarda con `POST`.
- **Aviso de duplicados**: al crear desde «Nuevo expediente» se consulta
  `GET /servicios/duplicados` por expediente e id. interno (global, cualquier
  estado, copias incluidas). Si existe alguno, un SweetAlert indica qué coincide
  y muestra hasta 3 servicios con su estado; se puede cancelar o continuar el
  alta. Si falla la consulta se avisa y se permite crear.
- **Resolver automático**: tras crear (Nuevo expediente), duplicar o editar un
  servicio, se llama en segundo plano a `POST /servicios/resolver-servicio` solo
  para ese id (geocoding de localidades y tipo de vehículo). Reintenta hasta 3
  veces si el lock está ocupado; al terminar actualiza la fila, hace otro guiño
  y muestra el toast «Servicio resuelto». PLUS queda fuera.
- **Coordinadores**: si el usuario propietario tiene
  `usuarios.opciones.coordinadores`, el formulario muestra el checkbox de copia
  solo al crear o duplicar (oculto al editar) y envía `copiar_coordinadores`.
  Las copias se crean como filas independientes de `servicios`; editar o anular
  el original no las modifica.
- **Edición** (`PATCH /servicios/:id_servicio`): botón en cada fila; solo para
  estados de `config.servicios.edicion.estadosEditanServicios`. Expediente e
  Id. interno no se pueden modificar. Plataforma queda deshabilitada.
- **Servicios PLUS** (`config.servicios.plus`): botón **Nuevo Plus** para los
  roles de `rolesPuedenCrear` (hoy ADMIN). El modal guarda un importe manual
  (`notas_servicio.es_plus = true`) con expediente autogenerable, fecha,
  usuario, resultado, cantidad, tarifa, importe y observaciones de hasta 500
  caracteres en `otros_parametros.observaciones = "texto"`. La tarifa se cruza
  con `tarifas_dv` por usuario y resultado; sin cruce se usa `PLUS` y 0. El alta
  es `POST /servicios/plus` más un PATCH para `otros_parametros`; la edición
  `PATCH /servicios/:id` (reenviando `es_plus`). No se calculan ni tarifican: la
  tabla los marca **PLUS** y oculta Duplicar, Acciones y Re-tarificar; se anulan
  y recuperan con normalidad.
- **Columnas principales**: incluye Cantidad, Valor fijo y la columna Kms /
  valor, ordenadas por `fecha_finalizado` descendente. Expediente y Cliente
  quedan fijas al hacer scroll horizontal solo en escritorio; se recortan a 15
  caracteres (12 + `...`) y muestran completos en tooltip al clic; el usuario
  muestra su nombre también al clic.
- **Exportar**: botón visible para cualquier usuario autenticado. Exporta el
  listado filtrado a CSV o XLSX con las columnas visibles y respetando los
  importes ocultos. Al final incluye **En factura** (`Sí`/`No`/`─`),
  **Num. factura/pago**, **Fecha facturación** (`dd-mm-yyyy HH:mm:ss`) y
  **Método de pago** de `otros_parametros.facturacion`; sin facturación o sin
  dato salen `─`. Si hay más de 1.000 registros, avisa y descarga por bloques
  manuales de 1.000 (peticiones de 200, límite de la API).
- **Validación de importes**: los roles de
  `rolesNecesitanValidacionParaVerImporte` ven `?` hasta que
  `otros_parametros.validacion` (backend: `fecha_validacion` +
  `usuario_validador`; también `validado: true`). El botón **Validar importes**
  solo aparece si el rol del usuario está en `importes.rolesPuedenValidarImportes`,
  el rol del propietario del servicio está en `importes.mostrarBotonSoloEnRoles`
  y el estado no está en `importes.ocultarBotonValidarImporteEstadoServicio`
  (hoy `SINCA`). Valida solo la fila visible con
  `POST /servicios/:id/validar-importes` (sin `es_coordinador` ni
  `id_coordinador`); las copias son independientes y no se propagan. Si el
  servicio está validado, el detalle muestra arriba una franja verde con icono
  de información: **Importes del servicio confirmados**.
- **Validar importes (selección)**: opción de Gestionar debajo de Resolver /
  Calcular / tarificar, visible para `importes.rolesPuedenValidarImportes`,
  deshabilitada sin selección (máx. 200 `id_servicio`). Llama a
  `POST /servicios/validar-importes` con las mismas reglas del detalle y omite
  `no_encontrado`, `ya_validado`, `rol_no_valida` y estados no validables
  (hoy `SINCA`). Al terminar abre `ServiciosValidacionResultadoModal.vue` con
  afectados y no afectados con su motivo, recarga, limpia la selección y hace
  guiño a los validados.
- **Aceptar servicios**: botón masivo en toolbar, visible con
  `puede_aceptar_servicio` y al menos un servicio seleccionado elegible (estado y
  validación). Los no elegibles se omiten y se reportan. Cada aceptación guarda
  `otros_parametros.aceptacion`.
- **Gestionar**: desplegable con Aceptar seleccionados, Aceptar mes completo,
  Aceptar servicio (forzado), Anular seleccionados, Calcular/tarificar,
  Validar importes, Resúmenes y Facturar. Aceptar mes completo solo para ADMIN
  (`config.servicios.aceptacionMasiva.roles`), con el filtro **Mes / año de
  finalización** y `POST /servicios/aceptar-mes` con
  `campoFecha: "fecha_finalizado"`; incluye copias y PLUS y omite
  ACEPT/ANUL/FACTU, ya aceptados y servicios cuyo propietario esté en
  `rolesNecesitanValidacionParaVerImporte` sin importe validado
  (`importe_sin_validar`). Aceptar servicio (forzado) usa el mismo rol,
  deshabilitado sin selección, hasta 200 `id_servicio`, y llama a
  `POST /servicios/aceptar-servicios`; al terminar abre
  `ServiciosAceptacionResultadoModal.vue` con afectados y no afectados con su
  motivo (`Ya aceptado`, `Importe sin validar`, `No encontrado` o estado),
  recarga, limpia la selección y hace guiño a los aceptados.
- **Resúmenes**: modal con **Fecha fin desde/hasta** (defecto día 1 → hoy) y
  **Usuario** (ADMIN cualquiera o todos; COOR su usuario y los de
  `user.options.employees`; resto sin campo). Llama a `GET /servicios/resumen`
  por `fecha_finalizado` y abre otro modal con los totales (efectivos,
  anulados, PLUS y total) y el desglose por tipo (incluye PLUS) con el detalle
  `CÓDIGO - Nombre`. Ambas tablas muestran **Servicios** (número de filas) y
  **Cantidad total** (suma de `servicios.cantidad`, con decimales y negativos,
  2 decimales); así un servicio con `cantidad = 2` cuenta como 1 servicio y 2
  de cantidad. Las filas son 4 px más
  bajas y las pares usan `config.servicios.resumenes.filaParColor` (y
  `filaParColorOscuro` en modo oscuro). Los importes solo suman
  servicios validados cuando su
  propietario está en `rolesNecesitanValidacionParaVerImporte`, con aviso en el
  modal. La tabla incluye los PLUS por defecto
  (`config.servicios.resumenes.incluirPlusPorTipo`). Los tipos y el catch-all
  «Otros tipos» se configuran en `config.servicios.resumenes`. Incluye
  **Exportar a Excel** con dos hojas (Detalle, Servicios, Cantidad total y
  Valor).
- **Facturar** (`config.servicios.facturacion`): opción de Gestionar para
  `rolesPuedenFacturar` (ADMIN). Modal con **Fecha fin desde/hasta**, **Usuario**
  (sin usuarios ADMIN) y **Número de factura o pago** con generador mágico.
  Llama a `POST /servicios/facturar` (rango por `fecha_finalizado`, estado `ACEPT`,
  `en_factura` no true, propietario fuera de `rolesExcluirPropietario`; incluye
  PLUS y copias) y muestra un resumen con afectados, usuario,
  rango y alertas. El número va en `otros_parametros.facturacion.numero`;
  `en_factura = true` actúa de marca. Hace guiño a las filas afectadas.
- **Facturación individual**: el detalle de un servicio `FACTU` muestra la franja
  «Servicio facturado / pagado» y la sección **Pagos** con el número y un icono
  de edición; si aún no está facturado y está en `ACEPT` sin `en_factura`,
  aparece **Facturar**. Ambos modales confirman con SweetAlert, hacen
  `PATCH /servicios/:id`, sobrescriben `otros_parametros.facturacion` (número,
  usuario y fecha) y mantienen el detalle abierto.
- **Detalle**: edición de Cantidad (cada fila, incluida la copia, con su propia
  cantidad y siempre vía `PATCH /servicios/:id`), usuario ejecutor con nombre,
  validación de importes y sección **Importes Kilómetros** cuando el servicio
  tiene `otros_parametros.kms_operario_info`. Muestra kms por ruta, a descontar,
  operario, valor, tarifa, valor por km y es km 0; el icono de edición de
  `kms_calculado` llama a `/servicios/tarificar-kms` si el rol del usuario
  autenticado está en `tiposTarifaCambiarImporteKms`. **Valor del servicio (a
  pagar)** se edita con `puede_cambiar_valor_servicio` mediante un modal
  currency (€, >= 0, 2 decimales) y `PATCH /servicios/:id/valor-servicio` con
  `{ valor_servicio }`.
- **Re-tarificar**: botón del detalle visible con `tarifica_servicios`; se
  oculta si el estado está en
  `btnRetarificar.OcultarEnEstadosServicio` (hoy `FACTU`) o si el importe está
  validado y `importes.ocultarIconosEdicionImportesYOtrosSiEsValidado` es
  `true`; ejecuta `/servicios/tarificar-servicio` con `forzar=true` sobre el
  `id_servicio`.
- **Edición bloqueada por validación**: si
  `importes.ocultarIconosEdicionImportesYOtrosSiEsValidado` es `true`, un
  servicio validado oculta los iconos de Cantidad, Valor del servicio y Kms por
  ruta, además de Re-tarificar. Vuelven al usar **Retroceder validación**.
- **Recorrido** (`config.servicios.recorrido`): campo al final de «Recogida y
  entrega» con la etiqueta de `config.recorridos` y enlace de edición según rol
  y estado. El modal permite elegir otro recorrido y marcar «¿Tarificar servicio
  después de cambiar recorrido?»; confirma con SweetAlert, hace
  `PATCH /servicios/:id` y, si está marcado, tarifica con `forzar=true`.
- **Resultado** (`config.servicios.edicion`): enlace de edición en
  «Identificación» para los roles de `rolesPuedeCambiarResultadoEnDetalle` con
  `crud_servicios` (ADMIN siempre), oculto para PLUS, servicios validados o
  aceptados (configurable) y estados de `estadosBloqueanCambioResultado`. El
  modal excluye `nuevos.excluirResultados` (mantiene el actual si está
  excluido) y ofrece un switch para ejecutar el job Resolver, visible solo con
  `calcula_servicios`. Confirma, hace `PATCH /servicios/:id` con
  `{ tipo_servicio }` y, si se marca, llama a `POST
  /servicios/resolver-servicio` con reintentos 3×4 s.
- **Valores reales** (`importes.btnCambiarValoresReales`): botón del detalle
  para ADMIN en estado SINCA sin importe validado. Edita `valor_real` (> 0),
  `kms` (>= 0) y `valor_kms` (>= 0) con confirmación; pasa el servicio a
  `estadoActualizar` (CALCU) y el botón desaparece.
- **Retroceder validación**: botón del detalle visible para
  `btnRetrocederImportesAceptados.soloVisibleParaRolesUsuarios` cuando el
  importe está validado. Doble confirmación, elimina
  `otros_parametros.validacion`, vuelve a `regresarEstado` (`CONFR`) y mantiene
  abierto el detalle para editar los importes.
- **Cálculo automático FIJO**: con tarifa de propietario `FIJO`, cambiar
  Cantidad recalcula `valor_servicio = cantidad × valor_fijo` y cambiar Valor
  del servicio recalcula `cantidad = valor_servicio / valor_fijo` (2 decimales,
  ambos campos vía `PATCH /servicios/:id`). Si no hay `valor_fijo` válido se
  bloquea con aviso. No cambia el estado ni ejecuta el tarificador. Cantidad
  admite decimales (> 0, máximo 2). El resto de tarifas no recalcula.
- **Errores del formulario**: las validaciones se muestran con SweetAlert, sin
  franjas dentro del modal. El backend ya no devuelve `409` por duplicados de
  expediente o id. interno.
- **Detalle**: botón de la fila. Muestra todo el servicio y permite aceptar
  (`ACEPT`) si el rol autenticado tiene `puede_aceptar_servicio` y, si aplica,
  el importe está validado; también añadir comentarios internos privados del
  autor. Al aceptar se guarda `otros_parametros.aceptacion` con
  `fecha_aceptacion` y `usuario_aceptador`.
- **Aceptar forzado**: botón del detalle para `btnAceptarServicioForzado`
  (ADMIN) que acepta el servicio en nombre de su propietario. Solo aparece si
  el servicio tiene `otros_parametros.validacion`, pide dos confirmaciones y
  usa el mismo `POST /servicios/:id/aceptar`.
- **Origen remoto**: en el detalle, visible para
  `config.servicios.btnDetalleRemotoVisibleRoles` (hoy ADMIN) si la plataforma
  está en `panel.otros.plataformasConAPIExtraccion`. Consulta
  `GET /servicios/origen` del servicio seleccionado y muestra los datos
  agrupados en `ServicioDetalleRemotoModal.vue`.
- **Guiño**: al crear, editar o aceptar, la fila se resalta en pastel ~1,2 s.
  Los cambios de cantidad, kms y validar importes dentro del detalle lanzan el
  guiño al cerrar el modal.
- **Anular**: no hay borrado físico; se hace
  `PATCH estado_servicio='ANUL'` y se eliminan `otros_parametros.aceptacion` y
  `otros_parametros.validacion` con confirmación. Los estados de
  `config.servicios.btnRecuperarServicios.soloEstadosServicio` ocultan Editar y
  muestran **Recuperar**, que confirma y pasa el servicio a
  `btnRecuperarServicios.regresarEstado` con `PATCH /servicios/:id`. Si
  `eliminarValidacion` es true quita `otros_parametros.validacion`; si
  `eliminarAceptacion` es true quita `otros_parametros.aceptacion`. Cada fila
  (original o copia) es independiente; no se propagan estados.
- **Selección**: se marca con el checkbox o haciendo clic en cualquier parte de
  la fila. La cabecera selecciona toda la página.
- **Acciones**: **Resolver**, **Calcular** y **Tarificar** lanzan los jobs
  reales de Workers (`POST /api/jobs`) en secuencia, un job por servicio:
  Resolver ejecuta `resolver-tipo-vhc` y `resolver-puntos-recorrido`;
  Calcular/Tarificar lanzan `calculadora`/`tarificador` con
  `forzar=true`. Solo se muestra a roles con `calcula_servicios`/
  `tarifica_servicios` y `menu_access: workers` (ADMIN entra siempre). Los
  registros muestran la salida real de los scripts con `WorkerLogger` (bloques
  `[Tipo de vehículo]`/`[Puntos de recorrido]`, con expediente si hay varios
  servicios), la tabla mantiene Expediente/Resultado y hay botón **Cancelar
  ejecución**. Los jobs quedan en `dashboard_jobs` y en Workers → Registros de
  jobs. Al cerrar, refresca la tabla, conserva la selección y hace el guiño en
  las filas procesadas. Las acciones del detalle siguen con los endpoints
  individuales.

Todos los modales comparten `ModalShell.vue` (o replican su comportamiento en
Workers), con backdrop desenfocado (`backdrop-filter`), cierre con Escape,
bloqueo de scroll y fade de entrada/salida.

### Usuarios

Vista `/usuarios` (item **Usuarios** en Operativa), accesible con
`menu_access: users`; el CRUD requiere `crud_usuarios === true` (Detalle queda
disponible para quien tenga acceso al menú).

- Toolbar con búsqueda local, contador, Recargar, **Usuarios remotos** y
  **Crear usuario**; sticky al perder de vista con ocultar/recuperar, igual que
  `/servicios`.
- **Usuarios remotos** abre un modal para consultar EFIWEB o Invesfleet
  (`GET /usuarios/remotos/:plataforma`), con tabla, recarga y estados de
  carga/error/vacío. Cada fila tiene un botón de icono «Copiar en esta
  plataforma» (con `crud_usuarios`) que abre el alta de usuario con los campos
  compatibles precargados.
- Tabla con header fijo dentro de su scroll en escritorio (`≥1200px`), sin
  columnas horizontales fijas. Columnas: ID interno (recorte a 10 caracteres + tooltip), ID usuario, avatar
  de iniciales + nombre completo en mayúsculas, DNI, fecha creación y último
  login en `dd-mm-yyyy HH:mm`, activo con círculo verde/rojo parpadeante, rol,
  tarifa y botones Editar/Detalle. Nulos, vacíos o el literal `NULL` se pintan
  como `─`.
- Modal de alta/edición: campos obligatorios según spec, validaciones de
  nombre/apellidos/DNI/email/IDs unicidad; `Usuario EFI` es opcional (correo,
  texto o número) y único frente al resto de usuarios y sus correos EFI
  adicionales; avisos en email/EFI/RACC/tarifa, modal de
  emails EFI adicionales (`opciones.otros_mails_efi`), catálogos de rol y tarifa,
  switches Activo / Ver valor del servicio? / Tarificar? (`no_tarificar`
  invertido) y, para `COOR`, modal de empleados con arrastrar y soltar
  (`employees` y `coordinators`, solo tarifas `FIJO`/`ACOR`, mínimo uno).
- En edición, **Restablecer contraseña** deja `pass_hash` nulo, quita la
  contraseña temporal, revoca sesiones y no envía correo.
- Modal de detalle de solo lectura con toda la información del usuario.
- Endpoints: `GET/POST /usuarios`, `GET /usuarios/remotos/:plataforma`,
  `GET/PATCH /usuarios/:id`,
  `POST /usuarios/:id/reset-password`, `DELETE /usuarios/:id`,
  `GET /catalogos/roles`, `GET /catalogos/tarifas-tipo`.

### Dashboard

El dashboard adapta `dashboard-03.html` de Admiro:

| Bloque | Componente |
|---|---|
| Tarjetas KPI con sparklines | `KpiCards.vue` |
| Actividad mensual | `ActivityChartCard.vue` |
| Actividad diaria | `ActividadDiariaCard.vue` |
| Servicios recientes | `RecentServicesTable.vue` |
| Servicios por día | `ServiciosPorDiaCard.vue` |
| Distribución por tipo | `ServiceTypesPieCard.vue` |
| Servicios por cliente | `ServiciosPorClienteCard.vue` |

Los datos de ejemplo están en `src/data/dashboard.mock.js`. Los gráficos se
inicializan con `useDashboardCharts.js`, que carga las librerías de la plantilla
solo cuando se monta el dashboard. El título visible se elige
desde `config.panel.titulo` según el rol del usuario autenticado. El KPI
**Servicios realizados** cuenta el mes seleccionado por
`config.panel.servicios.campoFechaKpi` (hoy `fecha_finalizado`; los servicios sin
finalizar no cuentan), excluye PLUS y los estados de
`config.panel.servicios.excluirEstados`, y permite cambiar mes/año desde un
modal. Los COOR incluyen sus copias según
`config.panel.servicios.rolesIncluirCopias`. Muestra el total y el promedio
diario. El KPI
**Importe generado** usa el mismo periodo y campo de fecha configurable
(`config.panel.importes.campoFechaKpi`) y suma `valor_real + valor_kms` para
ADMIN o `valor_servicio` para el resto, según `config.panel.importes`.
**Actividad mensual** ocupa 8 columnas (`col-12 col-md-8`) de la última fila,
junto a **Servicios por cliente** (4 columnas), y muestra las barras de servicios e
importes de un año seleccionable, agrupadas por
`fecha_finalizado`; los colores, años hacia atrás y aviso de validación se
configuran en `config.panel.actividad`. Sus datos se piden solo cuando la card
entra en pantalla (IntersectionObserver); hasta entonces muestra el placeholder
«Desliza para cargar la actividad».
**Actividad diaria** ocupa una fila completa con `col-12` y usa el mismo
mes/año que los KPI y sus series diarias completas del mes por
`fecha_finalizado`, con etiquetas de día cada 2 posiciones. Añade la barra
verde **Aceptados**, que cuenta los servicios con `otros_parametros.aceptacion`
y aplica el mismo alcance por rol. El color se configura en
`config.panel.actividad.colores.aceptados`.
**Servicios recientes** muestra los 6 últimos servicios reales, con carga
diferida al entrar en pantalla y caché de sesión; excluye PLUS y aplica el
alcance por rol. **Servicios por día** usa el mes/año de los KPI y muestra
fecha/cantidad de los días de finalización con servicios, con scroll de 6 filas.
**Distribución por tipo** comparte el mes/año de los KPI, cuenta servicios por
`tipo_servicio` según `fecha_finalizado` (incluye ANUL, excluye PLUS) y muestra
un donut con el top 7 más "Otros"; los colores y el máximo de segmentos se
configuran en `config.panel.distribucion`. La leyenda muestra
`Código (cantidad)`.
**Servicios por cliente** comparte fila con **Actividad mensual** (8 y 4
columnas: `col-12 col-md-8` y `col-12 col-md-4`) y muestra avatar, cliente y
cantidad de todos los clientes del mes seleccionado. Usa
`resumen-mes.serviciosPorCliente` (por `fecha_finalizado`, agrupado por
`servicios.cliente`, `Sin cliente` si está vacío, sin `excluirEstados` ni
PLUS, copias solo para `rolesIncluirCopias`); ADMIN ve todos los servicios y
el resto solo los suyos. Muestra los 6 primeros
(`config.panel.serviciosPorCliente.limiteInicial`) y, si hay más, un botón
**Ver todos (N)** / **Mostrar menos** con scroll interno; el avatar sale de
`config.iconos_clientes` (si falta o falla, iniciales) y el botón de calendario
comparte el modal de mes/año.
El Panel usa los endpoints agregados `/dashboard/actividad-mensual` y
`/dashboard/resumen-mes`, con fallback a `GET /servicios` mientras no existan.
La configuración del Panel llega en `user.dashboardPanel` dentro de
`/auth/login` y `/auth/me`; `usePanelConfig` la mezcla con el `config.js` local
como fallback.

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

## Despliegue

El frontend es estático. Caddy sirve `/var/www/dvgruas-dashboard` y la API vive
en `https://api.dvgruas.cc/api`. El despliegue no toca Caddy, pm2, Postgres ni el
backend.

Rutas locales:

```text
Repo Git:  C:\Dev\AutoIARace\_DASHBOARDS\dvgruas
App:       C:\Dev\AutoIARace\_DASHBOARDS\dvgruas\DVGRUAS Colaboradores
```

El `.git` está en la carpeta padre. El repo incluye `DVGRUAS Colaboradores` y
cada nivel tiene su propio `.gitignore`: la raíz ignora `.opencode`, `.dev` y
`opencode*`; la app ignora `node_modules`, `dist`, `.env`, logs, etc. Los
scripts detectan la raíz Git automáticamente.

### Requisitos

- Windows con PowerShell 5.1+, o Linux/macOS con bash.
- Node `^22.18.0 || >=24.12.0`.
- `git`, `npm`, `ssh`, `scp`, `tar` y `curl`.
- Clave SSH o ssh-agent configurados para `root@187.33.153.13`.
- Repo en `main` y sin cambios sin commitear.

### Autenticación SSH

No se guardan contraseñas en `.env` ni en el repo. OpenSSH no lee contraseñas
de variables de entorno. Usa una clave:

```powershell
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh root@187.33.153.13 "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
ssh -o BatchMode=yes root@187.33.153.13 "echo SSH_KEY_OK"
```

El primer comando pide la contraseña del VPS una sola vez. Después debe
responder `SSH_KEY_OK` sin pedir nada. Los scripts aceptan una clave explícita
con `-Clave` / `--clave`.

### `npm ci` bloqueado en Windows

Si `npm ci` falla con `EPERM` al borrar `node_modules`, hay un proceso usando
Vite. Para el servidor de desarrollo (`Ctrl+C`) o despliega sin reinstalar:

```powershell
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" -SinCi -Yes
```

### Estructura en el VPS

```text
/var/www/dvgruas-dashboard                  → symlink a la release activa
/var/www/dvgruas-dashboard-releases/<id>/   → contenido de dist/
/var/www/dvgruas-dashboard.bak.<fecha>/     → backup del primer despliegue
```

Se conservan las 3 últimas releases por defecto. El cambio de release es un
cambio de symlink; no se publica nunca un `dist/` incompleto.

### Primer despliegue

Commitear desde la raíz del repo Git:

```powershell
cd "C:\Dev\AutoIARace\_DASHBOARDS\dvgruas"
git add "DVGRUAS Colaboradores"
git commit -m "Servicios PLUS, exportación y despliegue"
git push origin main
```

Desplegar:

```powershell
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1"
```

En Linux/macOS, desde la raíz del repo:

```bash
chmod +x "DVGRUAS Colaboradores/scripts/deploy.sh"
"DVGRUAS Colaboradores/scripts/deploy.sh"
```

El script pide escribir `DEPLOY`. Con `-Yes` / `--yes` no pregunta. Solo sube el
contenido de `dist/`; nunca `node_modules`, `.git`, `.env` ni el código fuente.

### Despliegues posteriores

```powershell
cd "C:\Dev\AutoIARace\_DASHBOARDS\dvgruas"
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" -Yes
```

Opciones útiles:

```powershell
# Usar el dist/ ya compilado, sin npm ci/build
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" -SinBuild -Yes

# Compilar sin reinstalar node_modules (evita EPERM si Vite está abierto)
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" -SinCi -Yes

# Forzar una clave SSH concreta
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" -Clave "$env:USERPROFILE\.ssh\id_ed25519" -Yes

# Cambiar servidor, destino o dominio
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" `
  -Servidor root@187.33.153.13 `
  -Destino /var/www/dvgruas-dashboard `
  -Dominio https://dvgruas.cc
```

Equivalentes en Linux/macOS: `--sin-build`, `--sin-ci` y `--clave ~/.ssh/id_ed25519`.

### Rollback

```powershell
# Volver a la release anterior
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" -Rollback -Yes

# Volver a una release concreta
powershell -ExecutionPolicy Bypass -File "DVGRUAS Colaboradores\scripts\deploy.ps1" -Rollback -Release 20261205-153000-a1b2c3d -Yes
```

En Linux/macOS:

```bash
"DVGRUAS Colaboradores/scripts/deploy.sh" --rollback --yes
"DVGRUAS Colaboradores/scripts/deploy.sh" --rollback --release 20261205-153000-a1b2c3d --yes
```

Si la primera publicación falla y no existe release anterior, el rollback
restaura el backup `.bak.<fecha>` del contenido inicial.

### Verificación

El script comprueba automáticamente:

```bash
curl -fsS https://dvgruas.cc/ | grep -q 'id="app"'
curl -sS -o /dev/null -w "%{http_code}" https://dvgruas.cc/reset-password   # 200
curl -sS -o /dev/null -w "%{http_code}" https://dvgruas.cc/assets/images/favicon.png # 200
```

Si falla, restaura la release anterior y termina con error.

`scripts/deploy-remote.sh` es el helper interno que se ejecuta en el VPS por SSH.
No se lanza a mano.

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
2. Sustituir las miniaturas provisionales y los logos antiguos que queden.
3. Podar los assets de la plantilla que no se usen.
