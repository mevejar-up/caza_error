(function (CazaApp) {
  "use strict";

  /**
   * Logotipo AguaClara "Nivel de agua": dos copias del nombre, una seca y otra mojada
   * recortada por una onda. El nivel (0–100) indica cuánto de las letras está bajo el agua.
   * Tamaños: lg (Título), md (Sorteo, Podio), sm (consola, onda recta), mono (gota "AC").
   */
  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const GEO = {
    lg: { w: 520, h: 120, text: "AguaClara", cx: 260, fs: 96, base: 92, amp: 5, len: 48 },
    md: { w: 520, h: 120, text: "AguaClara", cx: 260, fs: 96, base: 92, amp: 4, len: 60 },
    sm: { w: 520, h: 120, text: "AguaClara", cx: 260, fs: 96, base: 92, amp: 0, len: 60 },
    mono: { w: 120, h: 140, text: "AC", cx: 60, fs: 38, base: 104, amp: 3, len: 28 }
  };
  const DROP = '<path class="brand-drop" d="M60 8 C60 8 20 62 20 90 a40 40 0 0 0 80 0 C100 62 60 8 60 8Z"/>';
  const WAVE_MS = 2400;
  let seq = 0;

  function waveD(g) {
    const L = g.len;
    let d = "M" + (-L) + " 0";
    for (let x = -L; x < g.w + L; x += L) {
      d += " Q" + (x + L / 4) + " " + (-g.amp) + " " + (x + L / 2) + " 0 T" + (x + L) + " 0";
    }
    return d + " V300 H" + (-L) + "Z";
  }

  function levelY(g, level) {
    const top = g.base - g.fs * 0.72;
    const bottom = g.base + 3;
    const lv = Math.min(100, Math.max(0, Number(level) || 0));
    return (bottom - (bottom - top) * lv / 100).toFixed(1);
  }

  function brandHtml(opts) {
    const o = opts || {};
    const size = GEO[o.size] ? o.size : "md";
    const g = GEO[size];
    const id = "brand-clip-" + (seq += 1);
    const level = typeof o.level === "number" ? o.level : 50;
    // Fase continua aunque el HTML se regenere: inicio negativo según el reloj.
    const anim = !reduceMotion && g.amp > 0
      ? '<animateTransform attributeName="transform" type="translate" from="0 0" to="' + (-g.len) + ' 0" dur="' + WAVE_MS +
        'ms" begin="-' + (Date.now() % WAVE_MS) + 'ms" repeatCount="indefinite" additive="sum"/>'
      : "";
    const text = function (cls, clip) {
      return '<text class="' + cls + '" x="' + g.cx + '" y="' + g.base + '" font-size="' + g.fs + '" text-anchor="middle"' +
        (clip ? ' clip-path="url(#' + id + ')"' : "") + ">" + g.text + "</text>";
    };
    return (
      '<svg class="brand brand-' + size + (o.className ? " " + o.className : "") + '" data-size="' + size + '" viewBox="0 0 ' + g.w + " " + g.h +
      '" role="img" aria-label="AguaClara">' +
      '<defs><clipPath id="' + id + '"><path class="brand-wave" transform="translate(0 ' + levelY(g, level) + ')" d="' + waveD(g) + '">' +
      anim + "</path></clipPath></defs>" +
      (size === "mono" ? DROP : "") +
      text("brand-dry", false) +
      text("brand-wet", true) +
      "</svg>"
    );
  }

  /** Actualiza el nivel de los logos ya pintados dentro de root, sin regenerarlos. */
  function setBrandLevel(root, level) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("svg.brand").forEach(function (svg) {
      const g = GEO[svg.getAttribute("data-size")];
      const wave = svg.querySelector(".brand-wave");
      if (g && wave) wave.setAttribute("transform", "translate(0 " + levelY(g, level) + ")");
    });
  }

  CazaApp.brandHtml = brandHtml;
  CazaApp.setBrandLevel = setBrandLevel;
})(window.CazaApp = window.CazaApp || {});
