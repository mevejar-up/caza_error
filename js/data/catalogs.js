(function (CazaApp) {
  "use strict";

  /**
   * Catálogo oficial de 7 tipos de falta (SWEBOK / IEEE 1044 + Cálculo).
   */
  const TIPOS_FALTA_IEEE = Object.freeze([
    Object.freeze({
      clave: "DATOS",
      nombre: "Datos",
      etiquetaCorta: "Datos",
      descripcion: "Variable mal inicializada, constante errónea, lectura incorrecta o tipo/límite inválido."
    }),
    Object.freeze({
      clave: "LOGICA",
      nombre: "Lógica",
      etiquetaCorta: "Lógica",
      descripcion: "Condición invertida, operador relacional o lógico incorrecto, rama errónea o flujo fallido."
    }),
    Object.freeze({
      clave: "CALCULO",
      nombre: "Cálculo/Cómputo",
      etiquetaCorta: "Cálculo",
      descripcion: "Fórmula aritmética errónea, precedencia incorrecta o divisor/operación matemática inválida."
    }),
    Object.freeze({
      clave: "INTERFAZ",
      nombre: "Interfaz",
      etiquetaCorta: "Interfaz",
      descripcion: "Parámetros invertidos, firma incompatible o desajuste de contrato entre especificación y código."
    }),
    Object.freeze({
      clave: "DESCRIPCION",
      nombre: "Descripción",
      etiquetaCorta: "Descripción",
      descripcion: "Especificación, mensaje o etiqueta contradictoria con la regla de negocio que produce falla."
    }),
    Object.freeze({
      clave: "SINTAXIS",
      nombre: "Sintaxis",
      etiquetaCorta: "Sintaxis",
      descripcion: "Construcción sintáctica mal formada o delimitador faltante que impide la ejecución válida."
    }),
    Object.freeze({
      clave: "ESTANDAR",
      nombre: "Estándar",
      etiquetaCorta: "Estándar",
      descripcion: "Incumplimiento de una regla normativa o convención obligatoria definida en el reto."
    })
  ]);

  const TIPOS_MAP = {};
  for (let i = 0; i < TIPOS_FALTA_IEEE.length; i += 1) {
    TIPOS_MAP[TIPOS_FALTA_IEEE[i].clave] = TIPOS_FALTA_IEEE[i];
  }

  const CONSTANTS = Object.freeze({
    STORAGE_KEY: "caza_falta_state_v2",
    PUBLIC_CACHE_KEY: "caza_falta_public_cache_v2",
    CHANNEL_NAME: "caza-de-la-falta",
    PROJECTOR_WINDOW_NAME: "CazaProyector",
    MAX_UNDO: 20,
    COOLDOWN_MS: 15000,
    SORT_DURATION_MS: 2500,
    REGULAR_ROUNDS: 4,
    SUDDEN_DEATH_ROUND: 5
  });

  const ICON_PATHS = {
    "lock": '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
    "clock-wait": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    "pause": '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    "play": '<polygon points="6 4 20 12 6 20 6 4"/>',
    "alert-triangle": '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    "trophy": '<path d="M6 9H4a2 2 0 0 1-2-2V5h4"/><path d="M18 9h2a2 2 0 0 0 2-2V5h-4"/><path d="M6 4h12v6a6 6 0 0 1-12 0V4z"/><path d="M12 16v4"/><path d="M8 20h8"/>',
    "volume-on": '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    "volume-off": '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    "moon": '<path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/>',
    "undo": '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    "external-link": '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    "shield-limit": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="9" y1="12" x2="15" y2="12"/>',
    "eye": '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>',
    "shuffle": '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    "rocket": '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    "bug": '<rect x="8" y="6" width="8" height="14" rx="4"/><path d="m19 7-3 2"/><path d="m5 7 3 2"/><path d="m19 19-3-2"/><path d="m5 19 3-2"/><path d="M20 13h-4"/><path d="M4 13h4"/><path d="m10 4 1 2"/><path d="m14 4-1 2"/>',
    "cpu": '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    "terminal": '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    "shield": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    "bolt": '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    "flame": '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    "star": '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    "compass": '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    "anchor": '<circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/>',
    "crown": '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7z"/><path d="M5 20h14"/>',
    "gem": '<polygon points="6 3 18 3 22 9 12 22 2 9 6 3"/><path d="M12 22 8 9l4-6 4 6-4 13"/><path d="M2 9h20"/>',
    "ghost": '<path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/>',
    "cat": '<path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5z"/><path d="M8 14v.5"/><path d="M16 14v.5"/><path d="M11.25 16.25h1.5L12 17l-.75-.75z"/>',
    "paw": '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
    "feather": '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/>',
    "atom": '<circle cx="12" cy="12" r="1"/><path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5z"/><path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5z"/>',
    "planet": '<circle cx="12" cy="12" r="6"/><path d="M4.9 15.1c-2.3 1.4-3.3 2.8-2.6 3.9 1 1.7 6.1.3 11.4-3.1s8.8-7.5 7.7-9.2c-.7-1.1-2.5-.9-4.9.1"/>',
    "cube": '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
    "puzzle": '<path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z"/>',
    "target": '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    "magnet": '<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/><path d="m5 8 4 4"/><path d="m12 15 4 4"/>',
    "key": '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    "flask": '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>'
  };

  const TEAM_ICON_POOL = Object.freeze([
    "rocket", "bug", "cpu", "terminal", "shield", "bolt",
    "flame", "star", "compass", "anchor", "crown", "gem",
    "ghost", "cat", "paw", "feather", "atom", "planet",
    "cube", "puzzle", "target", "magnet", "key", "flask"
  ]);

  function pickRandomTeamIcons(count) {
    const pool = TEAM_ICON_POOL.slice();
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, Math.max(0, count || pool.length));
  }

  /**
   * Genera un ícono SVG inline libre de referencias remotas para heredar currentColor.
   */
  function iconSvg(name, size) {
    const px = size || 20;
    const body = ICON_PATHS[name] || "";
    return (
      '<span class="icon" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px +
      '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      body + "</svg></span>"
    );
  }

  function escapeHtml(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatLinesLabel(lineas) {
    if (!Array.isArray(lineas) || lineas.length === 0) return "";
    const fmt = function (n) { return n < 10 ? "0" + n : String(n); };
    if (lineas.length === 1) return "L" + fmt(lineas[0]);
    return "L" + fmt(lineas[0]) + "–" + fmt(lineas[lineas.length - 1]);
  }

  function formatClock(seconds) {
    const safe = Math.max(0, Math.floor(Number(seconds) || 0));
    const min = Math.floor(safe / 60);
    const sec = safe % 60;
    return (min < 10 ? "0" + min : String(min)) + ":" + (sec < 10 ? "0" + sec : String(sec));
  }

  CazaApp.TIPOS_FALTA_IEEE = TIPOS_FALTA_IEEE;
  CazaApp.TIPOS_MAP = TIPOS_MAP;
  CazaApp.TEAM_ICON_POOL = TEAM_ICON_POOL;
  CazaApp.pickRandomTeamIcons = pickRandomTeamIcons;
  CazaApp.CONSTANTS = CONSTANTS;
  CazaApp.iconSvg = iconSvg;
  CazaApp.escapeHtml = escapeHtml;
  CazaApp.formatLinesLabel = formatLinesLabel;
  CazaApp.formatClock = formatClock;
})(window.CazaApp = window.CazaApp || {});
