# AGENTS.md

Contexto para agentes de IA y personas que trabajen en este repositorio.

- Al empezar, carga los skills frontend-scope y caveman (../).

## Proyecto

Plataforma privada de colaboradores de **DV Grúas y Asistencia SL**, empresa de
asistencia en carretera en Cataluña. Vue 3 + Vite + Vue Router.

La API real vive en `C:\Dev\AutoIARace\dv-platform\api` y se documenta en su
`README.md`. En desarrollo escucha en `http://127.0.0.1:3012`; en producción se
publica en `https://api.dvgruas.cc`.

Plantilla base: Admiro v6 de ThemeForest, en
`C:\Dev\_themeforest\dashboards\admiro-v6\admin\template`:

- `login_one.html` → login y pantallas de contraseña
- `dashboard-03.html` → dashboard
- `error-page1.html` → 404

## Trabajo full-stack autorizado

El usuario ha autorizado que las sesiones de este proyecto editen también el
repositorio backend `C:\Dev\AutoIARace\dv-platform` cuando la tarea lo requiera.
Reglas:

- Antes de tocar backend, leer y respetar
  `C:\Dev\AutoIARace\dv-platform\AGENTS.md`.
- Mantener la estructura del backend: rutas en `api/routes/`, SQL y
  transacciones en `db/repositories/` (nunca pools `pg` nuevos en rutas),
  validación con zod, `ApiError`, `asyncHandler`, middlewares de permisos,
  auditoría, migraciones en `db/migrations/` vía runner y pruebas en `.tests/`.
- Actualizar la documentación del backend (`api/README.md` y `AGENTS.md`) y las
  pruebas afectadas; las pruebas limpian solo lo que crean.
- Solo local: nada de VPS de producción, despliegues, credenciales, `.env` ni
  borrados destructivos. No revertir cambios locales sin commitear.
- Si la tarea es solo frontend, no tocar backend; si es solo backend, no tocar
  frontend. Evitar refactors oportunistas.
- El flujo recomendado es: backend mínimo → verificar contrato en local
  (`http://127.0.0.1:3012`) → frontend → `npm run build` y prueba en navegador.
- Si no hay autorización para un cambio concreto de backend, generar el prompt
  de handoff según el skill `frontend-scope`.

## Comandos

```bash
npm install
npm run dev
npm run build
npm run preview
```

No hay tests ni linter configurados. Verifica siempre con `npm run build`.

## Reglas importantes

1. **No editar los assets de la plantilla** en `public/assets/`. Los overrides
   van en `src/styles/theme.css` y `src/styles/app.css`.
2. **No cargar `customizer.js`**. El panel Preview Settings fue eliminado a
   propósito.
3. **No cargar `sidebar.js` ni `script.js`**. Su comportamiento está
   reimplementado en Vue (`useSidebar`, `AppHeader`, `SideMenu`). La clase
   `sidebar-open` de la plantilla **oculta** el sidebar; en `<1200px` arranca
   oculto y se cierra al pulsar cualquier opción del menú (`navegar`).
4. Las librerías globales de la plantilla (jQuery, Bootstrap, FontAwesome) se
   cargan en `index.html`. Los scripts de página (ApexCharts, datepicker,
   SweetAlert2) se cargan bajo demanda con `src/composables/useScript.js`.
5. Las rutas de assets en HTML/componentes son **absolutas**:
   `/assets/images/...`, `/assets/svg/iconly-sprite.svg#...`.
6. El `<head>` se gestiona con `AppHead.vue` + `src/composables/useHead.js`.
   No añadas `<title>` o meta description fijos en las vistas.
7. Los menús se editan en `src/config/menu.js` y `src/config/headerMenu.js`.
   Los items con `access: '<opción>'` se filtran por
   `user.permissions.menu_access`.
8. La paleta DV vive en `src/config/theme.js` y `src/styles/theme.css`:
   primario `#293D8F`, secundario `#182451`, acento `#ED8B31`.
9. `AdmiroAdminConfig` lo leen los scripts de gráficos; se define en
   `src/config/theme.js` antes de cargar los scripts del dashboard.
10. La plataforma debe seguir bloqueada a robots: `public/robots.txt` y metas
    `noindex` en `index.html` / `AppHead.vue`.
11. Importa `RouterView` y `RouterLink` explícitamente desde `vue-router` en
    cada componente que los use. Evita depender del tipado global de Volar en
    un proyecto JavaScript y elimina falsos diagnósticos en VSCode.
12. Todos los avisos y confirmaciones usan `src/composables/useSwal.js`
    (SweetAlert2 de la plantilla). No uses `alert()`/`confirm()` del navegador.
13. Las fechas de los workers se muestran con el datepicker de la plantilla en
    formato `dd-mm-yyyy` (`src/composables/useDatepicker.js`). El locale español
    se registra en tiempo de ejecución; no se toca `public/assets/`.
14. Los selects con búsqueda usan `src/components/ui/Select2Input.vue`. Select2
    carga su JS bajo demanda y su CSS se enlaza en `index.html`; el desplegable
    se monta en `<body>` con `z-index` por encima de los modales.
15. Todos los campos de formulario usan los estilos de la plantilla Admiro:
    `radio-checkbox-control.html` para checkboxes, radios y switches;
    `form-control`/`form-select` para inputs y selects; `Select2Input.vue` y
    `DatepickerInput.vue`/`DateTimeInput.vue` para los campos con esos
    componentes. No usar controles nativos o genéricos. Los overrides van en
    `theme.css`, nunca en `public/assets/`.

## Estructura

| Ruta                                  | Responsabilidad                            |
| ------------------------------------- | ------------------------------------------ |
| `src/layouts/AuthLayout.vue`          | login, contraseñas y 404                   |
| `src/layouts/DashboardLayout.vue`     | shell del dashboard                        |
| `src/composables/useSidebar.js`       | sidebar responsive (clase `sidebar-open` = oculto) |
| `src/components/head/AppHead.vue`     | head dinámico                              |
| `src/components/auth/AuthShell.vue`   | estructura de las pantallas de auth        |
| `src/components/layout/`              | header, footer, sidebar, loader, tap-top   |
| `src/components/dashboard/`           | bloques del dashboard                      |
| `src/components/workers/`             | cards, modal, formularios y logger         |
| `src/components/servicios/`           | tabla, filtros, alta/edición y acciones    |
| `src/components/usuarios/`            | toolbar, tabla y modales de usuarios       |
| `src/components/ui/`                  | PageTitle, DatepickerInput, Select2Input, ModalShell... |
| `src/views/`                          | páginas                                    |
| `src/config/`                         | app, menús, footer, tema, workers          |
| `src/composables/`                    | head, scripts, gráficos, sidebar, swal...  |
| `src/data/dashboard.mock.js`          | datos de ejemplo del dashboard             |
| `src/stores/auth.js`                  | sesión real contra la API                  |
| `src/stores/workers.js`               | ejecución, SSE/polling y logs de workers   |
| `src/services/api.js`                 | cliente HTTP de dv-platform                |

## API y entornos

`src/services/api.js` decide la URL base:

- `npm run dev` → `/api` (proxy de `vite.config.js` a `127.0.0.1:3012`).
- `npm run build` → `https://api.dvgruas.cc/api`.

`VITE_API_URL` sobrescribe ambas. El cliente envía `credentials: 'include'` y
`Authorization: Bearer`; la cookie `dv_session` es la que usa el SSE.

Endpoints usados:

