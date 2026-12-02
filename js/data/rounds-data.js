(function (CazaApp) {
  "use strict";

  /**
   * Transcripción literal de las 5 rondas congeladas en docs/ROUNDS.md.
   * SOLO se carga en index.html (la consola del expositor). Nunca en proyector.html.
   */
  const ROUNDS_DATA = [
    {
      numero: 1,
      titulo: "Descuento en tienda de libros",
      dificultad: "Básica",
      puntosPorFalta: 100,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Calcula el total a pagar por la compra de libros aplicando descuento por volumen y bono estudiantil.",
        entradas: "cant (entero >= 0), precio (número >= 0), esEstudiante (booleano VERDADERO/FALSO).",
        salidaEsperada: "total numérico a pagar (>= 0).",
        reglas: [
          "1. Si cant es 3 o más libros, se aplica un descuento del 20% sobre el subtotal (cant * precio).",
          "2. Si esEstudiante es VERDADERO, se restan 10 unidades adicionales al total con descuento.",
          "3. El total final nunca puede ser negativo; si resulta menor que 0, debe retornarse 0."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO calcularCompra(cant, precio, esEstudiante)",
        "INICIO",
        "  subtotal <- cant * precio",
        "  descuento <- 0",
        "  SI cant > 3 ENTONCES",
        "    descuento <- subtotal * 0.20",
        "  FIN_SI",
        "  total <- subtotal + descuento",
        "  SI esEstudiante = VERDADERO ENTONCES",
        "    total <- total - 10",
        "  FIN_SI",
        "  SI total < 0 ENTONCES",
        "    total <- -1",
        "  FIN_SI",
        "  RETORNAR total",
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [5],
          tipoFaltaIEEE: "LOGICA",
          descripcionFalta: "Usa cant > 3 en vez de cant >= 3, excluyendo el descuento al comprar exactamente 3 libros.",
          criterioEntradaValida: "Cualquier entrada con cant = 3, precio > 0.",
          ejemploGuia: {
            entrada: "cant=3, precio=20, esEstudiante=FALSO",
            salidaEsperada: "48",
            salidaFallida: "60"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [8],
          tipoFaltaIEEE: "CALCULO",
          descripcionFalta: "Suma el descuento (subtotal + descuento) en lugar de restarlo al calcular total.",
          criterioEntradaValida: "Cualquier entrada que active descuento (cant >= 4, precio > 0, o cant >= 3 si F1 corregida).",
          ejemploGuia: {
            entrada: "cant=4, precio=10, esEstudiante=FALSO",
            salidaEsperada: "32",
            salidaFallida: "48"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [13],
          tipoFaltaIEEE: "DATOS",
          descripcionFalta: "Asigna -1 en vez de 0 cuando el total resulta negativo tras aplicar el bono estudiantil.",
          criterioEntradaValida: "Cualquier entrada con esEstudiante = VERDADERO donde subtotal < 10 (ej. cant=1, precio=5).",
          ejemploGuia: {
            entrada: "cant=1, precio=5, esEstudiante=VERDADERO",
            salidaEsperada: "0",
            salidaFallida: "-1"
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 2,
      titulo: "Evaluación final de asignatura",
      dificultad: "Intermedia",
      puntosPorFalta: 150,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Determina si un estudiante aprueba una asignatura según su nota ponderada y porcentaje de asistencia.",
        entradas: "evaluarCurso(examen, taller, asistencia) — tres enteros 0..100 en ese orden estricto.",
        salidaEsperada: 'texto "APROBADO" o "REPROBADO".',
        reglas: [
          "1. La firma debe recibir los parámetros en el orden (examen, taller, asistencia).",
          '2. Si asistencia es estrictamente menor que 75, retorna "REPROBADO" de inmediato.',
          "3. La nota final es examen * 0.7 + taller * 0.3; aprueba si y solo si la nota final es >= 60."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO evaluarCurso(taller, examen, asistencia)",
        "INICIO",
        "  SI asistencia <= 75 ENTONCES",
        '    RETORNAR "REPROBADO"',
        "  FIN_SI",
        "  nota <- examen * 0.7 + taller * 0.3",
        '  estado <- "APROBADO"',
        "  minimo <- 60",
        "  cumpleNota <- (nota >= minimo)",
        "  SI cumpleNota ENTONCES",
        '    estado <- "APROBADO"',
        "  FIN_SI",
        "  RETORNAR estado",
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [1],
          tipoFaltaIEEE: "INTERFAZ",
          descripcionFalta: "La firma invierte taller y examen ((taller, examen, asistencia)), cruzando los pesos 0.7 y 0.3.",
          criterioEntradaValida: "asistencia > 75 con examen != taller tal que cruzar pesos cambie el umbral 60.",
          ejemploGuia: {
            entrada: "examen=20, taller=80, asistencia=80",
            salidaEsperada: '"REPROBADO"',
            salidaFallida: '"APROBADO"'
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [3],
          tipoFaltaIEEE: "LOGICA",
          descripcionFalta: "Usa asistencia <= 75 en vez de asistencia < 75, reprobando erróneamente el límite exacto 75.",
          criterioEntradaValida: "Cualquier entrada con asistencia = 75 y nota aprobatoria (>= 60).",
          ejemploGuia: {
            entrada: "examen=80, taller=80, asistencia=75",
            salidaEsperada: '"APROBADO"',
            salidaFallida: '"REPROBADO"'
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [7],
          tipoFaltaIEEE: "DATOS",
          descripcionFalta: 'Inicializa estado <- "APROBADO" en lugar de "REPROBADO", aprobando notas inferiores a 60.',
          criterioEntradaValida: "Cualquier entrada con asistencia > 75 y nota final < 60 (aunque se crucen examen y taller).",
          ejemploGuia: {
            entrada: "examen=40, taller=40, asistencia=80",
            salidaEsperada: '"REPROBADO"',
            salidaFallida: '"APROBADO"'
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 3,
      titulo: "Promedio de temperaturas válidas",
      dificultad: "Avanzada",
      puntosPorFalta: 200,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Calcula el promedio aritmético de las lecturas térmicas dentro del rango operativo válido.",
        entradas: "lecturas (lista de 0 a 4 números enteros).",
        salidaEsperada: "número decimal o entero con el promedio válido (0 si no hay válidas).",
        reglas: [
          "1. Una lectura es válida si y solo si está en el rango inclusivo 0 <= temp <= 100.",
          "2. Las lecturas fuera de rango se ignoran por completo (no suman ni cuentan en el divisor).",
          "3. Si la lista está vacía o ninguna lectura es válida, retorna 0.",
          "4. En caso contrario, retorna suma_validas / cantidad_validas."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO promedioValido(lecturas)",
        "INICIO",
        "  suma <- 1",
        "  validas <- 0",
        "  n <- LONGITUD(lecturas)",
        "  PARA i <- 0 HASTA n - 1 HACER",
        "    temp <- lecturas[i]",
        "    SI temp > 0 Y temp < 100 ENTONCES",
        "      suma <- suma + temp",
        "      validas <- validas + 1",
        "    FIN_SI",
        "  FIN_PARA",
        "  SI validas = 0 ENTONCES",
        "    RETORNAR 0",
        "  FIN_SI",
        "  RETORNAR suma / n",
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [3],
          tipoFaltaIEEE: "DATOS",
          descripcionFalta: "Inicializa el acumulador suma <- 1 en lugar de 0, sesgando todo promedio con al menos una lectura válida.",
          criterioEntradaValida: "Cualquier lista con al menos 1 lectura válida en (0, 100) (ej. [20, 40]).",
          ejemploGuia: {
            entrada: "lecturas=[20, 40]",
            salidaEsperada: "30",
            salidaFallida: "30.5"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [8],
          tipoFaltaIEEE: "LOGICA",
          descripcionFalta: "Usa rango estricto temp > 0 Y temp < 100 en vez de inclusivo >= 0 y <= 100, excluyendo los extremos.",
          criterioEntradaValida: "Lista que contenga 0 o 100 (ej. [0, 100] o [0, 20]).",
          ejemploGuia: {
            entrada: "lecturas=[0, 100]",
            salidaEsperada: "50",
            salidaFallida: "0"
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [16],
          tipoFaltaIEEE: "CALCULO",
          descripcionFalta: "Divide suma / n (total de elementos) en lugar de suma / validas, incluyendo lecturas descartadas en el divisor.",
          criterioEntradaValida: "Lista mixta con al menos 1 lectura válida en (0, 100) y 1 inválida (ej. [-10, 40]).",
          ejemploGuia: {
            entrada: "lecturas=[-10, 40]",
            salidaEsperada: "40",
            salidaFallida: "20.5"
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 4,
      titulo: "Control de inventario y alerta de reposición",
      dificultad: "Experta",
      puntosPorFalta: 250,
      tiempoLimiteSeg: 240,
      especificacion: {
        contexto: "Procesa una secuencia de movimientos de bodega y decide si debe emitirse alerta de reposición.",
        entradas: "stockIni (>= 0), capacidad (> 0), movs (lista de 0–4 enteros: + entrada, - salida).",
        salidaEsperada: 'texto "REPONER" o "OK".',
        reglas: [
          "1. Se parte de stock = stockIni y se procesa cada movimiento m en orden secuencial.",
          "2. Si stock + m >= 0, se aplica (stock <- stock + m); si dejaría el inventario negativo, el movimiento se ignora y stock no cambia.",
          "3. Tras procesar los movimientos, se calcula el porcentaje porc = (stock * 100) / capacidad.",
          '4. Si porc < 20, retorna "REPONER"; en caso contrario retorna "OK".'
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO evaluarStock(stockIni, capacidad, movs)",
        "INICIO",
        "  stock <- stockIni",
        "  n <- LONGITUD(movs)",
        "  PARA i <- 0 HASTA n - 1 HACER",
        "    m <- movs[i]",
        "    SI stockIni + m >= 0 ENTONCES",
        "      stock <- stock + m",
        "    SINO",
        "      stock <- 0",
        "    FIN_SI",
        "  FIN_PARA",
        "  porc <- (stock * capacidad) / 100",
        "  SI porc < 20 ENTONCES",
        '    RETORNAR "REPONER"',
        "  FIN_SI",
        '  RETORNAR "OK"',
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [7],
          tipoFaltaIEEE: "DATOS",
          descripcionFalta: "Valida stockIni + m >= 0 en lugar de usar el stock acumulado actualizado en iteraciones previas.",
          criterioEntradaValida: "Lista con al menos 2 retiros donde cada m cumpla stockIni + m >= 0, pero stock + m < 0.",
          ejemploGuia: {
            entrada: "stockIni=50, capacidad=100, movs=[-25, -40]",
            salidaEsperada: '"OK"',
            salidaFallida: '"REPONER"'
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F2",
          lineasAfectadas: [9, 10],
          tipoFaltaIEEE: "LOGICA",
          descripcionFalta: "La rama SINO pone stock <- 0 cuando el movimiento es inválido, en vez de ignorarlo sin alterar stock.",
          criterioEntradaValida: "Un movimiento negativo mayor al stock actual (ej. movs=[-60] con stockIni=50) que deba ignorarse y mantener OK.",
          ejemploGuia: {
            entrada: "stockIni=50, capacidad=100, movs=[-60]",
            salidaEsperada: '"OK"',
            salidaFallida: '"REPONER"'
          },
          estado: "oculta",
          equipoGanadorId: null
        },
        {
          id: "F3",
          lineasAfectadas: [13],
          tipoFaltaIEEE: "CALCULO",
          descripcionFalta: "Calcula (stock * capacidad) / 100 en vez de (stock * 100) / capacidad, distorsionando el porcentaje.",
          criterioEntradaValida: "Cualquier entrada válida donde (stock * 100) / capacidad >= 20, pero (stock * capacidad) / 100 < 20.",
          ejemploGuia: {
            entrada: "stockIni=15, capacidad=50, movs=[]",
            salidaEsperada: '"OK"',
            salidaFallida: '"REPONER"'
          },
          estado: "oculta",
          equipoGanadorId: null
        }
      ]
    },
    {
      numero: 5,
      titulo: "Validador de PIN numérico",
      dificultad: "Muerte Súbita",
      puntosPorFalta: 100,
      tiempoLimiteSeg: 180,
      especificacion: {
        contexto: "Valida si un PIN bancario cumple la longitud exigida y evita el código trivial de puros ceros.",
        entradas: "pin (lista de dígitos enteros 0..9, p. ej. [1, 2, 3, 0]).",
        salidaEsperada: "booleano VERDADERO o FALSO.",
        reglas: [
          "1. El pin debe tener exactamente 4 dígitos.",
          "2. Debe contener al menos un dígito distinto de 0 (rechaza [0, 0, 0, 0]).",
          "3. Solo si cumple ambas condiciones retorna VERDADERO; de lo contrario retorna FALSO."
        ]
      },
      lineasPseudocodigo: [
        "ALGORITMO validarPin(pin)",
        "INICIO",
        "  SI LONGITUD(pin) != 4 ENTONCES",
        "    RETORNAR FALSO",
        "  FIN_SI",
        "  valido <- FALSO",
        "  PARA i <- 0 HASTA 3 HACER",
        "    valido <- (pin[i] != 0)",
        "  FIN_PARA",
        "  RETORNAR valido",
        "FIN"
      ],
      faltas: [
        {
          id: "F1",
          lineasAfectadas: [8],
          tipoFaltaIEEE: "LOGICA",
          descripcionFalta: "Sobrescribe valido en cada dígito en vez de acumular (valido O ...), dejando solo el resultado del último dígito.",
          criterioEntradaValida: "Cualquier PIN de 4 dígitos que termine en 0 y tenga al menos un dígito distinto de 0.",
          ejemploGuia: {
            entrada: "pin=[1, 2, 3, 0]",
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
