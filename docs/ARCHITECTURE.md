# Arquitectura Técnica y Contratos de Datos — "Caza de la falta"

> **Documento congelado de Fase 1 (Agente 01: Arquitecto de Software y Datos).**  
> Especifica el árbol definitivo de archivos, la estrategia 100% offline compatible con `file://` y `localhost`, los esquemas de entidades, el contrato de sincronización sanitizada, el algoritmo de sorteo ponderado y las reglas de puntuación.

---

## 1. Árbol de carpetas y carga sin CORS (100% offline)

### 1.1 Restricciones de entorno y espacio de nombres único
- **Zero-network:** Prohibida cualquier URL `http://` o `https://`, fuentes remotas, CDNs o llamadas `fetch()` / `XMLHttpRequest`.
- **Compatibilidad `file://` y `localhost`:** No se utiliza `<script type="module">` (que dispara errores CORS al abrir HTML desde disco con `file://` en Chrome/Edge). Todos los módulos se cargan mediante etiquetas `<script defer src="...">` clásicas y se registran bajo un único espacio de nombres global: **`window.CazaApp`**.
- **Aislamiento de respuestas:** `proyector.html` **nunca** importa `rounds-data.js`, `scoring.js`, `selector.js` ni `presenter-controller.js`, y nunca lee las respuestas ocultas del `localStorage` del expositor.

### 1.2 Árbol definitivo de archivos
```text
caza_error/
├── index.html                      # Consola privada del expositor (>= 1366x768)
├── proyector.html                  # Vista pública proyectada (1920x1080 sin scroll)
├── assets/
│   ├── fonts/                      # Fuentes .woff2 locales (sans + JetBrains Mono)
│   └── icons/                      # Íconos SVG locales (24x24, currentColor)
├── css/
│   ├── tokens.css                  # Design tokens (Claro/Oscuro, 7 equipos, sintaxis, escala)
│   ├── presenter.css               # Estilos de consola del expositor
│   └── projector.css               # Estilos de proyección (100vw x 100vh, overflow: hidden)
├── js/
│   ├── data/
│   │   ├── catalogs.js             # TIPOS_FALTA_IEEE y constantes globales
│   │   ├── teams-data.js           # 7 equipos por defecto y paleta de colores
│   │   └── rounds-data.js          # 4 rondas regulares + 1 Muerte Súbita (SOLO index.html)
│   ├── core/
│   │   ├── state.js                # EstadoPartida, persistencia localStorage y pila Deshacer
│   │   ├── sync.js                 # BroadcastChannel + respaldo postMessage + getPublicState()
│   │   ├── selector.js             # Algoritmo de sorteo ponderado de 3 equipos
│   │   ├── scoring.js              # Puntuación, tope 2/2, enfriamientos 15 s y desempates
│   │   ├── highlighter.js          # Resaltador propio de pseudocódigo en español
│   │   └── audio.js                # Generador Web Audio API (4 efectos silenciables)
│   └── views/
│       ├── presenter-controller.js # Controlador de consola y validación privada
│       └── projector-renderer.js   # Renderizador de las 5 pantallas públicas sanitizadas
└── docs/
    ├── GDD.md                      # Documento fuente de verdad de reglas y diseño
    ├── ART.md                      # Documento fuente de verdad visual y UI/UX
    ├── ARCHITECTURE.md             # Contratos ejecutables (este documento)
    ├── ROUNDS.md                   # Banco validado de 5 rondas (13 faltas con trazas)
    ├── guia-expositor.md           # Guía condensada (1 página) y respaldo de respuestas
    └── QA-REPORT.md                # Reportes de gate (Agente 05) y checklist pre-clase
```

### 1.3 Orden estricto de carga de scripts

**En `index.html` (Expositor):**
1. `js/data/catalogs.js`
2. `js/data/teams-data.js`
3. `js/data/rounds-data.js`
4. `js/core/highlighter.js`
5. `js/core/selector.js`
6. `js/core/scoring.js`
7. `js/core/state.js`
8. `js/core/sync.js`
9. `js/core/audio.js`
10. `js/views/presenter-controller.js`

**En `proyector.html` (Proyector — sin datos privados):**
1. `js/data/catalogs.js`
2. `js/core/highlighter.js`
3. `js/core/sync.js`
4. `js/views/projector-renderer.js`

---

## 2. Contrato de sincronización Expositor ↔ Proyector (`sync.js`)

