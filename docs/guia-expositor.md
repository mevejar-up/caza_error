# Guía Rápida del Expositor — "Caza de la falta"

> **Documento de 1 página para dirigir la dinámica en clase y respaldo ante Plan B.**

---

## 1. Reglamento condensado (para leer al inicio de la clase)
1. **Equipos y sorteo:** Participan **6 equipos** (Equipos 2 al 7). Antes de cada ronda se sortean al azar **3 equipos**.
2. **Representante y rotación:** Cada equipo sorteado envía **1 representante al frente**. Si un equipo vuelve a salir en otra ronda, **cambia de representante**.
3. **Colaboración libre:** El resto del equipo puede apoyar a su representante desde su lugar sin penalización.
4. **Cómo se gana una falta (`4 min` por ronda):** Cada pseudocódigo esconde **3 faltas**. Gana los puntos el primer equipo que diga:
   - **(a)** Número de **línea** exacto,
   - **(b)** **Tipo de falta IEEE** del catálogo oficial, y
   - **(c)** Una **entrada de prueba** que produzca una falla observable frente a las reglas.
5. **Puntuación y límites:** `R1 = 100 pts`, `R2 = 150 pts`, `R3 = 200 pts`, `R4 = 250 pts`. Máximo **2 faltas por equipo en una misma ronda** (`2/2`).
6. **Cero puntos negativos:** Fallar línea, tipo o entrada aplica **15 segundos de espera** al equipo (no resta puntos).
7. **Desempate:** A igualdad de puntaje prevalece quien acertó más faltas en rondas más difíciles (`R4 > R3 > R2 > R1`). Si persiste empate en el **1.er lugar**, se juega **Muerte Súbita** (`3 min`, `1` sola falta).

---

## 2. Catálogo oficial de los 7 tipos IEEE (SWEBOK / IEEE 1044 + Cálculo)
| Clave | Tipo | Qué buscar |
| :--- | :--- | :--- |
| `DATOS` | **Datos** | Variable mal inicializada, constante incorrecta o asignación de variable errónea. |
| `LOGICA` | **Lógica** | Condición invertida, operador `<` vs `<=`, `Y`/`O`, rama faltante o flujo erróneo. |
| `CALCULO` | **Cálculo/Cómputo** | Fórmula matemática equivocada, signo `+`/`-` invertido o divisor incorrecto. |
| `INTERFAZ` | **Interfaz** | Orden invertido de parámetros o firma distinta a la especificación. |
| `DESCRIPCION` | **Descripción** | Texto o especificación contradictoria con la regla de negocio. |
| `SINTAXIS` | **Sintaxis** | Delimitador faltante o estructura sintáctica inválida. |
| `ESTANDAR` | **Estándar** | Incumplimiento de convención o formato obligatorio del reto. |

---

## 3. Operación en aula, atajos y protocolo Plan B
- **Arranque en pantalla extendida (`file://` o `localhost`, sin Wi-Fi):**
  1. Configurar el proyector del salón como **Pantalla Extendida** (Windows: `Win+P → Ampliar`).
  2. Abrir `index.html` con doble clic en la laptop del expositor y pulsar **"Abrir Proyector"** (`window.open('proyector.html')`).
  3. Arrastrar `proyector.html` al monitor del proyector y presionar **`F11`** para pantalla completa `1920×1080`.
  4. Verificar que la consola indique **"Proyector conectado"** y probar `Claro/Oscuro` + `Sonido` antes de iniciar.
- **Atajos de teclado implementados (ignorados al escribir en campos de texto):**
  - **`Espacio` / `P`:** Iniciar, pausar o reanudar el reloj (en Lobby inicia la Ronda 1).
  - **`S`:** Ejecutar sorteo pre-ronda o avanzar al siguiente sorteo tras el cierre.
  - **`1`, `2`, `3`:** Seleccionar rápidamente el equipo activo `1`, `2` o `3` en consola.
  - **`M`:** Alternar en el proyector la **Tabla General** (`cierre/tabla`) vs. Repaso técnico.
  - **`Ctrl+Z`:** Deshacer la última acción (hasta `20` instantáneas).
  - **`Esc`:** Limpiar selección actual (o cerrar el modal de equipos) · **`F11`:** Pantalla completa.