| Servicio | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/solicitar-acceso`, `POST /auth/solicitar-recuperacion`, `GET /auth/validar-recuperacion`, `POST /auth/restablecer-password` |
| Catálogos | `GET /catalogos/clientes`, `GET /catalogos/roles`, `GET /catalogos/estados`, `GET /catalogos/servicio-estados`, `GET /catalogos/resultados`, `GET /catalogos/def-admitidas`, `GET /catalogos/tarifas-dv`, `GET /catalogos/tipos-vehiculos`, `GET /catalogos/usuarios`, `GET /catalogos/geocoding` |
| Servicios | `GET /servicios`, `GET /servicios/resumen`, `POST /servicios`, `POST /servicios/plus`, `PATCH /servicios/:id`, `PATCH /servicios/:id/valor-servicio`, `GET /servicios/origen`, `POST /servicios/:id/aceptar`, `POST /servicios/:id/comentarios`, `POST /servicios/:id/validar-importes`, `POST /servicios/validar-importes`, `POST /servicios/aceptar-mes`, `POST /servicios/aceptar-servicios`, `POST /servicios/calcular-servicio`, `POST /servicios/resolver-servicio`, `POST /servicios/facturar`, `POST /servicios/tarificar-servicio`, `POST /servicios/tarificar-kms` |
| Usuarios | `GET /usuarios`, `GET /usuarios/remotos/:plataforma`, `GET /usuarios/:id`, `POST /usuarios`, `PATCH /usuarios/:id`, `POST /usuarios/:id/reset-password`, `DELETE /usuarios/:id`, `GET /catalogos/roles`, `GET /catalogos/tarifas-tipo` |
| Scheduler | `GET /scheduler`, `GET /scheduler/estado`, `PUT /scheduler/config`, `POST /scheduler/iniciar`, `POST /scheduler/detener`, `POST /scheduler/reiniciar` |
| Notificaciones | `GET /notificaciones`, `GET /notificaciones/contador`, `PATCH /notificaciones/:id`, `PATCH /notificaciones/lote`, `POST /notificaciones/eliminar` |
| Jobs | `POST /jobs`, `GET /jobs`, `GET /jobs/registros`, `GET /jobs/:id`, `GET /jobs/:id/stream`, `POST /jobs/:id/cancelar`, `DELETE /jobs/:id`, `POST /jobs/eliminar` |

## Autenticación

Login real contra la tabla `usuarios`:

- “Recordarme” guarda **solo el email** en `localStorage`
  (`dv_remember_email`) y la sesión en `localStorage`; sin marcar, la sesión va
  a `sessionStorage` (`dv_auth_session`). Nunca se guarda la contraseña.
- `ensureSession()` valida el token con `GET /auth/me` antes de cada navegación
  protegida. Un 401 limpia la sesión.
- `hasMenuAccess(option)` lee `user.permissions.menu_access`; el sidebar y el
  guard del router lo usan.
- Rutas públicas: `/login`, `/recibir-password`, `/recuperar-password`,
  `/reset-password` (el enlace del correo).
- Rate limit del login y de las solicitudes: lo aplica la API (10/15 min en
  login, 5/h en solicitudes). El frontend muestra el mensaje tal cual.
- `POST /auth/solicitar-acceso` devuelve `yaTienePassword`. Si es `true`, la API
  no regenera la contraseña y `/recibir-password` bloquea el botón y enlaza a
  “He olvidado mi contraseña”.
- `POST /auth/solicitar-recuperacion` devuelve `sinPassword`. Si es `true`, la
  API no envía enlace y `/recuperar-password` bloquea el botón y enlaza a
  “Recibir contraseña”.
- Contraseña temporal: si `user.mustChangePassword` es `true`, el guard obliga a
  `/cambiar-password`. La API solo permite `me`, `logout` y `cambiar-password`
  con esa sesión (`403 CAMBIO_PASSWORD_REQUERIDO` en el resto).
- `GET /auth/me` confirma `mustChangePassword: false` tras el cambio. La
  contraseña temporal se guarda solo en memoria (`getPendingPassword`) para
  precargar el campo actual; nunca en storage.
- La contraseña temporal se genera en el backend con 6–8 caracteres
  alfanuméricos. La nueva contraseña exige mínimo 6 caracteres; el frontend
  muestra la ayuda bajo el campo.

## Workers

- `src/config/workers.js` define los cuatro workers (Extractor, Resolver,
  Calculador y Tarificador), sus filtros y el payload de `POST /jobs`. El orden
  del array es el orden de las tarjetas.
- **Resolver** lanza en secuencia `resolver-tipo-vhc` y después
  `resolver-puntos-recorrido` con un solo botón (`startWorkerSequence` en
  `src/stores/workers.js`): cada paso usa su propio job y lock. Si el primero
  falla, no se lanza el segundo. Los logs se muestran en vivo y se acumulan con
  separadores por paso; el modal indica «Paso X de Y» con el estado del paso.
- `/workers` pide `menu_access: 'workers'`.
- Modal: `WorkerModal.vue` + un formulario por worker. El botón de ejecutar se
  convierte en “Cancelar ejecución” mientras hay un job activo; cerrar el modal
  pide confirmación y cancela.
- Logs: `WorkerLogger.vue` recibe `GET /jobs/:id/stream` (SSE con cookie). Si el
  SSE no entrega datos en 5 s, `src/stores/workers.js` cae a polling con Bearer.
  Al llegar a un estado terminal, el servidor hace `res.end()`; el store retrasa
  el cierre del `EventSource` para que el proxy de Vite no registre
  `ECONNRESET` (también silenciado en `vite.config.js`).
- Estados terminales: `completado`, `error`, `cancelado`. `conflicto` solo puede
  aparecer en jobs antiguos: el backend actual rechaza el lanzamiento con
  `409 LOCK_OCUPADO` antes de crear el job.
- `POST /jobs` exige `menu_access` con `workers` (ADMIN entra siempre) y acepta
  `cliente`, `forzar` e `id_servicio` (el tarificador ya no acepta
  `es_coordinador`).
- **Registros de jobs**: botón **Registros de jobs** en `WorkersView.vue` que
  abre `WorkerRegistrosModal.vue`. Lista `GET /jobs/registros` ordenado por
  `inicio DESC, id DESC`, paginado (50 por página) y con filtros por tipo,
  estado y rango de fechas `dd-mm-yyyy` sobre `inicio` (convertidas a
  `YYYY-MM-DD` para la API). Muestra ID, inicio, fin, tipo, estado (badge),
  usuario, código de salida y error con tooltip; **Ver salida** abre
  `WorkerJobSalidaModal.vue`, que consulta `GET /jobs/:id` y muestra la salida
  completa en un `<pre>` monoespaciado con scroll, parámetros, error y botones
  **Copiar salida** y **Descargar .log** (nombre `job-<id>-<tipo>.log`).
  Los jobs `pendiente`/`ejecutando` no se pueden seleccionar ni eliminar.
  Con rol ADMIN (`user.role === 'ADMIN'`) hay borrado individual y
  **Eliminar seleccionados** con confirmación SweetAlert; llama a
  `DELETE /jobs/:id` o `POST /jobs/eliminar` y recarga la página actual.
  El resto de roles con `menu_access: workers` solo pueden consultar.
- `POST /auth/solicitar-acceso` devuelve `yaTienePassword` y no regenera una
  contraseña existente. `/recibir-password` muestra un aviso cuando llega `true`.

## Scheduler

- Ruta `/scheduler` y item **Scheduler** en el menú (sección **Administración**)
  visibles solo si `user.permissions.menu_access` incluye `scheduler`
  (`access: 'scheduler'` y `menuAccess: 'scheduler'`). `SchedulerView.vue` consulta `GET /scheduler`
  (config + estado + definiciones) y refresca `GET /scheduler/estado` cada 5 s.
- Estado: badge En marcha/Detenido, driver (`pm2` en producción o `local` en
  desarrollo), PID, inicio, último latido, última tarea y resumen del último
  ciclo. Botones **Iniciar**, **Detener** y **Reiniciar** con confirmación
  SweetAlert; llaman a `POST /scheduler/iniciar|detener|reiniciar`.
- Configuración: comprobación en segundos, timeout en minutos y lista de
  **tareas programadas** (añadir/quitar/reordenar). Cada tarea define nombre,
  activa, modo (`intervalo` en minutos o `slots` diarios en hora Madrid, máximo
  12), y sus comandos con `Incluir` y orden. **Guardar configuración** llama a
  `PUT /scheduler/config` y recuerda que se aplica en la siguiente vuelta sin
  reiniciar.
- **Ejecuciones manuales**: selector de job (`scheduler:dry-run`,
  `scheduler:once`, `extractor:all`, resolver tipo/puntos, calculadora con
  `forzar` opcional y tarificador) que usa `POST /api/jobs` y el runner SSE de
  `stores/workers.js` + `WorkerLogger`; botón **Cancelar** mientras hay job
  activo. Requiere además `menu_access.workers` (ADMIN siempre). Sin fechas, los
  jobs con rango usan ayer → hoy. Los jobs quedan en Workers → Registros de
  jobs.
- `api.js` expone `schedulerService` (`obtener`, `estado`, `guardarConfig`,
  `iniciar`, `detener`, `reiniciar`).

## Notificaciones

- Item **Notificaciones** en el menú (sección General), visible para todos los
  usuarios autenticados. Ruta `/notificaciones` (`NotificacionesView.vue`).
- **Toolbar sticky** (`NotificacionesView.vue`): el bloque de filtros (Estado,
  Tipo), contador de seleccionados y botones masivos usa el patrón
  `dv-toolbar-sentinel` + `dv-servicios-toolbar-header` +
  `dv-notificaciones-toolbar`: al hacer scroll queda flotante con botón
  `dv-toolbar-ocultar` (chevron) y, oculta, aparece el botón fijo
  `dv-toolbar-mostrar` para recuperarla. El título, contador global y botón
  Recargar quedan en la cabecera normal de la card.
- **Campana en cabecera** (`AppHeader.vue`): icono `notification` con badge de
  notificaciones **no leídas** (`/notificaciones/contador`), desplegable con
  las últimas 5 no leídas y enlace **Ver todas** a `/notificaciones`. Se
  refresca cada 30 s y al abrir el desplegable.
- Estado compartido en `stores/notificaciones.js` (`useNotificacionesState`,
  `cargarNotificaciones`, `refrescarNotificaciones`).
- `NotificacionesView.vue`: tabla con filtros por estado (Todas, No leídas,
  Leídas, Gestionadas) y tipo (`INFO`/`ALERT`), paginación (25 por página) y
  acciones **Leer**/**Ver** (abren `NotificacionModal.vue`) y **Gestionar**
  (gestionar también marca leída; hace guiño en la fila). La API filtra la
  visibilidad: `ALERT` solo ADMIN; `INFO` por `para`/`rol` (ADMIN ve todas salvo
  `config.notificaciones.adminVeTodasInfo = false` en backend).
- `NotificacionModal.vue` (carpeta `components/notificaciones/`): muestra el
  mensaje completo; el HTML se sanitiza con `sanitizarHtmlNotificacion`
  (`config/notificaciones.js`) dejando solo etiquetas básicas y sin atributos
  ni enlaces. Al abrirse marca la notificación como leída (`PATCH`); su botón
  **Gestionar** la marca como gestionada, cierra el modal y lanza el guiño de la
  fila. Mantiene la fecha, tipo, destino y estado en la cabecera.
- Selección en lote: checkbox por fila y checkbox maestro de la página (usa
  `dv-servicios-check` del template). La selección se limita a la página actual
  y se limpia al paginar, filtrar, recargar o tras una acción masiva. Botones
  **Marcar leídas**, **Marcar gestionadas** y **Eliminar** (este último visible
  solo para los roles de `config.js > notificaciones.rolesPuedenEliminar`, hoy
  `["ADMIN"]`; el backend valida el mismo listado). El borrado es físico, pide
  confirmación SweetAlert y no hace guiño; las acciones de marcar refrescan
  contador/listado, desmarcan y hacen guiño a las filas afectadas.
- `api.js` expone `notificacionesService` (`listar`, `contador`, `actualizar`,
  `actualizarLote`, `eliminar`).

## Buscar

- **Buscador de cabecera** (`AppHeader.vue`): input de búsqueda visible solo en
  escritorio (`d-lg-block d-none`; oculto en móvil). Al escribir muestra un
  desplegable de sugerencias (`GET /servicios/sugerencias?q=...&limite=8`) con
  expediente, cliente y matrícula; admite flechas arriba/abajo, clic y Escape.
  Al pulsar Enter (sin sugerencia activa) navega a `/buscar?q=...`; si hay una
  sugerencia activa o se hace clic en ella, busca por su expediente/matrícula.
  Cierra el desplegable al hacer clic fuera.
- **Vista `/buscar`** (`BuscarView.vue`): búsqueda de servicios por expediente,
  cliente o matrícula con `GET /servicios?q=...` respetando el alcance del rol;
  tabla con Expediente, Cliente, Matrícula, Usuario, Resultado, Estado, Fecha
  fin y botón **Abrir en Servicios** (`/servicios?q=<expediente|matrícula>`).
  Incluye paginación (50 por página), estados de carga/error/vacío y buscador
  propio sincronizado con `route.query.q`.
- Backend `GET /servicios?q=` busca por expediente, cliente (`cliente` o
  `nombre_cliente`) y matrícula. `GET /servicios/sugerencias` devuelve hasta 8
  filas ligeras (`id`, `id_servicio`, `expediente`, `cliente`, `matricula`,
  `estado_servicio`) con el mismo alcance.
- `ServiciosView.vue` lee `route.query.q` al montar y escucha cambios para
  sincronizar la búsqueda de la toolbar con el enlace desde `/buscar`.

## Servicios

`/servicios` es la pantalla principal de operativa. Se entra con
`menu_access` `services` o `coord_services`.

- **Toolbar flotante**: al perder de vista la toolbar original, el
  `card-header` se queda fijo arriba (`is-floating`, sticky) con un botón
  `fa-chevron-up` para ocultarlo. Oculto, aparece un botón circular fijo abajo a
  la derecha (`fa-bars`, a la izquierda del botón «Volver arriba») para
  recuperarlo. Al volver arriba se resetea el estado. En móvil se desactiva el
  sticky mientras el menú lateral está abierto.
- Listado: `GET /servicios` con paginación (`50/100/200`) y filtros por
  expediente, id interno, matrícula, fechas, mes, usuario, resultado, estado y
  cliente. Los filtros de fecha usan `fecha_finalizado` mediante `mes_fin`,
  `desde_fin` y `hasta_fin`; `mes`, `desde` y `hasta` quedan para los KPI y
  cálculos por expediente. El orden por defecto es `fecha_finalizado DESC`. Los filtros viven en un modal (`ServiciosFiltersModal.vue`) y el
  botón **Filtros** muestra un punto rojo cuando hay alguno aplicado. La toolbar
  tiene búsqueda rápida con debounce que envía `q` (OR de expediente y
  matrícula). Los filtros de Usuario y Resultado usan `Select2Input.vue`
  (buscador dentro del desplegable) y el de Usuario se recarga siempre con el
  catálogo completo al abrir el modal; la búsqueda de `ServicioUsuarioModal`
  mantiene una lista aparte para no contaminarlo.
- **Filtros de rango**: el modal de Filtros incluye range sliders de la
  plantilla Admiro (`RangeSliderInput.vue` con
  `/assets/js/range/rangeslider.umd.min.js` y estilos corporativos en
  `theme.css`) para **Importe (€)** (`importe_min`/`importe_max`, sobre
  `valor_servicio`) y **Valor real (VR. REAL)**
  (`valor_real_min`/`valor_real_max`, sobre `valor_real + valor_kms`, incluidos
  PLUS). Límites configurables en `config.servicios.filtros.rangos` (por
  defecto `0–3000`, `step: 20`); el rango completo equivale a sin filtro.
  El slider de Importe solo se muestra si `permisos.verImporte` y el de Valor
  real solo si el rol ve la columna `VR. REAL`; el backend responde `403
  SIN_PERMISO` si llegan filtros de campos no permitidos y `400 RANGO_INVALIDO`
  si el mínimo supera el máximo. `hayFiltros()` considera activo también el
  valor `0`.
- **Copias de coordinador**: ya no hay vista ni tabla aparte. Cada copia es una
  fila más de `servicios` con su propio `id`/`id_servicio`, marcada con
  `notas_servicio.servicioDuplicado === true`. La toolbar tiene el interruptor
  **Mostrar copias** y la tabla pinta la etiqueta **COPIA** en el Expediente.
  Cualquier acción usa el `id`/`id_servicio` de la fila (la copia incluida).
- **Mostrar PLUS**: interruptor en la toolbar junto a «Mostrar copias», activo
  por defecto. Al desactivarlo resetea la página a 1, limpia la selección y
  envía `incluir_plus=false` a `GET /servicios`, tanto en el listado como en la
  exportación; así el total y la paginación excluyen los PLUS. El modal de
  exportación avisa cuando no se incluirán.
- Columnas: Expediente, Cliente (`servicios.cliente`, con icono de
  `config.iconos_clientes` y fallback circular de iniciales), Matrícula,
  Usuario (`usuario_id`), Resultado,
  Estado, Fecha fin (`fecha_finalizado`), Cantidad (`servicios.cantidad`),
  **VR. REAL** (`valor_real + valor_kms`, solo para los roles de
  `config.servicios.vistas.tablaServicios.columnasEspeciales` con
  `ver_valor_real`; en PLUS muestra `─`), Valor fijo, Kms / valor, Importe
  (`valor_servicio_col`, oculto si
  `user.options.ver_valor_servicio === false`), Tarifa y Detalles. Las columnas
  **Cantidad**, **Valor fijo** y **Kms / valor** se ocultan por completo cuando
  la tarifa del usuario autenticado está en
  `config.servicios.vistas.tablaServicios.<columna>.ocultarEnTarifasUsuarios`.
  En **VR. REAL** hay un botón de edición para los roles/estados de
  `config.servicios.importes.btnCambiarValoresRealesEnTabla` (ADMIN;
  SINCA/CALCU/CONFR), oculto en PLUS o importes validados si
  `ocultarSiEsPlus`/`ocultarSiImporteValidado` no son `false`. Abre
  `ServicioValoresRealesTablaModal.vue`: precarga `valor_real`/`valor_kms` si
  son `> 0`, valida 2 decimales, muestra el total solo lectura, permite lanzar
  tarificador forzado tras guardar y actualiza `valor_real`/`valor_kms` por
  `PATCH /servicios/:id`; solo cambia a `estadoActualizar` si el estado está en
  `soloCambiarEstadoEnEstadosServicios`. Requiere `crud_servicios`.
  Tarifa
  muestra el código (`dnf`) y la descripción completa en el `title`. Los cruces
  usan `resultados`, `servicio-estados` y `def-admitidas`.
- Expediente y Cliente quedan fijas (`position: sticky`) al hacer scroll
  horizontal solo en escritorio (≥768 px); en móvil se desplazan con el resto
  para poder alcanzar todas las columnas.
- En escritorio (≥1200 px) la tabla tiene scroll propio en ambos ejes dentro
  de `.table-responsive` (`max-height: max(420px, calc(100vh - 180px))`) y la
  cabecera queda sticky con `top: 0`. El alto no depende de la toolbar
  flotante: así se evita el bucle de saltos de scroll al cambiar su estado.
  `ServiciosTable.vue` no recibe `stickyTop` y `ServiciosView.vue` no mide la
  altura de la toolbar para la tabla.
- **Paginación**: cada clic en los controles de paginación (números, anterior,
  siguiente, incluso la página activa) emite `paginacion-click` y sube la
  ventana a `top: 0` con `window.scrollTo` instantáneo. También reinicia el
  `scrollTop` del `.table-responsive` de la tabla.
- **Vista por tarifa del usuario del servicio**: `config.servicios.vistas.tarifas`
  compara la tarifa del propietario (`servicios.usuario_id` →
  `usuarios.tarifa_us`; en copias, la del coordinador). `OcultasEnColumnas`
  mantiene la cabecera y pinta `─` en la fila; `OcultasEnDetalles` mantiene el
  label, pinta `─` y quita el icono de edición del campo oculto. Los nombres se
  comparan normalizados (mayúsculas, sin tildes, `KMS / VALOR` = `KMS/VALOR`).
  El `─` de tarifa manda sobre el `?` de importe sin validar.
- **Revelar tarifas** (`config.servicios.vistas.revelarTarifas`): si el rol del
  usuario autenticado está en `roles`, los campos de `enDetallesMostrar` se
  muestran con su valor real aunque la tarifa del servicio los oculte. Solo
  afecta al detalle; la tabla mantiene sus `─`.
- La tabla no pinta fondos de fila por estado ni color de texto global; la
  guía visual es el badge de la columna **Estado** (`.dv-status` con clases
  `dv-status--sinca|calcu|info|confr|anul|acept|factu|na|validado|otro`).
  Colores vivos con texto contrastado y variantes hover/light/dark definidos
  con variables `--dv-badge-*` en `theme.css`. Los servicios con
  `otros_parametros.validacion` muestran el texto **Validado** y el badge
  morado, con prioridad sobre el color de su estado. Los servicios en estado
  `FACTU` con `en_factura = true` muestran el texto **Pagado** en el badge
  (misma clase `dv-status--factu`). La selección
  (`is-selected`) y el guiño (`is-flash`) se mantienen.
- Las filas con `otros_parametros.validacion` se pintan con
  `var(--dv-validated-bg)` (`#e5fcf6`); la selección mantiene su color. El guiño
  anima solo el `box-shadow`, por lo que al terminar vuelve al fondo que ya
  tuviera la fila (validado, seleccionado o normal).
