# Banco de Rondas Validado — "Caza de la falta"

> **Documento congelado de Fase 1 (Agente 02: Diseñador Pedagógico y de Reglas).**  
> Contiene las **4 rondas progresivas + 1 ronda oculta de Muerte Súbita** (`13` faltas totales), sus especificaciones acotadas para `1920×1080`, pseudocódigos numerados (`≤ 58` caracteres/línea) y trazas de verificación.

---

## Ronda 1 — Básica (`100 pts`, `240 s`, 16 líneas)

- **Título:** Descuento en tienda de libros
- **Dificultad:** `Básica` | **Puntos por falta:** `100` | **Tiempo límite:** `240 s` (`04:00`)

### Especificación
- **Contexto:** Calcula el total a pagar por la compra de libros aplicando descuento por volumen y bono estudiantil.
- **Entradas:** `cant` (entero `>= 0`), `precio` (número `>= 0`), `esEstudiante` (booleano `VERDADERO`/`FALSO`).
- **Salida esperada:** `total` numérico a pagar (`>= 0`).
- **Reglas de negocio:**
  1. Si `cant` es `3` o más libros, se aplica un descuento del `20%` sobre el subtotal (`cant * precio`).
  2. Si `esEstudiante` es `VERDADERO`, se restan `10` unidades adicionales al total con descuento.
  3. El total final nunca puede ser negativo; si resulta menor que `0`, debe retornarse `0`.

### Pseudocódigo numerado (`16` líneas · máx. `52` caracteres)
```text
01 ALGORITMO calcularCompra(cant, precio, esEstudiante)
02 INICIO
03   subtotal <- cant * precio
04   descuento <- 0
05   SI cant > 3 ENTONCES
06     descuento <- subtotal * 0.20
07   FIN_SI
08   total <- subtotal + descuento
09   SI esEstudiante = VERDADERO ENTONCES
10     total <- total - 10
11   FIN_SI
12   SI total < 0 ENTONCES
13     total <- -1
14   FIN_SI
15   RETORNAR total
16 FIN
```

