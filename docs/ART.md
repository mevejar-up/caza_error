# Documento de Arte, Dirección Visual y UI/UX (v1.0) — "Caza de la falta"

> **Blueprint UI/UX congelado de Fase 2 (Agente 03: Especialista UI/UX de Proyección y Consola).**  
> Calibrado con las métricas reales aprobadas en [ROUNDS.md](file:///home/michael/proyectos/caza_error/docs/ROUNDS.md) y alineado con [GDD.md](file:///home/michael/proyectos/caza_error/docs/GDD.md) y [ARCHITECTURE.md](file:///home/michael/proyectos/caza_error/docs/ARCHITECTURE.md). Listo para implementación directa en Fase 3.

---

## 1. Verificación matemática de ajuste en `1920×1080` (Cero scroll)

### 1.1 Reglas de dirección visual y lienzo rígido
- **Dirección estética:** Editorial Técnico de Alto Contraste (`border: 2px solid`, esquinas `8–12 px`, cero degradados decorativos, cero sombras difusas pesadas, cero animaciones sobre el pseudocódigo).
- **Redundancia obligatoria:** Ningún estado (`descubierta`, `reveladaSinPuntos`, `enfriamiento`, `topeAlcanzado`, alertas de reloj) depende solo del color; siempre combina **color + ícono SVG + etiqueta textual**.
- **Bloqueo total de scroll:** `html, body` de `proyector.html` fijados a `width: 100vw; height: 100vh; overflow: hidden; margin: 0;`. Debe cumplirse `scrollHeight === clientHeight` y `scrollWidth === clientWidth` en las 5 pantallas.
- **Zona segura externa (overscan de proyectores):** `padding-block: 32px` (arriba/abajo) y `padding-inline: 40px` (izq./der.).
  - **Ancho útil:** `1920 - (2 × 40) =` **`1840 px`**
  - **Alto útil:** `1080 - (2 × 32) =` **`1016 px`**

### 1.2 Presupuesto vertical exacto de la Vista de Ronda (`ronda`)
- **Barra superior:** `88 px`
- **Gap superior:** `16 px`
- **Cuerpo en 2 columnas (`38%` / `62%`):** `760 px`
- **Gap inferior:** `16 px`
- **Franja inferior (solo 3 equipos activos):** `136 px`
- **Suma total:** `88 + 16 + 760 + 16 + 136 =` **`1016 px` exactos (`0 px` de desbordamiento)**.

### 1.3 Peor caso vertical real (Ronda 4 — `18` líneas de pseudocódigo)
Dentro del panel derecho de `760 px` de alto total:
- Bordes del panel: `2 px` superior + `2 px` inferior = `4 px`
- Padding interno del contenedor de código: `20 px` superior + `20 px` inferior = `40 px`
- **Alto interior útil para líneas:** `760 - 4 - 40 =` **`716 px`**
- Con `font-size: 28px` y `line-height: 38px` (`1.357`):

| Ronda | Líneas reales | Cálculo (`líneas × 38 px`) | Aire restante dentro de `716 px` | Estado |
| :---: | :---: | :---: | :---: | :---: |
| **R1** | `13` | `13 × 38 = 494 px` | `222 px` | Cero scroll |
| **R2** | `15` | `15 × 38 = 570 px` | `146 px` | Cero scroll |
| **R3** | `17` | `17 × 38 = 646 px` | `70 px` | Cero scroll |
| **R4 (Peor caso vertical)** | **`18`** | **`18 × 38 = 684 px`** | **`32 px` de aire visual** | **Cero scroll** |
| **R5 (Muerte Súbita)** | `11` | `11 × 38 = 418 px` | `298 px` | Cero scroll |

### 1.4 Peor caso horizontal real (Ronda 4 `L01` — `57` caracteres)
Distribución horizontal dentro de `1840 px` útiles:
- **Columna izquierda (`38%`):** `690 px`
- **Gap entre columnas:** `24 px`
- **Columna derecha (`62%`):** `1126 px` (`690 + 24 + 1126 = 1840 px`; `690 / 1816 = 38.0%`, `1126 / 1816 = 62.0%`).

Dentro de la columna derecha (`1126 px` exteriores):
- Bordes del panel (`2 × 2 px`): `4 px`
- Padding horizontal (`2 × 16 px`): `32 px`
- **Ancho interior neto para filas de código:** `1126 - 4 - 32 =` **`1090 px`**
- **Columna de numeración (`01`–`18`):** `48 px` fijos + `16 px` de separación = **`64 px`**
- **Texto en `JetBrains Mono` a `28 px`** (`avance ≈ 0.60 × 28 = 16.8 px/glifo`, `white-space: pre`):
  - **R4 `L01` (peor caso real, `57` chars: `ALGORITMO registrarPago(idSesion, idSol, fac, valor, dia)`):**
    `64 + (57 × 16.8) = 64 + 957.6 =` **`1021.6 px <= 1090 px`** → **`68.4 px` de holgura** (cero salto de línea).
  - **Techo de contrato (`58` chars):** `64 + (58 × 16.8) = 1038.4 px <= 1090 px` → **`51.6 px` de holgura**.
- **Espacio para badge de falta (`✓ F# · TÉCNICA · Equipo X`):**
  - El badge va en el flujo de la fila, a la derecha del código (`margin-left: auto`, `max-width: 340 px`, `15 px` bold), sin superponerse a otra línea. Si no cabe completo, el texto se recorta con `…`. Peor caso: R1 `L03` (`43` chars) deja `266 px` libres para el badge.

---

## 2. Design Tokens definitivos (especificación directa para `css/tokens.css`)

### 2.1 Variables CSS semánticas (Claro por defecto / Oscuro)
El **Modo Claro de Alto Contraste** (`data-theme="claro"`) es el valor inicial; **Modo Oscuro** (`data-theme="oscuro"`) se conmuta en vivo desde la consola.

| Variable CSS | Modo Claro (Default) | Modo Oscuro | Uso y contraste WCAG verificado |
| :--- | :---: | :---: | :--- |
| `--bg-canvas` | `#F8FAFC` | `#0B1220` | Lienzo base (`17.06:1` / `17.89:1` con `--text-primary`). |
| `--bg-surface` | `#FFFFFF` | `#111C31` | Paneles, especificación y código (`17.85:1` / `16.26:1`). |
| `--bg-surface-alt` | `#F1F5F9` | `#17253F` | Cabeceras, filas alternas y botones secundarios. |
| `--border-strong` | `#CBD5E1` | `#334155` | Borde estructural `2 px` de tarjetas y contenedores. |
| `--border-focus` | `#0F172A` | `#F8FAFC` | Borde de foco accesible y línea activa en consola (`3 px`). |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Títulos, pseudocódigo y reglas de negocio (`≥ 16.2:1`). |
| `--text-secondary` | `#475569` | `#CBD5E1` | Numeración de líneas y metadatos (`7.58:1` / `11.46:1`). |
| `--accent-primary` | `#1D4ED8` | `#60A5FA` | Botón `"JUGAR"` y controles primarios neutros. |
| `--accent-primary-fg` | `#FFFFFF` | `#0B1220` | Texto sobre `--accent-primary` (`6.70:1` / `7.36:1`). |
| `--status-success` | `#15803D` | `#4ADE80` | Acierto válido y falta `descubierta` (`5.02:1` claro c/ `#FFFFFF`). |
| `--status-warning` | `#B45309` | `#FBBF24` | Alerta `< 45 s`, espera `15 s` y `PAUSADO · EVALUANDO` (`5.02:1` claro). |
| `--status-danger` | `#B91C1C` | `#F87171` | Alerta `< 15 s`, `00:00` y `reveladaSinPuntos` (`6.47:1` claro c/ `#FFFFFF`). |
| `--status-muted-bg` | `#E2E8F0` | `#1E293B` | Cápsula `oculta` y estado `topeAlcanzado` (`2/2`). |

### 2.2 Paleta oficial de los 7 equipos
Cada línea iluminada con `--team-N-soft` mantiene un contraste de texto base `>= 14.63:1` en Modo Claro y `>= 9.06:1` en Modo Oscuro.

| Equipo | Token | Claro: Principal (`--team-N`) | Claro: Fondo suave (`--team-N-soft`) | Claro: Texto Badge (`--team-N-fg`) | Oscuro: Principal (`--team-N`) | Oscuro: Fondo suave (`--team-N-soft`) | Oscuro: Texto Badge (`--team-N-fg`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Grupo 1** | `--team-1` | `#1D4ED8` | `#DBEAFE` | `#FFFFFF` (`6.70:1`) | `#60A5FA` | `#1E3A5F` | `#0B1220` (`7.36:1`) |
| **Grupo 2** | `--team-2` | `#0F766E` | `#CCFBF1` | `#FFFFFF` (`5.47:1`) | `#2DD4BF` | `#134E4A` | `#0B1220` (`10.06:1`) |
| *(sin uso: Grupo 3 anfitrión)* | `--team-3` | `#B45309` | `#FEF3C7` | `#FFFFFF` (`5.02:1`) | `#FBBF24` | `#452A0A` | `#0B1220` (`11.22:1`) |
| **Grupo 4** | `--team-4` | `#7C3AED` | `#EDE9FE` | `#FFFFFF` (`5.70:1`) | `#C084FC` | `#3B1D6E` | `#0B1220` (`7.09:1`) |
| **Grupo 5** | `--team-5` | `#BE123C` | `#FFE4E6` | `#FFFFFF` (`6.29:1`) | `#FB7185` | `#4C1327` | `#0B1220` (`6.96:1`) |
| **Grupo 6** | `--team-6` | `#0369A1` | `#E0F2FE` | `#FFFFFF` (`5.93:1`) | `#38BDF8` | `#0C3B5E` | `#0B1220` (`8.74:1`) |
| **Grupo 7** | `--team-7` | `#3F6212` | `#ECFCCB` | `#FFFFFF` (`7.08:1`) | `#A3E635` | `#233B0E` | `#0B1220` (`12.42:1`) |

### 2.3 Paleta de 4 tonos sobrios para `highlighter.js`
| Rol sintáctico | Token CSS | Tokens reconocidos | Claro (s/ `#FFFFFF`) | Oscuro (s/ `#111C31`) | Estilo |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **1. Palabras clave en español** | `--code-keyword` | `ALGORITMO`, `INICIO`, `FIN`, `SI`, `ENTONCES`, `SINO`, `FIN_SI`, `PARA`, `HASTA`, `MIENTRAS`, `HACER`, `FIN_PARA`, `FIN_MIENTRAS`, `RETORNAR`, `Y`, `O`, `NO` | `#1E3A8A` (`10.36:1`) | `#93C5FD` (`9.43:1`) | `font-weight: 700` |
| **2. Literales y booleanos** | `--code-literal` | Números (`0`, `0.20`, `-1`, `100`) y `VERDADERO`, `FALSO` | `#9A3412` (`7.31:1`) | `#FDBA74` (`10.09:1`) | `font-weight: 500` |
| **3. Cadenas de texto** | `--code-string` | Literales entre comillas (`"APROBADO"`, `"REPROBADO"`, `"REPONER"`, `"OK"`) | `#065F46` (`7.68:1`) | `#6EE7B7` (`11.16:1`) | `font-weight: 600` |
| **4. Operadores y delimitadores** | `--code-operator` | `<-`, `<=`, `>=`, `!=`, `=`, `<`, `>`, `+`, `-`, `*`, `/`, `(`, `)`, `[`, `]`, `,` | `#334155` (`10.35:1`) | `#CBD5E1` (`11.46:1`) | `font-weight: 600` |
| *Identificadores base* | `--text-primary` | Nombres de variables, funciones y `LONGITUD` | `#0F172A` (`17.85:1`) | `#F8FAFC` (`16.26:1`) | `font-weight: 500` |

### 2.4 Tipografía local (`.woff2`), escala y `tabular-nums`
Declarada mediante `@font-face` apuntando exclusivamente a `../assets/fonts/*.woff2` (cero URLs externas):
- **`--font-sans`:** `'Atkinson Hyperlegible', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif` (pesos `400`, `600`, `700`, `800`).
- **`--font-mono`:** `'JetBrains Mono', ui-monospace, 'Cascadia Mono', 'Consolas', monospace` (pesos `500`, `700`; clara distinción `0/O`, `1/l/I` y operadores).
- **`font-variant-numeric: tabular-nums`:** Obligatorio en reloj, contadores `0/2–2/2`, puntajes, numeración `01–18` y barra de espera `15 s`.

| Elemento | Token / Variable | Familia | Tamaño | Peso | `line-height` | Regla CSS clave |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| Título Lobby (`CAZA DE LA FALTA`) | `--fs-lobby-title` | Sans | `84 px` | `800` | `1.08` (`91 px`) | `letter-spacing: -0.02em` |
| Botón Lobby (`JUGAR`) | `--fs-lobby-cta` | Sans | `36 px` | `800` | `1.0` | `padding: 24px 64px` |
| Reloj de ronda (`04:00` / `03:00`) | `--fs-clock` | Mono | `48 px` | `700` | `1.0` | `tabular-nums` |
| Título de ronda en barra sup. | `--fs-round-title` | Sans | `28 px` | `700` | `1.2` | `white-space: nowrap` |
| Pseudocódigo (`01`–`18`) | `--fs-code` | Mono | `28 px` | `500` | `38 px` (`1.357`) | `white-space: pre` |
| Numeración de línea (`01`–`18`) | `--fs-line-num` | Mono | `22 px` | `700` | `38 px` | `tabular-nums`, `width: 48px` |
| Subtítulos de especificación | `--fs-spec-heading` | Sans | `24 px` | `700` | `1.25` | `margin-bottom: 6px` |
| Contexto, Recibe/Devuelve y Reglas | `--spec-fs` | Sans | `25 px` (contexto) y `23 px` (resto); baja hasta `18 px` solo si no cabe | `400` | `1.4` | Etiquetas `16 px` en mayúsculas; reglas con viñeta, sin numerar |
| Técnicas (pie izq.) | `--fs-ieee-legend` | Sans | `19 px` | `700` | `1.2` | Cuadrícula de 3 × 2, `gap: 8px` |
| Tarjetas de equipos activos (inf.) | `--fs-team-card` | Sans+Mono | `26 px` | `700` | `1.15` | `tabular-nums` |

---

## 3. Blueprint de las 5 pantallas del Proyector (`proyector.html`)

### 3.1 Pantalla 1: `lobby`
Contiene **únicamente** título **"CAZA DE LA FALTA"** centrado y botón grande **"JUGAR"** (`click` emite `PROJECTOR_START_CLICK`).
```text
+------------------------------------------------------------------------+ (1840 px)
|                                                                        |
|                          CAZA DE LA FALTA                              |  91 px
|                                                                        |  40 px gap
|                            [   JUGAR   ]                               |  88 px
|                                                                        |
+------------------------------------------------------------------------+ (1016 px)
```
- **Presupuesto vertical:** `91 + 40 + 88 =` **`219 px <= 1016 px`**, centrado verticalmente (`797 px` de margen libre).

### 3.2 Pantalla 2: `sorteo` (Sorteo Pre-Ronda)
- **3 estados de tarjeta:** (1) `?` inicial (`--status-muted-bg`, ícono candado/incógnita); (2) animación de ruleta `2.5 s` disparada por `SORT_ANIMATION` (ciclado rápido de nombres/colores sobre las 3 tarjetas sin afectar ningún código); (3) tarjetas fijadas con color sólido `--team-N`, nombre editable, puntaje y rondas jugadas.
```text
+------------------------------------------------------------------------+ (1840 px)
|  RONDA 1 · BÁSICA · 100 PTS POR FALTA · 3 FALTAS · 04:00               | 112 px
+------------------------------------------------------------------------+ (gap 32)
|  +------------------+    +------------------+    +------------------+  |
|  | [●] EQUIPO 2     |    | [●] EQUIPO 5     |    | [●] EQUIPO 7     |  |
|  | Puntaje: 0 pts   |    | Puntaje: 0 pts   |    | Puntaje: 0 pts   |  | 680 px
|  | Rondas jugadas:0 |    | Rondas jugadas:0 |    | Rondas jugadas:0 |  |
|  +------------------+    +------------------+    +------------------+  |
|        592 px                  592 px                  592 px          | (gap 32)
+------------------------------------------------------------------------+
| 1 representante al frente · Si repiten ronda, cambia · El equipo puede apoyar | 72 px
+------------------------------------------------------------------------+
```
- **Presupuesto vertical:** `112 + 32 + 680 + 32 + 72 =` **`928 px <= 1016 px`**.

### 3.3 Pantalla 3: `ronda` (Vista de Ronda en 2 columnas)
```text
+------------------------------------------------------------------------+ (1840 px)
| RONDA 4 · 250 PTS | [F1·OCULTA][F2·EQ 2][F3·OCULTA] | PAUSADO·EVALUANDO|  88 px
|                   |                                 |         [ 03:18 ]|
+------------------------------------------------------------------------+ (gap 16)
| +--------------------------+   +-------------------------------------+ |
| | RegistrarPago (Experta)  |   | 01 ALGORITMO registrarPago(...)     | |
| | CONTEXTO (<= 2 líneas)   |   | ...                                 | |
| | RECIBE / DEVUELVE        |   | 08   FIN_SI                         | |
| | REGLAS (1..4)            |   | █ 09   SI dia >= ...  [✓ F2·Valor límite·Eq 2]| 760 px
| |                          |   |   10     fac.recargo <- 5000        | |
| | [Valor límite][Robustez] |   | ...                                 | |
| | [Partición][Tabla][...] |   | 18 FIN                              | |
| +--------------------------+   +-------------------------------------+ |
|     690 px (38% útil)                      1126 px (62% útil)          | (gap 16)
+------------------------------------------------------------------------+
| +--------------------+  +--------------------+  +--------------------+ |
| | Grupo 2    250 pts |  | Grupo 5      0 pts |  | Grupo 7      0 pts | | 136 px
| | [1/2] · ● ACTIVO   |  | [0/2] · ESPERA 11s |  | [2/2] · TOPE 2/2   | |
| +--------------------+  +--------------------+  +--------------------+ |
+------------------------------------------------------------------------+
```
- **Barra superior (`88 px`):** Título y puntaje, 3 cápsulas (`F1`–`F3` en `oculta`, `descubierta`, `reveladaSinPuntos`), cintillo `PAUSADO · EVALUANDO` (`--status-warning`, ícono pausa — ubicado dentro de la barra para **nunca tapar el código**) y reloj `04:00` (`normal` `--text-primary`, `< 45 s` `--status-warning`, `< 15 s` `--status-danger`).
- **Columna izquierda (`690 × 760 px`, `padding: 20px 24px`):** título, contexto, «Recibe» y «Devuelve» como texto corrido (sin recuadro) y reglas con viñeta, separados por `16 px`; abajo, las 6 técnicas en una cuadrícula de 3 × 2. `fitSpecPanel()` reduce `--spec-fs` de 1 en 1 (mínimo `18 px`) si el panel desborda.
- **Columna derecha (`1126 × 760 px`) — Faltas simples y multilínea (`R4 F2` en `L09–L10`):**
  - Cada fila mide exactamente `38 px` de alto (`18 × 38 = 684 px <= 716 px`).
  - Se usa `box-shadow: inset 6px 0 0 var(--team-N)` en lugar de `border-left` físico para no desplazar ni `1 px` la alineación horizontal del texto.
  - Cuando una falta abarca múltiples líneas consecutivas (`lineasAfectadas: [9, 10]` en R4 `F2`), ambas filas reciben `--team-N-soft` y `box-shadow: inset 6px 0 0 var(--team-N)`, formando una **banda vertical continua** (`.is-fault-start` con radio superior `6 px`, `.is-fault-end` con radio inferior `6 px`) y **un único badge** `✓ F2 · Lógica · Equipo 2 · L09–10` montado en la primera línea afectada (`.is-fault-start`) sin repetir badges ni alterar alturas.
- **Franja inferior (`136 px`):** Muestra **únicamente los 3 equipos activos** (`600 px × 3 + 2 × 20 px = 1840 px`), con barra de progreso decreciente en `enfriamiento` (`ESPERA 15 s`) y bloqueo visual explícito en `topeAlcanzado` (`2/2 · TOPE 2/2`).

### 3.4 Pantalla 4: `cierre` (2 sub-vistas: `repaso` y `tabla`)
- **Sub-vista A (`repaso` — Repaso técnico):**
  - Barra superior (`88 px`) + gap (`20 px`) + **3 tarjetas horizontales** (`3 × 264 px + 2 × 16 px = 824 px`) + gap (`20 px`) + pie de estado (`64 px`) = **`1016 px` exactos**.
  - Cada tarjeta muestra: badge `F#`, `Línea(s)` (ej. `L09–10`), `Técnica`, `descripcionFalta` (`≤ 120` chars), comparativa `Entrada → Fallido vs. Esperado`, y etiqueta del ganador (`Equipo X (+XXX pts)`) o `Sin capturar (Revelada)`.
- **Sub-vista B (`tabla` — Tabla general de los 7 equipos):**
  - Barra superior (`88 px`) + gap (`20 px`) + cabecera de tabla (`56 px`) + gap (`8 px`) + **7 filas de equipo** (`7 × 104 px + 6 × 8 px = 776 px`) + gap (`16 px`) + pie (`52 px`) = **`1016 px` exactos**.
  - Columnas: Posición (`1.º`–`7.º`, ordenada por puntaje y desempate `R4 > R3 > R2 > R1`), `[●] Nombre`, `Rondas jugadas`, badge de faltas en la última ronda (`0/2`, `1/2`, `2/2`), incremento de ronda (`+XXX pts`) y `Puntaje total`.

### 3.5 Pantalla 5: `podio` y Variante `Muerte Súbita`
- **Podio Final (`podio`):** Encabezado (`96 px`) + gap (`24 px`) + bloque escalonado `2.º — 1.º — 3.º` (`540 px`) + gap (`28 px`) + fila compacta `4.º–7.º` en 4 tarjetas horizontales (`248 px`) + gap (`20 px`) + pie resumen (`60 px`) = **`1016 px` exactos**.
- **Variante Muerte Súbita (Ronda 5 sobre `pantallaActual: "ronda"`):**
  - Barra superior (`88 px`): etiqueta `MUERTE SÚBITA · DESEMPATE 1.er LUGAR`, **1 sola cápsula (`F1`)** y reloj en **`03:00` (`180 s`)**.
  - Columna derecha (`1126 px`): `11` líneas reales (`11 × 38 = 418 px <= 716 px`).
  - Franja inferior (`136 px`): muestra **únicamente los equipos empatados** en 1.er lugar (`grid-template-columns: repeat(N, minmax(0, 1fr))` con `gap: 20px`) y contador `0/1` (`TOPE 1/1`).

---

## 4. Blueprint ergonómico de la Consola del Expositor (`index.html`, ≥ `1366×768`)

```text
+----------------------------------------------------------------------------------+ (>= 1366 px)
| [● Conectado / Abrir Proyector]  [Lobby|Sorteo|Ronda|Repaso|Tabla|Podio]         | 56 px
| [Deshacer Ctrl+Z] [Claro/Oscuro] [Sonido On/Off] [Equipos] [Reiniciar]           |
+----------------------------------------------------------------------------------+
| CONTENIDO PRINCIPAL (según pantallaActual)                                       |
| A) En `sorteo`: Tabla 7 equipos (rondasJugadas, elegible, peso) + [Sortear 3]    |
|    + ajuste manual excepcional + [Proyectar Pseudocódigo]                        |
| B) En `ronda` (3 columnas funcionales):                                          |
|  +---------------------------+ +-----------------------------+ +---------------+ |
|  | 1. EQUIPO ACTIVO (3 btns) | | 2. PSEUDOCÓDIGO INTERACTIVO | | CONTROL VIVO  | |
|  |   [Eq 2 0/2] [Anular esp] | | (Clic línea -> marca 01-18) | | [04:00]       | |
|  |   [Eq 5] [Eq 7]           | |  01 ALGORITMO ...           | | [Iniciar/Pau] | |
|  | 2b. TÉCNICA (6 botones)   | | >09   SINO      [● F2]      | | [+30s][Reset] | |
|  |   [V. LÍMITE][ROBUSTEZ]   | |  10     stock <- 0          | | [Revelar pend]| |
|  |   [PARTICIÓN][TABLA]...   | |-----------------------------| | [Ir a Repaso] | |
|  |   [COBERTURA][SEGURIDAD]  | | > Acordeón colapsable:       | |               | |
|  | 3. VERIFICACIÓN PRIVADA   | |   "Ver resumen privado 3F"  | |               | |
|  |   Criterio + Ejemplo guía | |                             | |               | |
|  |   [Entrada válida +XXX]   | |                             | |               | |
|  |   [No falla -> Espera 15s]| |                             | |               | |
|  +---------------------------+ +-----------------------------+ +---------------+ |
+----------------------------------------------------------------------------------+
```

### Reglas de operación y protección anti-spoilers
1. **Barra superior fija (`56 px`):** Indicador de enlace vivo (`PING`/`PONG` → `Conectado` en verde o botón `Abrir Proyector` en ámbar, emitiendo `STATE_SYNC` tras cada acción), stepper de pantallas, `Deshacer (Ctrl+Z)`, interruptor `Claro/Oscuro`, `Sonido On/Off`, modal `Equipos` (edición rápida de los 7 nombres) y `Reiniciar` (con `window.confirm`).
2. **Vista de Sorteo en consola:** Lista los 7 equipos con `rondasJugadas`, estado (`Garantizado` / `Elegible` / `Nivel superior`) y peso exacto calculado por `selector.js`, botón **"Sortear 3 equipos"** (dispara `SORT_ANIMATION`), re-sorteo o ajuste manual excepcional y botón **"Proyectar Pseudocódigo"**.
3. **Flujo de validación en 3 pasos (Vista de Ronda):**
   - **Paso 1:** Clic en uno de los 3 equipos activos (`1`/`2`/`3` o clic; bloqueado si está en `enfriamiento` o `topeAlcanzado`, con botón pequeño **"Anular espera"** si está enfriado).
   - **Paso 2:** Clic directo en cualquier línea `01–18` del pseudocódigo (soporta faltas multilínea comprobando `falta.lineasAfectadas.includes(lineaSeleccionada)`) + clic en uno de los 6 botones de técnica (`VALOR_LIMITE`..`SEGURIDAD`).
   - **Paso 3 (Panel de verificación privada):**
     - **Coincidencia con falta `oculta`:** Muestra `descripcionFalta`, `criterioEntradaValida` y `ejemploGuia` (`Entrada → Esperado / Fallido`), con 2 botones: **"Entrada válida · Sumar +XXX pts"** y **"Entrada no provoca falla · Espera 15 s"**.
     - **Sin coincidencia:** Muestra diagnóstico privado (*"Línea sin falta"* o *"Técnica incorrecta"*) sin enviar nada al proyector y habilita **"Aplicar espera 15 s"**.
   - **Acordeón colapsable (`<details>` cerrado por defecto):** *"Ver resumen privado de las 3 faltas"* para consulta rápida del docente antes o durante la ronda.
4. **Panel lateral en vivo:** `Iniciar/Pausar reloj (Espacio / P)`, `+30 s`, `Reiniciar reloj` (los tres se deshabilitan cuando no quedan faltas ocultas: el reloj queda detenido), `Revelar pendientes` (marca las restantes como `reveladaSinPuntos`) y botón contextual de avance (`Ir a Repaso técnico → Tabla general → Siguiente sorteo / Podio`).

---

## 5. Catálogo de íconos SVG, micro-animaciones y audio offline

### 5.1 Inventario de íconos SVG locales (`assets/icons/`, `24×24`, `stroke="currentColor"`)
1. `lock.svg` — Candado (falta `oculta`).
2. `check-circle.svg` — Check (falta `descubierta`, confirmación válida).
3. `clock-wait.svg` — Reloj (estado `enfriamiento` `15 s`, alertas de tiempo).
4. `pause.svg` — Pausa (pausar reloj y cintillo `PAUSADO · EVALUANDO`).
5. `play.svg` — Play (botón `"JUGAR"` y reanudar reloj).
6. `alert-triangle.svg` — Alerta (umbral `< 45 s` / `< 15 s` y error de validación privado).
7. `trophy.svg` — Trofeo (Podio Final y Muerte Súbita).
8. `volume-on.svg` / `volume-off.svg` — Sonido Web Audio On / Off.
9. `sun.svg` / `moon.svg` — Tema Claro / Oscuro.
10. `undo.svg` — Deshacer (`Ctrl+Z`).
11. `external-link.svg` — Enlace / Abrir Proyector (`proyector.html`).
12. `shield-limit.svg` — Tope alcanzado (`2/2` / `1/1`).
13. `eye.svg` — Falta `reveladaSinPuntos` y repaso técnico.
14. `shuffle.svg` — Sorteo pre-ronda (`S`).

### 5.2 Reglas de micro-animaciones
- **Transiciones UI:** `200–300 ms` con `cubic-bezier(0.2, 0.8, 0.2, 1)` solo en cambios de tarjeta, modal o cápsulas.
- **Animación de sorteo:** Secuencia de `2.5 s` (`2500 ms`) controlada por `SORT_ANIMATION`.
- **Prohibición estricta:** Cero parpadeos, pulsos, escalados o desplazamientos sobre el contenedor o líneas del pseudocódigo.
- **Accesibilidad:** `@media (prefers-reduced-motion: reduce)` reduce duraciones a `0 ms`.

### 5.3 Especificación de los 4 tonos en `js/core/audio.js` (Web Audio API)
Osciladores `AudioContext` con envolvente suave (`gain <= 0.12`, cero archivos `.mp3`/`.wav`, silenciables en 1 clic):
| Evento | Función | Onda | Frecuencias y secuencia | Duración total |
| :--- | :--- | :--- | :--- | :---: |
| Sorteo completado | `playDrawSound()` | `triangle` | Triada ascendente `523 Hz (C5) → 659 Hz (E5) → 784 Hz (G5)` | `~420 ms` |
| Acierto válido | `playHitSound()` | `sine` | Intervalo positivo `659 Hz (E5) → 880 Hz (A5)` | `~280 ms` |
| Espera `15 s` | `playWaitSound()` | `sine` | Pulso neutro descendente `294 Hz (D4) → 262 Hz (C4)` | `~220 ms` |
| Fin de tiempo `00:00` | `playTimeoutSound()` | `triangle` | Doble timbre descendente `440 Hz (A4) → 330 Hz (E4)` | `~500 ms` |

---

### 5.4 Tema de agua (sutil)
- **Reloj contenedor:** detrás del número, el agua sube de `0 %` a `100 %` según el tiempo transcurrido (`--water-fill`), con superficie ondulada y 4 burbujas, sin brillos. En rojo final el agua pasa a blanco translúcido para no restar contraste.
- **Espera (15 s):** tanque vertical a la derecha de la tarjeta del equipo, con borde y agua en su color (`--card-accent`), la misma onda y burbujas del reloj. Se vacía de forma continua (animación lineal de `15 s` con desfase, sin saltos por segundo); sin brillos.
- **Goteo ASCII de fondo:** `canvas` detrás del escenario (`js/views/water-drip.js`). Hasta 7 gotas gordas de 3 filas (` . ` / `/ \` / `\_/`) se forman arriba, caen con gravedad y golpean una superficie ASCII (`~ -`) en el borde inferior, que se ondula (`^`) y salpica caracteres (`. , ' * ° o`). Gotas al `50 %` y superficie al `40 %` de opacidad, con el color del agua. Constantes ajustables al inicio del archivo.
- **Nivel de la actividad:** la superficie del goteo sube con el avance (`CazaApp.getActivityProgress`): cada ronda aporta `1/4` y dentro de la ronda avanza con el reloj (Lobby `0 %`, Podio `100 %`, hasta el `38 %` de la altura). El cuerpo del agua es un degradado de `--water-solid` a `--water-deep` (claro `#0C3B54`, oscuro `#020617`) que gana opacidad (`10 %` → `32 %`) a medida que sube, con textura ASCII arrastrada por la corriente.
- **Objetos sorpresa:** cada `25–55 s` (el primero a los `20 s`, máx. 2 a la vez) la corriente cruza de izquierda a derecha un objeto ASCII. Flotan: patito de goma, barco de papel, botella con mensaje (SOS), bicho escapado. Hundidos (solo si hay agua suficiente): pez, ancla, medidor de agua (`0042m3`), cofre, bota vieja.
- **Técnicas:** tachado rojo y píldora al `45 %` si ya no quedan; franjas del color del equipo por cada acierto.
- El agua es un solo elemento: la ola es una máscara del propio cuerpo, así nunca se superponen dos capas translúcidas (un único tono). Todo se desactiva con `prefers-reduced-motion`; la fase de las animaciones se conserva al regenerar el HTML.

### 5.5 Marca AguaClara · "Nivel de agua"
- **Construcción:** el nombre en Atkinson Hyperlegible `800` dos veces: seco (`--brand-dry`) y mojado (`--brand-wet`) recortado por una onda (`js/core/brand.js`, `css/brand.css`). Claro: `#0C3B54` / `#0891B2`; oscuro: `#F8FAFC` / `#22D3EE`.
- **Nivel:** en el proyector sigue el avance de la actividad, del `15 %` (Título) al `85 %` (Podio); nunca vacío ni lleno. En la consola y el ícono queda fijo al `50 %`.
- **Onda:** desplazamiento de `2,4 s` como el reloj, sin burbujas ni brillos; quieta con `prefers-reduced-motion`.

| Tamaño | Alto | Onda | Dónde |
| :--- | :---: | :--- | :--- |
| `lg` | `132 px` | completa | Título (Lobby), sobre "CAZA DE LA FALTA" |
| `md` | `52 px` | suave | Sorteo (sobre la cabecera) y cabecera del Podio |
| `mono` | `64 px` | suave | Barra de ronda, antes de la etiqueta de ronda |
| `sm` | `26 px` | recta | Barra superior de la consola |
| Ícono | — | recta | Pestaña de ambas páginas (`assets/brand/aguaclara-icon.svg`) |

- **Reglas:** margen libre igual a la altura de la "C"; no estirar, rotar ni recolorear fuera de los dos temas; siempre sobre fondo liso de página o panel.

## 6. Mapa definitivo de atajos de teclado (Operación normal + Plan B)

Todos los atajos se ignoran automáticamente si el foco está en un `<input>` o `<textarea>` editable.

| Atajo | Acción en Consola (`index.html`) | Plan B en Proyector (`proyector.html`, pantalla duplicada) |
| :--- | :--- | :--- |
| `Espacio` / `P` | Iniciar / Pausar / Reanudar reloj | Envía señal de inicio/pausa o activa botón `"JUGAR"` en Lobby |
| `S` | Ejecutar sorteo pre-ronda / avanzar sorteo | Solicita avanzar al siguiente sorteo sin abrir consola privada |
| `1`, `2`, `3` | Seleccionar rápidamente equipo activo `1`, `2` o `3` | Sin efecto en proyector (operación privada exclusiva) |
| `M` | Alternar / proyectar Marcador general (`cierre` / `tabla`) | Alterna vista pública de marcador sin exponer panel de respuestas |
| `Ctrl+Z` | Deshacer última acción (hasta 20 instantáneas) | Sin efecto directo en proyector (solo desde consola) |
| `Esc` | Limpiar selección actual (equipo / línea / tipo) | Sale de confirmación o foco activo |
| `F11` | Pantalla completa del navegador | Pantalla completa `1920×1080` sin bordes en segunda pantalla |
