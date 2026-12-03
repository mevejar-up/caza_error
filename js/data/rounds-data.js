(function (CazaApp) {
  "use strict";

  /**
   * Las 5 rondas del caso AguaClara (docs/ROUNDS.md).
   * SOLO se carga en index.html (la consola del expositor). Nunca en proyector.html.
   */
  const ROUNDS_DATA = [
    {
      numero: 1,
      titulo: "Tramo de consumo AguaClara",
      dificultad: "Básica",
      puntosPorFalta: 100,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Clasifica el consumo de agua de un mes en el tramo tarifario que le corresponde.",
        entradas: "El consumo del mes, en m³ enteros.",
        salidaEsperada: "El tramo: \"BÁSICO\", \"COMPLEMENTARIO\" o \"SUNTUARIO\". Si el consumo no es válido, \"NO VÁLIDO\".",
        reglas: [
          "Un consumo es válido si está entre 0 y 200 m³.",
          "Hasta 20 m³ es básico; de 21 a 40 m³, complementario.",
          "Desde 41 m³ es suntuario."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO tramoDeConsumo(consumo)",
        "INICIO",
        "  SI consumo < 0 O consumo > 2000 ENTONCES",
        '    RETORNAR "NO VÁLIDO"',
        "  FIN_SI",
        "  SI consumo < 20 ENTONCES",
        '    RETORNAR "BÁSICO"',
        "  FIN_SI",
        "  SI consumo <= 41 ENTONCES",
        '    RETORNAR "COMPLEMENTARIO"',
        "  FIN_SI",
        '  RETORNAR "SUNTUARIO"',
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [3],
          tipoFaltaIEEE: "ROBUSTEZ",
          descripcionFalta: "El límite superior quedó en 2000 en vez de 200, así que un consumo fuera de rango se clasifica como suntuario.",
          criterioEntradaValida: "Cualquier consumo entre 201 y 2000 m³.",
          ejemploGuia: {
            entrada: "Consumo de 201 m³",
            salidaEsperada: '"NO VÁLIDO"',
            salidaFallida: '"SUNTUARIO"'
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [6],
          tipoFaltaIEEE: "VALOR_LIMITE",
          descripcionFalta: "Usa < 20 en lugar de <= 20, así que 20 m³ se clasifica como complementario y no como básico.",
          criterioEntradaValida: "Un consumo de exactamente 20 m³.",
          ejemploGuia: {
            entrada: "Consumo de 20 m³",
            salidaEsperada: '"BÁSICO"',
            salidaFallida: '"COMPLEMENTARIO"'
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [9],
          tipoFaltaIEEE: "VALOR_LIMITE",
          descripcionFalta: "Compara con 41 en lugar de 40, así que 41 m³ queda como complementario cuando ya es suntuario.",
          criterioEntradaValida: "Un consumo de exactamente 41 m³.",
          ejemploGuia: {
            entrada: "Consumo de 41 m³",
            salidaEsperada: '"SUNTUARIO"',
            salidaFallida: '"COMPLEMENTARIO"'
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 2,
      titulo: "Consumo estimado por medidor dañado",
      dificultad: "Intermedia",
      puntosPorFalta: 150,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Cuando el medidor se daña, AguaClara estima el consumo con el historial de los últimos 6 meses.",
        entradas: "El historial de 6 meses. Un mes sin lectura vale -1.",
        salidaEsperada: "El consumo estimado en m³, o -1 si no se puede estimar.",
        reglas: [
          "Los meses sin lectura no cuentan.",
          "El estimado es el promedio de los meses con lectura, redondeado hacia abajo.",
          "Con menos de 3 meses con lectura no se estima: se pide visita técnica (-1)."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO consumoEstimado(historial)",
        "INICIO",
        "  suma <- 0",
        "  meses <- 0",
        "  PARA i <- 1 HASTA 5 HACER",
        "    SI historial[i] >= 0 ENTONCES",
        "      suma <- suma + historial[i]",
        "      meses <- meses + 1",
        "    FIN_SI",
        "  FIN_PARA",
        "  SI meses <= 3 ENTONCES",
        "    RETORNAR -1",
        "  FIN_SI",
        "  RETORNAR PISO(suma / 6)",
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [5],
          tipoFaltaIEEE: "COBERTURA",
          descripcionFalta: "El ciclo va hasta 5 en lugar de 6 y nunca lee el sexto mes.",
          criterioEntradaValida: "Un historial con lectura en el sexto mes que cambie el resultado.",
          ejemploGuia: {
            entrada: "Historial [-1, -1, -1, 10, 20, 30]",
            salidaEsperada: "20",
            salidaFallida: "-1"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [11],
          tipoFaltaIEEE: "VALOR_LIMITE",
          descripcionFalta: "Usa <= 3 en lugar de < 3, así que con exactamente 3 meses de lectura no estima, aunque debería.",
          criterioEntradaValida: "Exactamente 3 meses con lectura entre los primeros 5.",
          ejemploGuia: {
            entrada: "Historial [10, 20, 30, -1, -1, -1]",
            salidaEsperada: "20",
            salidaFallida: "-1"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [14],
          tipoFaltaIEEE: "PARTICION",
          descripcionFalta: "Divide entre 6 en lugar de entre los meses con lectura, así que los meses vacíos bajan el promedio.",
          criterioEntradaValida: "4 o 5 meses con lectura y al menos un mes sin lectura.",
          ejemploGuia: {
            entrada: "Historial [12, 12, 12, 12, -1, -1]",
            salidaEsperada: "12",
            salidaFallida: "8"
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 3,
      titulo: "Valor de la factura AguaClara",
      dificultad: "Avanzada",
      puntosPorFalta: 200,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Calcula cuánto paga un suscriptor de AguaClara por el agua del mes.",
        entradas: "El consumo del mes en m³, el estrato (1 a 6) y si quedó debiendo el mes anterior (mora).",
        salidaEsperada: "El valor a pagar en pesos, o \"LECTURA NO VÁLIDA\".",
        reglas: [
          "Si el consumo es negativo o supera 200 m³, la lectura no es válida.",
          "Se cobra un cargo fijo de $8.000 más el agua: $2.000 por m³ hasta 20 m³, $2.500 de 21 a 40 y $3.500 desde 41.",
          "Los estratos 1 y 2 tienen 40 % de descuento, solo en los primeros 20 m³.",
          "Si hay mora, se suman $5.000."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO valorFactura(consumo, estrato, mora)",
        "INICIO",
        "  SI consumo > 200 ENTONCES",
        '    RETORNAR "LECTURA NO VÁLIDA"',
        "  FIN_SI",
        "  basico <- MINIMO(consumo, 20)",
        "  compl <- MINIMO(MAXIMO(consumo - 20, 0), 20)",
        "  suntuario <- MAXIMO(consumo - 40, 0)",
        "  valor <- basico*2000 + compl*2500 + suntuario*3500",
        "  SI estrato = 1 O estrato = 2 ENTONCES",
        "    valor <- valor - valor * 0.40",
        "  FIN_SI",
        "  SI mora = VERDADERO ENTONCES",
        "    valor <- valor + 5000",
        "  FIN_SI",
        "  RETORNAR valor",
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [3],
          tipoFaltaIEEE: "ROBUSTEZ",
          descripcionFalta: "Solo revisa si el consumo pasa de 200; un consumo negativo se factura en vez de rechazarse.",
          criterioEntradaValida: "Cualquier consumo negativo.",
          ejemploGuia: {
            entrada: "Consumo de -1 m³, estrato 3, sin mora",
            salidaEsperada: '"LECTURA NO VÁLIDA"',
            salidaFallida: "-2000"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [11],
          tipoFaltaIEEE: "TABLA_DECISION",
          descripcionFalta: "Aplica el 40 % a toda la factura en lugar de solo a los primeros 20 m³.",
          criterioEntradaValida: "Estrato 1 o 2 con más de 20 m³.",
          ejemploGuia: {
            entrada: "Consumo de 25 m³, estrato 2, sin mora",
            salidaEsperada: "44500",
            salidaFallida: "31500"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [16],
          tipoFaltaIEEE: "PARTICION",
          descripcionFalta: "Olvida sumar el cargo fijo de $8.000 al final.",
          criterioEntradaValida: "Cualquier consumo válido.",
          ejemploGuia: {
            entrada: "Consumo de 0 m³, estrato 3, sin mora",
            salidaEsperada: "8000",
            salidaFallida: "0"
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 4,
      titulo: "Registro de un pago en la app",
      dificultad: "Experta",
      puntosPorFalta: 250,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Registra el pago de una factura desde la app de AguaClara.",
        entradas: "El usuario con sesión (idSesion), el que envía la app (idSol), la factura (fac), el valor y el día del pago.",
        salidaEsperada: "\"PAGO REGISTRADO\" y la factura actualizada, o un mensaje de rechazo.",
        reglas: [
          "Cada suscriptor solo puede pagar sus propias facturas; si no, \"ACCESO DENEGADO\".",
          "El valor debe ser mayor que 0 y no superar el saldo; si no, \"VALOR NO VÁLIDO\".",
          "Pagar después del día límite genera un recargo de $5.000; el mismo día límite, no.",
          "Si el saldo queda en $0, la factura pasa a \"PAGADA\"."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO registrarPago(idSesion, idSol, fac, valor, dia)",
        "INICIO",
        "  SI fac.idSuscriptor != idSol ENTONCES",
        '    RETORNAR "ACCESO DENEGADO"',
        "  FIN_SI",
        "  SI valor <= 0 O valor > fac.saldo ENTONCES",
        '    RETORNAR "VALOR NO VÁLIDO"',
        "  FIN_SI",
        "  SI dia >= fac.diaLimite ENTONCES",
        "    fac.recargo <- 5000",
        "  FIN_SI",
        "  fac.saldo <- fac.saldo - valor",
        "  SI fac.saldo < 0 ENTONCES",
        '    fac.estado <- "PAGADA"',
        "  FIN_SI",
        "  GUARDAR(fac)",
        '  RETORNAR "PAGO REGISTRADO"',
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [3],
          tipoFaltaIEEE: "SEGURIDAD",
          descripcionFalta: "Compara con idSol, que lo envía la app, en lugar de idSesion: cualquiera puede pagar facturas ajenas.",
          criterioEntradaValida: "Una sesión que intenta pagar la factura de otro suscriptor.",
          ejemploGuia: {
            entrada: "La sesión 1001 paga 32000 de la factura de 2002 (saldo 32000)",
            salidaEsperada: '"ACCESO DENEGADO"',
            salidaFallida: '"PAGO REGISTRADO"'
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [9],
          tipoFaltaIEEE: "VALOR_LIMITE",
          descripcionFalta: "Usa >= en lugar de >, así que cobra recargo el mismo día límite.",
          criterioEntradaValida: "Un pago válido hecho justo el día límite.",
          ejemploGuia: {
            entrada: "Factura propia con saldo 44500; paga 30000 el día límite",
            salidaEsperada: "Sin recargo",
            salidaFallida: "Recargo de 5000"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [13],
          tipoFaltaIEEE: "COBERTURA",
          descripcionFalta: "Pregunta si el saldo es menor que 0 en lugar de igual a 0; eso nunca pasa y la factura no queda pagada.",
          criterioEntradaValida: "Un pago válido por el saldo completo.",
          ejemploGuia: {
            entrada: "Factura propia con saldo 44500; paga 44500 antes del límite",
            salidaEsperada: '"PAGADA"',
            salidaFallida: '"PENDIENTE"'
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 5,
      titulo: "Criterio de cierre por mutación",
      dificultad: "Muerte Súbita",
      puntosPorFalta: 100,
      tiempoLimiteSeg: 180,
      especificacion: {
        contexto: "AguaClara da por terminadas las pruebas cuando la puntuación de mutación llega al 80 %.",
        entradas: "Los mutantes que eliminaron las pruebas y el total de mutantes generados.",
        salidaEsperada: "VERDADERO si se cumple el criterio; FALSO si no.",
        reglas: [
          "Sin mutantes generados, el resultado es FALSO.",
          "La puntuación es eliminados ÷ total × 100.",
          "Se cumple con una puntuación de 80 % o más."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO cumpleCierre(eliminados, total)",
        "INICIO",
        "  SI total <= 0 ENTONCES",
        "    RETORNAR FALSO",
        "  FIN_SI",
        "  puntuacion <- eliminados / total * 100",
        "  SI puntuacion > 80 ENTONCES",
        "    RETORNAR VERDADERO",
        "  FIN_SI",
        "  RETORNAR FALSO",
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [7],
          tipoFaltaIEEE: "VALOR_LIMITE",
          descripcionFalta: "Usa > 80 en lugar de >= 80, así que exactamente el 80 % no cumple el criterio.",
          criterioEntradaValida: "Una puntuación de exactamente 80 %, por ejemplo 40 de 50.",
          ejemploGuia: {
            entrada: "40 eliminados de 50",
            salidaEsperada: "VERDADERO",
            salidaFallida: "FALSO"
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    }
  ];

  function getRoundByNumber(num) {
    for (let i = 0; i < ROUNDS_DATA.length; i += 1) {
      if (ROUNDS_DATA[i].numero === num) return ROUNDS_DATA[i];
    }
    return ROUNDS_DATA[0];
  }

  CazaApp.ROUNDS_DATA = ROUNDS_DATA;
  CazaApp.getRoundByNumber = getRoundByNumber;
})(window.CazaApp = window.CazaApp || {});
