# Game Design Document & Arquitectura Base — "Caza de la falta"

> **Fuente única de verdad funcional, pedagógica y arquitectónica.**  
> Ningún módulo de implementación puede alterar las reglas inmutables, la taxonomía oficial ni los contratos de sincronización y privacidad aquí definidos.

---

## 1. Visión y pilares del juego

### 1.1 Premisa base
**"Caza de la falta"** es una dinámica competitiva presencial para una clase de Ingeniería de Software orientada a distinguir entre **defecto/falta** (error estático en el código) y **falla** (comportamiento observable incorrecto durante la ejecución), aplicando la clasificación **SWEBOK / IEEE 1044 + Cálculo**.

En cada ronda se proyecta una especificación breve y un pseudocódigo corto en español (`12–18` líneas numeradas) que contiene exactamente **3 faltas escondidas**. El primer equipo en identificar correctamente una falta (**número de línea + tipo IEEE**) **y** proponer una **entrada de prueba** que convierta ese defecto en una **falla observable** frente a la especificación gana los puntos de la ronda.

### 1.2 Pilares no negociables
1. **Operación 100% offline (`localhost` y `file://`):** Cero dependencias externas en tiempo de ejecución, cero llamadas de red, cero CDNs, cero fuentes remotas y cero `fetch()` a archivos `.json`.
2. **Privacidad total sin spoilers en el proyector:** La pantalla pública (`proyector.html`) nunca recibe ni almacena en memoria datos de faltas en estado `oculta` (`lineasAfectadas`, `tipoFaltaIEEE`, `descripcionFalta`, `criterioEntradaValida` o `ejemploGuia`).
3. **Fluidez de aula:** Validación privada del expositor en 3 clics (`Equipo → Línea → Tipo IEEE → Confirmar entrada`), respaldo por atajos de teclado, `Deshacer (Ctrl+Z)` y persistencia automática ante recargas accidentales (`F5`).
4. **Legibilidad garantizada en `1920×1080` sin scroll:** Textos acotados, pseudocódigo de máximo `58` caracteres por línea, alto contraste por defecto y redundancia visual (`color + ícono + etiqueta`).

---

## 2. Reglamento oficial y loop de juego

### 2.1 Participantes y dinámica en el aula
- **Total de equipos:** **7 equipos** (`Equipo 1` a `Equipo 7`, nombres editables desde la consola del expositor).
- **Equipos activos por ronda:** En cada ronda regular (`R1`–`R4`) compiten **3 equipos** sorteados al azar antes de revelar el pseudocódigo.
- **Representante al frente:** Cada equipo sorteado envía **1 representante** al frente del salón para anunciar su hallazgo. Si un equipo vuelve a ser sorteado en una ronda posterior, **debe cambiar de representante**.
- **Colaboración libre:** El resto de los integrantes del equipo puede apoyar libremente a su representante desde sus puestos, sin restricción de comunicación ni penalización.

### 2.2 Flujo completo de partida
```text
[lobby] ──(Clic "JUGAR" o iniciar R1)──> [sorteo]
   ^                                          │
   │                                  (Revelar reto)
   │                                          v
[podio] <──(Fin R4 sin empate 1.º)── [cierre: tabla] <── [cierre: repaso] <── [ronda (240 s)]
   │                                                                               ^
   └──(Empate en 1.er lugar)──> [sorteo / preparación R5] ─────────────────────────┘
                                 (Muerte Súbita: 180 s, 1 falta, solo empatados)
```

