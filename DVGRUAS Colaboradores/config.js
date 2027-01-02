export const config = {
  plataformas: [
    { nombre: "EFI web", job: "extractor:efi", codigo: "EFIWEB" },
    { nombre: "Invesfleet", job: "extractor:invesfleet", codigo: "INVESFLEET" },
    {
      nombre: "Invesfleet RACC",
      job: "extractor:racc-flota",
      codigo: "RACC-FLOTA",
    },
    {
      nombre: "RACE AT, B-17 B-18",
      job: "extractor:race-ias25",
      codigo: "RACE-IAS",
    },
    {
      nombre: "RACE 25",
      job: "extractor:race-ias",
      codigo: "RACE-IAS-25",
    },
  ],
  recorridos: {
    "b-r-d-b": "Base - Recogida - Destino - Base",
    "b-r-b": "Base - Recogida - Base",
    "b-d-b": "Base - Destino - Base",
    "ap-base": "Apertura de base",
    cus: "Custodia/Estancia/Pupilaje",
  },
  inactiveUsers: {
    // Color de texto de los usuarios inactivos en la tabla de usuarios (tb:usuarios)
    textColor: "#E95D40",
  },
  // Configuración de la vista Usuarios (/usuarios).
  usuarios: {
    // Tarifas admitidas para los empleados asignados a un coordinador (COOR).
    tarifasEmpleadoCoor: ["FIJO", "ACOR"],
  },
  // Configuración de la vista Notificaciones (/notificaciones).
  notificaciones: {
    // Roles que pueden eliminar notificaciones (individual o en lote).
    // El backend valida el mismo listado en config.js > notificaciones.
    rolesPuedenEliminar: ["ADMIN"],
  },
  // Iconos de la columna Cliente de la tabla de servicios.
  // La clave se compara sin distinguir mayúsculas, tildes ni espacios repetidos.
  // El valor es el archivo dentro de public/assets/images/clientes/.
  // Para añadir un cliente nuevo basta con agregar aquí su nombre y archivo.
  iconos_clientes: {
    ALLIANZ: "ALLIANZ.webp",
    CARSET: "CARSET.webp",
    EFICALIA: "EFICALIA.webp",
    EUROPCAR: "EUROPCAR.webp",
    IMA: "IMA.webp",
    "IMA IBERICA": "IMA.webp",
    "LINEA DIRECTA": "LINEA_DIRECTA.webp",
    "LINEA DIRECTA ASISTENCIA": "LINEA_DIRECTA.webp",
    RACC: "RACC.webp",
    RACE: "RACE.webp",
    RACE25: "RACE.webp",
    PLUS: "PLUS.webp",
  },

  // Valor por defecto para de los medios a utilzar. Generalmente sólo afecta a los servicios del cliente EFICALIA
  medios: {
    vehiculos: {
      G: "Grúa Plataforma",
      M: "Grúa Moto",
    },
    // Sólo los roles de los usuarios autenticados que encajen en esta lista podrán ver el botón de modificación de medio
    rolesPuedenCambiarMedios: ["ADMIN"],
  },

  // Configuración que afecta directamente a la vista 'Panel'
  panel: {
    // Título que se muestra en la vista 'Panel' según el rol del usuario autenticado.
    // No es el titulo del documentos HTML, ni el título de la pestaña del navegador. Es el título que se muestra en la vista 'Panel'
    titulo: {
      ADMIN: "Panel de administración",
      AUTON: "Panel de autónomos",
      COOR: "Panel de coordinadores",
      // Rol por defecto si no se encuentra el rol del usuario autenticado en el listado anterior.
      DEFAULT: "Panel de colaboradores",
    },
    // Configuración del KPI 'Servicios realizados'.
    servicios: {
      // Si es true, ADMIN cuenta los servicios de todos los usuarios.
      // El resto de roles solo cuenta sus propios servicios.
      adminVeTodos: true,
      // Estados que no cuentan como servicio realizado.
      excluirEstados: ["ANUL"],
      // Roles que sí cuentan las copias de coordinador en el KPI.
      rolesIncluirCopias: ["COOR"],
      // Campo de fecha del KPI 'Servicios realizados' y de su serie.
      // "fecha_finalizado" = día real de ejecución (los NULL no cuentan).
      // "fecha_expediente" = alta/programación (comportamiento antiguo).
      campoFechaKpi: "fecha_finalizado",
    },
    // Configuración del KPI 'Importe generado'.
    importes: {
      // Símbolo mostrado junto a los importes.
      moneda: "€",
      // Decimales para importes y promedios.
      decimales: 2,
      // Campos de tb:servicios que se suman según el rol autenticado.
      // Si el rol no está aquí, se usa DEFAULT.
      camposPorRol: {
        ADMIN: ["valor_real", "valor_kms"],
        COOR: ["valor_servicio"],
        OPER: ["valor_servicio"],
        DEFAULT: ["valor_servicio"],
      },
      // Roles a los que se les excluyen PLUS y copias del importe.
      rolesExcluirPlusCopias: ["ADMIN"],
      // Estados que no suman importe.
      excluirEstados: ["ANUL"],
      // Si true, los roles de
      // config.servicios.rolesNecesitanValidacionParaVerImporte
      // solo suman servicios con otros_parametros.validacion.
      exigirValidacionEnRolesProtegidos: true,
      // Campo de fecha del KPI 'Importe generado' y de su serie.
      // "fecha_finalizado" = día real de ejecución (los NULL no cuentan).
      // "fecha_expediente" = alta/programación (comportamiento antiguo).
      campoFechaKpi: "fecha_finalizado",
    },
    // Configuración de la card 'Actividad mensual'.
    actividad: {
      // Años hacia atrás disponibles en el selector.
      aniosAtras: 5,
      // Colores de las barras y de la leyenda.
      colores: {
        servicios: "#293D8F",
        aceptados: "#3EB95F",
        importes: "#ED8B31",
      },
      // Aviso para roles que solo ven importes validados.
      notaValidacion: "Solo importes validados",
      // Si el usuario no puede ver importes, ocultar la serie naranja.
      ocultarImportesSinPermiso: true,
    },
    // Configuración de la card 'Distribución por tipo'.
    distribucion: {
      // Tipos principales antes de agrupar el resto en 'Otros'.
      maxSegmentos: 7,
      agruparResto: true,
      colores: [
        "#293D8F",
        "#ED8B31",
        "#3EB95F",
        "#02A2B9",
        "#E74B2B",
        "#7C5CC4",
        "#C9A227",
        "#8A94A6",
      ],
      colorOtros: "#8A94A6",
    },
    // Configuración de la card 'Servicios por cliente'.
    serviciosPorCliente: {
      // Número de clientes visibles antes de pulsar "Ver todos".
      limiteInicial: 6,
    },
  },

  servicios: {
    // Configuración de los range sliders del modal Filtros.
    filtros: {
      rangos: {
        importe: { min: 0, max: 3000, step: 20 },
        valorReal: { min: 0, max: 3000, step: 20 },
      },
    },

    nuevos: {
      // Listado de resultados que no se mostrarán en el select 'Resultado' del modal 'ServicioDetalleModal' (modal de servicio)
      // También exluye estos resultados del modal 'DetalleServicioModal' en la edición del campo 'Resultado'
      excluirResultados: [
        "AJU",
        "CUS",
        "OTR",
        "PEJ",
        "SAD",
        "TEST",
        "UND",
        "ANU",
      ],
      // Obsoleto.
      excluirEstados: ["ACEPT", "FACTU", "INFO", "N-A", "ANUL"],
      // Estado al que se asignará el servicio cuando se pulse el botón 'Guardar' del modal 'ServicioDetalleModal'
      // este estado se asignará al servicio en la columna 'estado_servicio' de la tb:servicios. Por tanto, el servicio pasará a ese estado.
      estadoDefecto: "SINCA",
      // Cantidad que se asignará al servicio cuando se pulse el botón 'Guardar' del modal 'ServicioDetalleModal'
      // este valor se asignará al servicio en la columna 'cantidad' de la tb:servicios. Por tanto, el servicio pasará a esa cantidad.
      cantidadDefecto: 1,
      // DNF que se asignará al servicio cuando se pulse el botón 'Guardar' del modal 'ServicioDetalleModal'
      // este DNF se asignará al servicio en la columna 'dnf' de la tb:servicios. Por tanto, el servicio pasará a ese DNF.
      tarifaDNFDefecto: null,
      // Valor que se asignará al servicio cuando se pulse el botón 'Guardar' del modal 'ServicioDetalleModal'
      // este valor se asignará al servicio en la columna 'valor_servicio' de la tb:servicios. Por tanto, el servicio pasará a ese valor.
      valorServicioDefecto: 0,
    },

    edicion: {
      // Obsoleto.
      estadosExcluidos: ["ANUL", "ACEPT", "FACTU", "INFO", "N-A"],
      // Listado de estados del servicio (tabla 'servicios') que permiten la edición de los servicios. Si el servicio está en alguno de estos estados, se podrá editar.
      estadosEditanServicios: ["CONFR", "CALCU", "CALCFIJO", "SINCA", "INFO"],
      // Sólo los roles del los usuarios autenticados que encajen en esta lista podrán cambiar el resultado de un servicio desde el moda 'DetalleServicioModal'
      rolesPuedeCambiarResultadoEnDetalle: ["ADMIN"],
      // Si true, bloquea el cambio de resultado desde el detalle cuando el servicio tiene validación de importes (otros_parametros.validacion).
      bloquearCambioResultadoSiValidado: true,
      // Si true, bloquea el cambio de resultado desde el detalle cuando el servicio tiene aceptación (otros_parametros.aceptacion).
      bloquearCambioResultadoSiAceptado: true,
      // Listado de estados del servicio (tb:servicios.estado_servicio) que bloquean el cambio de resultado desde el detalle.
      estadosBloqueanCambioResultado: ["FACTU", "ANUL", "N-A"],
    },

    // Botón que reemplaza el botón 'Editar'. Al pulsarlo regresa un servicio al estado establecido en este objeto.
    btnRecuperarServicios: {
      // Lista de estado del servicio (tabla servicios) que hace que se active el reemplazo del botón 'Editar' por el botón de 'Recuperar servicio'
      soloEstadosServicio: ["ANUL", "ACEPT"],
      // Estado al que debe volver el servicio recuperado.
      regresarEstado: "CONFR",
      eliminarValidacion: true, // Si true, elimina la key 'validacion' de tb:servicios.otros_parametros al recuperarlo.
      eliminarAceptacion: true, // Si true, elimina la key 'aceptacion' de tb:servicios.otros_parametros al recuperarlo.
    },

    // Botón para retroceder un servicio cuando tiene la clave 'validacion' de tb:servicios.otros_parametros. Este botón se muestra en el modal 'ServicioDetalleModal.vue'
    // al pulsar eliminar la clave 'validacion' de tb:servicios.otros_parametros y regresa su estado a 'CONFR'
    // Siempre pide doble confirmación con sweetAlert.
    btnRetrocederImportesAceptados: {
      // Sólo los roles de usuarios autenticados de la lista pueden verlo y ejecutarlo.
      soloVisibleParaRolesUsuarios: ["ADMIN"],
      // Estado por defecto al que regresará el servicio.
      regresarEstado: "CONFR",
    },

    // Botón 'Re-tarificar' del modal 'DetallesServicioModal.vue'
    btnRetarificar: {
      // Estará oculto en los estados de servicio que encajen en los estados de esta lista
      OcultarEnEstadosServicio: ["FACTU", "SINCA"],
    },

    // Validación global. Es el rol del usuario autenticado.
    rolesNecesitanValidacionParaVerImporte: ["AUTON", "COOR"],

    // Sólo se podrá ver y ejecutar este botón 'Aceptar servicio' del modal 'ServicioDetalleModal' si el rol del usuario autenticado
    // posee opciones.puede_aceptar_servicio === true (tb:roles_usuario).
    // A continuación las condiciones para que el botón 'Aceptar servicio' sea visible y pueda ejecutarse.
    btnAceptarServicioSoloVisible: {
      // Si el rol del usuario autenticado encaja en la lista 'rolesNecesitanValidacionParaVerImporte' el botón sólo se podrá ver si el servicio que desea Aceptar
      // ha sido validado (tb:servicios.otros_parametros[JSONB] → debe tener la key 'validacion' que es el indicador de que está validado ese servicio)
      // por tanto, si 'importeServicioValidado' === true el botón sólo será visible (pintado) si el importe está validado. Si es false, el botón será pintado igual.
      importeServicioValidado: true,
    },

    // configuración del item 'Recorrido' en la sección 'Recogida y entrega' del modal 'ServicioDetalleModal'
    recorrido: {
      // Sólo pueden ver y ejecutar el botón de cambiar recorrido los usuarios autenticados cuyo rol encajen en esta lista
      puedenActualizarRecorridoRoles: ["ADMIN"],
      // Sólo pueden ver y ejecutar el botón de cambiar recorrido el(los) servicio(s) seleccionados cuyo estado encajen en esta lista
      visibleSoloEnEstadosServicio: ["SINCA", "CALCU", "CONFR"],
    },

    // Sólo muestra el botón 'Detalle remoto' del modal 'ServicioDetalleModal' si el rol del usuario autenticado encaja en la lista de roles indicados aquí.
    btnDetalleRemotoVisibleRoles: ["ADMIN"],

    // Aceptación masiva del mes seleccionado en el filtro 'Mes / año'.
    // Solo los roles indicados ven y ejecutan 'Aceptar mes completo'.
    aceptacionMasiva: {
      roles: ["ADMIN"],
    },

    // Botón 'Aceptar forzado' del modal ServicioDetalleModal.vue: permite a ADMIN
    // aceptar un servicio en nombre de su propietario (doble confirmación).
    // Visible solo si el servicio tiene la clave 'validacion' en otros_parametros.
    btnAceptarServicioForzado: {
      // Si true, exige que el importe esté validado (clave 'validacion').
      visibleCuandoImporteValidado: true,
      // Roles del usuario autenticado que ven el botón.
      soloVisibleEnRoles: ["ADMIN"],
    },

    importes: {
      // Validación global. Es el rol del usuario autenticado.
      rolesPuedenValidarImportes: ["ADMIN"],
      tiposTarifaCambiarImporteKms: ["ADMIN"],
      // Los roles en esta lista son los asociados al usuario del servicio (o registro). No son roles globales, es el rol del usuario del servicio
      // Es decir: el ADMIN puede validar importes, pero solo de servicios pertenecientes a autónomos o coordinadores. No controla
      // si el ADMIN ve el botón en todos los servicios, sino en qué servicios aparece según su propietario.
      mostrarBotonSoloEnRoles: ["AUTON", "COOR"],
      // Oculta el botón 'Validar importe' en el modal 'ServicioDetalleModal' para los estados de servicio indicados en esta lista.
      ocultarBotonValidarImporteEstadoServicio: ["SINCA"],
      // Oculta los íconos/enlaces y el botón de 'ServicioDetalleModal.vue' que se usan para cambiar el 'Valor del servicio (a pagar)', 'Cantidad', 'Kms por ruta' y 'Re-tarificar' (si se muestran)
      // Para volver a verlos el usuario debe retroceder la validación de los importes (botón 'Retroceder validación' si es visible, por supuesto)
      // se revisa desde tb:otros_parametros.validacion (si existe clave 'validacion')
      ocultarIconosEdicionImportesYOtrosSiEsValidado: true,
      // Configuración del botón 'Valores reales' que permite cambiar manualmente los valores reales del servicios. Está ubicado en el modal 'ServicioDetalleModal'
      // permite manipular: 'Valor real', 'Valor Kms' y 'Valor kms'
      btnCambiarValoresReales: {
        // Sólo visible en los usuarios autenticados cuyo rol encaje en esta lista.
        soloVisibleParaRolesUsuarios: ["ADMIN"],
        // Sólo visible cuando el estado del servicio seleccionado encaje en esta lista.
        soloVisibleEnEstadosServicio: ["SINCA"],
        // Al cambiar el valor el estado sel servicio se cambiará al siguiente estado establecido.
        estadoActualizar: "CALCU",
      },
      // Configuración del botón 'Cambiar valores reales' en la vista ServiciosTable.vue.
      // Esta opción permite cambiar 'valor_real' y 'valor_kms' de la tb:servicios.
      btnCambiarValoresRealesEnTabla: {
        // Sólo visible en los usuarios autenticados cuyo rol encaje en esta lista.
        soloVisibleParaRolesUsuarios: ["ADMIN"],
        // Sólo visible cuando el estado del servicio seleccionado encaje en esta lista.
        soloVisibleEnEstadosServicio: ["SINCA", "CALCU", "CONFR"],
        // Al cambiar el valor el estado sel servicio se cambiará al siguiente estado establecido.
        estadoActualizar: "CALCU",
        // Sólo cambiará el estado del servicio a 'estadoActualizar' cuando el estado actual del servicio encaje con los de la lista.
        soloCambiarEstadoEnEstadosServicios: ["SINCA"],
        // Oculta el botón en servicios PLUS.
        ocultarSiEsPlus: true,
        // Oculta el botón en servicios con importe validado.
        ocultarSiImporteValidado: true,
      },
    },

    vistas: {
      // cada servicio tiene asociado un usuario y ese usuario una tarifa (PORC, FIJO, etc)
      // así que el siguiente listado compara la tarfia de cada usuario en cada servicio
      // (es igual para los servicios de los coordinadores, que tienen su propia tarifa)
      // Aplica como configuración global de la vista de la tabla
      tarifas: {
        ACOR: {
          // la columna se sigue mostrando pero el valor se mostrará como '─'. Aplica para todas las tarifas aquí definidas
          OcultasEnColumnas: [],
          // el label en el modal ServicioDetalleModal se sigue mostrando pero el valor se mostrará como '─'. Aplica para todas las tarifas aquí definidas
          // Si alguno de las ocultos en Detalle (definidos abajo) llevan ícono de edición, éste se ocultará (no se pintará).
          OcultasEnDetalles: [
            "Cantidad",
            "Kms",
            "Valor kms",
            "Aviso clasificación",
            "Valor real",
          ],
        },
        PORC: {
          // la columna se sigue mostrando pero el valor se mostrará como '─'. Aplica para todas las tarifas aquí definidas
          OcultasEnColumnas: ["VALOR FIJO", "KMS/VALOR"],
          OcultasEnDetalles: [
            "Cantidad",
            "Valor fijo",
            "Kms", //<-- es la columna 'kms' de la tb:servicios, pues no afecta el valor del servicio
            "Valor kms",
            "Aviso clasificación",
            "Valor real",
          ],
        },
        FIJO: {
          OcultasEnColumnas: ["KMS/VALOR"],
          OcultasEnDetalles: [
            "Kms",
            "Valor kms",
            "Aviso clasificación",
            "Valor real",
          ],
        },
      },
      // Fuerza al view 'ServicioDetalleModal' a mostrar valores ocultos
      revelarTarifas: {
        // Rol del usuario autenticado (sólo si está en el siguiente listado)
        roles: ["ADMIN"],
        enDetallesMostrar: [
          "Valor kms",
          "Aviso clasificación",
          "Valor real",
          "Valor fijo",
          "Kms",
        ],
      },

      // Configuración de la vista 'Serviciostable.vue'
      tablaServicios: {
        // Columnas adicionales a las existenten de la vista.
        // Los encabezados de estas columnas se pintan de un color pastel distinto al de las demás (background-color)
        columnasEspeciales: {
          // Muestra la columna 'VR. REAL' (entre las columnas 'CANTIDAD'y 'VALOR FIJO') de los usuarios autenticados cuyos roles encajen en esta lista.
          // La columna 'VR. REAL' es la suma de valor_real y valor_kms de la tb:servicios.
          mostrarColumnaValorRealRolesUsuarios: ["ADMIN"],
        },
        // Configuración para columna 'Kms / valor'
        KmsValor: {
          // Oculta la columna cuando la tarifa del usuario autenticado encaje en la lista. Aplica igual para las demás columnas configurables.
          ocultarEnTarifasUsuarios: ["FIJO", "COOR", "PORC"],
        },
        // Configuración para columna 'Valor fijo'
        ValorFijo: {
          ocultarEnTarifasUsuarios: ["COOR", "PORC"],
        },
        // Configuración para columna 'Cantidad'
        Cantidad: {
          ocultarEnTarifasUsuarios: [],
        },
      },
    },

    // Configuración de la facturación (Gestionar > Facturar y detalle del servicio).
    // El número de factura/pago se guarda en otros_parametros.facturacion.numero;
    // en_factura (BOOLEAN) actúa como marca de pagado.
    facturacion: {
      // Roles del usuario autenticado que pueden facturar y cambiar el número.
      rolesPuedenFacturar: ["ADMIN"],
      // Roles del propietario del servicio que NO se pueden facturar
      // ("todos excepto ADMIN").
      rolesExcluirPropietario: ["ADMIN"],
      // Prefijo del generador mágico del número de factura/pago.
      prefijoNumero: "FAC",
      // Longitud máxima del número de factura/pago.
      maxCaracteresNumero: 50,
      // Métodos de pago disponibles en los modales de facturación.
      // Se guardan en otros_parametros.facturacion.metodo.
      metodosPago: [
        "Efectivo",
        "Tarjeta",
        "Bizum",
        "Transferencia",
        "Bonificación salario",
      ],
    },

    // Configuración del modal 'Resúmenes' (toolbar > Gestionar > Resúmenes).
    // Consulta GET /servicios/resumen por rango de fecha_finalizado.
    resumenes: {
      // Roles que pueden elegir usuario en el formulario.
      // ADMIN: todos los usuarios (y "Todos"). COOR: su usuario y los de
      // usuarios.opciones.employees. El resto no ve el campo.
      rolesConSelectorUsuario: ["ADMIN", "COOR"],
      // Filas de la tabla "Por tipo" (tb:servicios.tipo_servicio).
      // El orden de esta lista es el orden de la tabla. `etiqueta` es solo el
      // respaldo: el detalle se muestra como "CÓDIGO - Nombre" usando el
      // catálogo de resultados (GET /catalogos/resultados).
      tipos: [
        { codigo: "HREX", etiqueta: "Horas extras" },
        { codigo: "AJU", etiqueta: "AJU" },
        { codigo: "FCC", etiqueta: "FCC" },
        { codigo: "REM", etiqueta: "REM" },
        { codigo: "RIS", etiqueta: "RIS" },
        { codigo: "EXT", etiqueta: "EXT" },
        { codigo: "APE", etiqueta: "APE" },
        { codigo: "CUS", etiqueta: "CUS" },
        { codigo: "PEJ", etiqueta: "PEJ" },
        { codigo: "SAD", etiqueta: "SAD" },
        { codigo: "TE30", etiqueta: "TE30" },
        { codigo: "TR30", etiqueta: "TR30" },
        { codigo: "TEST", etiqueta: "TEST" },
        { codigo: "TTRT", etiqueta: "TTRT" },
        { codigo: "UND", etiqueta: "UND" },
        { codigo: "OTR", etiqueta: "OTR" },
      ],
      // Añade una fila final "Otros tipos" con los tipos no listados.
      incluirOtrosTipos: true,
      // Incluye los servicios PLUS en la tabla "Por tipo" (los efectivos y los
      // PLUS no anulados). Con false, "Por tipo" solo cuenta efectivos.
      incluirPlusPorTipo: true,
      // Símbolo y decimales de la columna "Valor".
      moneda: "€",
      decimales: 2,
      // Color de las filas pares de las tablas del resumen (las impares quedan
      // transparentes). Permite un color distinto en modo oscuro.
      filaParColor: "#ededed",
      filaParColorOscuro: "#29304D",
    },

    // Configuración del servicio especial 'PLUS' (modal ServicioPlusModal)
    plus: {
      // Roles del usuario autenticado que pueden crear/editar servicios PLUS.
      // Se compara con el rol de la sesión; hoy solo ADMIN.
      rolesPuedenCrear: ["ADMIN"],
      // Código que se guarda en tarifa_aplicada cuando el usuario y el resultado
      // no cruzan con ninguna fila de tarifas_dv. También es la opción de
      // respaldo del select de tarifa del modal.
      tarifaSinCruce: "PLUS",
      // Prefijo del expediente que genera el botón de autogeneración.
      expedientePrefijo: "DVGR",
      // Listado de resultados que se muestran en el select 'Resultado' del modal 'ServicioPlusModal' (modal de servicio adicionales especiales)
      // Si un resultado no cruza con los datos de la tabla 'resultados' se omitirá y no se mostrará en el select. Por tanto, no se podrá seleccionar.
      // estos resultados traen el valor automático de una tarifa desde la tabla 'tarifas_dv' y se cruza con el usuario asignado al servicio PLUS.
      // Si la tarifa del usuario del servicio PLUS no cruza con los datos de la tabla 'tarifas_dv', se asignará 0 al campo 'Vr. Tarifa'.
      resultadosAdmitdos: [
        "TE30",
        "TR30",
        "TTRT",
        "PEJ",
        "SAD",
        "TEST",
        "TTRT",
        "UND",
        "APE",
        "HREX",
        "OTR",
      ],
      // Estado al que se asignará el servicio cuando se pulse el botón 'Guardar' del modal 'ServicioPlusModal'
      // este estado se asignará al servicio en la columna 'estado_servicio' de la tb:servicios. Por tanto, el servicio pasará a ese estado.
      estadoDefecto: "CONFR",
    },
  },
};