### Tabla de faltas (`3` faltas)
| ID | Líneas | `tipoFaltaIEEE` | `descripcionFalta` (≤ 120 chars) | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[5]` | `LOGICA` | Usa `cant > 3` en vez de `cant >= 3`, excluyendo el descuento al comprar exactamente 3 libros. | Cualquier entrada con `cant = 3`, `precio > 0`. | `cant=3, precio=20, esEstudiante=FALSO` → Esperada: `48` · Fallida: `60` |
| `F2` | `[8]` | `CALCULO` | Suma el descuento (`subtotal + descuento`) en lugar de restarlo al calcular `total`. | Cualquier entrada que active descuento (`cant >= 4`, `precio > 0`, o `cant >= 3` si `F1` corregida). | `cant=4, precio=10, esEstudiante=FALSO` → Esperada: `32` · Fallida: `48` |
| `F3` | `[13]` | `DATOS` | Asigna `-1` en vez de `0` cuando el total resulta negativo tras aplicar el bono estudiantil. | Cualquier entrada con `esEstudiante = VERDADERO` donde `subtotal < 10` (ej. `cant=1, precio=5`). | `cant=1, precio=5, esEstudiante=VERDADERO` → Esperada: `0` · Fallida: `-1` |

### Trazas de verificación (R1)
1. **Traza `F1` (`cant=3, precio=20, esEstudiante=FALSO`):**
   - `L03`: `subtotal = 60`; `L04`: `descuento = 0`.
   - `L05`: `3 > 3` es `FALSO` → omite `L06` (debió ser `3 >= 3`, dando `descuento = 12`).
   - `L08`: `total = 60 + 0 = 60`. `L09` falsa, `L12` falsa → `L15` retorna **`60`** (`!== 48` esperada).
2. **Traza `F2` (`cant=4, precio=10, esEstudiante=FALSO`):**
   - `L03`: `subtotal = 40`; `L05`: `4 > 3` es `VERDADERO` → `L06`: `descuento = 8`.
   - `L08`: `total = 40 + 8 = 48` (debió ser `40 - 8 = 32`).
   - `L09` falsa, `L12` falsa → `L15` retorna **`48`** (`!== 32` esperada).
3. **Traza `F3` (`cant=1, precio=5, esEstudiante=VERDADERO`):**
   - `L03`: `subtotal = 5`; `L05` falsa → `descuento = 0`; `L08`: `total = 5`.
   - `L09` verdadera → `L10`: `total = 5 - 10 = -5`.
   - `L12`: `-5 < 0` verdadera → `L13`: `total = -1` (debió ser `0`). `L15` retorna **`-1`** (`!== 0` esperada).
4. **Versión corregida (`L05 >=`, `L08 -`, `L13 <- 0`):** Cumple exactamente las 3 reglas para todo `cant >= 0`, `precio >= 0` y booleano `esEstudiante`, sin defectos adicionales.

---

## Ronda 2 — Intermedia (`150 pts`, `240 s`, 14 líneas)

- **Título:** Evaluación final de asignatura
- **Dificultad:** `Intermedia` | **Puntos por falta:** `150` | **Tiempo límite:** `240 s` (`04:00`)

### Especificación
- **Contexto:** Determina si un estudiante aprueba una asignatura según su nota ponderada y porcentaje de asistencia.
- **Entradas:** `evaluarCurso(examen, taller, asistencia)` — tres enteros `0..100` en ese orden estricto.
- **Salida esperada:** texto `"APROBADO"` o `"REPROBADO"`.
- **Reglas de negocio:**
  1. La firma debe recibir los parámetros en el orden `(examen, taller, asistencia)`.
  2. Si `asistencia` es estrictamente menor que `75`, retorna `"REPROBADO"` de inmediato.
  3. La nota final es `examen * 0.7 + taller * 0.3`; aprueba si y solo si la nota final es `>= 60`.

### Pseudocódigo numerado (`14` líneas · máx. `50` caracteres)
```text
01 ALGORITMO evaluarCurso(taller, examen, asistencia)
02 INICIO
03   SI asistencia <= 75 ENTONCES
04     RETORNAR "REPROBADO"
05   FIN_SI
06   nota <- examen * 0.7 + taller * 0.3
07   estado <- "APROBADO"
08   minimo <- 60
09   cumpleNota <- (nota >= minimo)
10   SI cumpleNota ENTONCES
11     estado <- "APROBADO"
12   FIN_SI
13   RETORNAR estado
14 FIN
```

### Tabla de faltas (`3` faltas)
| ID | Líneas | `tipoFaltaIEEE` | `descripcionFalta` (≤ 120 chars) | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[1]` | `INTERFAZ` | La firma invierte `taller` y `examen` (`(taller, examen, asistencia)`), cruzando los pesos `0.7` y `0.3`. | `asistencia > 75` con `examen != taller` tal que cruzar pesos cambie el umbral `60`. | `examen=20, taller=80, asistencia=80` → Esperada: `"REPROBADO"` · Fallida: `"APROBADO"` |
| `F2` | `[3]` | `LOGICA` | Usa `asistencia <= 75` en vez de `asistencia < 75`, reprobando erróneamente el límite exacto `75`. | Cualquier entrada con `asistencia = 75` y nota aprobatoria (`>= 60`). | `examen=80, taller=80, asistencia=75` → Esperada: `"APROBADO"` · Fallida: `"REPROBADO"` |
| `F3` | `[7]` | `DATOS` | Inicializa `estado <- "APROBADO"` en lugar de `"REPROBADO"`, aprobando notas inferiores a `60`. | Cualquier entrada con `asistencia > 75` y nota final `< 60` (aunque se crucen `examen` y `taller`). | `examen=40, taller=40, asistencia=80` → Esperada: `"REPROBADO"` · Fallida: `"APROBADO"` |