### 2.1 Estrategia de doble canal
1. **Canal primario:** `new BroadcastChannel('caza-de-la-falta')` (operativo en `localhost` y en navegadores modernos bajo mismo origen).
2. **Canal respaldo automático para `file://`:** La consola abre el proyector mediante `window.open('proyector.html', 'CazaProyector')` y guarda la referencia `projectorWindow`. Cada emisión intenta enviar por `BroadcastChannel` **y** por `projectorWindow.postMessage(envelope, '*')` (cuando `projectorWindow && !projectorWindow.closed`). En `proyector.html`, si existe `window.opener && !window.opener.closed`, las respuestas hacia la consola también se envían por ambos canales, deduplicando por `msgId`.

### 2.2 Eventos cerrados del protocolo
Todo mensaje intercambiado sigue el sobre:
```js
{
  type: "STATE_SYNC", // "STATE_SYNC" | "SORT_ANIMATION" | "PING" | "PONG" | "PROJECTOR_START_CLICK"
  msgId: "1733100000000-42",
  timestamp: 1733100000000,
  payload: {}
}
```

| Evento | Emisor → Receptor | Propósito | Payload |
| :--- | :--- | :--- | :--- |
| `STATE_SYNC` | Expositor → Proyector | Sincroniza el estado público sanitizado completo tras cualquier mutación o respuesta a `PING`. | Objeto retornado por `getPublicState(state)` |
| `SORT_ANIMATION` | Expositor → Proyector | Dispara la animación breve (`2–3 s`) de revelado de los 3 equipos sorteados en pantalla `sorteo`. | `{ rondaActiva, candidatosIds: [1..7], seleccionadosIds: [id1, id2, id3], duracionMs: 2400 }` |
| `PING` | Proyector ↔ Expositor | Verifica enlace vivo y solicita sincronización inicial al abrir `proyector.html`. | `{ origen: "projector" \| "presenter" }` |
| `PONG` | Expositor ↔ Proyector | Confirma canal operativo (tras `PING` del proyector, el expositor emite inmediatamente `STATE_SYNC`). | `{ origen: "presenter" \| "projector" }` |
| `PROJECTOR_START_CLICK` | Proyector → Expositor | Notifica clic en el botón **"JUGAR"** del Lobby (soporte para pantalla única o Plan B). | `{ accion: "INICIAR_DESDE_LOBBY" }` |

### 2.3 Función obligatoria de sanitización: `getPublicState(state)`
Antes de emitir `STATE_SYNC` (o guardar un respaldo público), `sync.js` ejecuta `getPublicState(state)` bajo el principio de **cero fugas de respuestas ocultas**:

```js
function getPublicState(state, rondaActual) {
  const estadoFaltasRonda = (rondaActual && state.faltasEstadoPorRonda && state.faltasEstadoPorRonda[rondaActual.numero]) || {};
  const faltasPublicas = (rondaActual ? rondaActual.faltas : []).map((falta) => {
    const estadoVivo = estadoFaltasRonda[falta.id] || {};
    const estado = estadoVivo.estado || falta.estado || "oculta";
    const equipoGanadorId = estadoVivo.equipoGanadorId !== undefined ? estadoVivo.equipoGanadorId : falta.equipoGanadorId;

    if (estado === "oculta") {
      return {
        id: falta.id,
        estado: "oculta"
      };
    }
    return {
      id: falta.id,
      estado: estado, // "descubierta" | "reveladaSinPuntos"
      lineasAfectadas: [...falta.lineasAfectadas],
      tipoFaltaIEEE: falta.tipoFaltaIEEE,
      descripcionFalta: falta.descripcionFalta,
      ejemploGuia: {
        entrada: falta.ejemploGuia.entrada,
        salidaEsperada: falta.ejemploGuia.salidaEsperada,
        salidaFallida: falta.ejemploGuia.salidaFallida
      },
      equipoGanadorId: equipoGanadorId
    };
  });

  return {
    pantallaActual: state.pantallaActual,
    subVistaCierre: state.subVistaCierre,
    rondaActiva: state.rondaActiva,
    temaVisual: state.temaVisual,
    equipos: state.equipos.map((eq) => ({
      id: eq.id,
      nombre: eq.nombre,
      color: eq.color,
      puntajeTotal: eq.puntajeTotal,
      rondasJugadas: eq.rondasJugadas,
      faltasPorRonda: [...eq.faltasPorRonda]
    })),
    equiposActivosRonda: [...state.equiposActivosRonda],
    faltasEnRondaPorEquipo: { ...state.faltasEnRondaPorEquipo },
    enfriamientos: { ...state.enfriamientos },
    temporizador: {
      restanteSeg: state.temporizador.restanteSeg,
      corriendo: state.temporizador.corriendo,
      pausadoPorEvaluacion: state.temporizador.pausadoPorEvaluacion,
      ultimoInicioMs: state.temporizador.ultimoInicioMs
    },
    rondaPublica: rondaActual ? {
      numero: rondaActual.numero,
      titulo: rondaActual.titulo,
      dificultad: rondaActual.dificultad,
      puntosPorFalta: rondaActual.puntosPorFalta,
      tiempoLimiteSeg: rondaActual.tiempoLimiteSeg,
      especificacion: {
        contexto: rondaActual.especificacion.contexto,
        entradas: rondaActual.especificacion.entradas,
        salidaEsperada: rondaActual.especificacion.salidaEsperada,
        reglas: [...rondaActual.especificacion.reglas]
      },
      lineasPseudocodigo: [...rondaActual.lineasPseudocodigo],
      faltas: faltasPublicas
    } : null
  };
}
```
> **Garantía de contrato:** Para cualquier falta con `estado === 'oculta'`, el payload público contiene **exclusivamente** `{ id, estado: 'oculta' }`. Nunca incluye `lineasAfectadas`, `tipoFaltaIEEE`, `descripcionFalta`, `criterioEntradaValida` ni `ejemploGuia`. Además, `criterioEntradaValida` y `historialAcciones` jamás salen de la consola del expositor.

