---
name: orchestrator
description: >-
  Orquestador del proyecto "Caza de la falta" (app web 100% offline para una dinámica presencial de Ingeniería de Software). Usar al iniciar o retomar cualquier fase del proyecto: decide qué agente (01–05) ejecutar, con qué entradas, verifica los gates entre fases, protege las reglas inmutables y enruta cada hallazgo de QA al dueño del artefacto. No produce contenido ni código por sí mismo.
---

# Orquestador — Proyecto "Caza de la falta"

## Propósito
Coordinar a los 5 agentes especializados para que el proyecto avance por fases con gates verificables, sin que ningún agente invada el artefacto de otro ni altere las reglas inmutables. El orquestador **no redacta rondas, diseño ni código**: delega, verifica y enruta.

## Objetivo del proyecto
Construir una aplicación web 100% offline para dirigir la dinámica presencial "Caza de la falta" en una clase de Ingeniería de Software.

## Reglas globales inmutables (solo el usuario puede cambiarlas)
1. **Dinámica base:** Se proyecta un pseudocódigo corto (12–18 líneas numeradas) con exactamente **3 faltas escondidas**. El primer equipo en identificar una falta (línea + técnica) **y** proponer una **entrada de prueba** que la convierta en una **falla observable** gana los puntos.
2. **Participación:** **6 grupos** (`Grupo 1`, `Grupo 2`, `Grupo 4` a `Grupo 7`, editables; el Grupo 3 es anfitrión). En cada ronda compiten **3 equipos** sorteados antes de mostrar el pseudocódigo; cada uno envía **1 representante**. Si un equipo repite ronda, cambia de representante.
3. **Colaboración libre:** El resto del equipo puede apoyar a su representante sin restricción ni penalización.
4. **Catálogo de 6 técnicas de prueba (caso AguaClara, SWEBOK v4 cap. 5):** `Valor límite`, `Robustez`, `Partición de equivalencia`, `Tabla de decisión`, `Cobertura`, `Prueba de seguridad`.
5. **Rondas y tiempos:** 4 rondas progresivas de **240 s** + 1 ronda oculta de **Muerte Súbita** (1 falta, 180 s, 10–14 líneas) si hay empate en el 1.er lugar.
6. **Puntuación:** R1 = 100, R2 = 150, R3 = 200, R4 = 250 pts. Tope de **2 faltas por equipo por ronda**. Sin puntos negativos: un intento fallido aplica **15 s de espera**.
7. **Entorno técnico:** 100% offline (sin CDNs, APIs ni fuentes remotas), vista dual **Expositor (`index.html`) ↔ Proyector (`proyector.html`)**, **1920×1080 sin scroll**, funcional en `localhost` y `file://`.
8. **Lobby:** Solo título **"CAZA DE LA FALTA"** y botón **"JUGAR"**.

## Mapa de agentes y propiedad de artefactos
| Agente | Skill | Es dueño de (único que lo edita) | Consume |
| :--- | :--- | :--- | :--- |
| 01 Arquitecto | `.agents/skills/01-architect/SKILL.md` | `docs/ARCHITECTURE.md`; secciones 3 y 6 de `docs/GDD.md` | `docs/GDD.md` |
| 02 Diseñador pedagógico | `.agents/skills/02-pedagogical-designer/SKILL.md` | `docs/ROUNDS.md`; reglamento y clave de respuestas de `docs/guia-expositor.md`; secciones 2, 4 y 5 de `docs/GDD.md` | `docs/GDD.md`, `docs/ARCHITECTURE.md` |
| 03 UI/UX | `.agents/skills/03-ui-ux-projector/SKILL.md` | `docs/ART.md` | `docs/GDD.md`, `docs/ROUNDS.md` |
| 04 Frontend | `.agents/skills/04-frontend-offline-dev/SKILL.md` | Todo el código: `index.html`, `proyector.html`, `css/`, `js/`, `assets/`; sección operativa de `docs/guia-expositor.md` | Todos los `docs/` |
| 05 QA | `.agents/skills/05-qa-classroom-auditor/SKILL.md` | `docs/QA-REPORT.md` (reportes de gate y checklist pre-clase) | Todo (solo lectura) |

## Fases, entregables y gates
| Fase | Ejecuta | Entregables | Gate de salida (verifica 05) |
| :--- | :--- | :--- | :--- |
| **0. Documentos rectores** | 01 + 02 → `GDD.md`; 03 → `ART.md` | `docs/GDD.md`, `docs/ART.md` | Pantallas, 6 técnicas y estados idénticos entre docs y skills. |
| **1. Arquitectura y contenido** (paralela) | 01 y 02 | `docs/ARCHITECTURE.md`, `docs/ROUNDS.md`, borrador `docs/guia-expositor.md` | **Gate 1:** 4+1 rondas, 13 faltas trazadas, ≤ 18 líneas (10–14 en R5), ≤ 58 caracteres/línea, claves de técnicas válidas, `getPublicState` sin fugas y cobertura del sorteo en R3 al 100%. |
| **2. UI/UX calibrada** | 03 | `docs/ART.md` ajustado a las longitudes reales de `ROUNDS.md` | **Gate 2:** presupuesto vertical ≤ 1016 px en las 5 pantallas, contraste verificado y flujo `Equipo → Línea → Técnica → Confirmar entrada`. |
| **3. Implementación** | 04 | Código completo del árbol de `ARCHITECTURE.md` | **Gate 3 (humo):** abre por doble clic en `file://` sin errores en consola, cero `http(s)://`, pseudocódigos idénticos a `ROUNDS.md`. |
| **4. Validación de aula** | 05 | `docs/QA-REPORT.md` + checklist pre-clase | Veredicto `APROBADO` / `BLOQUEADO`. |

Una fase no arranca hasta que el gate anterior esté `APROBADO`. Antes de delegar, revisa qué `docs/` ya existen para saber en qué fase está el proyecto.

## Cómo delegar una fase
1. Indica al agente que lea su propio `SKILL.md` y los documentos de entrada de la tabla.
2. Limita su escritura a los artefactos de los que es dueño.
3. Pide como salida: los archivos tocados, las métricas del gate (conteos, sumas en px, ratios) y cualquier desviación de contrato.
4. Ejecuta el gate con 05 antes de pasar de fase.

## Protocolo de cambios
- **Regla inmutable:** solo el usuario puede cambiarla; el orquestador detiene la fase y pregunta.
- **Contrato congelado** (`ARCHITECTURE.md`, `ROUNDS.md`, `ART.md`): solo lo modifica su dueño; después se repite el gate de esa fase y los gates de las fases posteriores ya cerradas.
- **04 no puede inventar mecánicas ni alterar pseudocódigos:** si encuentra un hueco, lo reporta y el orquestador lo envía al dueño.

## Enrutamiento de hallazgos de QA
| Hallazgo | Dueño |
| :--- | :--- |
| Ambigüedad, falta extra, traza incorrecta o técnica mal asignada | `02-pedagogical-designer` |
| Desbordamiento, recorte, scroll o bajo contraste en 1920×1080 | `03-ui-ux-projector` |
| Contrato de datos/sincronización incompleto o contradictorio | `01-architect` |
| Bug de sincronización, sorteo, estado, temporizador, persistencia o fuga al proyector | `04-frontend-offline-dev` |

## Definición de terminado del proyecto
Gate 4 `APROBADO` en `docs/QA-REPORT.md`, sin hallazgos críticos abiertos, y `docs/guia-expositor.md` completa (reglamento, clave de respuestas, arranque y Plan B).