### Trazas de verificación (R2)
1. **Traza `F1` (`evaluarCurso(20, 80, 80)`):**
   - La especificación envía `examen=20, taller=80, asistencia=80` (nota esperada: `20*0.7 + 80*0.3 = 14 + 24 = 38 < 60` → `"REPROBADO"`).
   - Por `L01`, el algoritmo recibe `taller=20, examen=80, asistencia=80`.
   - `L03`: `80 <= 75` falsa. `L06`: `nota = 80*0.7 + 20*0.3 = 56 + 6 = 62 >= 60`.
   - `L10` verdadera → `L13` retorna **`"APROBADO"`** (`!== "REPROBADO"` esperada; falla incluso si `F2` y `F3` ya estuvieran corregidas).
2. **Traza `F2` (`evaluarCurso(80, 80, 75)`):**
   - `L01`: `taller=80, examen=80, asistencia=75`.
   - `L03`: `75 <= 75` es `VERDADERO` (debió ser `75 < 75` falso) → `L04` retorna **`"REPROBADO"`** (`!== "APROBADO"` esperada, pues nota `80 >= 60`).
3. **Traza `F3` (`evaluarCurso(40, 40, 80)`):**
   - `L03`: `80 <= 75` falsa. `L06`: `nota = 40*0.7 + 40*0.3 = 40`.
   - `L07`: `estado = "APROBADO"` (debió ser `"REPROBADO"`). `L09`: `40 >= 60` es `FALSO` → omite `L11`.
   - `L13` retorna **`"APROBADO"`** (`!== "REPROBADO"` esperada).
4. **Versión corregida (`L01 (examen, taller, asistencia)`, `L03 <`, `L07 <- "REPROBADO"`):** Cumple exactamente las 3 reglas sin defectos adicionales.

---

## Ronda 3 — Avanzada (`200 pts`, `240 s`, 17 líneas)

- **Título:** Promedio de temperaturas válidas
- **Dificultad:** `Avanzada` | **Puntos por falta:** `200` | **Tiempo límite:** `240 s` (`04:00`)

### Especificación
- **Contexto:** Calcula el promedio aritmético de las lecturas térmicas dentro del rango operativo válido.
- **Entradas:** `lecturas` (lista de `0` a `4` números enteros).
- **Salida esperada:** número decimal o entero con el promedio válido (`0` si no hay válidas).
- **Reglas de negocio:**
  1. Una lectura es válida si y solo si está en el rango inclusivo `0 <= temp <= 100`.
  2. Las lecturas fuera de rango se ignoran por completo (no suman ni cuentan en el divisor).
  3. Si la lista está vacía o ninguna lectura es válida, retorna `0`.
  4. En caso contrario, retorna `suma_validas / cantidad_validas`.

### Pseudocódigo numerado (`17` líneas · máx. `37` caracteres)
```text
01 ALGORITMO promedioValido(lecturas)
02 INICIO
03   suma <- 1
04   validas <- 0
05   n <- LONGITUD(lecturas)
06   PARA i <- 0 HASTA n - 1 HACER
07     temp <- lecturas[i]
08     SI temp > 0 Y temp < 100 ENTONCES
09       suma <- suma + temp
10       validas <- validas + 1
11     FIN_SI
12   FIN_PARA
13   SI validas = 0 ENTONCES
14     RETORNAR 0
15   FIN_SI
16   RETORNAR suma / n
17 FIN
```

