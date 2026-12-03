# Revisión y plan de adaptación — "Caza de la falta: edición AguaClara"

> Fuente madre: `Taller_Pruebas_de_software_AguaClara_Grupo3.docx` (Actividad 6, solución del Grupo 3).
> Contraste contra: `docs/GDD.md`, `docs/ROUNDS.md`, `docs/ARCHITECTURE.md`, `docs/ART.md` y `.agents/skills/*`.

> **Decisión (2026-12-02):** se mantienen las mecánicas y el diseño originales (sorteo, 7 tipos IEEE, puntos por ronda, Muerte Súbita). Solo se adaptó el contenido de las 5 rondas al caso AguaClara (`rounds-data.js`, `ROUNDS.md`, clave de `guia-expositor.md`). El resto de este plan queda como referencia.

---

## 1. Diferencias entre el taller y el juego

El taller ya se entregó con **reglas, 4 pseudocódigos, clave por número de línea y planilla**. La docente calificará la ejecución contra ese PDF, así que el juego debe reproducirlo, no reinterpretarlo.

### 1.1 Críticas (afectan la nota de ejecución)

| # | Tema | Taller (.docx) | Juego actual | Impacto |
|---|---|---|---|---|
| D1 | **Duración** | 15 min: 2 explicación + 4 × 2:30 (2:00 caza + 0:30 remate) + 3 cierre | 4 × 4:00 de ronda + sorteo + repaso + tabla por ronda (+ R5 de 3:00) ≈ 25–30 min | Incumple "máximo 15 min" (0.75) |
| D2 | **Contenido** | R1 `tramoDeConsumo`, R2 `consumoEstimado`, R3 `valorFactura` (AguaClara), R4 `registrarPago` (control de acceso) | Libros, notas, temperaturas, inventario, PIN | Ningún reto usa AguaClara; la clave impresa no coincide con lo proyectado |
| D3 | **Participación** | Todos los equipos juegan todas las rondas (6–7 equipos, tarjeta de color para pedir turno) | Sorteo de 3 de 7 equipos por ronda, 1 representante al frente | Mecánica distinta a la descrita en el PDF |
| D4 | **Qué se valida** | Línea + falta + entrada + esperado/obtenido, en 20 s | Línea + **tipo IEEE** + entrada | El taller nunca usa la taxonomía IEEE; los compañeros no la conocen |
| D5 | **Puntuación** | +3 caza completa · +1 bonus de técnica · +1 línea sin entrada · +2 rebote · +2 remate · −1 falso positivo (máx. 56) | 100/150/200/250 por falta, sin negativos, tope 2/2, espera 15 s | La planilla del PDF no se puede llenar con los datos del juego |
| D6 | **Rebote** | Línea acertada sin entrada válida → +1 y la falta queda abierta para otro equipo (+2) | No existe: la falta sigue `oculta` y el equipo espera 15 s | Falta un estado intermedio de falta |
| D7 | **Remates** | Pregunta teórica al cerrar cada ronda (retos 13–16) | No existen | Pierde 4 de las 8 preguntas con datos de AguaClara |
| D8 | **Desempate** | Pregunta 17: puntuación de mutación (30 % vs 84 %) | R5 "Muerte súbita" con un validador de PIN | Distinto al PDF |
| D9 | **Planilla** | Planilla por equipo (R1–R4, remates, bonus, falsos positivos, total, posición) + registro de las 12 faltas con observaciones del juez, entregada diligenciada | Tabla general proyectada, sin exportación | Entrega a la docente (0.75) sin respaldo |

### 1.2 Técnicas (bloquean la carga del contenido del taller)

| # | Restricción del juego | Choque con el pseudocódigo del taller |
|---|---|---|
| T1 | Sintaxis `ALGORITMO/INICIO/FIN/FIN_SI/SI/ENTONCES` en mayúsculas | El taller usa `funcion`, `si … entonces`, `sino si`, `para … hacer`, `retornar` en minúsculas, sin `FIN_SI` |
| T2 | 12–18 líneas por ronda | R1 tiene **9** líneas, R2 **10**, R3 **16**, R4 **19** |
| T3 | ≤ 58 caracteres por línea | R4 L01 `funcion registrarPago(idSesion, idSolicitud, idFactura, valorPagado, fechaPago):` ≈ **80** caracteres |
| T4 | Resaltador con 17 palabras clave | Faltan `funcion`, `sino si`, `minimo`, `maximo`, `piso`, `nulo`, `buscarFactura`, `guardar` |
| T5 | Regla "cada falta falla aislada y en conjunto" | Se cumple (verificado en R3: retos 7, 8 y 9 fallan aislados), pero la clave del taller reporta el obtenido **con las 3 faltas presentes**: el `ejemploGuia` debe usar esos valores |