Secuencia por ronda regular (`R1`–`R4`):
1. **`lobby`:** Proyector minimalista (únicamente título **"CAZA DE LA FALTA"** y botón **"JUGAR"**).
2. **`sorteo`:** Sorteo ponderado de 3 equipos antes de mostrar el código; se proyectan los 3 elegidos y el recordatorio de representante único.
3. **`ronda` (`240 s` / `4 min`):** Se proyectan la especificación, el pseudocódigo numerado y la barra de los 3 equipos activos. Corre el reloj hasta que se descubran las **3 faltas** o expire el tiempo.
4. **`cierre` — Sub-vista A (`repaso`):** Si terminó el tiempo, las faltas no halladas pasan a `reveladaSinPuntos` y se proyectan las 3 tarjetas técnicas (línea, tipo IEEE, defecto y `entrada → salida fallida vs. salida esperada`).
5. **`cierre` — Sub-vista B (`tabla`):** Se proyecta la tabla general de los **7 equipos** ordenada por `puntajeTotal` descendente y `rondasJugadas`.
6. **Cierre del torneo (`podio` o `Muerte Súbita`):** Al concluir la Ronda 4, si existe un único líder pasa a `podio`; si hay empate en el 1.er lugar, se activa la **Ronda 5 (Muerte Súbita)**.

### 2.3 Flujo de validación por intento
1. **Selección en consola:** El representante pide la palabra. El expositor selecciona al **equipo activo** (si no está en `enfriamiento` ni en `topeAlcanzado`), hace clic en la **línea** del pseudocódigo y pulsa el **tipo IEEE**. El reloj puede pausarse (`pausadoPorEvaluacion = true`) mientras el representante expone su entrada de prueba.
2. **Verificación automática de pareja (`línea + tipoFaltaIEEE`):**
   - **No coincide con ninguna falta `oculta`:** La consola informa en privado la causa (*Línea sin falta* o *Tipo IEEE incorrecto*, sin proyectar pistas) y habilita **"Aplicar espera 15 s"**.
   - **Coincide con una falta `oculta`:** La consola muestra en privado `criterioEntradaValida` y `ejemploGuia`. El representante propone una entrada de prueba:
     - **"Entrada válida (Acertar)":** La falta pasa a `descubierta`, se ilumina en el proyector con el badge `F# · TIPO IEEE · Equipo X`, se suman los puntos de la ronda al equipo y se incrementa su contador de faltas en la ronda.
     - **"Entrada no provoca falla (Espera 15 s)":** Se aplica enfriamiento de `15 s` al equipo y la falta permanece `oculta`.

### 2.4 Puntuación, límites y desempate
| Ronda | Dificultad | Duración | Faltas ocultas | Puntos por falta | Tope por equipo en la ronda | Penalización por fallo |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **R1** | Básica | `240 s` (4 min) | 3 (`F1`–`F3`) | **100 pts** | `2` faltas (`2/2`) | `0` pts negativos · espera `15 s` |
| **R2** | Intermedia | `240 s` (4 min) | 3 (`F1`–`F3`) | **150 pts** | `2` faltas (`2/2`) | `0` pts negativos · espera `15 s` |
| **R3** | Avanzada | `240 s` (4 min) | 3 (`F1`–`F3`) | **200 pts** | `2` faltas (`2/2`) | `0` pts negativos · espera `15 s` |
| **R4** | Experta | `240 s` (4 min) | 3 (`F1`–`F3`) | **250 pts** | `2` faltas (`2/2`) | `0` pts negativos · espera `15 s` |
| **R5 (Oculta)** | Muerte Súbita | `180 s` (3 min) | 1 (`F1`) | **100 pts** (desempate) | `1` falta (`1/1`) | `0` pts negativos · espera `15 s` |

Reglas adicionales de control:
- **Sin puntos negativos:** Ningún intento incorrecto resta puntaje.
- **Tope `2/2`:** Si un equipo descubre 2 faltas en una misma ronda, entra automáticamente en estado `topeAlcanzado` durante el resto de esa ronda (solo los otros 2 equipos activos pueden cazar la 3.ª falta).
- **Criterios de desempate:**
  - **Desempate por dificultad (`R4 > R3 > R2 > R1`):** A igualdad de `puntajeTotal`, prevalece quien haya descubierto más faltas en las rondas de mayor dificultad (`R4 > R3 > R2 > R1`), luego menor `rondasJugadas` y menor `id` de equipo para puestos `2.º`–`7.º`.
  - **Empate en 1.er lugar tras R4 → Ronda 5 (Muerte Súbita):** Si persiste empate en el 1.er lugar al concluir la Ronda 4, se dispara la **Ronda 5 (Muerte Súbita, `180 s`, `1` sola falta)** exclusivamente entre los equipos empatados en 1.er lugar; el primero que acierte gana el campeonato.

