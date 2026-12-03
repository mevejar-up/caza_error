# Banco de Rondas — "Caza de la falta" (caso AguaClara)

> Agente 02. Las **4 rondas progresivas + 1 ronda oculta de Muerte Súbita** (`13` faltas) adaptadas al caso de estudio AguaClara (taller *La factura que nadie entendía*), con los mismos límites de `1920×1080`: `12–18` líneas (`10–14` en R5) y `≤ 58` caracteres por línea. Cada falta se asocia a la técnica de prueba que la detecta.

---

## Ronda 1 — Básica (`100 pts`, `240 s`, 13 líneas)

- **Título:** Tramo de consumo AguaClara
- **Dificultad:** `Básica` | **Puntos por falta:** `100` | **Tiempo límite:** `240 s`

### Especificación
- **Contexto:** Clasifica el consumo de agua de un mes en el tramo tarifario que le corresponde.
- **Recibe:** El consumo del mes, en m³ enteros.
- **Devuelve:** El tramo: "BÁSICO", "COMPLEMENTARIO" o "SUNTUARIO". Si el consumo no es válido, "NO VÁLIDO".
- **Reglas:**
  - Un consumo es válido si está entre 0 y 200 m³.
  - Hasta 20 m³ es básico; de 21 a 40 m³, complementario.
  - Desde 41 m³ es suntuario.

### Pseudocódigo numerado (`13` líneas · máx. `42` caracteres)
```text
01 ALGORITMO tramoDeConsumo(consumo)
02 INICIO
03   SI consumo < 0 O consumo > 2000 ENTONCES
04     RETORNAR "NO VÁLIDO"
05   FIN_SI
06   SI consumo < 20 ENTONCES
07     RETORNAR "BÁSICO"
08   FIN_SI
09   SI consumo <= 41 ENTONCES
10     RETORNAR "COMPLEMENTARIO"
11   FIN_SI
12   RETORNAR "SUNTUARIO"
13 FIN
```

### Tabla de faltas
| ID | Líneas | Técnica (`tipoFaltaIEEE`) | `descripcionFalta` | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[3]` | `ROBUSTEZ` | El límite superior quedó en 2000 en vez de 200, así que un consumo fuera de rango se clasifica como suntuario. | Cualquier consumo entre 201 y 2000 m³. | Consumo de 201 m³ → Esperado: `"NO VÁLIDO"` · Obtenido: `"SUNTUARIO"` |
| `F2` | `[6]` | `VALOR_LIMITE` | Usa < 20 en lugar de <= 20, así que 20 m³ se clasifica como complementario y no como básico. | Un consumo de exactamente 20 m³. | Consumo de 20 m³ → Esperado: `"BÁSICO"` · Obtenido: `"COMPLEMENTARIO"` |
| `F3` | `[9]` | `VALOR_LIMITE` | Compara con 41 en lugar de 40, así que 41 m³ queda como complementario cuando ya es suntuario. | Un consumo de exactamente 41 m³. | Consumo de 41 m³ → Esperado: `"SUNTUARIO"` · Obtenido: `"COMPLEMENTARIO"` |

**Versión corregida:** `L03 consumo > 200`, `L06 consumo <= 20`, `L09 consumo <= 40`. Cumple todas las reglas.

---

## Ronda 2 — Intermedia (`150 pts`, `240 s`, 15 líneas)

- **Título:** Consumo estimado por medidor dañado
- **Dificultad:** `Intermedia` | **Puntos por falta:** `150` | **Tiempo límite:** `240 s`

### Especificación
- **Contexto:** Cuando el medidor se daña, AguaClara estima el consumo con el historial de los últimos 6 meses.
- **Recibe:** El historial de 6 meses. Un mes sin lectura vale -1.
- **Devuelve:** El consumo estimado en m³, o -1 si no se puede estimar.
- **Reglas:**
  - Los meses sin lectura no cuentan.
  - El estimado es el promedio de los meses con lectura, redondeado hacia abajo.
  - Con menos de 3 meses con lectura no se estima: se pide visita técnica (-1).

### Pseudocódigo numerado (`15` líneas · máx. `36` caracteres)
```text
01 ALGORITMO consumoEstimado(historial)
02 INICIO
03   suma <- 0
04   meses <- 0
05   PARA i <- 1 HASTA 5 HACER
06     SI historial[i] >= 0 ENTONCES
07       suma <- suma + historial[i]
08       meses <- meses + 1
09     FIN_SI
10   FIN_PARA
11   SI meses <= 3 ENTONCES
12     RETORNAR -1
13   FIN_SI
14   RETORNAR PISO(suma / 6)
15 FIN
```

### Tabla de faltas
| ID | Líneas | Técnica (`tipoFaltaIEEE`) | `descripcionFalta` | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[5]` | `COBERTURA` | El ciclo va hasta 5 en lugar de 6 y nunca lee el sexto mes. | Un historial con lectura en el sexto mes que cambie el resultado. | Historial [-1, -1, -1, 10, 20, 30] → Esperado: `20` · Obtenido: `-1` |
| `F2` | `[11]` | `VALOR_LIMITE` | Usa <= 3 en lugar de < 3, así que con exactamente 3 meses de lectura no estima, aunque debería. | Exactamente 3 meses con lectura entre los primeros 5. | Historial [10, 20, 30, -1, -1, -1] → Esperado: `20` · Obtenido: `-1` |
| `F3` | `[14]` | `PARTICION` | Divide entre 6 en lugar de entre los meses con lectura, así que los meses vacíos bajan el promedio. | 4 o 5 meses con lectura y al menos un mes sin lectura. | Historial [12, 12, 12, 12, -1, -1] → Esperado: `12` · Obtenido: `8` |