- El select Cliente usa solo los nombres de `GET /catalogos/clientes`. La
  respuesta se normaliza (array, `items` o `data`) y el formulario los pide por
  su cuenta si aún no están cargados.
- En el selector de usuarios, `Inactivo` y todo el texto de la fila usan
  `config.inactiveUsers.color` (o `textColor`).
- Detalles: `ServicioDetalleModal.vue` muestra identificación, cliente/usuario,
  recogida/entrega, vehículo, importes, notas y `otros_parametros`.
- Alta y edición: `ServicioFormModal.vue`; alta `POST /servicios`, edición
  `PATCH /servicios/:id_servicio`. Solo con `crud_servicios`. Las fechas usan
  `DateTimeInput.vue` (`datetime-local`, segundos exactos) y se envían como
  `yyyy-mm-dd HH:ii:ss`. Las notas viajan en `otros_parametros`
  (`notaPublica`, `observaciones`, `notaInterna`). Al editar, Expediente e
  Id. interno quedan deshabilitados. El select **Cliente** se precarga con el
  cliente canónico `servicios.cliente` (no con `nombre_cliente`); al guardar,
  el backend resuelve el nombre contra `clientes` y rellena ambos campos.
  «Copiar de origen» también prioriza `cliente` sobre `nombreCliente`.
  El checkbox **¿Copiar servicio a todos los coordinadores?** solo se muestra
  al crear o duplicar, nunca al editar (y en edición no se envía
  `copiar_coordinadores`).