---

## 3. Algoritmo de sorteo ponderado (`selector.js`)

### 3.1 Entradas y salidas
- **Entrada:** `equipos` (arreglo completo de los 7 objetos `Equipo`) y `rondaActiva` (`1` a `4`; para `5` no hay sorteo aleatorio sino selección directa de los equipos empatados en 1.er lugar).
- **Salida:** Arreglo de exactamente `3` IDs de equipo (`equiposActivosRonda[]`) para R1–R4.

### 3.2 Reglas paso a paso
1. **Agrupación por participación (`rondasJugadas`):**
   - Ordenar los niveles distintos de `rondasJugadas` presentes en los 7 equipos de menor a mayor (`minRondas`, `minRondas + 1`, ...).
   - Iterar nivel por nivel mientras falten cupos por llenar (`cuposFaltantes = 3 - seleccionados.length`):
     - Sea `candidatosNivel` el conjunto de equipos cuyo `rondasJugadas === nivelActual` y que aún no han sido seleccionados.
     - **Caso A (`candidatosNivel.length <= cuposFaltantes`):** Todos los equipos de `candidatosNivel` entran **garantizados** sin sorteo. Se continúa al siguiente nivel de `rondasJugadas`.
     - **Caso B (`candidatosNivel.length > cuposFaltantes`):** Se seleccionan `cuposFaltantes` equipos desde `candidatosNivel` mediante muestreo aleatorio **sin reemplazo**:
       - En **Rondas 1 y 2:** peso uniforme (`peso = 1` para cada candidato).
       - En **Rondas 3 y 4:** muestreo ponderado sin reemplazo usando:
         ```text
         maxPuntajeGrupo = max(c.puntajeTotal para c en candidatosNivel)
         peso(equipo) = (maxPuntajeGrupo + 100) - equipo.puntajeTotal
         ```
2. **Garantía matemática de cobertura al cierre de la Ronda 3:**
   - **R1:** Todos inician con `0` rondas → se sortean `3` equipos con peso uniforme (`quedan 4` con `rondasJugadas = 0`).
   - **R2:** `minRondas = 0` tiene `4` candidatos → se sortean `3` de esos `4` con peso uniforme (`queda 1` con `rondasJugadas = 0`).
   - **R3:** `minRondas = 0` tiene `1` candidato (`<= 3`, entra garantizado). Faltan `2` cupos, que se sortean ponderadamente entre los `6` equipos con `rondasJugadas = 1`. Al finalizar R3, **el 100% de los 7 equipos habrá participado al menos 1 ronda**.
   - **R4:** `minRondas = 1` contiene entre `4` y `5` equipos (según si el equipo que debutó en R3 fue el único con 1 ronda o hubo 1–2 rondas previas); los cupos de R4 se asignan prioritariamente a quienes solo tienen `1` participación y, dentro de ellos, con mayor probabilidad para los de menor `puntajeTotal`.
3. **Caso especial Ronda 5 (Muerte Súbita):**
   - No ejecuta `selector.js` aleatorio: `equiposActivosRonda` contiene directamente los IDs de todos los equipos empatados en el primer lugar al concluir la Ronda 4.

---

## 4. Taxonomía oficial de faltas (SWEBOK / IEEE 1044 + Cálculo)