**Versión corregida:** `L05 HASTA 6`, `L11 meses < 3`, `L14 PISO(suma / meses)`. Cumple todas las reglas.

---

## Ronda 3 — Avanzada (`200 pts`, `240 s`, 17 líneas)

- **Título:** Valor de la factura AguaClara
- **Dificultad:** `Avanzada` | **Puntos por falta:** `200` | **Tiempo límite:** `240 s`

### Especificación
- **Contexto:** Calcula cuánto paga un suscriptor de AguaClara por el agua del mes.
- **Recibe:** El consumo del mes en m³, el estrato (1 a 6) y si quedó debiendo el mes anterior (mora).
- **Devuelve:** El valor a pagar en pesos, o "LECTURA NO VÁLIDA".
- **Reglas:**
  - Si el consumo es negativo o supera 200 m³, la lectura no es válida.
  - Se cobra un cargo fijo de $8.000 más el agua: $2.000 por m³ hasta 20 m³, $2.500 de 21 a 40 y $3.500 desde 41.
  - Los estratos 1 y 2 tienen 40 % de descuento, solo en los primeros 20 m³.
  - Si hay mora, se suman $5.000.

### Pseudocódigo numerado (`17` líneas · máx. `52` caracteres)
```text
01 ALGORITMO valorFactura(consumo, estrato, mora)
02 INICIO
03   SI consumo > 200 ENTONCES
04     RETORNAR "LECTURA NO VÁLIDA"
05   FIN_SI
06   basico <- MINIMO(consumo, 20)
07   compl <- MINIMO(MAXIMO(consumo - 20, 0), 20)
08   suntuario <- MAXIMO(consumo - 40, 0)
09   valor <- basico*2000 + compl*2500 + suntuario*3500
10   SI estrato = 1 O estrato = 2 ENTONCES
11     valor <- valor - valor * 0.40
12   FIN_SI
13   SI mora = VERDADERO ENTONCES
14     valor <- valor + 5000
15   FIN_SI
16   RETORNAR valor
17 FIN
```

