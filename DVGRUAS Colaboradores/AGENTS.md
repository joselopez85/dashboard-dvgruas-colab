# AGENTS.md

Contexto para agentes de IA y personas que trabajen en este repositorio.

- Al empezar, carga los skills frontend-scope y caveman (../).

## Proyecto

Plataforma privada de colaboradores de **DV Grúas y Asistencia SL**, empresa de
asistencia en carretera en Cataluña. Vue 3 + Vite + Vue Router.

La API real vive en `F:\Dev\AutoIARace\dv-platform\api` y se documenta en su
`README.md`. En desarrollo escucha en `http://127.0.0.1:3012`; en producción se
publica en `https://api.dvgruas.cc`.

Plantilla base: Admiro v6 de ThemeForest, en
`F:\_themeforest\dashboards\admiro-v6\admin\template`:

- `login_one.html` → login y pantallas de contraseña
- `dashboard-03.html` → dashboard
- `error-page1.html` → 404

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
| Servicios | `GET /servicios`, `GET /servicios/resumen`, `POST /servicios`, `POST /servicios/plus`, `PATCH /servicios/:id`, `PATCH /servicios/:id/valor-servicio`, `GET /servicios/origen`, `POST /servicios/:id/aceptar`, `POST /servicios/:id/comentarios`, `POST /servicios/:id/validar-importes`, `POST /servicios/calcular-servicio`, `POST /servicios/resolver-servicio`, `POST /servicios/facturar`, `POST /servicios/tarificar-servicio`, `POST /servicios/tarificar-kms` |
| Jobs | `POST /jobs`, `GET /jobs/:id`, `GET /jobs/:id/stream`, `POST /jobs/:id/cancelar` |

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
- `POST /auth/solicitar-acceso` devuelve `yaTienePassword` y no regenera una
  contraseña existente. `/recibir-password` muestra un aviso cuando llega `true`.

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
- **Copias de coordinador**: ya no hay vista ni tabla aparte. Cada copia es una
  fila más de `servicios` con su propio `id`/`id_servicio`, marcada con
  `notas_servicio.servicioDuplicado === true`. La toolbar tiene el interruptor
  **Mostrar copias** y la tabla pinta la etiqueta **COPIA** en el Expediente.
  Cualquier acción usa el `id`/`id_servicio` de la fila (la copia incluida).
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
  Tarifa
  muestra el código (`dnf`) y la descripción completa en el `title`. Los cruces
  usan `resultados`, `servicio-estados` y `def-admitidas`.
- Expediente y Cliente quedan fijas (`position: sticky`) al hacer scroll
  horizontal solo en escritorio (≥768 px); en móvil se desplazan con el resto
  para poder alcanzar todas las columnas.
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
  morado, con prioridad sobre el color de su estado. La selección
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
- **Aceptar servicios** en toolbar: visible si el usuario tiene
  `puede_aceptar_servicio` y al menos un servicio seleccionado es elegible
  (estado aceptable y validación si aplica). Los servicios no elegibles se
  omiten y se reportan tras el lote. Cada aceptación queda registrada en
  `otros_parametros.aceptacion`.
- **Facturar** (`config.servicios.facturacion`): opción de Gestionar visible
  para `rolesPuedenFacturar` (ADMIN). Abre `ServiciosFacturarModal.vue` con
  **Fecha fin desde/hasta** (defecto día 1 → hoy), **Usuario** (Select2 sin
  usuarios ADMIN) y **Número de factura o pago** con generador mágico
  (`generarNumeroFactura`). Llama a `POST /servicios/facturar` (rango por
  `fecha_finalizado`, estado `ACEPT`, `en_factura` no true y propietarios fuera
  de `rolesExcluirPropietario`). Incluye PLUS y copias.
  El número se guarda en `otros_parametros.facturacion.numero` y
  `en_factura = true` actúa de marca; `facturacion` incluye `facturado_por` y
  `fecha`. Muestra `ServiciosFacturacionResultadoModal.vue` con afectados,
  usuario, rango y alertas, y hace guiño a las filas.
- **Facturación individual**: en `ServicioDetalleModal.vue`, un servicio en
  `FACTU` muestra la franja «Servicio facturado / pagado» y la sección **Pagos**
  con el número y un icono de edición (mismo rol configurable). Si aún no está
  facturado, aparece **Facturar** cuando el servicio está en `ACEPT` y sin
  `en_factura`. Ambos abren `ServicioNumeroFacturaModal.vue`, confirman con
  SweetAlert y hacen `PATCH /servicios/:id`; el detalle permanece abierto y se
  actualiza con la franja y la sección. Se sobrescribe
  `otros_parametros.facturacion` con número, usuario y fecha.