- **Resolver automático**: tras crear (Nuevo expediente), duplicar o editar un
  servicio desde `ServicioFormModal`, se llama en segundo plano a
  `POST /servicios/resolver-servicio` solo para ese id (tipo de vehículo y
  puntos de recorrido/geocoding). Si el lock está ocupado reintenta hasta 3
  veces cada 4 s; si falla avisa con toast. Al terminar actualiza la fila
  visible con el servicio devuelto, hace otro guiño y muestra el toast
  «Servicio resuelto». PLUS queda fuera.
- **Campos retirados del formulario**: Estado, Cantidad, Tarifa y Valor. En el
  alta/duplicado salen de `config.servicios.nuevos` (`estadoDefecto`,
  `cantidadDefecto`, `tarifaDNFDefecto`, `valorServicioDefecto`); editar no los
  envía para conservar los valores actuales.
- Al crear, se guarda `otros_parametros.usuario_creador` con
  `{ id_usuario, nombre }` mediante un PATCH posterior al alta.
- **Aviso de duplicados al crear**: solo en modo `crear` (Nuevo expediente),
  antes de `POST /servicios` se llama a `GET /servicios/duplicados` con
  `expediente` e `id_interno` (coincidencia exacta global, cualquier estado y
  copias incluidas). Si hay filas, SweetAlert de confirmación muestra qué
  coincide (expediente, id. interno o ambos) y hasta 3 servicios existentes con
  su estado; Cancelar mantiene el formulario abierto y «Sí, continuar» crea el
  servicio. Si la comprobación falla se avisa con toast y se permite el alta.
- **Columnas nuevas**: Cantidad (`servicios.cantidad`), Valor fijo y Kms /
  valor (importe de kms con los kms en una segunda línea) desde `valor_fijo` y
  `otros_parametros.kms_operario_info`. Tabla ordenada por `id DESC`.
- **Tooltips**: usuario, expediente y cliente se muestran truncados a 15
  caracteres (12 + `...`) y completos al clic (`ClickTooltip.vue`).
- **Validación de importes**: los roles de
  `config.servicios.rolesNecesitanValidacionParaVerImporte` ven un `?` hasta
  que exista `otros_parametros.validacion` (el backend guarda
  `fecha_validacion` y `usuario_validador`; también se admite `validado: true`).
  El botón **Validar importes** solo aparece si el rol del usuario está en
  `config.servicios.importes.rolesPuedenValidarImportes`, el rol del propietario
  del servicio está en `config.servicios.importes.mostrarBotonSoloEnRoles` y el
  estado del servicio no está en
  `config.servicios.importes.ocultarBotonValidarImporteEstadoServicio`
  (hoy `SINCA`).
  Valida **solo la fila visible** con `POST /servicios/:id/validar-importes`
  (sin `es_coordinador` ni `id_coordinador`); las copias son independientes y
  no se propagan. En el detalle, un servicio validado muestra una franja verde
  superior con icono de información y el texto **Importes del servicio
  confirmados**.
- **Validar importes (selección)**: opción de Gestionar debajo de
  Resolver / Calcular / tarificar, visible para los roles de
  `config.servicios.importes.rolesPuedenValidarImportes`, deshabilitada sin
  selección y hasta 200 `id_servicio`. Confirma con SweetAlert y llama a
  `POST /servicios/validar-importes` con las mismas reglas que el botón del
  detalle (propietario en `mostrarBotonSoloEnRoles`, estado fuera de
  `ocultarBotonValidarImporteEstadoServicio` y no validado). El backend omite
  `no_encontrado`, `ya_validado`, `rol_no_valida` y estados no validables
  (hoy `SINCA`). Abre `ServiciosValidacionResultadoModal.vue` con el resumen y
  las listas de afectados y no afectados con su motivo
  (`Ya validado`, `El propietario no requiere validación`, `Sin calcular
  (SINCA)` y `No encontrado`), recarga, limpia la selección y hace guiño a los
  validados.
