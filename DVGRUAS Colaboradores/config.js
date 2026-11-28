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
    textColor: "#E95D40",
  },
  servicios: {
    nuevos: {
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
      excluirEstados: ["ACEPT", "FACTU", "INFO", "N-A", "ANUL"],
      estadoDefecto: "SINCA",
      cantidadDefecto: 1,
      tarifaDNFDefecto: null,
      valorServicioDefecto: 0,
    },

    edicion: {
      estadosExcluidos: ["ANUL", "ACEPT", "FACTU", "INFO", "N-A"],
      estadosEditanServicios: ["CONFR", "CALCU", "CALCFIJO", "SINCA", "INFO"],
    },

    // Botón que reemplaza el botón 'Editar'. Al pulsarlo regresa un servicio al estado establecido en este objeto.
    btnRecuperarServicios: {
      // Lista de estado del servicio (tabla servicios) que hace que se active el reemplazo del botón 'Editar' por el botón de 'Recuperar servicio'
      soloEstadosServicio: ["ANUL", "ACEPT", "FACTU"],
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
      // Fuerza al view a mostrar valores ocultos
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
  },
};