### Tabla de faltas
| ID | Líneas | Técnica (`tipoFaltaIEEE`) | `descripcionFalta` | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[3]` | `ROBUSTEZ` | Solo revisa si el consumo pasa de 200; un consumo negativo se factura en vez de rechazarse. | Cualquier consumo negativo. | Consumo de -1 m³, estrato 3, sin mora → Esperado: `"LECTURA NO VÁLIDA"` · Obtenido: `-2000` |
| `F2` | `[11]` | `TABLA_DECISION` | Aplica el 40 % a toda la factura en lugar de solo a los primeros 20 m³. | Estrato 1 o 2 con más de 20 m³. | Consumo de 25 m³, estrato 2, sin mora → Esperado: `44500` · Obtenido: `31500` |
| `F3` | `[16]` | `PARTICION` | Olvida sumar el cargo fijo de $8.000 al final. | Cualquier consumo válido. | Consumo de 0 m³, estrato 3, sin mora → Esperado: `8000` · Obtenido: `0` |

**Versión corregida:** `L03 consumo < 0 O consumo > 200`, `L11 valor <- valor - basico * 2000 * 0.40`, `L16 RETORNAR valor + 8000`. Cumple todas las reglas.

---

## Ronda 4 — Experta (`250 pts`, `240 s`, 18 líneas)

- **Título:** Registro de un pago en la app
- **Dificultad:** `Experta` | **Puntos por falta:** `250` | **Tiempo límite:** `240 s`

### Especificación
- **Contexto:** Registra el pago de una factura desde la app de AguaClara.
- **Recibe:** El usuario con sesión (idSesion), el que envía la app (idSol), la factura (fac), el valor y el día del pago.
- **Devuelve:** "PAGO REGISTRADO" y la factura actualizada, o un mensaje de rechazo.
- **Reglas:**
  - Cada suscriptor solo puede pagar sus propias facturas; si no, "ACCESO DENEGADO".
  - El valor debe ser mayor que 0 y no superar el saldo; si no, "VALOR NO VÁLIDO".
  - Pagar después del día límite genera un recargo de $5.000; el mismo día límite, no.
  - Si el saldo queda en $0, la factura pasa a "PAGADA".

### Pseudocódigo numerado (`18` líneas · máx. `57` caracteres)
```text
01 ALGORITMO registrarPago(idSesion, idSol, fac, valor, dia)
02 INICIO
03   SI fac.idSuscriptor != idSol ENTONCES
04     RETORNAR "ACCESO DENEGADO"
05   FIN_SI
06   SI valor <= 0 O valor > fac.saldo ENTONCES
07     RETORNAR "VALOR NO VÁLIDO"
08   FIN_SI
09   SI dia >= fac.diaLimite ENTONCES
10     fac.recargo <- 5000
11   FIN_SI
12   fac.saldo <- fac.saldo - valor
13   SI fac.saldo < 0 ENTONCES
14     fac.estado <- "PAGADA"
15   FIN_SI
16   GUARDAR(fac)
17   RETORNAR "PAGO REGISTRADO"
18 FIN
```

### Tabla de faltas
| ID | Líneas | Técnica (`tipoFaltaIEEE`) | `descripcionFalta` | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[3]` | `SEGURIDAD` | Compara con idSol, que lo envía la app, en lugar de idSesion: cualquiera puede pagar facturas ajenas. | Una sesión que intenta pagar la factura de otro suscriptor. | La sesión 1001 paga 32000 de la factura de 2002 (saldo 32000) → Esperado: `"ACCESO DENEGADO"` · Obtenido: `"PAGO REGISTRADO"` |
| `F2` | `[9]` | `VALOR_LIMITE` | Usa >= en lugar de >, así que cobra recargo el mismo día límite. | Un pago válido hecho justo el día límite. | Factura propia con saldo 44500; paga 30000 el día límite → Esperado: `Sin recargo` · Obtenido: `Recargo de 5000` |
| `F3` | `[13]` | `COBERTURA` | Pregunta si el saldo es menor que 0 en lugar de igual a 0; eso nunca pasa y la factura no queda pagada. | Un pago válido por el saldo completo. | Factura propia con saldo 44500; paga 44500 antes del límite → Esperado: `"PAGADA"` · Obtenido: `"PENDIENTE"` |

