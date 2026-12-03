# Guía Rápida del Expositor — "Caza de la falta"

> **Documento de 1 página para dirigir la dinámica en clase y respaldo ante Plan B.**

---

## 1. Reglamento condensado (para leer al inicio de la clase)
1. **Equipos y sorteo:** Participan **6 grupos** (Grupos 1, 2, 4, 5, 6 y 7; el Grupo 3 es anfitrión). Antes de cada ronda se sortean al azar **3 equipos**.
2. **Representante y rotación:** Cada equipo sorteado envía **1 representante al frente**. Si un equipo vuelve a salir en otra ronda, **cambia de representante**.
3. **Colaboración libre:** El resto del equipo puede apoyar a su representante desde su lugar sin penalización.
4. **Cómo se gana una falta (`4 min` por ronda):** Cada pseudocódigo esconde **3 faltas**. Gana los puntos el primer equipo que diga:
   - **(a)** Número de **línea** exacto,
   - **(b)** **Técnica de prueba** que la detecta, y
   - **(c)** Una **entrada de prueba** que produzca una falla observable frente a las reglas.
5. **Puntuación y límites:** `R1 = 100 pts`, `R2 = 150 pts`, `R3 = 200 pts`, `R4 = 250 pts`. Máximo **2 faltas por equipo en una misma ronda** (`2/2`).
6. **Cero puntos negativos:** Fallar línea, tipo o entrada aplica **15 segundos de espera** al equipo (no resta puntos).
7. **Desempate:** A igualdad de puntaje prevalece quien acertó más faltas en rondas más difíciles (`R4 > R3 > R2 > R1`). Si persiste empate en el **1.er lugar**, se juega **Muerte Súbita** (`3 min`, `1` sola falta).

---

## 2. Técnicas de prueba (caso AguaClara)
| Clave | Técnica | Qué buscar |
| :--- | :--- | :--- |
| `VALOR_LIMITE` | **Valor límite** | Probar en el borde de un rango y sus vecinos. |
| `ROBUSTEZ` | **Robustez** | Probar valores por fuera del rango válido. |
| `PARTICION` | **Partición de equivalencia** | Un representante de cada clase de entradas válidas e inválidas. |
| `TABLA_DECISION` | **Tabla de decisión** | Combinar las condiciones de las reglas sin olvidar casos. |
| `COBERTURA` | **Cobertura** | Casos desde la estructura del código para ejecutar todas las ramas. |
| `SEGURIDAD` | **Prueba de seguridad** | Confidencialidad, integridad y privacidad de los datos. |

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

| Ronda | ID | Línea | Técnica | Criterio rápido de entrada válida | Ejemplo guía (`Entrada → Esperada vs. Fallida`) |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **R1** *(100)* | `F1` | `L03` | Robustez | Cualquier consumo entre 201 y 2000 m³. | Consumo de 201 m³ → `"NO VÁLIDO"` vs `"SUNTUARIO"` |
| **R1** *(100)* | `F2` | `L06` | Valor límite | Un consumo de exactamente 20 m³. | Consumo de 20 m³ → `"BÁSICO"` vs `"COMPLEMENTARIO"` |
| **R1** *(100)* | `F3` | `L09` | Valor límite | Un consumo de exactamente 41 m³. | Consumo de 41 m³ → `"SUNTUARIO"` vs `"COMPLEMENTARIO"` |
| **R2** *(150)* | `F1` | `L05` | Cobertura | Un historial con lectura en el sexto mes que cambie el resultado. | Historial [-1, -1, -1, 10, 20, 30] → `20` vs `-1` |
| **R2** *(150)* | `F2` | `L11` | Valor límite | Exactamente 3 meses con lectura entre los primeros 5. | Historial [10, 20, 30, -1, -1, -1] → `20` vs `-1` |
| **R2** *(150)* | `F3` | `L14` | Partición de equivalencia | 4 o 5 meses con lectura y al menos un mes sin lectura. | Historial [12, 12, 12, 12, -1, -1] → `12` vs `8` |
| **R3** *(200)* | `F1` | `L03` | Robustez | Cualquier consumo negativo. | Consumo de -1 m³, estrato 3, sin mora → `"LECTURA NO VÁLIDA"` vs `-2000` |
| **R3** *(200)* | `F2` | `L11` | Tabla de decisión | Estrato 1 o 2 con más de 20 m³. | Consumo de 25 m³, estrato 2, sin mora → `44500` vs `31500` |
| **R3** *(200)* | `F3` | `L16` | Partición de equivalencia | Cualquier consumo válido. | Consumo de 0 m³, estrato 3, sin mora → `8000` vs `0` |
| **R4** *(250)* | `F1` | `L03` | Prueba de seguridad | Una sesión que intenta pagar la factura de otro suscriptor. | La sesión 1001 paga 32000 de la factura de 2002 (saldo 32000) → `"ACCESO DENEGADO"` vs `"PAGO REGISTRADO"` |
| **R4** *(250)* | `F2` | `L09` | Valor límite | Un pago válido hecho justo el día límite. | Factura propia con saldo 44500; paga 30000 el día límite → `Sin recargo` vs `Recargo de 5000` |
| **R4** *(250)* | `F3` | `L13` | Cobertura | Un pago válido por el saldo completo. | Factura propia con saldo 44500; paga 44500 antes del límite → `"PAGADA"` vs `"PENDIENTE"` |
| **R5** *(MS)* | `F1` | `L07` | Valor límite | Una puntuación de exactamente 80 %, por ejemplo 40 de 50. | 40 eliminados de 50 → `VERDADERO` vs `FALSO` |