| Clave técnica (`clave`) | Nombre oficial (`nombre`) | Etiqueta corta UI | Definición operativa (1 línea) |
| :--- | :--- | :--- | :--- |
| `DATOS` | `Datos` | `Datos` | Tipo erróneo, inicialización incorrecta, constante equivocada, lectura/asignación de variable errónea o límite de colección inválido. |
| `LOGICA` | `Lógica` | `Lógica` | Condición booleana invertida, operador relacional o lógico incorrecto (`<` vs `<=`, `Y` vs `O`), rama faltante o flujo de control erróneo. |
| `CALCULO` | `Cálculo/Cómputo` | `Cálculo` | Fórmula aritmética equivocada, precedencia de operadores incorrecta, truncamiento o división por cero no resguardada. |
| `INTERFAZ` | `Interfaz` | `Interfaz` | Parámetros en orden invertido, argumento omitido, firma incompatible o contrato de entrada/salida mal mapeado con la especificación. |
| `DESCRIPCION` | `Descripción` | `Descripción` | Especificación ambigua, comentario o mensaje de salida contradictorio con la regla de negocio que induce una falla observable. |
| `SINTAXIS` | `Sintaxis` | `Sintaxis` | Construcción sintáctica mal formada en el pseudocódigo (delimitador faltante, símbolo inválido o bloque sin cerrar) que impide ejecución válida. |
| `ESTANDAR` | `Estándar` | `Estándar` | Incumplimiento de una regla normativa o convención obligatoria definida explícitamente en el reto (formato, redondeo o identificador exigido). |

> **Criterio pedagógico de selección:** Todo defecto declarado en las rondas debe poder demostrarse mediante una entrada de prueba simple que produzca una **falla observable** (`salidaFallida !== salidaEsperada`) frente a la especificación del reto. Se priorizan defectos ejecutables (`Datos`, `Lógica`, `Cálculo/Cómputo`, `Interfaz`), y cualquier uso de `Descripción`, `Sintaxis` o `Estándar` debe estar anclado a una regla explícita y verificable.

---

## 5. Matriz de diseño de las 4 rondas + Muerte Súbita

### 5.1 Restricciones editoriales y de longitud (obligatorias para `1920×1080`)
- **Contexto:** máximo **2 líneas breves** (≤ `130` caracteres totales).
- **Entradas y salida esperada:** tipos simples aptos para **cálculo mental en clase** (enteros pequeños, decimales de 1–2 cifras, textos cortos, booleanos o listas de `0–4` elementos).
- **Reglas de negocio:** exactamente **3 o 4 viñetas numeradas**, sin ambigüedad.
- **Pseudocódigo:**
  - Rondas `R1`–`R4`: entre **12 y 18 líneas** numeradas (`01`–`18`).
  - Ronda `R5` (Muerte Súbita): entre **10 y 14 líneas** numeradas (`01`–`14`).
  - Longitud horizontal máxima estricta: **58 caracteres por línea** (incluyendo sangría) para garantizar cero saltos de línea a `28–30 px`.
  - Palabras clave reservadas para el resaltador: `ALGORITMO`, `INICIO`, `FIN`, `SI`, `ENTONCES`, `SINO`, `FIN_SI`, `PARA`, `HASTA`, `MIENTRAS`, `HACER`, `FIN_PARA`, `FIN_MIENTRAS`, `RETORNAR`, `Y`, `O`, `NO`.
- **Integridad de faltas:** exactamente **3 faltas** en `R1`–`R4` y **1 falta** en `R5`, con **0 defectos accidentales adicionales**. `descripcionFalta` ≤ `120` caracteres. Cada `ejemploGuia` debe fallar tanto en el código completo como con esa falta aislada.

