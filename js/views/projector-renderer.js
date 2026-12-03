(function (CazaApp) {
  "use strict";

  const stageEl = document.getElementById("projector-stage");
  const esc = CazaApp.escapeHtml;
  const icon = CazaApp.iconSvg;

  let currentState = null;
  let sortAnimTimer = null;
  let sortRollingNames = null;
  let clockTicker = null;

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme === "oscuro" ? "oscuro" : "claro");
  }

  function fitStageToViewport() {
    if (!stageEl) return;
    const vw = window.innerWidth || 1920;
    const vh = window.innerHeight || 1080;
    const scale = Math.min(vw / 1920, vh / 1080);
    stageEl.style.transform = scale === 1 ? "none" : "scale(" + scale.toFixed(5) + ")";
  }

  function teamCssVars(teamId) {
    return "--card-accent: var(--team-" + teamId + "); --card-soft: var(--team-" + teamId + "-soft); --card-fg: var(--team-" + teamId + "-fg);";
  }

  function teamEmblem(eq, sizeCls, iconPx) {
    if (!eq) return "";
    return '<span class="team-emblem ' + (sizeCls || "team-emblem-md") + '" aria-hidden="true">' + icon(eq.icono || "rocket", iconPx || 24) + "</span>";
  }

  // Agua animada: fase continua aunque el HTML se regenere.
  function phaseDelay(periodMs, offsetMs) {
    return "animation-delay:-" + ((Date.now() + (offsetMs || 0)) % periodMs) + "ms;";
  }

  function waterHtml(pct, id, drain) {
    const bubbles = [[14, 2600, 0], [38, 3100, 900], [61, 2800, 1700], [83, 3400, 500]].map(function (b) {
      return '<i class="bubble" style="left:' + b[0] + "%;" + phaseDelay(b[1], b[2]) + "animation-duration:" + b[1] + 'ms;"></i>';
    }).join("");
    const waveDelay = Date.now() % 2400;
    // drain = { total, elapsed }: la ola comparte el elemento con el vaciado.
    const anim = drain
      ? "animation-duration:" + drain.total + "ms,2400ms;animation-delay:-" + Math.round(drain.elapsed) + "ms,-" + waveDelay + "ms;"
      : "animation-delay:-" + waveDelay + "ms;";
    return (
      '<span class="water"' + (id ? ' id="' + id + '"' : "") + ' style="height:' + pct.toFixed(1) + "%;" + anim + '" aria-hidden="true">' +
      '<span class="water-body">' + bubbles + "</span>" +
      "</span>"
    );
  }

  function clockFillPct(state, sec) {
    const total = (state.rondaPublica && state.rondaPublica.tiempoLimiteSeg) || 0;
    if (!total) return 0;
    return Math.min(100, Math.max(0, ((total - sec) / total) * 100));
  }

  /**
   * Avance de la actividad (0–1) para el nivel del agua de fondo:
   * cada una de las 4 rondas aporta 1/4, y dentro de la ronda avanza con el reloj.
   */
  function activityProgress(state) {
    if (!state) return 0;
    const r = Number(state.rondaActiva) || 1;
    let done;
    if (state.pantallaActual === "lobby") done = 0;
    else if (state.pantallaActual === "sorteo") done = r - 1;
    else if (state.pantallaActual === "ronda") done = r - 1 + clockFillPct(state, getClockSeconds(state)) / 100;
    else if (state.pantallaActual === "cierre") done = r;
    else done = 4;
    return Math.min(1, Math.max(0, done / 4));
  }

  // El logo nunca queda vacío ni lleno: del 15 % (Título) al 85 % (Podio).
  function brandLevel(state) {
    return 15 + 70 * activityProgress(state);
  }

  CazaApp.getActivityProgress = function () {
    return activityProgress(currentState);
  };

  function getClockSeconds(state) {
    const t = state && state.temporizador;
    if (!t) return 0;
    const base = Math.max(0, Number(t.restanteSeg) || 0);
    if (!t.corriendo || !t.ultimoInicioMs) return base;
    const elapsed = Math.max(0, Math.floor((Date.now() - t.ultimoInicioMs) / 1000));
    return Math.max(0, base - elapsed);
  }

  function buildLobbyHtml(state) {
    return (
      '<div class="stage-inner screen-lobby">' +
      CazaApp.brandHtml({ size: "lg", level: brandLevel(state) }) +
      '  <h1 class="lobby-title">CAZA DE LA FALTA</h1>' +
      "</div>"
    );
  }

  function buildSorteoHtml(state) {
    const ronda = state.rondaPublica || { numero: state.rondaActiva, titulo: "", dificultad: "", puntosPorFalta: 100, tiempoLimiteSeg: 240, faltas: [] };
    const equiposById = {};
    state.equipos.forEach(function (eq) { equiposById[eq.id] = eq; });
    const activos = state.equiposActivosRonda || [];

    const isSuddenDeath = ronda.numero === 5;
    const slotCount = isSuddenDeath ? Math.max(2, activos.length) : 3;

    let cardsHtml = "";
    for (let slot = 0; slot < slotCount; slot += 1) {
      if (sortRollingNames && sortRollingNames[slot]) {
        const rollingEq = sortRollingNames[slot];
        cardsHtml +=
          '<article class="sorteo-card is-rolling" style="' + teamCssVars(rollingEq.id) + '">' +
          '  <div class="sorteo-badge">' + icon("shuffle", 28) + "<span>SORTEANDO...</span></div>" +
          teamEmblem(rollingEq, "team-emblem-lg", 58) +
          '  <h2 class="sorteo-team-name">' + esc(rollingEq.nombre) + "</h2>" +
          "</article>";
      } else if (activos[slot] && equiposById[activos[slot]]) {
        const eq = equiposById[activos[slot]];
        cardsHtml +=
          '<article class="sorteo-card is-locked" style="' + teamCssVars(eq.id) + '">' +
          '  <div class="sorteo-badge">' + icon("check-circle", 28) + "<span>TURNO " + (slot + 1) + "</span></div>" +
          teamEmblem(eq, "team-emblem-lg", 58) +
          '  <h2 class="sorteo-team-name">' + esc(eq.nombre) + "</h2>" +
          '  <div class="sorteo-stats tabular-nums">' +
          "    <span>" + eq.puntajeTotal + " pts</span>" +
          "    <span>·</span>" +
          "    <span>" + eq.rondasJugadas + (eq.rondasJugadas === 1 ? " ronda" : " rondas") + "</span>" +
          "  </div>" +
          "</article>";
      } else {
        cardsHtml +=
          '<article class="sorteo-card is-pending">' +
          '  <div class="sorteo-badge">' + icon("lock", 28) + "<span>CUPO " + (slot + 1) + "</span></div>" +
          '  <h2 class="sorteo-team-name">?</h2>' +
          "</article>";
      }
    }

    const roundLabel = isSuddenDeath ? "MUERTE SÚBITA" : "RONDA " + ronda.numero + " · " + String(ronda.dificultad || "").toUpperCase();
    return (
      '<div class="stage-inner screen-sorteo">' +
      CazaApp.brandHtml({ size: "md", level: brandLevel(state), className: "sorteo-brand" }) +
      '  <header class="sorteo-header">' +
      '    <h1 class="sorteo-title">' + esc(roundLabel) + "</h1>" +
      '    <div class="sorteo-meta tabular-nums">' +
      "      <span>" + ronda.puntosPorFalta + " pts/falta</span>" +
      "      <span>·</span>" +
      "      <span>" + (ronda.faltas ? ronda.faltas.length : (isSuddenDeath ? 1 : 3)) + (isSuddenDeath ? " falta" : " faltas") + "</span>" +
      "      <span>·</span>" +
      "      <span>" + CazaApp.formatClock(ronda.tiempoLimiteSeg) + "</span>" +
      "    </div>" +
      "  </header>" +
      '  <section class="sorteo-cards' + (isSuddenDeath ? " is-sudden-death" : "") + '">' + cardsHtml + "</section>" +
      "</div>"
    );
  }

  function buildRondaHtml(state) {
    const ronda = state.rondaPublica;
    if (!ronda) return buildLobbyHtml(state);

    const equiposById = {};
    state.equipos.forEach(function (eq) { equiposById[eq.id] = eq; });
    const isSuddenDeath = ronda.numero === 5;
    const tope = isSuddenDeath ? 1 : 2;
    const sec = getClockSeconds(state);

    let clockCls = "clock-box tabular-nums";
    let clockWarn = "";
    if (sec < 15) {
      clockCls += " is-danger";
      clockWarn = '<span class="clock-sublabel">ÚLTIMOS SEGUNDOS</span>';
    } else if (sec < 45) {
      clockCls += " is-warning";
      clockWarn = icon("alert-triangle", 26);
    }

    const pillsHtml = ronda.faltas.map(function (f) {
      if (f.estado === "descubierta") {
        const winner = equiposById[f.equipoGanadorId];
        const shortEq = winner ? winner.nombre : "Eq " + f.equipoGanadorId;
        return (
          '<span class="fault-pill is-discovered" style="--pill-accent: var(--team-' + f.equipoGanadorId + "); --pill-fg: var(--team-" + f.equipoGanadorId + '-fg);">' +
          icon("check-circle", 18) +
          "<span>" + esc(f.id + " · " + shortEq) + "</span>" +
          "</span>"
        );
      }
      if (f.estado === "reveladaSinPuntos") {
        return (
          '<span class="fault-pill is-revealed">' +
          icon("eye", 18) +
          "<span>" + esc(f.id + " · REVELADA") + "</span>" +
          "</span>"
        );
      }
      return (
        '<span class="fault-pill">' +
        icon("lock", 18) +
        "<span>" + esc(f.id + " · OCULTA") + "</span>" +
        "</span>"
      );
    }).join("");

    const rulesHtml = ronda.especificacion.reglas.map(function (regla) {
      return "<li>" + esc(regla) + "</li>";
    }).join("");

    // Pista: tachado si ya no queda en la ronda; una franja por cada acierto con el color del equipo.
    const tachadas = state.tecnicasTachadas || [];
    const legendHtml = CazaApp.TIPOS_FALTA_IEEE.map(function (t) {
      const aciertos = ronda.faltas.filter(function (f) {
        return f.estado === "descubierta" && f.tipoFaltaIEEE === t.clave;
      });
      const stripes = aciertos.map(function (f) {
        return '<i style="background-color: var(--team-' + f.equipoGanadorId + ');"></i>';
      }).join("");
      const struck = tachadas.indexOf(t.clave) !== -1 && aciertos.length === 0;
      return (
        '<span class="ieee-pill' + (struck ? " is-struck" : "") + (aciertos.length ? " is-hit" : "") + '">' +
        "<span>" + esc(t.etiquetaCorta) + "</span>" +
        (stripes ? '<span class="tech-stripes">' + stripes + "</span>" : "") +
        "</span>"
      );
    }).join("");

    const codeHtml = CazaApp.buildCodeLinesHtml(ronda.lineasPseudocodigo, ronda.faltas, {
      interactive: false,
      equiposById: equiposById
    });

    const nowMs = Date.now();
    const activeIds = state.equiposActivosRonda || [];
    const teamsHtml = activeIds.map(function (eqId) {
      const eq = equiposById[eqId];
      if (!eq) return "";
      const count = (state.faltasEnRondaPorEquipo && state.faltasEnRondaPorEquipo[eqId]) || 0;
      const until = (state.enfriamientos && state.enfriamientos[eqId]) || 0;
      const waitSec = until > nowMs ? Math.ceil((until - nowMs) / 1000) : 0;

      let cardCls = "team-strip-card";
      let statusHtml = "";
      let tankHtml = "";
      if (count >= tope) {
        cardCls += " is-capped";
        statusHtml = '<span class="team-status-label is-capped">' + icon("shield-limit", 20) + "<span>TOPE " + tope + "/" + tope + "</span></span>";
      } else if (waitSec > 0) {
        cardCls += " is-cooldown";
        // Tanque vertical: se vacía con una animación continua; el desfase negativo
        // conserva la fase aunque la tarjeta se regenere en cada tic.
        const total = CazaApp.CONSTANTS.COOLDOWN_MS;
        const elapsed = Math.min(total, Math.max(0, total - (until - nowMs)));
        const pct = 100 - (elapsed / total) * 100;
        statusHtml =
          '<span class="team-status-label is-cooldown">' + icon("clock-wait", 20) +
          '<span class="tabular-nums">ESPERA ' + waitSec + "s</span></span>";
        tankHtml =
          '<span class="cooldown-tank">' +
          waterHtml(pct, "", { total: total, elapsed: elapsed }) +
          "</span>";
      } else {
        statusHtml = '<span class="team-status-label is-active">' + icon("check-circle", 20) + "<span>ACTIVO</span></span>";
      }

      return (
        '<article class="' + cardCls + '" style="' + teamCssVars(eq.id) + '">' +
        '  <div class="team-strip-top">' +
        '    <span class="team-strip-name">' + teamEmblem(eq, "team-emblem-sm", 20) + "<span>" + esc(eq.nombre) + "</span></span>" +
        '    <span class="team-strip-score tabular-nums">' + eq.puntajeTotal + " pts</span>" +
        "  </div>" +
        '  <div class="team-strip-bottom">' +
        '    <span class="team-cap-pill tabular-nums">' + count + "/" + tope + "</span>" +
        statusHtml +
        "  </div>" +
        tankHtml +
        "</article>"
      );
    }).join("");

    const roundTag = isSuddenDeath ? "MUERTE SÚBITA · DESEMPATE" : "RONDA " + ronda.numero + " · " + ronda.puntosPorFalta + " PTS";
    const evalBanner = state.temporizador && state.temporizador.pausadoPorEvaluacion
      ? '<span class="eval-banner">' + icon("pause", 18) + "<span>PAUSADO · EVALUANDO</span></span>"
      : "";

    return (
      '<div class="stage-inner screen-ronda">' +
      '  <header class="round-topbar">' +
      '    <div class="round-id-block">' +
      CazaApp.brandHtml({ size: "mono", level: brandLevel(state) }) +
      '      <span class="round-badge' + (isSuddenDeath ? " is-sudden-death" : "") + '">' + esc(roundTag) + "</span>" +
      '      <span class="round-title-text">' + esc(ronda.dificultad || "") + "</span>" +
      "    </div>" +
      '    <div class="fault-pills">' + pillsHtml + "</div>" +
      '    <div class="round-clock-block">' +
      evalBanner +
      '      <div id="proj-clock-box" class="' + clockCls + '">' +
      waterHtml(clockFillPct(state, sec), "proj-clock-water") +
      '        <span id="proj-clock-val">' + CazaApp.formatClock(sec) + "</span>" +
      clockWarn +
      "      </div>" +
      "    </div>" +
      "  </header>" +
      '  <section class="round-body">' +
      '    <aside class="spec-panel">' +
      '      <div class="spec-content">' +
      '        <h2 class="spec-challenge-title">' + esc(ronda.titulo) + "</h2>" +
      '        <p class="spec-context">' + esc(ronda.especificacion.contexto) + "</p>" +
      '        <dl class="spec-io">' +
      "          <div><dt>Recibe</dt><dd>" + esc(ronda.especificacion.entradas) + "</dd></div>" +
      "          <div><dt>Devuelve</dt><dd>" + esc(ronda.especificacion.salidaEsperada) + "</dd></div>" +
      "        </dl>" +
      "        <div>" +
      '          <h3 class="spec-rules-heading">Reglas</h3>' +
      '          <ul class="spec-rules-list">' + rulesHtml + "</ul>" +
      "        </div>" +
      "      </div>" +
      '      <div class="ieee-legend">' +
      '        <div class="ieee-legend-title">Técnicas</div>' +
      '        <div class="ieee-legend-pills">' + legendHtml + "</div>" +
      "      </div>" +
      "    </aside>" +
      '    <section class="code-panel">' +
      '      <div class="code-lines">' + codeHtml + "</div>" +
      "    </section>" +
      "  </section>" +
      '  <footer id="proj-teams-bar" class="active-teams-bar' + (isSuddenDeath ? " is-sudden-death" : "") + '">' +
      teamsHtml +
      "  </footer>" +
      "</div>"
    );
  }

  function buildCierreHtml(state) {
    const ronda = state.rondaPublica;
    const equiposById = {};
    state.equipos.forEach(function (eq) { equiposById[eq.id] = eq; });
    const tiposMap = CazaApp.TIPOS_MAP || {};

    if (state.subVistaCierre === "tabla") {
      const sorted = state.equipos.slice().sort(function (a, b) {
        if (state.ganadorMuerteSubitaId) {
          if (a.id === state.ganadorMuerteSubitaId) return -1;
          if (b.id === state.ganadorMuerteSubitaId) return 1;
        }
        if (b.puntajeTotal !== a.puntajeTotal) return b.puntajeTotal - a.puntajeTotal;
        for (let r = 3; r >= 0; r -= 1) {
          const fa = (a.faltasPorRonda && a.faltasPorRonda[r]) || 0;
          const fb = (b.faltasPorRonda && b.faltasPorRonda[r]) || 0;
          if (fb !== fa) return fb - fa;
        }
        if (a.rondasJugadas !== b.rondasJugadas) return a.rondasJugadas - b.rondasJugadas;
        return a.id - b.id;
      });

      const rIdx = Math.min(3, Math.max(0, state.rondaActiva - 1));
      const ptsMap = state.puntosGanadosEnRondaPorEquipo || {};
      const rowsHtml = sorted.map(function (eq, idx) {
        const faltasRonda = state.rondaActiva <= 4 ? ((eq.faltasPorRonda && eq.faltasPorRonda[rIdx]) || 0) : ((state.faltasEnRondaPorEquipo && state.faltasEnRondaPorEquipo[eq.id]) || 0);
        const tope = state.rondaActiva === 5 ? 1 : 2;
        const deltaPts = ptsMap[eq.id] || 0;

        return (
          '<div class="tabla-row" style="' + teamCssVars(eq.id) + '">' +
          '  <span class="tabla-pos tabular-nums">' + (idx + 1) + ".º</span>" +
          '  <span class="tabla-team">' + teamEmblem(eq, "team-emblem-md", 24) + "<span>" + esc(eq.nombre) + "</span></span>" +
          '  <span class="tabular-nums">' + eq.rondasJugadas + " rondas</span>" +
          '  <span class="tabular-nums">' + faltasRonda + "/" + tope + "</span>" +
          '  <span class="tabla-delta tabular-nums">' + (deltaPts > 0 ? "+" + deltaPts + " pts" : "—") + "</span>" +
          '  <span class="tabla-total tabular-nums">' + eq.puntajeTotal + " pts</span>" +
          "</div>"
        );
      }).join("");

      return (
        '<div class="stage-inner screen-cierre">' +
        '  <header class="cierre-header">' +
        '    <h1 class="cierre-title">TABLA GENERAL · TRAS RONDA ' + state.rondaActiva + "</h1>" +
        "  </header>" +
        '  <div class="tabla-head-row">' +
        "    <span>Pos</span><span>Equipo</span><span>Rondas</span><span>Ronda " + state.rondaActiva + "</span><span>Ganado</span><span style='text-align:right'>Total</span>" +
        "  </div>" +
        '  <div class="tabla-rows">' + rowsHtml + "</div>" +
        "</div>"
      );
    }

    // Sub-vista A: Repaso técnico
    const faltas = ronda ? ronda.faltas : [];
    const cardsHtml = faltas.map(function (f) {
      const isWon = f.estado === "descubierta" && f.equipoGanadorId;
      const style = isWon ? teamCssVars(f.equipoGanadorId) : "--card-accent: var(--status-danger); --card-fg: var(--status-danger-fg);";
      const winnerEq = isWon ? equiposById[f.equipoGanadorId] : null;
      const winnerLabel = isWon && winnerEq
        ? winnerEq.nombre + " (+" + ronda.puntosPorFalta + " pts)"
        : "Sin capturar (Revelada)";
      const tipoObj = tiposMap[f.tipoFaltaIEEE];
      const tipoLabel = tipoObj ? tipoObj.nombre : (f.tipoFaltaIEEE || "—");
      const linesLabel = CazaApp.formatLinesLabel(f.lineasAfectadas);
      const ex = f.ejemploGuia || { entrada: "—", salidaEsperada: "—", salidaFallida: "—" };

      const winnerIcon = isWon && winnerEq ? (winnerEq.icono || "check-circle") : "eye";
      return (
        '<article class="repaso-card" style="' + style + '">' +
        '  <div class="repaso-card-head">' +
        '    <div class="repaso-tags">' +
        "      <span>" + esc(f.id + " · " + linesLabel + " · " + tipoLabel) + "</span>" +
        "    </div>" +
        '    <span class="repaso-winner">' + icon(winnerIcon, 20) + "<span>" + esc(winnerLabel) + "</span></span>" +
        "  </div>" +
        '  <p class="repaso-desc">' + esc(f.descripcionFalta || "") + "</p>" +
        '  <div class="repaso-example">' +
        "    <span>Entrada: " + esc(ex.entrada) + "</span>" +
        "    <span>Fallida: " + esc(ex.salidaFallida) + "</span>" +
        "    <span>Esperada: " + esc(ex.salidaEsperada) + "</span>" +
        "  </div>" +
        "</article>"
      );
    }).join("");

    return (
      '<div class="stage-inner screen-cierre">' +
      '  <header class="cierre-header">' +
      '    <h1 class="cierre-title">CIERRE RONDA ' + state.rondaActiva + " · REPASO TÉCNICO</h1>" +
      '    <span class="cierre-subtitle">' + esc(ronda ? ronda.titulo : "") + "</span>" +
      "  </header>" +
      '  <div class="repaso-list">' + cardsHtml + "</div>" +
      "</div>"
    );
  }

  function buildPodioHtml(state) {
    const sorted = state.equipos.slice().sort(function (a, b) {
      if (state.ganadorMuerteSubitaId) {
        if (a.id === state.ganadorMuerteSubitaId) return -1;
        if (b.id === state.ganadorMuerteSubitaId) return 1;
      }
      if (b.puntajeTotal !== a.puntajeTotal) return b.puntajeTotal - a.puntajeTotal;
      for (let r = 3; r >= 0; r -= 1) {
        const fa = (a.faltasPorRonda && a.faltasPorRonda[r]) || 0;
        const fb = (b.faltasPorRonda && b.faltasPorRonda[r]) || 0;
        if (fb !== fa) return fb - fa;
      }
      if (a.rondasJugadas !== b.rondasJugadas) return a.rondasJugadas - b.rondasJugadas;
      return a.id - b.id;
    });

    const p1 = sorted[0];
    const p2 = sorted[1];
    const p3 = sorted[2];

    function sameFaults(a, b) {
      for (let r = 0; r < 4; r += 1) {
        if (((a.faltasPorRonda && a.faltasPorRonda[r]) || 0) !== ((b.faltasPorRonda && b.faltasPorRonda[r]) || 0)) return false;
      }
      return true;
    }
    function tiedWithLeader(eq) {
      return Boolean(eq && p1 && !state.ganadorMuerteSubitaId &&
        eq.puntajeTotal === p1.puntajeTotal && sameFaults(eq, p1));
    }
    const sharedFirst = tiedWithLeader(p2);
    const byDifficulty = Boolean(p2 && !state.ganadorMuerteSubitaId && !sharedFirst && p2.puntajeTotal === p1.puntajeTotal);

    function buildTopBlock(eq, rank, rankText) {
      if (!eq) return "";
      return (
        '<article class="podio-block rank-' + rank + '" style="' + teamCssVars(eq.id) + '">' +
        '  <span class="podio-rank-pill">' + icon("trophy", 26) + " <span>" + rankText + "</span></span>" +
        teamEmblem(eq, "team-emblem-podio", 48) +
        '  <h2 class="podio-team-name">' + esc(eq.nombre) + "</h2>" +
        '  <div class="podio-team-score tabular-nums">' + eq.puntajeTotal + " pts</div>" +
        "</article>"
      );
    }

    const restHtml = sorted.slice(3).map(function (eq, idx) {
      return (
        '<article class="podio-rest-card" style="' + teamCssVars(eq.id) + '">' +
        '  <div class="podio-rest-rank tabular-nums">' + (idx + 4) + ".º LUGAR</div>" +
        '  <div class="podio-rest-head">' + teamEmblem(eq, "team-emblem-rest", 28) + '<div class="podio-rest-name">' + esc(eq.nombre) + "</div></div>" +
        '  <div class="podio-rest-score tabular-nums">' + eq.puntajeTotal + " pts</div>" +
        "</article>"
      );
    }).join("");

    let suddenChip = "";
    if (state.ganadorMuerteSubitaId) {
      suddenChip = '<span class="podio-tiebreak-chip">Desempate Muerte Súbita</span>';
    } else if (sharedFirst) {
      suddenChip = '<span class="podio-tiebreak-chip">Empate en 1.er lugar</span>';
    } else if (byDifficulty) {
      suddenChip = '<span class="podio-tiebreak-chip">Desempate por dificultad (R4 &gt; R3 &gt; R2 &gt; R1)</span>';
    }

    return (
      '<div class="stage-inner screen-podio">' +
      '  <header class="podio-header">' + CazaApp.brandHtml({ size: "md", level: brandLevel(state), className: "podio-brand" }) + icon("trophy", 42) + "<h1>PODIO FINAL · CAZA DE LA FALTA</h1>" + suddenChip + "</header>" +
      '  <section class="podio-stage">' +
      buildTopBlock(p2, sharedFirst ? 1 : 2, sharedFirst ? "1.er LUGAR" : "2.º LUGAR") +
      buildTopBlock(p1, 1, "1.er LUGAR") +
      buildTopBlock(p3, tiedWithLeader(p3) ? 1 : 3, tiedWithLeader(p3) ? "1.er LUGAR" : "3.er LUGAR") +
      "  </section>" +
      '  <section class="podio-rest-grid">' + restHtml + "</section>" +
      "</div>"
    );
  }

  function render(state) {
    if (!stageEl || !state) return;
    currentState = state;
    applyTheme(state.temaVisual);

    let html = "";
    if (state.pantallaActual === "lobby") {
      html = buildLobbyHtml(state);
    } else if (state.pantallaActual === "sorteo") {
      html = buildSorteoHtml(state);
    } else if (state.pantallaActual === "ronda") {
      html = buildRondaHtml(state);
    } else if (state.pantallaActual === "cierre") {
      html = buildCierreHtml(state);
    } else if (state.pantallaActual === "podio") {
      html = buildPodioHtml(state);
    } else {
      html = buildLobbyHtml(state);
    }

    stageEl.innerHTML = html;
    fitSpecPanel();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { fitSpecPanel(); });
  }

  // Reduce la letra de la especificación solo si no cabe en el panel.
  function fitSpecPanel() {
    if (!stageEl) return;
    const panel = stageEl.querySelector(".spec-panel");
    if (!panel) return;
    let size = 25;
    panel.style.setProperty("--spec-fs", size + "px");
    while (panel.scrollHeight > panel.clientHeight + 1 && size > 18) {
      size -= 1;
      panel.style.setProperty("--spec-fs", size + "px");
    }
  }

  function startSortAnimation(payload) {
    if (!currentState) return;
    if (sortAnimTimer) {
      clearInterval(sortAnimTimer);
      sortAnimTimer = null;
    }

    const candidatos = (currentState.equipos || []).filter(function (eq) {
      return !payload.candidatosIds || payload.candidatosIds.indexOf(eq.id) !== -1;
    });
    const pool = candidatos.length > 0 ? candidatos : (currentState.equipos || []);
    const duration = Number(payload.duracionMs) || 2500;
    const startMs = Date.now();

    sortAnimTimer = setInterval(function () {
      const elapsed = Date.now() - startMs;
      if (elapsed >= duration) {
        clearInterval(sortAnimTimer);
        sortAnimTimer = null;
        sortRollingNames = null;
        render(currentState);
        return;
      }

      sortRollingNames = [
        pool[Math.floor(Math.random() * pool.length)],
        pool[Math.floor(Math.random() * pool.length)],
        pool[Math.floor(Math.random() * pool.length)]
      ];
      render(currentState);
    }, 110);
  }

  function startClockLoop() {
    if (clockTicker) clearInterval(clockTicker);
    clockTicker = setInterval(function () {
      if (!currentState || currentState.pantallaActual !== "ronda") return;
      const clockValEl = document.getElementById("proj-clock-val");
      const clockBoxEl = document.getElementById("proj-clock-box");
      if (clockValEl && clockBoxEl) {
        const sec = getClockSeconds(currentState);
        clockValEl.textContent = CazaApp.formatClock(sec);
        const waterEl = document.getElementById("proj-clock-water");
        if (waterEl) waterEl.style.height = clockFillPct(currentState, sec).toFixed(1) + "%";
        CazaApp.setBrandLevel(stageEl, brandLevel(currentState));
        clockBoxEl.classList.toggle("is-warning", sec < 45 && sec >= 15);
        clockBoxEl.classList.toggle("is-danger", sec < 15);
      }

      const hasCooldown = currentState.enfriamientos && Object.keys(currentState.enfriamientos).length > 0;
      if (hasCooldown) {
        const equiposById = {};
        currentState.equipos.forEach(function (eq) { equiposById[eq.id] = eq; });
        const nowMs = Date.now();
        let needsStripRefresh = false;
        Object.keys(currentState.enfriamientos).forEach(function (idStr) {
          if (currentState.enfriamientos[idStr] >= nowMs - 400) {
            needsStripRefresh = true;
          }
        });
        if (needsStripRefresh) {
          const barEl = document.getElementById("proj-teams-bar");
          if (barEl) {
            const tmp = document.createElement("div");
            tmp.innerHTML = buildRondaHtml(currentState);
            const newBar = tmp.querySelector("#proj-teams-bar");
            if (newBar) barEl.innerHTML = newBar.innerHTML;
          }
        }
      }
    }, 200);
  }

  const sync = CazaApp.createSyncClient({
    role: "projector",
    onMessage: function (envelope) {
      if (envelope.type === CazaApp.SYNC_EVENTS.STATE_SYNC) {
        try {
          window.sessionStorage.setItem(CazaApp.CONSTANTS.PUBLIC_CACHE_KEY, JSON.stringify(envelope.payload));
        } catch (err) {
          // Ignorar
        }
        render(envelope.payload);
      } else if (envelope.type === CazaApp.SYNC_EVENTS.SORT_ANIMATION) {
        startSortAnimation(envelope.payload || {});
      }
    }
  });

  // Atajos discretos para Plan B (pantalla duplicada)
  document.addEventListener("keydown", function (ev) {
    if (ev.target && (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA")) return;
    const key = ev.key;
    if (key === " " || key === "p" || key === "P") {
      ev.preventDefault();
      if (currentState && currentState.pantallaActual === "lobby") {
        sync.emit(CazaApp.SYNC_EVENTS.PROJECTOR_START_CLICK, { accion: "INICIAR_DESDE_LOBBY" });
      } else {
        sync.emit(CazaApp.SYNC_EVENTS.PROJECTOR_START_CLICK, { accion: "TOGGLE_TIMER" });
      }
    } else if (key === "s" || key === "S") {
      ev.preventDefault();
      sync.emit(CazaApp.SYNC_EVENTS.PROJECTOR_START_CLICK, { accion: "EJECUTAR_SORTEO" });
    } else if (key === "m" || key === "M") {
      ev.preventDefault();
      sync.emit(CazaApp.SYNC_EVENTS.PROJECTOR_START_CLICK, { accion: "ALTERNAR_MARCADOR" });
    }
  });

  window.addEventListener("resize", fitStageToViewport);

  // Arranque inicial limpio en Lobby o última vista pública sanitizada cacheada en sesión
  let initialPublic = {
    pantallaActual: "lobby",
    subVistaCierre: "repaso",
    rondaActiva: 1,
    temaVisual: "claro",
    equipos: [],
    equiposActivosRonda: [],
    faltasEnRondaPorEquipo: {},
    enfriamientos: {},
    temporizador: { restanteSeg: 240, corriendo: false, pausadoPorEvaluacion: false, ultimoInicioMs: null },
    rondaPublica: null
  };

  try {
    const cached = window.sessionStorage.getItem(CazaApp.CONSTANTS.PUBLIC_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.pantallaActual) initialPublic = parsed;
    }
  } catch (err) {
    // Usar lobby por defecto
  }

  fitStageToViewport();
  render(initialPublic);
  startClockLoop();
  sync.emit(CazaApp.SYNC_EVENTS.PING, { origen: "projector" });
  // Latido ligero para re-enlazar automáticamente si index.html se recarga (F5) bajo file://
  setInterval(function () {
    if (window.opener && !window.opener.closed) {
      sync.emit(CazaApp.SYNC_EVENTS.PING, { origen: "projector" });
    }
  }, 3000);
})(window.CazaApp = window.CazaApp || {});