---

## 3. Esquema exacto de datos y catálogo IEEE

### 3.1 Catálogo cerrado de 7 tipos IEEE (`js/data/catalogs.js`)
`window.CazaApp.TIPOS_FALTA_IEEE` es un arreglo inmutable de 7 objetos con claves en mayúsculas sin tildes y nombres oficiales:

| `clave` (ID exacto) | `nombre` (Oficial) | `etiquetaCorta` | `descripcion` (1 línea) |
| :--- | :--- | :--- | :--- |
| `DATOS` | `Datos` | `Datos` | Variable mal inicializada, constante errónea, lectura incorrecta o tipo/límite inválido. |
| `LOGICA` | `Lógica` | `Lógica` | Condición invertida, operador relacional o lógico incorrecto, rama errónea o flujo fallido. |
| `CALCULO` | `Cálculo/Cómputo` | `Cálculo` | Fórmula aritmética errónea, precedencia incorrecta o divisor/operación matemática inválida. |
| `INTERFAZ` | `Interfaz` | `Interfaz` | Parámetros invertidos, firma incompatible o desajuste de contrato entre especificación y código. |
| `DESCRIPCION` | `Descripción` | `Descripción` | Especificación, mensaje o etiqueta contradictoria con la regla de negocio que produce falla. |
| `SINTAXIS` | `Sintaxis` | `Sintaxis` | Construcción sintáctica mal formada o delimitador faltante que impide la ejecución válida. |
| `ESTANDAR` | `Estándar` | `Estándar` | Incumplimiento de una regla normativa o convención obligatoria definida en el reto. |

### 3.2 Esquemas de entidades (`teams-data.js`, `rounds-data.js`, `state.js`)

#### `Equipo` (`teams-data.js`)
Sin listas de alumnos ni registro individual de representantes (la rotación de representante se recuerda visualmente en la pantalla `sorteo`).
```js
{
  id: 1,                       // entero 1..7
  nombre: "Equipo 1",          // string editable desde la consola
  color: "#1D4ED8",            // token hex base (Modo Claro)
  puntajeTotal: 0,             // entero >= 0
  rondasJugadas: 0,            // entero >= 0 (solo incrementado en R1-R4; R5 no altera sorteo)
  faltasPorRonda: [0, 0, 0, 0] // índice 0..3 corresponde a R1..R4
}
```

#### `Falta` (`rounds-data.js`)
```js
{
  id: "F1",                    // "F1" | "F2" | "F3" ("F1" en R5)
  lineasAfectadas: [5],        // arreglo de enteros 1-indexados (ej. [5] o [9, 10])
  tipoFaltaIEEE: "LOGICA",     // una de las 7 claves exactas de TIPOS_FALTA_IEEE
  descripcionFalta: "...",     // <= 120 caracteres
  criterioEntradaValida: "...",// regla privada del expositor
  ejemploGuia: {
    entrada: "...",
    salidaEsperada: "...",
    salidaFallida: "..."
  },
  estado: "oculta",            // "oculta" | "descubierta" | "reveladaSinPuntos"
  equipoGanadorId: null        // 1..7 o null
}
```