- **Aceptar servicios** en toolbar: visible si el usuario tiene
  `puede_aceptar_servicio` y al menos un servicio seleccionado es elegible
  (estado aceptable y validación si aplica). Los servicios no elegibles se
  omiten y se reportan tras el lote. Cada aceptación queda registrada en
  `otros_parametros.aceptacion`.
- **Facturar/Pagar** (`config.servicios.facturacion`): dos opciones de
  Gestionar visibles para `rolesPuedenFacturar` (ADMIN):
  **Facturar/Pagar por fecha** y **Facturar/Pagar servicio** (deshabilitada sin
  selección). `ServiciosFacturarModal.vue` admite modo `rango` (fechas
  **Fecha fin desde/hasta** con defecto día 1 → hoy y **Usuario** Select2 sin
  usuarios ADMIN) y modo `seleccion` (oculta fechas/usuario, muestra cuántos
  servicios están seleccionados y envía `ids_servicio`, máximo 200). Ambos
  piden **Número de factura o pago** con generador mágico
  (`generarNumeroFactura`) y **Método de pago** configurable en
  `config.servicios.facturacion.metodosPago` (por defecto Efectivo, Tarjeta,
  Bizum, Transferencia y Bonificación salario). Llama a
  `POST /servicios/facturar` con las reglas de estado `ACEPT`, `en_factura` no
  true y propietarios fuera de `rolesExcluirPropietario`; incluye PLUS y
  copias. El número se guarda en `otros_parametros.facturacion.numero` y
  `en_factura = true` actúa de marca; `facturacion` incluye `facturado_por` y
  `fecha`. El frontend envía `metodo` en el payload de ambos modos y
  `POST /servicios/facturar` lo persiste en
  `otros_parametros.facturacion.metodo` (si llega vacío no pisa el existente).
  La facturación individual guarda también `otros_parametros.facturacion.metodo`
  mediante `PATCH /servicios/:id`.
  `ServiciosFacturacionResultadoModal.vue` muestra afectados, usuario/rango o
  las listas de **Servicios afectados** y **Servicios no afectados** con su
  motivo (ya facturado/pagado, no aceptado, propietario no facturable o no
  encontrado), el método de pago y alertas; hace guiño a las filas afectadas.
- **Facturación individual**: en `ServicioDetalleModal.vue`, un servicio en
  `FACTU` muestra la franja «Servicio facturado / pagado» y la sección **Pagos**
  con el número, el **Método de pago** y un icono de edición (mismo rol
  configurable). Si aún no está facturado, aparece **Facturar** cuando el
  servicio está en `ACEPT` y sin `en_factura`. Ambos abren
  `ServicioNumeroFacturaModal.vue` con número y método de pago, confirman con
  SweetAlert y hacen `PATCH /servicios/:id`; el detalle permanece abierto y se
  actualiza con la franja y la sección. Se sobrescribe
  `otros_parametros.facturacion` con número, método, usuario y fecha.
- **Gestionar**: desplegable que agrupa Aceptar seleccionados, Aceptar mes
  completo, Aceptar servicio (forzado), Anular seleccionados,
  Calcular/tarificar, Validar importes, Resúmenes y Facturar/Pagar (por fecha o
  por servicio seleccionado). **Aceptar mes completo** solo se muestra a los roles de
  `config.servicios.aceptacionMasiva.roles` (ADMIN), usa el filtro
  **Mes / año de finalización** y llama a `POST /servicios/aceptar-mes` con
  `campoFecha: "fecha_finalizado"`. Incluye copias y PLUS y omite, por
  precedencia, estados `ACEPT`/`ANUL`/`FACTU`, servicios con
  `otros_parametros.aceptacion` (`ya_aceptado`) y servicios cuyo propietario
  esté en `rolesNecesitanValidacionParaVerImporte` sin importe validado
  (`importe_sin_validar`); los toasts desglosan los motivos.
  **Aceptar servicio (forzado)** se muestra debajo para el mismo rol, está
  deshabilitado sin selección y admite hasta 200 `id_servicio`. Confirma con
  SweetAlert y llama a `POST /servicios/aceptar-servicios` con las mismas
  reglas de estado, aceptación y validación (más `no_encontrado` para ids
  inexistentes). Al terminar
  abre `ServiciosAceptacionResultadoModal.vue` con el resumen y las listas de
  **Servicios afectados** y **Servicios no afectados** con su motivo
  (`Aceptado/Anulado/Facturado (ESTADO)`, `Ya aceptado`,
  `Importe sin validar`, `No encontrado`), recarga el listado, limpia la
  selección y hace guiño a las filas aceptadas.
- **Resúmenes**: opción de Gestionar que abre `ServiciosResumenModal.vue` con
  **Fecha fin desde/hasta** (`DatepickerInput`, defecto día 1 del mes → hoy) y
  **Usuario** según `config.servicios.resumenes.rolesConSelectorUsuario`: ADMIN
  elige cualquiera o "Todos"; COOR su usuario y los de
  `user.options.employees`; el resto no ve el campo. Consulta
  `GET /servicios/resumen` (rango por `fecha_finalizado`, los NULL fuera) y
  abre `ServiciosResumenResultadoModal.vue` con dos tablas: totales (efectivos,
  anulados, PLUS y total) y desglose por `tipo_servicio` (incluye PLUS, con
  el detalle `CÓDIGO - Nombre` del catálogo de resultados). En ambas tablas se
  muestran dos columnas: **Servicios** (`COUNT(*)` de filas devuelto en
  `servicios`) y **Cantidad total** (`SUM(servicios.cantidad)`, decimales y
  negativos, devuelto en `cantidad`, 2 decimales). Así un servicio con
  `cantidad = 2` suma 1 servicio y 2 de cantidad. Las tablas usan filas 4 px más bajas y rayado
  configurable con `config.servicios.resumenes.filaParColor` y
  `filaParColorOscuro`. Los importes de los
  servicios cuyo propietario está en
  `rolesNecesitanValidacionParaVerImporte` solo suman si están validados (regla
  por propietario, no por usuario autenticado); el modal muestra un aviso cuando
  aplica (`notaValidacion`). La tabla incluye los PLUS salvo que
  `config.servicios.resumenes.incluirPlusPorTipo` sea `false`. Las filas por tipo
  y el catch-all «Otros tipos» salen de
  `config.servicios.resumenes.tipos`. Exporta un XLSX con dos hojas
  (**Resumen** y **Por tipo**), ambas con columnas Detalle, Servicios,
  Cantidad total y Valor.
- **Detalle**: usuario ejecutor con nombre, edición de cantidad (cada fila,
  incluida la copia, con su propia `cantidad`; siempre `PATCH /servicios/:id`),
  sección **Importes Kilómetros** visible cuando existe
  `otros_parametros.kms_operario_info` (kms por ruta, a descontar, operario,
  valor, tarifa, valor por km y es km 0). El icono de edición de
  `kms_calculado` usa `POST /servicios/tarificar-kms` cuando el rol del usuario
  autenticado está en `tiposTarifaCambiarImporteKms`. **Valor del servicio (a
  pagar)** es editable con `puede_cambiar_valor_servicio`: icono → modal
  currency (€, >= 0, 2 decimales) → `PATCH /servicios/:id/valor-servicio` con
  `{ valor_servicio }`. Botón **Validar importes** según
  `importes.rolesPuedenValidarImportes` y `importes.mostrarBotonSoloEnRoles`.
- **Cálculo automático FIJO**: si la tarifa del propietario es `FIJO`, al
  cambiar **Cantidad** se calcula `valor_servicio = cantidad × valor_fijo` y al
  cambiar **Valor del servicio** se calcula
  `cantidad = valor_servicio / valor_fijo`, ambos redondeados a 2 decimales y
  guardados con `PATCH /servicios/:id`. Si `valor_fijo` no es válido (> 0) se
  bloquea con aviso. No cambia el estado ni ejecuta el tarificador. Cantidad
  admite decimales (> 0, máximo 2). Otras tarifas solo guardan el campo editado.
- **Re-tarificar**: botón en el detalle, visible con `tarifica_servicios`.
  Se oculta si el estado del servicio está en
  `config.servicios.btnRetarificar.OcultarEnEstadosServicio` (hoy `["FACTU"]`)
  o si el importe está validado y
  `ocultarIconosEdicionImportesYOtrosSiEsValidado` es `true`. Ejecuta
  `tarificar-servicio` con `forzar: true` sobre el `id_servicio` de la fila y
  refresca el detalle.
- **Edición bloqueada por validación**: con
  `config.servicios.importes.ocultarIconosEdicionImportesYOtrosSiEsValidado`,
  un servicio validado oculta los iconos de Cantidad, Valor del servicio y Kms
  por ruta, además de Re-tarificar. Vuelven al usar **Retroceder validación**.
