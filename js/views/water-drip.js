(function () {
  "use strict";

  /**
   * Goteo ASCII de fondo para el proyector.
   * - Gotas de 3 filas que caen y golpean una superficie de agua ASCII (ondas y salpicaduras).
   * - El nivel del agua sube con el avance de la actividad (CazaApp.getActivityProgress, 0–1)
   *   y el cuerpo se oscurece con la profundidad (--water-solid → --water-deep).
   * - De vez en cuando la corriente arrastra un objeto sorpresa, flotando o hundido.
   * Se desactiva con prefers-reduced-motion.
   */
  const canvas = document.getElementById("drip-layer");
  if (!canvas || !canvas.getContext) return;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion && reduceMotion.matches) return;

  const ctx = canvas.getContext("2d");
  const CELL = 14;                 // ancho de columna y alto de fila (px)
  const MAX_DROPS = 7;
  const DROP_ALPHA = 0.5;
  const SURFACE_ALPHA = 0.4;
  const SURFACE_OFFSET = 16;       // distancia mínima de la superficie al borde inferior
  const MAX_RISE = 0.38;           // fracción de la altura que sube el agua al 100 %
  const BODY_ALPHA_MIN = 0.1;      // opacidad del cuerpo con poca agua…
  const BODY_ALPHA_MAX = 0.32;     // …y al final de la actividad
  const RING_SPEED = 260;          // px/s de la onda sobre la superficie
  const CURRENT = 24;              // px/s de la corriente en la superficie
  const EGG_FIRST_MS = 20000;      // primer objeto sorpresa
  const EGG_EVERY_MS = [25000, 55000];
  const SPLASH_CHARS = [".", ",", "'", "`", "*", "°", "o"];

  // Gota gorda: 3 filas centradas.
  const DROP_SHAPE = [" . ", "/ \\", "\\_/"];
  const FORMING = [[" . "], [" o "], [" . ", "( )"], DROP_SHAPE];

  // Objetos sorpresa. "flota": la última fila queda en la línea de agua.
  // "hundido": viaja bajo la superficie, más lento y meciéndose.
  const EGGS = [
    { nombre: "Patito de goma", modo: "flota", arte: ["   __", " <(o )___", "  ( ._> /", "   `---'"] },
    { nombre: "Barco de papel", modo: "flota", arte: ["   |\\", "   | \\", " __|__\\_", " \\_____/"] },
    { nombre: "Botella con mensaje", modo: "flota", arte: ["  ________", "=|__SOS__|)"] },
    { nombre: "Bicho escapado", modo: "flota", arte: [" \\ /", "-(#)-", " / \\"] },
    { nombre: "Pez", modo: "hundido", arte: ["><(((º>"], rapidez: 2.2 },
    { nombre: "Ancla", modo: "hundido", arte: ["   O", " --+--", "   |", " \\_|_/"] },
    { nombre: "Medidor de agua", modo: "hundido", arte: ["+--------+", "| 0042m3 |", "+--------+"] },
    { nombre: "Cofre", modo: "hundido", arte: ["  ____", " /____\\", " |_[]_|"] },
    { nombre: "Bota vieja", modo: "hundido", arte: ["  _", " | |", " | |__", " |____)"] }
  ];

  let width = 0;
  let height = 0;
  let baseY = 0;
  let surfaceY = 0;
  let cols = 0;
  let color = "#0891B2";
  let deep = "#0C3B54";
  let font = "700 14px monospace";
  let level = -1;                  // nivel suavizado (0–1); -1 = sin iniciar
  let target = 0;
  let drops = [];
  let particles = [];
  let rings = [];
  let eggs = [];
  let nextSpawnMs = 0;
  let nextEggMs = 0;
  let lastMs = 0;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function readTheme() {
    const css = getComputedStyle(document.documentElement);
    color = (css.getPropertyValue("--water-solid") || "").trim() || color;
    deep = (css.getPropertyValue("--water-deep") || "").trim() || deep;
    const mono = (css.getPropertyValue("--font-mono") || "").trim() || "monospace";
    font = "700 " + CELL + "px " + mono;
  }

  function readProgress() {
    const api = window.CazaApp && window.CazaApp.getActivityProgress;
    const p = api ? Number(api()) : 0;
    target = isFinite(p) ? Math.min(1, Math.max(0, p)) : 0;
    if (level < 0) level = target;
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(width / CELL) + 1;
    baseY = height - SURFACE_OFFSET;
  }

  function drawRows(rows, x, y, alpha) {
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * DROP_ALPHA;
    const top = y - (rows.length - 1) * CELL;
    for (let i = 0; i < rows.length; i += 1) {
      ctx.fillText(rows[i], x, top + i * CELL);
    }
  }

  function spawnDrop(now) {
    drops.push({
      x: (Math.floor(rand(3, cols - 3)) + 0.5) * CELL,
      y: CELL * 3,
      vy: 0,
      born: now,
      formMs: rand(900, 1500)
    });
  }

  function splash(x) {
    const count = Math.floor(rand(12, 18));
    for (let i = 0; i < count; i += 1) {
      particles.push({
        ch: SPLASH_CHARS[Math.floor(Math.random() * SPLASH_CHARS.length)],
        x: x,
        y: surfaceY - CELL * 0.5,
        vx: rand(-230, 230),
        vy: rand(-460, -180),
        life: rand(0.8, 1.4),
        age: 0
      });
    }
    rings.push({ x: x, age: 0, life: 2.4 });
  }

  function spawnEgg() {
    const bodyH = height - surfaceY;
    const pool = EGGS.filter(function (e) {
      return e.modo === "flota" || bodyH >= (e.arte.length + 3) * CELL;
    });
    const egg = pool[Math.floor(Math.random() * pool.length)];
    ctx.font = font;
    const w = Math.max.apply(null, egg.arte.map(function (r) { return ctx.measureText(r).width; }));
    eggs.push({
      def: egg,
      x: -w - CELL,
      depth: rand(0.35, 0.8),     // solo hundidos: fracción del cuerpo de agua
      phase: rand(0, Math.PI * 2),
      speed: CURRENT * (egg.modo === "flota" ? rand(0.85, 1.15) : rand(0.5, 0.7)) * (egg.rapidez || 1)
    });
  }

  // Cuerpo del agua: degradado que se oscurece hacia el fondo y textura ASCII arrastrada por la corriente.
  function drawBody(t) {
    const top = surfaceY + CELL * 0.6;
    if (top >= height) return;
    const grad = ctx.createLinearGradient(0, top, 0, height);
    grad.addColorStop(0, color);
    grad.addColorStop(1, deep);
    ctx.globalAlpha = BODY_ALPHA_MIN + (BODY_ALPHA_MAX - BODY_ALPHA_MIN) * level;
    ctx.fillStyle = grad;
    ctx.fillRect(0, top, width, height - top);
    ctx.fillStyle = color;

    const rows = Math.floor((height - top) / CELL);
    for (let r = 2; r < rows; r += 2) {
      const drift = t * CURRENT * (1 - r / (rows + 4));
      const shift = Math.floor(drift / CELL);
      const off = drift % CELL;
      ctx.globalAlpha = 0.16 * (1 - r / (rows + 2));
      for (let c = -1; c < cols; c += 1) {
        const k = c - shift;
        const h = Math.abs(Math.sin(k * 12.9898 + r * 78.233) * 43758.5453) % 1;
        if (h < 0.07) ctx.fillText(h < 0.025 ? "~" : ".", c * CELL + off, top + r * CELL);
      }
    }
  }

  // Superficie: olas suaves de "~" y "-" que se desplazan; las ondas de impacto levantan "^".
  function drawSurface(t) {
    for (let c = 0; c < cols; c += 1) {
      const x = c * CELL + CELL / 2;
      let ch = Math.sin(c * 0.55 + t * 1.6) > 0.15 ? "~" : "-";
      let dy = Math.sin(c * 0.35 + t * 1.2) * 1.5;
      let alpha = SURFACE_ALPHA;
      for (let i = 0; i < rings.length; i += 1) {
        const r = rings[i];
        const k = 1 - r.age / r.life;
        const dist = Math.abs(x - r.x);
        const radius = r.age * RING_SPEED;
        if (Math.abs(dist - radius) < CELL) {
          ch = "^";
          dy -= 5 * k;
          alpha = SURFACE_ALPHA + 0.2 * k;
        } else if (dist < radius && dist > radius - CELL * 2) {
          ch = "~";
          dy += 2 * k;
        }
      }
      ctx.globalAlpha = alpha;
      ctx.fillText(ch, x, surfaceY + dy);
      ctx.globalAlpha = SURFACE_ALPHA * 0.55;
      ctx.fillText(Math.sin(c * 0.4 - t * 1.1) > 0 ? "~" : " ", x, surfaceY + CELL);
    }
  }

  function drawEggs(t, dt) {
    ctx.textAlign = "left";
    eggs = eggs.filter(function (e) {
      e.x += e.speed * dt;
      if (e.x > width + CELL) return false;
      const rows = e.def.arte;
      let bottom;
      if (e.def.modo === "flota") {
        bottom = surfaceY + Math.sin(t * 1.6 + e.phase) * 2.5;
        ctx.globalAlpha = 0.55;
      } else {
        const room = Math.max(0, height - surfaceY - (rows.length + 1) * CELL);
        bottom = surfaceY + (rows.length + 0.5) * CELL + room * e.depth + Math.sin(t * 0.8 + e.phase) * 3;
        ctx.globalAlpha = 0.34;
      }
      const top = bottom - (rows.length - 1) * CELL;
      for (let i = 0; i < rows.length; i += 1) {
        ctx.fillText(rows[i], e.x, top + i * CELL);
      }
      return true;
    });
    ctx.textAlign = "center";
  }

  function frame(now) {
    window.requestAnimationFrame(frame);
    if (document.hidden) {
      lastMs = now;
      return;
    }
    const dt = Math.min(0.05, (now - (lastMs || now)) / 1000);
    lastMs = now;
    const t = now / 1000;

    // El nivel se acerca al objetivo con suavidad (los saltos entre pantallas se deslizan).
    level += (target - level) * Math.min(1, dt * 0.6);
    surfaceY = baseY - Math.max(0, level) * height * MAX_RISE;

    if (now >= nextSpawnMs && drops.length < MAX_DROPS) {
      spawnDrop(now);
      nextSpawnMs = now + rand(700, 1600);
    }
    if (!nextEggMs) nextEggMs = now + EGG_FIRST_MS;
    if (now >= nextEggMs) {
      if (eggs.length < 2) spawnEgg();
      nextEggMs = now + rand(EGG_EVERY_MS[0], EGG_EVERY_MS[1]);
    }

    ctx.clearRect(0, 0, width, height);
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    drawBody(t);
    ctx.fillStyle = color;

    drops = drops.filter(function (d) {
      const age = now - d.born;
      if (age < d.formMs) {
        const step = Math.min(FORMING.length - 1, Math.floor((age / d.formMs) * FORMING.length));
        drawRows(FORMING[step], d.x, d.y, 0.5 + 0.5 * (age / d.formMs));
        return true;
      }
      d.vy = Math.min(d.vy + 900 * dt, 600);
      d.y += d.vy * dt;
      if (d.y >= surfaceY - CELL * 0.5) {
        splash(d.x);
        return false;
      }
      drawRows(DROP_SHAPE, d.x, d.y, 1);
      if (d.vy > 240) drawRows(["'"], d.x, d.y - CELL * 3.2, 0.5);
      return true;
    });

    rings = rings.filter(function (r) {
      r.age += dt;
      return r.age < r.life;
    });
    drawEggs(t, dt);
    drawSurface(t);

    particles = particles.filter(function (p) {
      p.age += dt;
      const k = 1 - p.age / p.life;
      if (k <= 0) return false;
      p.vy += 700 * dt;
      p.x += p.vx * dt;
      p.y = Math.min(p.y + p.vy * dt, surfaceY);
      ctx.globalAlpha = k * DROP_ALPHA;
      ctx.fillText(p.ch, p.x, p.y);
      return true;
    });
  }

  readTheme();
  readProgress();
  resize();
  window.addEventListener("resize", resize);
  // El tema (claro/oscuro) puede cambiar en vivo: releer colores cada segundo es barato.
  window.setInterval(readTheme, 1000);
  window.setInterval(readProgress, 500);
  window.requestAnimationFrame(frame);
})();