> **Regla de oro:** no renumerar ni reescribir los pseudocódigos. La clave y la planilla del PDF citan `R1, línea 02`, `R4, línea 16`, etc. Se adapta el juego al texto, no el texto al juego.

### 1.3 Lo que sí se conserva

Offline por doble clic, vista dual expositor ↔ proyector, sanitización `getPublicState`, deshacer, persistencia, temporizador sin deriva, tema claro/oscuro, accesibilidad (color + ícono + texto) y legibilidad en 1920×1080. Encaja con "un archivo que se pueda proyectar sin conexión".

---

## 2. Plan de acción

Sigue el flujo de agentes existente (ORCHESTRATOR → 01 → 02 → 03 → 04 → 05). El paso 0 lo debe aprobar el usuario, porque modifica las **reglas inmutables** del orquestador.

### Fase 0 — Decisión de reglas (usuario + ORCHESTRATOR)
Reemplazar las reglas 1, 2, 4, 5 y 6 de `ORCHESTRATOR/SKILL.md` y la sección 2 de `GDD.md` por el reglamento del taller:
- 4 rondas de 150 s (120 s caza + 30 s remate). Sin R5: desempate por pregunta.
- Todos los equipos (6 o 7, configurable) activos en todas las rondas; sin sorteo.
- Turno de 20 s para responder; el reloj de ronda se pausa.
- Puntuación del taller (+3, +1, +1, +2, +2, −1). Sin tope 2/2; regla "no dos turnos seguidos sobre la misma falta" en lugar de la espera de 15 s.
- El tipo IEEE desaparece del flujo de validación. La **técnica** (valor límite, robustez, partición, tabla de decisión, cobertura, seguridad) pasa a ser el bonus +1.
- Relajar límites: 9–19 líneas; ancho > 58 permitido solo con continuación visual sin número.

### Fase 1 — Contratos (Agente 01 → `ARCHITECTURE.md`)
- `Falta`: quitar `tipoFaltaIEEE`; agregar `tecnica`, `explicacion`; nuevo estado **`senalada`** (línea acertada sin entrada válida, pública en el proyector para permitir el rebote).
- `Ronda`: agregar `remate { pregunta, respuesta, explicacion }`; `tiempoCazaSeg: 120`, `tiempoRemateSeg: 30`.
- `EstadoPartida`: `fase: "caza" | "remate"`, `turno { equipoId, inicioMs }` (20 s), `ultimoEquipoPorFalta`, `planilla` (puntos por ronda, remates, bonus, falsos positivos).
- `Equipo`: `puntos` en escala del taller; quitar `rondasJugadas` del criterio de orden.
- Pantallas: `lobby → explicacion → ronda(caza) → ronda(remate)` × 4 `→ cierre(clave) → tabla → podio | desempate`.
- Eliminar `selector.js` y `SORT_ANIMATION`.
- Nueva salida: **exportar planilla** (vista imprimible + CSV descargado con `Blob`, sin red).

### Fase 2 — Contenido (Agente 02 → `ROUNDS.md`)
- Transcribir literalmente los 4 pseudocódigos, las 12 faltas (retos 1–12), los 4 remates (13–16) y el desempate (17) del .docx.
- Para cada falta: `lineasAfectadas`, `descripcionFalta` (≤ 120), `criterioEntradaValida`, `ejemploGuia` con el obtenido del código completo, `tecnica`.
- Volver a trazar las 12 faltas aisladas y en conjunto (Gate 1).
- Actualizar `guia-expositor.md` con los tres roles: Cristian (presentador), Kevin (juez/oráculo, usa la consola), Michael (cronometrista/registro).

### Fase 3 — Visual (Agente 03 → `ART.md`)
- Recalcular el presupuesto vertical de R4 (19 líneas: `line-height` 36 px → 684 px ≤ 716 px).
- Línea 01 de R4: continuación con sangría colgante, sin número, o tamaño 24 px solo en esa ronda.
- Wireframes nuevos: pantalla de remate, estado `senalada`, contador de turno de 20 s, cierre con clave de 12 faltas y planilla imprimible.
- Paleta y motivos AguaClara (sección 3).

