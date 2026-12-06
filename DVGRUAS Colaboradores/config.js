export const config = {
  plataformas: [
    { nombre: "EFI web", job: "extractor:efi", codigo: "EFIWEB" },
    { nombre: "Invesfleet", job: "extractor:invesfleet", codigo: "INVESFLEET" },
    {
      nombre: "Invesfleet RACC",
      job: "extractor:racc-flota",
      codigo: "RACC-FLOTA",
    },
    { nombre: "RACE AT", job: "extractor:race-ias25", codigo: "RACE-IAS" },
    {
      nombre: "RACE B-17 B-18",
      job: "extractor:race-ias",
      codigo: "RACE-IAS-25",
    },
  ],
  inactiveUsers: {
    // Color de texto de los usuarios inactivos en la tabla de usuarios (tb:usuarios)
    textColor: "#E95D40",
  },
  servicios: {
    nuevos: {
      // Listado de resultados que no se mostrarán en el select 'Resultado' del modal 'ServicioDetalleModal' (modal de servicio)
      excluirResultados: [
        "AJU",
        "CUS",
        "OTR",
        "PEJ",
        "SAD",
        "TE30",
        "TEST",
        "TR30",
        "TTRT",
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
    },

    // Botón que reemplaza el botón 'Editar'. Al pulsarlo regresa un servicio al estado establecido en este objeto.
    btnRecuperarServicios: {
      // Lista de estado del servicio (tabla servicios) que hace que se active el reemplazo del botón 'Editar' por el botón de 'Recuperar servicio'
      soloEstadosServicio: ["ANUL", "ACEPT"],
      // Estado al que debe volver el servicio recuperado.
      regresarEstado: "CONFR",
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

    importes: {
      // Validación global. Es el rol del usuario autenticado.
      rolesPuedenValidarImportes: ["ADMIN"],
      tiposTarifaCambiarImporteKms: ["ADMIN"],
      // Los roles en esta lista son los asociados al usuario del servicio (o registro). No son roles globales, es el rol del usuario del servicio
      mostrarBotonSoloEnRoles: ["AUTON", "COOR"],
    },

    vistas: {
      // cada servicio tiene asociado un usuario y ese usuario una tarifa (PORC, FIJO, etc)
      // así que el siguiente listado compara la tarfia de cada usuario en cada servicio
      // (es igual para los servicios de los coordinadores, que tienen su propia tarifa)
      // Aplica como configuración global de la vista de la tabla
      tarifas: {
        ACOR: {
          // la columna se sigue mostrando pero el valor se mostrará como '─'. Aplica para todas las tarifas aquí definidas
          OcultasEnColumnas: ["CANTIDAD"],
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
          OcultasEnColumnas: ["CANTIDAD", "VALOR FIJO", "KMS/VALOR"],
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
        ],
      },
    },

    // Ejecuta automáticamente la 'Tarificación' de un servicio (API '/api/servicios/tarificar-servicio')
    // Se dispara al cambiar alguna de las tarifas del listado 'cambiosEn' (en el 'Modal Detalle)'
    // Afecta sólo al servicio modificado (no es una tarificación global).
    autoEjecutarTarificacion: {
      // Listado de tarifas asociadas al usuario (propietario) del servicio (incluídos servicios de coordinadores) y no del usuario autenticado.
      // Si la tarifa está en el listado ejecuta 'Tarificación' del servicio (→ actalización del valor del servicio en DB)
      soloEnTarifas: ["FIJO", "TOT"],
      // Lista de tarifas que disparan el auto-tarificador cuando se hace clic en el botón 'Cambiar'
      cambiosEn: ["Cantidad"],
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