### 5.2 Matriz progresiva de rondas
| Ronda | Título sugerido / Dominio | Dificultad | Tiempo | Faltas | Pts/Falta | Líneas | Reglas | Tipos de entrada | Foco de defectos y distribución IEEE prevista |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **R1** | Algoritmo cotidiano (tarifa, envío o descuento comercial) | Básica | `240 s` | 3 | `100` | `12–16` | `3` | 1–2 enteros/decimales + 1 booleano | Defectos directos en ramas y fórmula base. Sugeridos: `Datos`, `Lógica`, `Cálculo/Cómputo`. |
| **R2** | Reglas con umbrales (calificación, recargo o nómina simple) | Intermedia | `240 s` | 3 | `150` | `14–17` | `3–4` | 2 enteros o decimales cortos + texto corto | Condiciones de frontera (`<` vs `<=`), inicialización de acumulador y fórmula. Sugeridos: `Lógica`, `Datos`, `Cálculo/Cómputo` (o `Descripción`). |
| **R3** | Recorridos y validación (listas de 0–4 elementos, inventario o notas) | Avanzada | `240 s` | 3 | `200` | `15–18` | `4` | Lista corta (`0–4` ítems) + umbral entero | Ciclos, límites de índice, lógica compuesta `Y`/`O` y contrato de llamada. Sugeridos: `Lógica`, `Cálculo/Cómputo`, `Interfaz` (o `Estándar`). |
| **R4** | Estado compartido y casos límite (reservas, cupos o promedio ponderado) | Experta | `240 s` | 3 | `250` | `16–18` | `4` | Lista (`0–4` ítems) + banderas/enteros | Casos extremos (lista vacía, división por cero, precedencia, orden de parámetros). Sugeridos: `Interfaz`, `Cálculo/Cómputo`, `Datos` (o `Lógica`). |
| **R5** | Muerte Súbita (evaluación sutil de estado o frontera oculta) | Desempate | `180 s` | 1 | `100` | `10–14` | `3` | 2 parámetros simples o lista de `2–3` ítems | 1 sola falta de alta sutileza (p. ej. cortocircuito/precedencia/parámetro invertido) demostrable mentalmente. |

---

## 6. Arquitectura técnica y contratos de datos

### 6.1 Stack y compatibilidad offline
- **Tecnologías:** HTML5 + CSS3 + JavaScript ES6+ Vanilla. Cero compiladores, cero bundlers, cero CDNs.
- **Compatibilidad `localhost` y `file://`:**
  - Toda la data estática (`catalogs.js`, `rounds-data.js`, `teams-data.js`) se declara como objetos JS bajo el espacio de nombres `window.CazaApp` (nunca se lee por `fetch()` a `.json` para evitar bloqueos CORS en `file://`).
  - Los scripts se cargan de forma ordenada con `<script defer src="...">` o `<script src="...">` clásicos (sin `type="module"` para permitir ejecución directa por doble clic en `index.html` bajo `file://` en Chrome/Edge/Firefox).
  - `proyector.html` nunca importa `rounds-data.js`, `scoring.js`, `selector.js` ni `presenter-controller.js`.
  - Cero URLs `http://` o `https://` en HTML, CSS o JS.

### 6.2 Árbol de carpetas definitivo
```text
caza_error/
├── index.html                      # Consola privada del expositor (>= 1366x768)
├── proyector.html                  # Vista pública proyectada (1920x1080 sin scroll)
├── assets/
│   ├── fonts/                      # Fuentes .woff2 locales (sans + mono)
│   └── icons/                      # Íconos SVG locales (y/o sprites inline)
├── css/
│   ├── tokens.css                  # Design tokens (Claro/Oscuro, 7 equipos, sintaxis, escala)
│   ├── presenter.css               # Estilos de la consola del expositor
│   └── projector.css               # Estilos bloqueados a 100vw x 100vh para 1920x1080
├── js/
│   ├── data/
│   │   ├── catalogs.js             # TIPOS_FALTA_IEEE y constantes del juego
│   │   ├── rounds-data.js          # 4 rondas regulares + 1 ronda Muerte Súbita
│   │   └── teams-data.js           # 7 equipos iniciales y paleta asignada
│   ├── core/
│   │   ├── state.js                # Modelo EstadoPartida, localStorage y pila Deshacer (<= 20)
│   │   ├── sync.js                 # BroadcastChannel + respaldo postMessage + getPublicState()
│   │   ├── selector.js             # Algoritmo de sorteo ponderado de 3 equipos
│   │   ├── scoring.js              # Puntuación, tope 2/2, enfriamientos 15 s y desempates
│   │   ├── highlighter.js          # Resaltador propio de pseudocódigo en español
│   │   └── audio.js                # Efectos de audio Web Audio API (4 sonidos silenciables)
│   └── views/
│       ├── presenter-controller.js # Controlador de consola y validación privada
│       └── projector-renderer.js   # Renderizador de las 5 pantallas públicas sanitizadas
└── docs/
    ├── GDD.md                      # Documento fuente de verdad de diseño y arquitectura
    ├── ART.md                      # Documento fuente de verdad visual y UI/UX
    ├── ARCHITECTURE.md             # Contratos técnicos ejecutables (Fase 1)
    ├── ROUNDS.md                   # Banco completo validado de 5 rondas (Fase 1)
    ├── guia-expositor.md           # Guía operativa, reglamento de 1 página y Plan B
    └── QA-REPORT.md                # Reportes de gate (05) y checklist pre-clase
```