### Tabla de faltas (`3` faltas)
| ID | Líneas | `tipoFaltaIEEE` | `descripcionFalta` (≤ 120 chars) | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[3]` | `DATOS` | Inicializa el acumulador `suma <- 1` en lugar de `0`, sesgando todo promedio con al menos una lectura válida. | Cualquier lista con al menos 1 lectura válida en `(0, 100)` (ej. `[20, 40]`). | `lecturas=[20, 40]` → Esperada: `30` · Fallida: `30.5` |
| `F2` | `[8]` | `LOGICA` | Usa rango estricto `temp > 0 Y temp < 100` en vez de inclusivo `>= 0` y `<= 100`, excluyendo los extremos. | Lista que contenga `0` o `100` (ej. `[0, 100]` o `[0, 20]`). | `lecturas=[0, 100]` → Esperada: `50` · Fallida: `0` |
| `F3` | `[16]` | `CALCULO` | Divide `suma / n` (total de elementos) en lugar de `suma / validas`, incluyendo lecturas descartadas en el divisor. | Lista mixta con al menos 1 lectura válida en `(0, 100)` y 1 inválida (ej. `[-10, 40]`). | `lecturas=[-10, 40]` → Esperada: `40` · Fallida: `20.5` |

### Trazas de verificación (R3)
1. **Traza `F1` (`lecturas = [20, 40]`):**
   - `L03`: `suma = 1` (debió ser `0`); `L04`: `validas = 0`; `L05`: `n = 2`.
   - `i=0`: `temp=20` válida → `suma = 21, validas = 1`.
   - `i=1`: `temp=40` válida → `suma = 61, validas = 2`.
   - `L16`: retorna `61 / 2 =` **`30.5`** (`!== 30` esperada).
2. **Traza `F2` (`lecturas = [0, 100]`):**
   - `i=0`: `0 > 0` es `FALSO` → ignorado (debió ser válido).
   - `i=1`: `100 < 100` es `FALSO` → ignorado (debió ser válido).
   - `L13`: `validas = 0` → `L14` retorna **`0`** (`!== 50` esperada).
3. **Traza `F3` (`lecturas = [-10, 40]`):**
   - `L05`: `n = 2`. `i=0`: `-10` ignorada; `i=1`: `40` válida → `suma = 41` (`40` si `F1` corregida), `validas = 1`.
   - `L16`: retorna `41 / 2 =` **`20.5`** (o `20` con `F1` corregida; en ambos casos `!== 40` esperada).
4. **Versión corregida (`L03 <- 0`, `L08 >= 0 Y <= 100`, `L16 suma / validas`):** Maneja lista vacía (`n=0`, el ciclo `0 HASTA -1` no itera y `L13` retorna `0`), todas inválidas (`L13` retorna `0`), fronteras `0`/`100` y listas mixtas.

---

## Ronda 4 — Experta (`250 pts`, `240 s`, 18 líneas)

- **Título:** Control de inventario y alerta de reposición
- **Dificultad:** `Experta` | **Puntos por falta:** `250` | **Tiempo límite:** `240 s` (`04:00`)

### Especificación
- **Contexto:** Procesa una secuencia de movimientos de bodega y decide si debe emitirse alerta de reposición.
- **Entradas:** `stockIni` (`>= 0`), `capacidad` (`> 0`), `movs` (lista de `0–4` enteros: `+` entrada, `-` salida).
- **Salida esperada:** texto `"REPONER"` o `"OK"`.
- **Reglas de negocio:**
  1. Se parte de `stock = stockIni` y se procesa cada movimiento `m` en orden secuencial.
  2. Si `stock + m >= 0`, se aplica (`stock <- stock + m`); si dejaría el inventario negativo, el movimiento se ignora y `stock` no cambia.
  3. Tras procesar los movimientos, se calcula el porcentaje `porc = (stock * 100) / capacidad`.
  4. Si `porc < 20`, retorna `"REPONER"`; en caso contrario retorna `"OK"`.

### Pseudocódigo numerado (`18` líneas · máx. `49` caracteres)
```text
01 ALGORITMO evaluarStock(stockIni, capacidad, movs)
02 INICIO
03   stock <- stockIni
04   n <- LONGITUD(movs)
05   PARA i <- 0 HASTA n - 1 HACER
06     m <- movs[i]
07     SI stockIni + m >= 0 ENTONCES
08       stock <- stock + m
09     SINO
10       stock <- 0
11     FIN_SI
12   FIN_PARA
13   porc <- (stock * capacidad) / 100
14   SI porc < 20 ENTONCES
15     RETORNAR "REPONER"
16   FIN_SI
17   RETORNAR "OK"
18 FIN
```

### Tabla de faltas (`3` faltas)
| ID | Líneas | `tipoFaltaIEEE` | `descripcionFalta` (≤ 120 chars) | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[7]` | `DATOS` | Valida `stockIni + m >= 0` en lugar de usar el `stock` acumulado actualizado en iteraciones previas. | Lista con al menos 2 retiros donde cada `m` cumpla `stockIni + m >= 0`, pero `stock + m < 0`. | `stockIni=50, capacidad=100, movs=[-25, -40]` → Esperada: `"OK"` · Fallida: `"REPONER"` |
| `F2` | `[9, 10]` | `LOGICA` | La rama `SINO` pone `stock <- 0` cuando el movimiento es inválido, en vez de ignorarlo sin alterar `stock`. | Un movimiento negativo mayor al `stock` actual (ej. `movs=[-60]` con `stockIni=50`) que deba ignorarse y mantener `"OK"`. | `stockIni=50, capacidad=100, movs=[-60]` → Esperada: `"OK"` · Fallida: `"REPONER"` |
| `F3` | `[13]` | `CALCULO` | Calcula `(stock * capacidad) / 100` en vez de `(stock * 100) / capacidad`, distorsionando el porcentaje. | Cualquier entrada válida donde `(stock * 100) / capacidad >= 20`, pero `(stock * capacidad) / 100 < 20`. | `stockIni=15, capacidad=50, movs=[]` → Esperada: `"OK"` · Fallida: `"REPONER"` |