### Fase 4 — Implementación (Agente 04)
1. `rounds-data.js` con el contenido del taller.
2. `highlighter.js`: palabras clave en minúsculas del taller y funciones (`minimo`, `maximo`, `piso`, `nulo`).
3. `scoring.js`: nueva tabla de puntos, falso positivo −1, rebote, bonus, remate.
4. `state.js`/`sync.js`: fases caza/remate, turno 20 s, estado `senalada` en `getPublicState`.
5. Consola: botones `Caza completa +3`, `Solo línea +1`, `Rebote +2`, `Bonus técnica +1`, `Falso positivo −1`, `Remate +2`.
6. Exportar e imprimir planilla.
7. Eliminar sorteo, R5 y selector IEEE.

### Fase 5 — QA (Agente 05)
- Ensayo cronometrado completo: debe cerrar en ≤ 15:00.
- Comparar línea por línea lo proyectado con el PDF entregado.
- Verificar que una falta `oculta` o `senalada` no filtra la respuesta (la `senalada` muestra la línea, no la entrada).
- 1920×1080 sin scroll en claro y oscuro; abrir por `file://`.

### Prioridad si el tiempo es corto
1. D2 + T1–T4 (contenido del taller visible y correcto).
2. D1 + D3 (tiempos y todos los equipos).
3. D5 + D6 + D9 (puntuación y planilla).
4. D7 + D8 (remates y desempate). Como respaldo pueden leerse en voz alta.
5. Añadidos estéticos.

---

## 3. Añadidos estéticos: código y agua

Respetan `ART.md`: sin animación sobre el pseudocódigo, colores planos, contraste WCAG, redundancia color + ícono + texto y `prefers-reduced-motion`.

### 3.1 Metáfora central: falta = fuga, falla = charco
- **Falta oculta**: gota gris con candado en la barra superior (`F1–F3`).
- **Falta señalada** (rebote abierto): gota a medio llenar con borde punteado.
- **Falta cazada**: gota llena del color del equipo + check.
- **Revelada sin puntos**: gota con ojo.
- En el repaso, cada tarjeta muestra la **fuga** (línea con la falta) junto al **charco** (la factura con el resultado obtenido, sellada "FALLA"). Así se explica visualmente que la falta está en el código y la falla en lo que ve el usuario.

### 3.2 Elementos de pantalla
| Elemento | Propuesta |
|---|---|
| Lobby | Mantener título y botón. Agregar una silueta de onda plana en el borde inferior y el subtítulo "edición AguaClara". |
| Reloj de ronda | Tanque de agua que baja por segundo (cambio de altura, sin ondas), con los umbrales actuales: ámbar < 45 s, rojo < 15 s. |
| Turno de 20 s | Anillo tipo medidor alrededor del color del equipo que tiene la palabra. |
| Especificación | Panel con forma de **factura de Aguas del Páramo** (empresa ficticia del caso): encabezado, número de suscriptor, reglas como "conceptos". |
| Tramos de R1 y R3 | Barra horizontal 0 — 20 — 40 — 200 m³ con los tres tramos en tonos de azul y marcas en los bordes. Refuerza valores límite sin dar la respuesta. |
| Entradas en el repaso | Lecturas mostradas como **odómetro de medidor** (dígitos en cajas) y esperado vs. obtenido como dos colillas de factura. |
| R4 (pagos) | Ícono de candado/escudo en el encabezado para marcar la ronda de seguridad y privacidad. |
| Remate | Pantalla de "pregunta del grifo": ícono de llave de agua y la pregunta grande, sin más elementos. |
| Tabla y podio | Vasos o tanques llenos según el puntaje (transición de 300 ms una sola vez). |
| Tema oscuro | "Agua profunda": fondo azul noche ya existente (`#0B1220`), acentos cian. |

### 3.3 Paleta sugerida (sobre los tokens actuales)
- Acento primario claro `#0369A1` / oscuro `#38BDF8` (agua).
- Tramos: básico `#BAE6FD`, complementario `#38BDF8`, suntuario `#0369A1` (con etiqueta de texto en cada tramo).
- Mantener intactos los 7 colores de equipo y sus contrastes verificados.

### 3.4 Sonido (Web Audio, sin archivos)
- Acierto: "plip" de gota (seno de 880 → 440 Hz en 120 ms).
- Falso positivo: tono grave corto.
- Fin de tiempo: "gorgoteo" (tres pulsos descendentes).
- Remate: campanita.
Todos con `gain ≤ 0.12` y el botón de silencio actual.

### 3.5 Iconos nuevos (SVG locales, `currentColor`)
`drop.svg`, `drop-half.svg`, `faucet.svg`, `meter.svg`, `pipe-leak.svg`, `invoice.svg`, `shield-user.svg`.