### 6.3 Contrato de sincronización sanitizada (`sync.js`)
- **Canal primario:** `BroadcastChannel('caza-de-la-falta')`.
- **Canal respaldo automático para `file://`:** `window.open('proyector.html', 'CazaProyector')` conservando referencia de ventana + `proyectorWindow.postMessage(envelope, '*')`, con deduplicación por `msgId`.
- **Sobre y eventos cerrados:** Todo mensaje usa `{ type, msgId, timestamp, payload }`, con los 5 eventos: `STATE_SYNC`, `SORT_ANIMATION`, `PING`, `PONG` y `PROJECTOR_START_CLICK`.
- **Regla de sanitización obligatoria (`getPublicState(state)`):**
  Antes de emitir cualquier mensaje hacia `proyector.html`, `sync.js` transforma `state` mediante `getPublicState(state)`:
  - Para cada `falta` de la ronda actual:
    - Si `falta.estado === 'oculta'`: **se omiten completamente** `lineasAfectadas`, `tipoFaltaIEEE`, `descripcionFalta`, `criterioEntradaValida`, `ejemploGuia` y `equipoGanadorId`. El objeto público viaja estrictamente como `{ id, estado: 'oculta' }`.
    - Si `falta.estado === 'descubierta'` o `'reveladaSinPuntos'`: se exponen `{ id, estado, lineasAfectadas, tipoFaltaIEEE, descripcionFalta, ejemploGuia, equipoGanadorId }`, pero **nunca** `criterioEntradaValida` (regla privada del expositor).
  - En `proyector.html` **no se importa `rounds-data.js`** ni se lee el `localStorage` privado del expositor sin pasar por `getPublicState`: el proyector renderiza exclusivamente el payload sanitizado recibido por `sync.js` (`STATE_SYNC`).

### 6.4 Esquema de entidades
- **`TIPOS_FALTA_IEEE` (`catalogs.js`):**
  Arreglo de 7 objetos `{ clave, nombre, etiquetaCorta, descripcion }` para las claves `DATOS`, `LOGICA`, `CALCULO`, `INTERFAZ`, `DESCRIPCION`, `SINTAXIS`, `ESTANDAR`.
- **`Ronda` (`rounds-data.js`):**
  ```js
  {
    numero: 1,                  // 1..4 (5 = Muerte Súbita)
    titulo: "...",
    dificultad: "Básica",       // Básica | Intermedia | Avanzada | Experta | Muerte Súbita
    puntosPorFalta: 100,        // 100 | 150 | 200 | 250 | 100 (R5)
    tiempoLimiteSeg: 240,       // 240 (R1-R4) | 180 (R5)
    especificacion: {
      contexto: "...",          // máx. 2 líneas
      entradas: "...",
      salidaEsperada: "...",
      reglas: ["1. ...", "2. ...", "3. ..."] // 3 o 4 reglas numeradas
    },
    lineasPseudocodigo: ["...", "..."],      // 12-18 líneas (10-14 en R5), <= 58 chars/línea
    faltas: [/* 3 objetos Falta en R1-R4; 1 en R5 */]
  }
  ```