- **Recorrido** (`config.servicios.recorrido`): el detalle muestra el campo
  **Recorrido** en «Recogida y entrega» usando las etiquetas de
  `config.recorridos` (si el código no está, muestra el código). El icono de
  edición es visible para los roles de `puedenActualizarRecorridoRoles` en los
  estados de `visibleSoloEnEstadosServicio`. Abre `ServicioRecorridoModal.vue`
  (select con `config.recorridos`, opción del valor actual si no está listada y
  checkbox «¿Tarificar servicio después de cambiar recorrido?»), confirma con
  SweetAlert y hace `PATCH /servicios/:id` con `{ recorrido }`; si se marca,
  ejecuta después `POST /servicios/tarificar-servicio` con `forzar=true`.
- **Medio** (`config.medios`): el detalle muestra el campo **Medio** en
  «Recogida y entrega» con `otros_parametros.medio`. Si no existe o está vacío
  pinta `─`; si el código está en `config.medios.vehiculos` muestra su etiqueta
  y, si no, el propio código. El icono de edición solo aparece si el rol del
  usuario está en `rolesPuedenCambiarMedios` y tiene `crud_servicios`. Abre
  `ServicioMedioModal.vue` (`<select>` con `config.medios.vehiculos`: `value` =
  clave, texto = etiqueta) y guarda con `PATCH /servicios/:id` enviando
  `otros_parametros` con `medio` y conservando el resto de claves actuales.
- **Resultado** (`config.servicios.edicion`): icono de edición en el campo
  **Resultado** de «Identificación» para los roles de
  `rolesPuedeCambiarResultadoEnDetalle` con `crud_servicios` (ADMIN entra
  siempre), salvo PLUS. Se oculta si el servicio está validado o aceptado
  (según `bloquearCambioResultadoSiValidado` /
  `bloquearCambioResultadoSiAceptado`) o en un estado de
  `estadosBloqueanCambioResultado`. `ServicioResultadoModal.vue` muestra el
  select de `tb:resultados` sin `nuevos.excluirResultados` (conserva el valor
  actual aunque esté excluido) y un switch para ejecutar el job Resolver, que
  solo aparece si el usuario tiene `calcula_servicios` (ADMIN siempre). Al
  guardar confirma con SweetAlert, hace `PATCH /servicios/:id` con
  `{ tipo_servicio }` y, si se marca, ejecuta `POST
  /servicios/resolver-servicio` con reintentos 3×4 s si el lock está ocupado.
- **Valores reales** (`config.servicios.importes.btnCambiarValoresReales`):
  botón del detalle visible para `soloVisibleParaRolesUsuarios` (ADMIN) cuando
  el estado está en `soloVisibleEnEstadosServicio` (SINCA) y el importe no está
  validado. Abre `ServicioValoresRealesModal.vue` para editar `valor_real`
  (> 0), `kms` (>= 0) y `valor_kms` (>= 0). Pide confirmación avisando de que el
  servicio pasa a `estadoActualizar` (`CALCU`) y los valores ya no se podrán
  cambiar de nuevo; guarda con `PATCH /servicios/:id` y el botón desaparece.
- **Retroceder validación**: botón del detalle visible para los roles de
  `config.servicios.btnRetrocederImportesAceptados.soloVisibleParaRolesUsuarios`
  cuando el importe está validado. Pide doble confirmación, elimina
  `otros_parametros.validacion`, vuelve al estado `regresarEstado` (`CONFR`) con
  `PATCH /servicios/:id` y mantiene abierto el detalle para poder editar los
  importes.
- **Copiar de origen** (solo alta): `ServicioOrigenModal.vue` consulta
  `GET /servicios/origen` y rellena los campos permitidos; no toca usuario,
  resultado, estado ni tarifa.
- **Duplicar**: botón por fila en servicios normales; reutiliza el formulario
  en modo `duplicar`, añade `-001` a expediente e id interno y hace
  `POST /servicios`. En filas PLUS solo aparece con `puedeCrearPlus`; abre
  `ServicioPlusModal` en modo `duplicar`, autogenera un expediente nuevo
  distinto del original (editable con la varita), copia fecha, usuario,
  resultado, tarifa, cantidad, valor de tarifa y observaciones, y hace un alta
  nueva con `POST /servicios/plus` sin copiar metadatos del original
  (`validacion`, `aceptacion`, `facturacion`, comentarios, etc.).
- **Exportar**: botón en la toolbar visible para cualquier usuario autenticado.
  `ServiciosExportModal.vue` exporta el listado filtrado (filtros, búsqueda `q`
  y estado de copias) en CSV o XLSX. Si hay más de 1.000 registros, avisa y
  trabaja por bloques manuales de 1.000; cada bloque se descarga con 5
  peticiones de 200 (límite de `GET /servicios`). Respeta las columnas visibles,
  los importes ocultos por tarifa o pendientes de validar y el interruptor
  **Mostrar PLUS** (`incluir_plus=false`). Incluye también
  `tipo_vhc` (etiqueta de `etiquetas.vehiculos`, o el código si no está en el
  catálogo), `recogida_localidad`, `recogida_provincia`, `destino_localidad` y
  `destino_provincia` de `tb:servicios` (celda vacía si no hay valor). Al final
  añade las columnas de facturación: **En factura** (`en_factura`: `Sí`/`No`, o
  `─` si es null/ausente), **Num. factura/pago** (`facturacion.numero`),
  **Fecha facturación** (`facturacion.fecha` en `dd-mm-yyyy HH:mm:ss`) y
  **Método de pago** (`facturacion.metodo`); si no existe
  `otros_parametros.facturacion` o falta una key, la celda sale `─`. Aplica a
  XLSX y CSV. El XLSX usa `write-excel-file` con import dinámico y el CSV lleva
  BOM UTF-8 y separador `;` para Excel español.
- **Servicios PLUS** (`config.servicios.plus`): botón **Nuevo Plus** en la
  toolbar solo para los roles de `rolesPuedenCrear` (hoy ADMIN) con
  `crud_servicios`. `ServicioPlusModal.vue` da de alta un importe manual con
  expediente, fecha, usuario, resultado, cantidad, tarifa, importe y hasta 500
  caracteres de observaciones. Se guarda en `servicios` con
  `notas_servicio.es_plus = true`, `tarifa_aplicada = cod_tarifa` o `PLUS` y
  `otros_parametros.observaciones = "texto"`. El alta usa `POST /servicios/plus`
  y un PATCH posterior para `otros_parametros`; la edición usa
  `PATCH /servicios/:id` reenviando `es_plus`. La tarifa se autocompleta
  cruzando el
  `idUsInterno` del usuario y el resultado con `GET /catalogos/tarifas-dv`; si
  no cruza, se usa `PLUS` y 0. Los PLUS no se calculan ni se tarifican: la tabla
  los marca con **PLUS**, permite duplicarlos con `ServicioPlusModal` en modo
  `duplicar` (nuevo expediente y alta limpia) y los deja fuera de
  Acciones/Re-tarificar; se anulan y recuperan como cualquier servicio.
- **Plataforma**: en `ServicioFormModal` el select queda deshabilitado al
  editar.
- **Coordinadores**: si el usuario propietario tiene
  `usuarios.opciones.coordinadores`, aparece el checkbox y el payload incluye
  `copiar_coordinadores`; el backend crea copias como filas independientes de
  `servicios` (marcadas con `notas_servicio.servicioDuplicado`). Editar o anular
  el original no modifica las copias.
- Los selects de Resultado y Estado aplican
  `config.servicios.nuevos.excluirResultados` y `excluirEstados`; al editar se
  conserva el valor actual aunque esté excluido.
- Los errores del formulario se muestran con SweetAlert; no hay franjas de
  alerta dentro del modal. El backend ya no devuelve `409` por expediente o
  id. interno duplicado.
- Editar se hace con el botón de cada fila (columna Acciones), no desde la
  toolbar. Solo aparece para estados de
  `config.servicios.edicion.estadosEditanServicios`. Los estados de
  `config.servicios.btnRecuperarServicios.soloEstadosServicio` reemplazan Editar
  por **Recuperar**. La selección sigue siendo necesaria para Anular y Acciones.
- Detalle: `ServicioDetalleModal.vue`. `Valor fijo` y `Valor kms` dependen de
  `ver_valor_fijo` y `ver_valor_kms` del rol.
- **Origen remoto**: botón del detalle visible solo para los roles de
  `config.servicios.btnDetalleRemotoVisibleRoles` y si la plataforma está en
  `panel.otros.plataformasConAPIExtraccion`. Consulta
  `GET /servicios/origen?expediente=...&plataforma=...` y abre
  `ServicioDetalleRemotoModal.vue` con los datos agrupados y el JSON completo
  plegable.