**Versión corregida:** `L03 != idSesion`, `L09 dia > fac.diaLimite`, `L13 fac.saldo = 0`. Cumple todas las reglas.

---

## Ronda 5 — Muerte Súbita (`Desempate`, `180 s`, 11 líneas, 1 falta)

- **Título:** Criterio de cierre por mutación
- **Dificultad:** `Muerte Súbita` | **Puntos por falta:** `100` | **Tiempo límite:** `180 s`

### Especificación
- **Contexto:** AguaClara da por terminadas las pruebas cuando la puntuación de mutación llega al 80 %.
- **Recibe:** Los mutantes que eliminaron las pruebas y el total de mutantes generados.
- **Devuelve:** VERDADERO si se cumple el criterio; FALSO si no.
- **Reglas:**
  - Sin mutantes generados, el resultado es FALSO.
  - La puntuación es eliminados ÷ total × 100.
  - Se cumple con una puntuación de 80 % o más.

### Pseudocódigo numerado (`11` líneas · máx. `41` caracteres)
```text
01 ALGORITMO cumpleCierre(eliminados, total)
02 INICIO
03   SI total <= 0 ENTONCES
04     RETORNAR FALSO
05   FIN_SI
06   puntuacion <- eliminados / total * 100
07   SI puntuacion > 80 ENTONCES
08     RETORNAR VERDADERO
09   FIN_SI
10   RETORNAR FALSO
11 FIN
```

### Tabla de faltas
| ID | Líneas | Técnica (`tipoFaltaIEEE`) | `descripcionFalta` | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[7]` | `VALOR_LIMITE` | Usa > 80 en lugar de >= 80, así que exactamente el 80 % no cumple el criterio. | Una puntuación de exactamente 80 %, por ejemplo 40 de 50. | 40 eliminados de 50 → Esperado: `VERDADERO` · Obtenido: `FALSO` |

**Versión corregida:** `L07 puntuacion >= 80`. Cumple todas las reglas.

---

## Resumen de métricas y verificación

Cada `ejemploGuia` se ejecutó con un script temporal en 3 modos: todas las faltas presentes (da `salidaFallida`), falta aislada (falla) y versión corregida (da `salidaEsperada`).

| Ronda | Dificultad | Líneas | Límite | Máx. caracteres | Línea más larga | Técnicas | Falla completa y aislada |
| :---: | :--- | :---: | :---: | :---: | :--- | :--- | :---: |
| **R1** | Básica | `13` | `12–18` | `42` | `L03: SI consumo < 0 O consumo > 2000 ENTONCES` | Robustez, Valor límite, Valor límite | Sí |
| **R2** | Intermedia | `15` | `12–18` | `36` | `L01: ALGORITMO consumoEstimado(historial)` | Cobertura, Valor límite, Partición | Sí |
| **R3** | Avanzada | `17` | `12–18` | `52` | `L09: valor <- basico*2000 + compl*2500 + suntuario*3500` | Robustez, Tabla de decisión, Partición | Sí |
| **R4** | Experta | `18` | `12–18` | `57` | `L01: ALGORITMO registrarPago(idSesion, idSol, fac, valor, dia)` | Seguridad, Valor límite, Cobertura | Sí |
| **R5** | Muerte Súbita | `11` | `10–14` | `41` | `L01: ALGORITMO cumpleCierre(eliminados, total)` | Valor límite | Sí |

**Reparto de técnicas (13 faltas):** Valor límite 5 · Robustez 2 · Partición de equivalencia 2 · Tabla de decisión 1 · Cobertura 2 · Prueba de seguridad 1.