#### `Ronda` (`rounds-data.js`)
```js
{
  numero: 1,                   // 1..5 (5 = Muerte Súbita)
  titulo: "...",
  dificultad: "Básica",        // "Básica" | "Intermedia" | "Avanzada" | "Experta" | "Muerte Súbita"
  puntosPorFalta: 100,         // 100 | 150 | 200 | 250 | 100 (R5)
  tiempoLimiteSeg: 240,        // 240 (R1-R4) | 180 (R5)
  especificacion: {
    contexto: "...",           // máx. 2 líneas breves
    entradas: "...",
    salidaEsperada: "...",
    reglas: ["1. ...", "2. ...", "3. ..."] // 3 o 4 reglas numeradas
  },
  lineasPseudocodigo: ["...", "..."], // 12-18 líneas en R1-R4; 10-14 en R5; <= 58 chars/línea
  faltas: [/* 3 Falta en R1-R4; 1 Falta en R5 */]
}
```

#### `EstadoPartida` (`state.js`)
```js
{
  version: 1,
  pantallaActual: "lobby",     // "lobby" | "sorteo" | "ronda" | "cierre" | "podio"
  subVistaCierre: "repaso",    // "repaso" | "tabla"
  rondaActiva: 1,              // 1..5
  equipos: [/* 7 Equipo */],
  equiposActivosRonda: [],     // [id1, id2, id3] en R1-R4; empatados en R5
  faltasEstadoPorRonda: {      // estado mutable por ronda: { [rondaNum]: { [faltaId]: { estado, equipoGanadorId } } }
    1: { F1: { estado: "oculta", equipoGanadorId: null }, F2: { estado: "oculta", equipoGanadorId: null }, F3: { estado: "oculta", equipoGanadorId: null } }
    // ... R2..R5
  },
  faltasEnRondaPorEquipo: {},  // { [equipoId]: 0..2 } (0..1 en R5)
  enfriamientos: {},           // { [equipoId]: timestampFinMs }
  temporizador: {
    restanteSeg: 240,
    corriendo: false,
    pausadoPorEvaluacion: false,
    ultimoInicioMs: null
  },
  temaVisual: "claro",         // "claro" | "oscuro"
  sonidoActivo: true,
  historialAcciones: []        // hasta 20 instantáneas previas (sin ticks del reloj)
}
```

### 3.3 Persistencia y pila `Deshacer` (`state.js`)
- **Clave de almacenamiento:** `localStorage.setItem('caza_falta_state_v1', JSON.stringify(state))`.
- **Qué se persiste:** Todo `EstadoPartida` serializable; al recargar (`F5`), si `temporizador.corriendo === true`, se recalcula `restanteSeg = Math.max(0, restanteBase - Math.floor((Date.now() - ultimoInicioMs) / 1000))` y se re-emite `STATE_SYNC`.
- **Pila `Deshacer` (`Ctrl+Z`):** Capacidad máxima **`MAX_UNDO = 20`** instantáneas (`historialAcciones.slice(-20)`). Solo se apila snapshot antes de mutaciones discretas de partida (sorteo, acierto, espera `15 s`, anular espera, revelar faltas pendientes, cambio de pantalla, `+30 s` o edición de equipo). **Nunca** se apilan los ticks periódicos de actualización visual del reloj.
- **Reinicio seguro:** Limpia `caza_falta_state_v1` únicamente tras `window.confirm(...)` explícito del expositor.

---

## 4. Algoritmo de sorteo ponderado (`selector.js`)

### 4.1 Especificación ejecutable (`seleccionarEquiposRonda(equipos, rondaActiva)`)
1. **Caso Ronda 5 (Muerte Súbita):** No sortea aleatoriamente; retorna los IDs de los equipos empatados en el 1.er lugar tras la Ronda 4.
2. **Paso 1 — Prioridad por participación (`rondasJugadas`):**
   - Agrupar los 7 equipos por su valor de `rondasJugadas` en orden ascendente (`nivel`).
   - Mientras `seleccionados.length < 3`:
     - Sea `candidatos` el arreglo de equipos del siguiente `nivel` aún no seleccionados.
     - Si `candidatos.length <= (3 - seleccionados.length)`: todos los miembros de `candidatos` entran **garantizados** sin sorteo.
     - Si `candidatos.length > (3 - seleccionados.length)`: pasar al **Paso 2** para elegir los `cupos = 3 - seleccionados.length` equipos faltantes desde `candidatos`.
3. **Paso 2 — Muestreo aleatorio sin reemplazo por ronda:**
   - **Rondas 1 y 2:** Peso uniforme (`peso = 1`) para todo candidato elegible.
   - **Rondas 3 y 4:** Muestreo aleatorio ponderado **sin reemplazo** recalculando en cada extracción:
     ```js
     const maxPuntajeGrupo = Math.max(...pool.map((e) => e.puntajeTotal));
     // Cada candidato tiene peso positivo >= 100
     const peso = (maxPuntajeGrupo + 100) - equipo.puntajeTotal;
     ```
     Se selecciona con probabilidad proporcional a `peso / sum(pesos)` y se remueve al elegido del `pool` antes de extraer el siguiente cupo.