### Trazas de verificación (R4)
1. **Traza `F1` (`stockIni=50, capacidad=100, movs=[-25, -40]`):**
   - Regla 2 esperada: `i=0` (`50-25=25 >= 0` → `stock=25`); `i=1` (`25-40=-15 < 0` → se ignora, `stock=25`). `porc = (25*100)/100 = 25 >= 20` → **`"OK"`**.
   - Código actual: `i=0` → `stock=25`; `i=1`: `L07` evalúa `stockIni + m = 50 + (-40) = 10 >= 0` (verdadero) → `L08`: `stock = 25 - 40 = -15`. `L13`: `porc = -15 < 20` → `L15` retorna **`"REPONER"`** (`!== "OK"` esperada).
2. **Traza `F2` (`stockIni=50, capacidad=100, movs=[-60]`):**
   - Regla 2 esperada: `50 + (-60) = -10 < 0` → se ignora, `stock = 50`, `porc = 50 >= 20` → **`"OK"`**.
   - Código actual: `L07`: `50 - 60 >= 0` falso → entra a `SINO` (`L09`–`L10`) y fija `stock = 0`. `L13`: `porc = 0 < 20` → retorna **`"REPONER"`** (`!== "OK"` esperada).
3. **Traza `F3` (`stockIni=15, capacidad=50, movs=[]`):**
   - Esperada: `stock = 15`, `porc = (15 * 100) / 50 = 30 >= 20` → **`"OK"`**.
   - Código actual: `L13`: `porc = (15 * 50) / 100 = 7.5 < 20` → `L15` retorna **`"REPONER"`** (`!== "OK"` esperada).
4. **Versión corregida (`L07 stock + m >= 0`, eliminar `L09`–`L10`, `L13 (stock * 100) / capacidad`):** Cumple exactamente las 4 reglas para `capacidad > 0` y `movs` de `0–4` elementos.

---

## Ronda 5 — Muerte Súbita (`Desempate`, `180 s`, 11 líneas, 1 falta)

- **Título:** Validador de PIN numérico
- **Dificultad:** `Muerte Súbita` | **Puntos por falta:** `100` (desempate 1.er lugar) | **Tiempo límite:** `180 s` (`03:00`)