- **Protocolo Plan B (pantalla duplicada / sin monitor extendido):**
  1. Si la laptop solo puede duplicar pantalla, proyectar únicamente `proyector.html` en **`F11`** y usar esta guía impresa como clave privada de respuestas.
  2. En el Lobby (`"CAZA DE LA FALTA"`), pulsar **`Espacio`** o **`P`** (o iniciar desde consola) y operar la dinámica con **`S`** (sortear), **`Espacio`/`P`** (pausar reloj) y **`M`** (mostrar tabla general). Si se requiere anotar puntos, alternar brevemente a `index.html` o conmutar a pantalla privada antes de abrir la consola.

---

## 4. Clave privada de respuestas (5 rondas · 13 faltas)

| Ronda | ID | Línea | Tipo IEEE | Criterio rápido de entrada válida | Ejemplo guía (`Entrada → Esperada vs. Fallida`) |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **R1** *(100)* | `F1` | `L05` | `LOGICA` | `cant = 3` con `precio > 0` | `(3, 20, FALSO)` → `48` vs `60` |
| **R1** *(100)* | `F2` | `L08` | `CALCULO` | `cant >= 4` (o `3` si `F1` corregida) y `precio > 0` | `(4, 10, FALSO)` → `32` vs `48` |
| **R1** *(100)* | `F3` | `L13` | `DATOS` | `esEstudiante = VERDADERO` y `subtotal < 10` | `(1, 5, VERDADERO)` → `0` vs `-1` |
| **R2** *(150)* | `F1` | `L01` | `INTERFAZ` | `asistencia > 75` y `examen != taller` cruzando umbral `60` | `(20, 80, 80)` → `"REPROBADO"` vs `"APROBADO"` |
| **R2** *(150)* | `F2` | `L03` | `LOGICA` | `asistencia = 75` con nota `>= 60` | `(80, 80, 75)` → `"APROBADO"` vs `"REPROBADO"` |
| **R2** *(150)* | `F3` | `L07` | `DATOS` | `asistencia > 75` con nota `< 60` | `(40, 40, 80)` → `"REPROBADO"` vs `"APROBADO"` |
| **R3** *(200)* | `F1` | `L03` | `DATOS` | Lista con `>= 1` lectura válida en `(0, 100)` | `[20, 40]` → `30` vs `30.5` |
| **R3** *(200)* | `F2` | `L08` | `LOGICA` | Lista que incluya `0` o `100` | `[0, 100]` → `50` vs `0` |
| **R3** *(200)* | `F3` | `L16` | `CALCULO` | Lista mixta con válida en `(0, 100)` e inválida | `[-10, 40]` → `40` vs `20.5` |
| **R4** *(250)* | `F1` | `L07` | `DATOS` | `>= 2` retiros donde `stockIni + m >= 0` pero `stock + m < 0` | `(50, 100, [-25, -40])` → `"OK"` vs `"REPONER"` |
| **R4** *(250)* | `F2` | `L09–10` | `LOGICA` | Retiro `m` con `stock + m < 0` que deba ignorarse | `(50, 100, [-60])` → `"OK"` vs `"REPONER"` |
| **R4** *(250)* | `F3` | `L13` | `CALCULO` | `(stock*100)/capacidad >= 20` y `(stock*capacidad)/100 < 20` | `(15, 50, [])` → `"OK"` vs `"REPONER"` |
| **R5** *(MS)* | `F1` | `L08` | `LOGICA` | PIN de 4 dígitos terminado en `0` con otro dígito `!= 0` | `[1, 2, 3, 0]` → `VERDADERO` vs `FALSO` |
