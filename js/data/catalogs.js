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
    "shuffle": '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>'
  };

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
  CazaApp.CONSTANTS = CONSTANTS;
  CazaApp.iconSvg = iconSvg;
  CazaApp.escapeHtml = escapeHtml;
  CazaApp.formatLinesLabel = formatLinesLabel;
  CazaApp.formatClock = formatClock;
})(window.CazaApp = window.CazaApp || {});