- **`Falta` (`rounds-data.js`):**
  ```js
  {
    id: "F1",                   // "F1" | "F2" | "F3" (solo "F1" en R5)
    lineasAfectadas: [7],       // números de línea 1-indexados
    tipoFaltaIEEE: "LOGICA",    // clave exacta de TIPOS_FALTA_IEEE (DATOS..ESTANDAR)
    descripcionFalta: "...",    // máx. 120 caracteres
    criterioEntradaValida: "...", // privado del expositor
    ejemploGuia: {
      entrada: "...",
      salidaEsperada: "...",
      salidaFallida: "..."
    },
    estado: "oculta",           // "oculta" | "descubierta" | "reveladaSinPuntos"
    equipoGanadorId: null       // 1..7 o null
  }
  ```
- **`Equipo` (`teams-data.js`):**
  ```js
  {
    id: 1,                      // 1..7
    nombre: "Equipo 1",         // editable en consola
    color: "#1D4ED8",           // token de color asignado
    puntajeTotal: 0,
    rondasJugadas: 0,
    faltasPorRonda: [0, 0, 0, 0] // conteo R1..R4 (R5 se controla en faltasEnRondaPorEquipo)
  }
  ```
- **`EstadoPartida` (`state.js`):**
  ```js
  {
    version: 1,
    pantallaActual: "lobby",    // "lobby" | "sorteo" | "ronda" | "cierre" | "podio"
    subVistaCierre: "repaso",   // "repaso" | "tabla" (aplica cuando pantallaActual === "cierre")
    rondaActiva: 1,             // 1..5
    equipos: [/* 7 Equipo */],
    equiposActivosRonda: [],    // [id1, id2, id3] en R1-R4; empatados en R5
    faltasEstadoPorRonda: {},   // { [rondaNum]: { [faltaId]: { estado, equipoGanadorId } } }
    faltasEnRondaPorEquipo: {}, // { [equipoId]: 0..2 } (0..1 en R5)
    enfriamientos: {},          // { [equipoId]: timestampFinMs } (15000 ms)
    temporizador: {
      restanteSeg: 240,         // entero en segundos; derivado de Date.now() mientras corre
      corriendo: false,
      pausadoPorEvaluacion: false,
      ultimoInicioMs: null      // timestamp base para cálculo sin deriva
    },
    temaVisual: "claro",        // "claro" | "oscuro"
    sonidoActivo: true,
    historialAcciones: []       // pila de snapshots para Deshacer (máximo: 20, sin ticks)
  }
  ```

### 6.5 Persistencia, temporizador y pila `Deshacer`
- **Persistencia (`localStorage`):** Cada mutación de estado serializa `EstadoPartida` bajo la clave **`caza_falta_state_v1`**. Al recargar (`F5`), la consola restaura el estado, recalcula `temporizador.restanteSeg` si estaba corriendo y re-emite `getPublicState(state)` al proyector. El reinicio completo de partida requiere confirmación explícita.
- **Pila `Deshacer` (`Ctrl+Z`):** Almacena hasta **`20` instantáneas** previas a acciones mutadoras discretas (acierto, espera `15 s`, revelar faltas, cambio de pantalla, sorteo, ajuste `+30 s` o edición de equipo), **sin registrar ticks del reloj**.
- **Temporizador sin deriva:** Calcula el tiempo restante con `Date.now()` respecto a `ultimoInicioMs` (en lugar de acumular errores con `setInterval`), pausando con fidelidad al evaluar intentos.

---

## 7. Glosario cerrado de estados y terminología