### 4.2 Demostración matemática de cobertura en Ronda 3
- **Inicio (antes de R1):** Los `7` equipos tienen `rondasJugadas = 0`.
- **Ronda 1:** Nivel mínimo `0` (`7` candidatos > `3` cupos) → salen `3` equipos. Quedan **`4` equipos con `0` rondas** y `3` con `1`.
- **Ronda 2:** Nivel mínimo `0` (`4` candidatos > `3` cupos) → salen `3` de esos `4` con peso uniforme. Queda **`1` equipo con `0` rondas**, `6` con `1`.
- **Ronda 3:** Nivel mínimo `0` tiene **`1` candidato** (`1 <= 3` cupos) → entra **garantizado** como primer seleccionado. Los `2` cupos restantes se sortean de forma ponderada entre los `6` equipos de nivel `1`.
- **Conclusión:** Al iniciar la Ronda 3, los `7` equipos suman `3 + 3 + 3 = 9` participaciones distribuidas de manera que el equipo rezagado entra obligatoriamente en R3, garantizando en el **100% de las partidas** que los **7 equipos hayan jugado al menos 1 ronda** al concluir la Ronda 3.

---

## 5. Reglas de puntuación, enfriamiento y desempate (`scoring.js`)

### 5.1 Constantes de puntuación y tiempos
| Parámetro | R1 | R2 | R3 | R4 | R5 (Muerte Súbita) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `puntosPorFalta` | `100` | `150` | `200` | `250` | `100` (solo desempate 1.º) |
| `tiempoLimiteSeg` | `240` (`04:00`) | `240` (`04:00`) | `240` (`04:00`) | `240` (`04:00`) | `180` (`03:00`) |
| `topeFaltasEquipoRonda` | `2` (`2/2`) | `2` (`2/2`) | `2` (`2/2`) | `2` (`2/2`) | `1` (`1/1`) |
| `penalizacionFalloPts` | `0` | `0` | `0` | `0` | `0` |
| `enfriamientoMs` | `15000` (`15 s`) | `15000` (`15 s`) | `15000` (`15 s`) | `15000` (`15 s`) | `15000` (`15 s`) |

### 5.2 Reglas de validación y enfriamiento
1. Un equipo activo puede someter intento solo si:
   - Pertenece a `equiposActivosRonda`.
   - `faltasEnRondaPorEquipo[equipoId] < topeFaltasEquipoRonda`.
   - `!enfriamientos[equipoId] || Date.now() >= enfriamientos[equipoId]`.
2. **Acierto válido:** Marca la falta como `descubierta`, asigna `equipoGanadorId`, suma `puntosPorFalta` a `equipo.puntajeTotal`, incrementa `faltasPorRonda[rondaIdx]` (en R1–R4) y `faltasEnRondaPorEquipo[equipoId]`. Si todas las faltas de la ronda quedan `descubierta`, detiene el reloj y habilita transición a `cierre` (`repaso`) o `podio` (en R5).
3. **Intento fallido (línea errónea, tipo IEEE erróneo o entrada no provoca falla):** No resta puntos; fija `enfriamientos[equipoId] = Date.now() + 15000`. El expositor dispone de anulación manual de emergencia (`limpiarEnfriamiento(equipoId)`).

### 5.3 Ordenamiento de tabla general y desempate (`ordenarClasificacion(equipos)`)
Para ordenar la clasificación general de los 7 equipos:
1. **Criterio principal:** Mayor `puntajeTotal`.
2. **Desempate 1 (Dificultad acumulada):** Mayor número de faltas descubiertas en rondas de mayor dificultad, comparando en orden estricto **`R4 > R3 > R2 > R1`** (`faltasPorRonda[3]`, luego `[2]`, luego `[1]`, luego `[0]`).
3. **Desempate 2 (Eficiencia):** Menor `rondasJugadas`.
4. **Desempate 3 (Determinístico para puestos 2.º–7.º):** Menor `id` de equipo.
5. **Empate en 1.er lugar tras Ronda 4:** Si `2` o más equipos empatan tanto en `puntajeTotal` como en el criterio `R4 > R3 > R2 > R1` (o si comparten el máximo `puntajeTotal` al cierre de R4 según criterio de aula), se habilita **Ronda 5 (Muerte Súbita)** exclusivamente con esos equipos empatados; el primer acierto en R5 resuelve el **1.er lugar** en el Podio Final.