### Especificación
- **Contexto:** Valida si un PIN bancario cumple la longitud exigida y evita el código trivial de puros ceros.
- **Entradas:** `pin` (lista de dígitos enteros `0..9`, p. ej. `[1, 2, 3, 0]`).
- **Salida esperada:** booleano `VERDADERO` o `FALSO`.
- **Reglas de negocio:**
  1. El `pin` debe tener exactamente `4` dígitos.
  2. Debe contener al menos un dígito distinto de `0` (rechaza `[0, 0, 0, 0]`).
  3. Solo si cumple ambas condiciones retorna `VERDADERO`; de lo contrario retorna `FALSO`.

### Pseudocódigo numerado (`11` líneas · máx. `32` caracteres)
```text
01 ALGORITMO validarPin(pin)
02 INICIO
03   SI LONGITUD(pin) != 4 ENTONCES
04     RETORNAR FALSO
05   FIN_SI
06   valido <- FALSO
07   PARA i <- 0 HASTA 3 HACER
08     valido <- (pin[i] != 0)
09   FIN_PARA
10   RETORNAR valido
11 FIN
```

### Tabla de faltas (`1` falta)
| ID | Líneas | `tipoFaltaIEEE` | `descripcionFalta` (≤ 120 chars) | `criterioEntradaValida` | `ejemploGuia` |
| :---: | :---: | :--- | :--- | :--- | :--- |
| `F1` | `[8]` | `LOGICA` | Sobrescribe `valido` en cada dígito en vez de acumular (`valido O ...`), dejando solo el resultado del último dígito. | Cualquier PIN de 4 dígitos que termine en `0` y tenga al menos un dígito distinto de `0`. | `pin=[1, 2, 3, 0]` → Esperada: `VERDADERO` · Fallida: `FALSO` |

### Traza de verificación (R5)
1. **Traza `F1` (`pin = [1, 2, 3, 0]`):**
   - `L03`: `LONGITUD(pin) = 4`, no retorna falso. `L06`: `valido = FALSO`.
   - `i=0`: `valido = (1 != 0) = VERDADERO`.
   - `i=1`: `valido = (2 != 0) = VERDADERO`.
   - `i=2`: `valido = (3 != 0) = VERDADERO`.
   - `i=3`: `valido = (0 != 0) = FALSO` (sobrescribe los `VERDADERO` previos en vez de mantener `valido <- valido O (pin[i] != 0)`).
   - `L10` retorna **`FALSO`** (`!== VERDADERO` esperada).
2. **Versión corregida (`L08 valido <- valido O (pin[i] != 0)`):** Retorna `FALSO` para longitudes `!= 4`, `FALSO` para `[0, 0, 0, 0]` y `VERDADERO` para cualquier PIN de 4 dígitos con al menos un dígito distinto de `0`.

---

## Resumen de métricas reales y aislamiento de faltas (Entrada para Fase 2)

| Ronda | Dificultad | Líneas reales | Límite permitido | Carácter más largo | Línea más larga | Faltas declaradas | Falla en modo completo y aislado |
| :---: | :--- | :---: | :---: | :---: | :--- | :---: | :---: |
| **R1** | Básica | `16` | `12–18` | `52` *(≤ 58)* | `L01: ALGORITMO calcularCompra(cant, precio, esEstudiante)` | `3` (`F1`–`F3`) | Sí (`3/3`) |
| **R2** | Intermedia | `14` | `12–18` | `50` *(≤ 58)* | `L01: ALGORITMO evaluarCurso(taller, examen, asistencia)` | `3` (`F1`–`F3`) | Sí (`3/3`) |
| **R3** | Avanzada | `17` | `12–18` | `37` *(≤ 58)* | `L08:     SI temp > 0 Y temp < 100 ENTONCES` | `3` (`F1`–`F3`) | Sí (`3/3`) |
| **R4** | Experta | `18` | `12–18` | `49` *(≤ 58)* | `L01: ALGORITMO evaluarStock(stockIni, capacidad, movs)` | `3` (`F1`–`F3`) | Sí (`3/3`) |
| **R5** | Muerte Súbita | `11` | `10–14` | `32` *(≤ 58)* | `L03:   SI LONGITUD(pin) != 4 ENTONCES` | `1` (`F1`) | Sí (`1/1`) |