- Aceptar servicio: requiere que el rol del usuario autenticado tenga
  `puede_aceptar_servicio` y que el estado no sea ACEPT/ANUL/FACTU. Si
  `btnAceptarServicioSoloVisible.importeServicioValidado` es true y el rol del
  usuario autenticado está en `rolesNecesitanValidacionParaVerImporte`, el
  servicio debe estar validado. Confirma con SweetAlert, pasa a `ACEPT` y
  refresca la fila con el guiño. El backend añade
  `otros_parametros.aceptacion = { fecha_aceptacion, usuario_aceptador }` a la
  fila aceptada, conservando el resto de claves; también se aplica a la
  aceptación masiva.
- **Aceptar forzado** (`config.servicios.btnAceptarServicioForzado`): botón del
  detalle para los roles de `soloVisibleEnRoles` (ADMIN) que permite aceptar el
  servicio en nombre de su propietario. Solo se muestra si el servicio tiene
  `otros_parametros.validacion` (`visibleCuandoImporteValidado`) y el estado no
  es ACEPT/ANUL/FACTU. Pide **dos** confirmaciones y usa el mismo
  `POST /servicios/:id/aceptar`.
- Comentarios internos: se guardan en `otros_parametros.comentarios` con
  `autorId`; solo se muestran al autor y se excluyen del JSON de detalles.
  El texto rechaza HTML/JavaScript y se limita a 2.000 caracteres.
- **Guiño estándar**: tras crear, editar o aceptar, la fila se pinta en pastel
  durante ~1,2 s (`is-flash`). Los cambios hechos dentro del detalle (cantidad,
  kms y validar importes) acumulan el guiño y se lanzan al cerrar el modal.
  Cualquier guiño (`darGuiño`) desmarca todas las casillas de servicios
  seleccionadas. Reutilizarlo en futuros cambios de registros.
- Anular: baja lógica con `PATCH estado_servicio: 'ANUL'` y eliminación de
  `otros_parametros.aceptacion` y `otros_parametros.validacion`. Nunca se borra
  una fila de `servicios`. La selección se hace con el checkbox o con un clic en la
  fila. Los estados de
  `config.servicios.btnRecuperarServicios.soloEstadosServicio` muestran
  **Recuperar**, que confirma y pasa el servicio a
  `config.servicios.btnRecuperarServicios.regresarEstado` con
  `PATCH /servicios/:id`. Si `eliminarValidacion` es true quita
  `otros_parametros.validacion`; si `eliminarAceptacion` es true quita
  `otros_parametros.aceptacion`. Cada fila (original o copia) es independiente:
  no se propagan estados.
- Acciones: **Resolver**, **Calcular** y **Tarificar** usan los jobs reales de
  Workers mediante `POST /api/jobs` y el store `stores/workers.js` (SSE/polling
  y `WorkerLogger`), en secuencia, un job por servicio:
  - Resolver: `resolver-tipo-vhc` y después `resolver-puntos-recorrido` con
    `id_servicio` (2 jobs por servicio).
  - Calcular: `calculadora` con `id_servicio` y `forzar: true`.
  - Tarificar: `tarificador` con `id_servicio` y `forzar: true`.
  La opción de Gestionar y el modal solo están disponibles para roles con
  `calcula_servicios`/`tarifica_servicios`, selección válida y `menu_access`
  `workers` (ADMIN entra siempre); coincide con la restricción de `/api/jobs`.
  Los registros muestran la salida real de los scripts: para Resolver usa los
  bloques `[Tipo de vehículo]` y `[Puntos de recorrido]`; si hay varios
  servicios, el separador incluye el expediente (`[EXP · Tipo de vehículo]` o
  `[EXP]`). No se generan líneas resumen propias. La tabla mantiene
  Expediente/Resultado (`OK`/`Error` según el estado final del job y su error).
  Si un job falla se continúa con el siguiente servicio; `409 LOCK_OCUPADO`
  detiene el bucle. El modal incluye **Cancelar ejecución** (confirma y para el
  job en curso sin lanzar los siguientes). Los jobs quedan en
  `dashboard_jobs` y en Workers → Registros de jobs. Al cerrar, refresca la
  tabla, conserva la selección y lanza el guiño en las filas procesadas.
  Las acciones individuales del detalle siguen usando los endpoints
  `/servicios/resolver-servicio`, `calcular-servicio` y `tarificar-servicio`.
- Los modales nuevos usan `ModalShell.vue` (blur de fondo, ESC, bloqueo de
  scroll y fade de entrada/salida). `WorkerModal.vue` tiene el mismo fade. El
  datepicker se monta en `<body>` y queda por encima del modal.
- `SweetAlert2` se fuerza a `z-index: 1200` en `theme.css` para quedar por
  encima de los modales.

## Usuarios

- Ruta `/usuarios` y item **Usuarios** en el menú (Operativa) visibles solo si
  `user.permissions.menu_access` incluye `users` (`access: 'users'` y
  `menuAccess: 'users'`). El CRUD (Crear, Editar, restablecer contraseña) solo
  se muestra si `user.permissions.crud_usuarios === true`; **Detalle** está
  disponible para cualquier rol con acceso al menú.
- `UsuariosView.vue` carga `GET /usuarios` y los catálogos
  `GET /catalogos/roles` y `GET /catalogos/tarifas-tipo`. Toolbar
  (`UsuariosToolbar.vue`) con búsqueda local por nombre, IDs, email, DNI, rol o
  tarifa, contador, **Recargar**, **Usuarios remotos** y **Crear usuario**
  (solo con `crud_usuarios`). No hay paginación ni filtros avanzados.
- **Usuarios remotos** (`UsuariosRemotoModal.vue`): botón que abre un modal
  para elegir plataforma EFIWEB o Invesfleet. Consulta
  `GET /usuarios/remotos/:plataforma` (el backend usa `api_urls`/`api_keys`),
  muestra una tabla con estados de carga/error/vacío, recarga y caché por
  plataforma mientras el modal está abierto. Columnas EFIWEB: ID, Nickname,
  Nombre, Email, DNI, Teléfono y Activo; Invesfleet: Id usuario, Código, Nombre,
  Apellidos, Teléfono y Carnet. La última columna tiene un botón de solo icono
  (`fa-user-plus`, `title`/`aria-label` «Copiar en esta plataforma», visible con
  `crud_usuarios`). Al pulsarlo cierra el modal remoto y abre
  `UsuarioFormModal` en modo crear con `usuarioRemotoAFormulario`:
  EFIWEB rellena nombre/apellidos, email, Usuario EFI (email o `usuario_efi`),
  DNI (si pasa el formato) y activo; Invesfleet rellena Id. usuario desde
  `codigo` (código numérico; el `id_usuario` de Invesfleet es un UUID) si cabe
  en el formato, nombre/apellidos y activo. No se mapean `codigo` de Invesfleet
  ni `id` de EFI a Id. Interno, ni el UUID de Invesfleet a Id. usuario; rol,
  tarifa e Id. interno se eligen a mano.
- La toolbar de Usuarios replica la de `/servicios`: centinela
  `.dv-toolbar-sentinel`, header sticky `.dv-servicios-toolbar-header` con
  `is-floating`/`is-oculta`, botón `fa-chevron-up` para ocultarla y botón fijo
  `.dv-toolbar-mostrar` para recuperarla; listeners `scroll`/`resize` con
  `requestAnimationFrame`. A partir de `1200px` el wrapper
  `.dv-servicios-table-wrapper .table-responsive` tiene scroll propio y el
  `thead` de `.dv-usuarios-gestion-table` queda fijo (`position: sticky`), sin
  fijar columnas horizontales.
- Tabla (`UsuariosTable.vue`): columnas `ID INTERNO` (recortado a 10
  caracteres con `truncarTexto` y tooltip al clic con `ClickTooltip`), `ID
  USUARIO`, `NOMBRE` (avatar circular con iniciales + nombre y apellidos en
  mayúsculas), `DNI`, `FECHA CREACIÓN`, `ACTIVO` (círculo `fa-circle` verde/rojo
  parpadeante, animación en `theme.css`), `ROL`, `TARIFA`, `ÚLTIMO LOGIN` y
  `ACCIONES` (Editar y Detalle). `fecha_creacion` y `ultimo_login` se muestran
  `dd-mm-yyyy HH:mm`. Cualquier campo nulo o vacío (y también el texto literal
  `NULL` que exista en BD) se pinta como `─`.