### 7.1 Pantallas del sistema (`pantallaActual`)
| Identificador exacto | Nombre legible | Descripción |
| :--- | :--- | :--- |
| `lobby` | Lobby | Pantalla inicial minimalista: solo título `"CAZA DE LA FALTA"` y botón `"JUGAR"`. |
| `sorteo` | Sorteo Pre-Ronda | Revelación de los 3 equipos sorteados y recordatorio de rotación de representante. |
| `ronda` | Vista de Ronda | Vista principal en 2 columnas (`especificación` + `pseudocódigo` + `3 equipos activos`). Se reutiliza en R5 (Muerte Súbita). |
| `cierre` | Cierre de Ronda | Sub-vista A (`subVistaCierre: "repaso"`): repaso técnico de las 3 faltas; Sub-vista B (`"tabla"`): tabla general de los 7 equipos. |
| `podio` | Podio Final | Clasificación final (1.º–3.º destacados + 4.º–7.º compactos) o acceso a Muerte Súbita si hay empate en 1.er lugar. |

### 7.2 Estados de falta (`Falta.estado`)
| Estado exacto | Significado operativo | Visibilidad en `proyector.html` |
| :--- | :--- | :--- |
| `oculta` | Falta aún no descubierta en la ronda actual. | Cápsula `F#` neutra/oculta; sin líneas, tipo ni pistas en el DOM o payload. |
| `descubierta` | Falta identificada + entrada válida confirmada por un equipo. | Cápsula marcada + líneas iluminadas con color del equipo + badge `F# · TIPO IEEE · Equipo X`. |
| `reveladaSinPuntos` | Falta no hallada al acabar el tiempo y revelada para repaso técnico. | Cápsula marcada como no cazada + explicación técnica en cierre sin sumar puntos. |

### 7.3 Estados de equipo en ronda (derivados en UI)
| Estado exacto | Condición | Regla operativa |
| :--- | :--- | :--- |
| `activo` | En `equiposActivosRonda`, sin enfriamiento vigente y bajo el tope (`< 2` en R1–R4; `< 1` en R5). | Puede pedir la palabra y someter intento. |
| `enfriamiento` | `enfriamientos[equipoId] > Date.now()`. | Bloqueado `15 s` tras intento fallido; cuenta regresiva visible (anulable manualmente en consola). |
| `topeAlcanzado` | `faltasEnRondaPorEquipo[equipoId] >= 2` (o `>= 1` en R5). | Ha alcanzado el límite de faltas en la ronda actual y no puede volver a puntuar hasta la siguiente ronda. |

### 7.4 Terminología técnica SWEBOK (uso estricto en aula y UI)
- **Error (equivocación humana):** Acción humana que introduce un defecto al redactar el algoritmo.
- **Defecto / Falta (`fault`):** Manifestación estática incorrecta en una o más líneas del pseudocódigo (clasificable bajo `TIPOS_FALTA_IEEE`).
- **Falla (`failure`):** Desviación observable entre la `salidaFallida` producida por una entrada de prueba concreta y la `salidaEsperada` por la especificación.

### 7.5 Atajos de teclado oficiales (Consola del Expositor)
| Atajo | Acción | Alcance / Nota |
| :--- | :--- | :--- |
| `Espacio` / `P` | Iniciar / Pausar / Reanudar reloj | No se dispara si el foco está en un `<input>` editable (ej. nombre de equipo). |
| `S` | Ejecutar sorteo pre-ronda / avanzar sorteo | Disponible en pantallas `lobby`, `sorteo` y transición desde `cierre`. |
| `1`, `2`, `3` | Seleccionar equipo activo `1`, `2` o `3` | Atajo exclusivo de consola para agilizar el paso 1 de validación. |
| `M` | Alternar / proyectar Marcador general (`tabla`) | Facilita consulta rápida del tablero o cambio en Plan B (pantalla duplicada). |
| `Ctrl+Z` | Deshacer última acción | Restaura el snapshot anterior de `historialAcciones` (máximo 20 instantáneas, sin ticks). |
| `Esc` | Limpiar selección actual en consola | Cancela equipo/línea/tipo seleccionados sin afectar el marcador. |
| `F11` | Pantalla completa del navegador | Uso recomendado en `proyector.html` sobre la segunda pantalla extendida. |