- **Gestionar**: desplegable que agrupa Aceptar seleccionados, Aceptar mes
  completo, Anular seleccionados, Calcular/tarificar, Resúmenes y Facturar. Aceptar mes
  completo solo se muestra a los roles de `config.servicios.aceptacionMasiva.roles`
  (ADMIN), usa el filtro **Mes / año de finalización** y llama a
  `POST /servicios/aceptar-mes` con `campoFecha: "fecha_finalizado"`.
- **Resúmenes**: opción de Gestionar que abre `ServiciosResumenModal.vue` con
  **Fecha fin desde/hasta** (`DatepickerInput`, defecto día 1 del mes → hoy) y
  **Usuario** según `config.servicios.resumenes.rolesConSelectorUsuario`: ADMIN
  elige cualquiera o "Todos"; COOR su usuario y los de
  `user.options.employees`; el resto no ve el campo. Consulta
  `GET /servicios/resumen` (rango por `fecha_finalizado`, los NULL fuera) y
  abre `ServiciosResumenResultadoModal.vue` con dos tablas: totales (efectivos,
  anulados, PLUS y total) y desglose por `tipo_servicio` (incluye PLUS, con
  el detalle `CÓDIGO - Nombre` del catálogo de resultados). La columna
  **Cantidad** suma `servicios.cantidad` (decimales y negativos) en ambas tablas
  y se muestra con 2 decimales. Las tablas usan filas 4 px más bajas y rayado
  configurable con `config.servicios.resumenes.filaParColor` y
  `filaParColorOscuro`. Los importes de los
  servicios cuyo propietario está en
  `rolesNecesitanValidacionParaVerImporte` solo suman si están validados (regla
  por propietario, no por usuario autenticado); el modal muestra un aviso cuando
  aplica (`notaValidacion`). La tabla incluye los PLUS salvo que
  `config.servicios.resumenes.incluirPlusPorTipo` sea `false`. Las filas por tipo
  y el catch-all «Otros tipos» salen de
  `config.servicios.resumenes.tipos`. Exporta un XLSX con dos hojas
  (**Resumen** y **Por tipo**).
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
  `config.servicios.importes.ocultarBotonRetarificarEstadoServicio` (hoy
  `["SINCA", "CALCU"]`) o si el importe está validado y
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
- **Duplicar**: botón por fila; reutiliza el formulario en modo `duplicar`,
  añade `-001` a expediente e id interno y hace `POST /servicios`.
- **Exportar**: botón en la toolbar visible para cualquier usuario autenticado.
  `ServiciosExportModal.vue` exporta el listado filtrado (filtros, búsqueda `q`
  y estado de copias) en CSV o XLSX. Si hay más de 1.000 registros, avisa y
  trabaja por bloques manuales de 1.000; cada bloque se descarga con 5
  peticiones de 200 (límite de `GET /servicios`). Respeta las columnas visibles
  y los importes ocultos por tarifa o pendientes de validar. El XLSX usa
  `write-excel-file` con import dinámico y el CSV lleva BOM UTF-8 y separador
  `;` para Excel español.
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
  los marca con **PLUS**, oculta Duplicar y deja fuera de Acciones/Re-tarificar;
  se anulan y recuperan como cualquier servicio.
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
  Reutilizarlo en futuros cambios de registros.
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
- Acciones: **Resolver** (`/servicios/resolver-servicio`: tipo de vehículo y
  después puntos de recorrido), **Calcular** (`calcular-servicio`) y
  **Tarificar** (`tarificar-servicio`) en bucle sobre los servicios
  seleccionados. Resolver reutiliza el permiso `calcula_servicios`; calcular y
  tarificar requieren `calcula_servicios` / `tarifica_servicios` (ADMIN entra
  siempre). Los servicios con datos sin resolver se marcan como **OK con
  aviso**. SweetAlert pide confirmación y el modal muestra progreso, resultado
  por servicio y registros con `WorkerLogger`. El resumen incluye `con_error`,
  `pendientes_tipo_vhc` y `omitidos`; los servicios con `con_error > 0` se
  marcan como fallidos. Al cerrar, refresca la tabla, conserva la selección y
  lanza el guiño en las filas procesadas.
- Los modales nuevos usan `ModalShell.vue` (blur de fondo, ESC, bloqueo de
  scroll y fade de entrada/salida). `WorkerModal.vue` tiene el mismo fade. El
  datepicker se monta en `<body>` y queda por encima del modal.
- `SweetAlert2` se fuerza a `z-index: 1200` en `theme.css` para quedar por
  encima de los modales.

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
La card **Avisos** ya no se muestra.
La card **Actividad mensual** ocupa la última fila (`col-12`) y carga sus datos
solo al entrar en pantalla con `IntersectionObserver`; antes muestra el
placeholder «Desliza para cargar la actividad». **Actividad diaria** también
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