- `UsuarioFormModal.vue` (crear/editar):
  - Alta: `Id interno*` (letras, números y guiones, máximo 50, botón UUID
    mágico) y `Id usuario*` (obligatorio, solo números, máximo 15, admite ceros
    a la izquierda). En edición ambos quedan deshabilitados.
  - Campos comunes: `Nombre(s)*` y `Apellido(s)*` (obligatorios, máximo 50,
    letras con ñ/acentos, números y espacios), `DNI` (opcional, letras y
    números), `Correo electrónico*` (aviso de nuevo inicio de sesión al
    cambiarlo), `Usuario EFI` (opcional, correo/texto/número, máximo 200; aviso
    de asignaciones EFIWEB), **Más
    usuarios EFI** (`UsuarioEmailsEfiModal.vue`: añade/quita emails en
    `opciones.otros_mails_efi`), `Usuario RACC` (máximo 20, aviso RACC),
    `Tarifa*` y `Rol*` desde catálogo (`CÓDIGO - descripción`), switches
    `Activo`, `Ver valor del servicio?` (`opciones.ver_valor_servicio`, ausente
    = `true`) y `Tarificar?` (ON = `opciones.no_tarificar: false`, OFF = `true`;
    ausente = `false`).
  - Solo con rol `COOR`: **Empleados*** (`UsuarioEmpleadosModal.vue`) con
    listas de disponibles (usuarios activos con `tarifa_us` en
    `config.usuarios.tarifasEmpleadoCoor`, hoy `FIJO`/`ACOR`, excluyendo al
    propio usuario) y asignados, arrastrar y soltar o botones de flecha. Un
    COOR debe tener al menos un empleado. Al guardar, el backend sincroniza
    `opciones.employees` del COOR y `opciones.coordinators` de cada empleado; si
    un COOR cambia a otro rol se limpian las relaciones.
  - Edición: botón **Restablecer contraseña** (confirmación SweetAlert) que
    llama a `POST /usuarios/:id/reset-password`: el backend deja `pass_hash` en
    NULL, quita la marca temporal, revoca sesiones y no envía correo; el usuario
    debe usar `/recibir-password`.
  - Validación con helpers de `src/config/usuarios.js`; errores con SweetAlert
    e inline. Comprueba unicidad contra los `usuarios` cargados: `id_us_interno`
    e `id_usuario` en alta, `email` sin distinguir mayúsculas, y `Usuario EFI`
    (principal y `otros_mails_efi`) frente al resto de usuarios en ambas
    direcciones, excluyendo al propio usuario en edición. Un `id_us_efi` vacío
    se envía como `null`. Al guardar: `POST /usuarios` (muestra toast con `emailEnviado`) o
    `PATCH /usuarios/:id` (payload con `opciones` fusionadas preservando claves
    ajenas y `employees` solo si es COOR). Si se edita el propio usuario se
    refresca la sesión con `refreshUser()`.
- `UsuarioDetalleModal.vue`: información de solo lectura de `usuarios` en
  secciones (identificación, acceso y permisos, contacto e integraciones,
  relaciones y JSON de `opciones`).

## Dashboard

`dashboard-03.html` era un panel educativo. Los textos y datos están adaptados
a servicios, clientes e importes de DV Grúas en
`src/data/dashboard.mock.js`. Los gráficos usan ApexCharts + Morris y el
calendario usa el datepicker de la plantilla, inicializados en
`src/composables/useDashboardCharts.js`. El título visible del panel sale de
`config.panel.titulo` según `user.role`; si el rol no existe usa `DEFAULT`.
El KPI **Servicios realizados** usa `GET /dashboard/resumen-mes` y cuenta los
servicios por el campo de `config.panel.servicios.campoFechaKpi` (hoy
`fecha_finalizado`, día real de ejecución; los servicios con
`fecha_finalizado = null` no cuentan). Excluye PLUS, copias y los estados de
`config.panel.servicios.excluirEstados`. `config.panel.servicios.adminVeTodos`
decide si ADMIN cuenta todos los servicios y `rolesIncluirCopias` permite que
COOR cuente sus copias de coordinador. La sparkline usa la misma serie diaria
que el total y el botón de calendario permite cambiar mes/año. El segundo dato
de la card es el promedio diario: total entre los días transcurridos del mes
actual o entre todos los días si el mes ya terminó. El KPI **Importe generado**
comparte el periodo y el campo de fecha (`config.panel.importes.campoFechaKpi`,
hoy `fecha_finalizado`) y suma campos de `config.panel.importes.camposPorRol`
(ADMIN: `valor_real` +
`valor_kms`; resto: `valor_servicio`). Aplica `rolesExcluirPlusCopias`,
`excluirEstados`, `moneda`, `decimales` y la validación para los roles de
`rolesNecesitanValidacionParaVerImporte`. La card **Actividad mensual** consulta
el año completo, muestra barras de servicios e importes, permite cambiar de año
y usa `config.panel.actividad` para colores, años disponibles y aviso de
validación. **Actividad diaria** usa el mismo mes/año que los KPI, sus series
diarias completas del mes calculadas por `fecha_finalizado` y el mismo modal de
periodo; las etiquetas del eje X se muestran cada 2 días. **Servicios recientes**
muestra los 6 últimos servicios reales al hacer scroll hasta la card
(IntersectionObserver + caché de sesión): ADMIN todos, COOR propios y copias,
resto solo los suyos; excluye PLUS. **Servicios por día** reutiliza la serie
diaria de actividad finalizada y muestra una tabla Fecha/Cantidad solo con días
de servicio, orden descendente y scroll. **Distribución por tipo** usa
`resumen-mes.porTipo` calculado por `fecha_finalizado`, comparte el modal de
periodo y pinta un donut Morris con el top 7 más «Otros»; incluye ANUL, excluye
PLUS y respeta el alcance por rol. La paleta y el máximo de segmentos salen de
`config.panel.distribucion`. La leyenda muestra `Código (cantidad)`.
La card **Servicios por cliente** comparte fila con **Actividad mensual**: la
actividad ocupa 8 columnas (`col-12 col-md-8`) y Servicios por cliente 4
(`col-12 col-md-4`), con el componente `ServiciosPorClienteCard.vue`. Muestra el
avatar del cliente (`config.iconos_clientes`; si falta o falla, iniciales con
`inicialesCliente`/`colorInicialesCliente`), el nombre y la cantidad; el botón
de calendario abre el mismo modal de mes/año (`ServiciosMesModal`) y usa
`resumen-mes.serviciosPorCliente` (por `fecha_finalizado`, todos los clientes
ordenados). Muestra los `config.panel.serviciosPorCliente.limiteInicial` (hoy
6) primeros y, si hay más, un botón **Ver todos (N)** / **Mostrar menos** con
scroll interno en la lista; al cambiar de periodo se colapsa. ADMIN ve todos
los servicios; el resto solo los suyos (`usuario_id`), con copias solo para
`rolesIncluirCopias` y sin los estados de `excluirEstados`. El fallback con
`GET /servicios` aplica las mismas reglas y también conserva todos los grupos.
La card **Avisos** ya no se muestra.
La card **Actividad mensual** ocupa 8 columnas (`col-12 col-md-8`) en la última
fila y carga sus datos solo al entrar en pantalla con `IntersectionObserver`;
antes muestra el placeholder «Desliza para cargar la actividad». **Actividad diaria** también
ocupa una fila completa (`col-12`) y añade la barra verde **Aceptados**, que
cuenta los servicios con `otros_parametros.aceptacion` con el mismo alcance por
rol y color `config.panel.actividad.colores.aceptados`.
El Panel usa los agregados
`GET /dashboard/actividad-mensual` y `GET /dashboard/resumen-mes`; si aún no
existen (404), cae al cálculo anterior con `GET /servicios`, que también cuenta
por `fecha_finalizado` (los servicios sin finalizar quedan fuera).
La configuración del Panel llega en `user.dashboardPanel` desde `POST /auth/login`
y `GET /auth/me`; `usePanelConfig` la mezcla con `config.panel` como fallback.

Si se añade/elimina un gráfico, actualiza también `destroy()` para evitar
instancias huérfanas al navegar.

## Trampas conocidas

- Los CSS de la plantilla son enormes y están fuera de capas; los overrides
  deben cargarse después (main.js importa `theme.css` y `app.css`).
- La fuente es **Nunito Sans** (Google Fonts) y se mantiene la de la plantilla.
- El sprite de iconos solo funciona con ruta absoluta.
- El datepicker se monta en `<body>` con `z-index` bajo; `theme.css` lo sube a
  1080 para que se vea dentro de los modales.
- SweetAlert2 del template expone `window.Sweetalert2` (no `Swal`).
- `public/assets/` ocupa ~58 MB; se puede podar cuando estén todas las páginas,
  pero revisa antes las referencias de CSS (`url(../images/...)`) y de los
  componentes.
