(function (CazaApp) {
  "use strict";

  const topbarEl = document.getElementById("presenter-topbar");
  const mainEl = document.getElementById("presenter-main");
  const modalEl = document.getElementById("teams-modal");
  const modalFormEl = document.getElementById("teams-edit-form");
  const btnCloseModal = document.getElementById("btn-close-teams-modal");

  const esc = CazaApp.escapeHtml;
  const icon = CazaApp.iconSvg;

  let state = CazaApp.loadState();
  let selectedTeamId = null;
  let selectedLine = null;
  let selectedTipo = null;
  let manualOverrideIds = new Set();
  let timeoutNotifiedForRound = false;
  let timerInterval = null;

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme === "oscuro" ? "oscuro" : "claro");
  }

  function getActiveRound() {
    return CazaApp.getRoundByNumber(state.rondaActiva);
  }

  function getFaultState(rondaNum, faltaId) {
    const rMap = state.faltasEstadoPorRonda[rondaNum] || {};
    return rMap[faltaId] || { estado: "oculta", equipoGanadorId: null };
  }

  function getLiveFaultsForRound(ronda) {
    return ronda.faltas.map(function (f) {
      const live = getFaultState(ronda.numero, f.id);
      return Object.assign({}, f, {
        estado: live.estado,
        equipoGanadorId: live.equipoGanadorId
      });
    });
  }

  // Sin faltas ocultas la ronda está cerrada: el reloj queda detenido.
  function isRoundClosed() {
    if (state.pantallaActual !== "ronda") return false;
    return getLiveFaultsForRound(getActiveRound()).every(function (f) { return f.estado !== "oculta"; });
  }

  function clearSelection() {
    selectedTeamId = null;
    selectedLine = null;
    selectedTipo = null;
  }

  function commitState(skipSync) {
    CazaApp.saveState(state);
    applyTheme(state.temaVisual);
    render();
    if (!skipSync) {
      sync.emit(CazaApp.SYNC_EVENTS.STATE_SYNC, CazaApp.getPublicState(state, getActiveRound()));
    }
  }

  function getTeamById(id) {
    for (let i = 0; i < state.equipos.length; i += 1) {
      if (state.equipos[i].id === id) return state.equipos[i];
    }
    return null;
  }

  function teamBadge(eq, size) {
    if (!eq) return "";
    return (
      '<span class="team-emblem-sm" style="background:var(--team-' + eq.id + ");color:var(--team-" + eq.id + '-fg)">' +
      icon(eq.icono || "rocket", size || 14) +
      "</span>"
    );
  }

  // ---------------- ACCIONES DE PARTIDA ----------------
  function prepareRound(roundNum) {
    const round = CazaApp.getRoundByNumber(roundNum);
    CazaApp.freezeTimerInPlace(state, Date.now());
    state.rondaActiva = round.numero;
    state.pantallaActual = "sorteo";
    state.subVistaCierre = "repaso";
    state.equiposActivosRonda = [];
    state.faltasEnRondaPorEquipo = {};
    state.puntosGanadosEnRondaPorEquipo = {};
    state.enfriamientos = {};
    state.tecnicasFallidasPorRonda = state.tecnicasFallidasPorRonda || {};
    state.tecnicasFallidasPorRonda[round.numero] = [];
    state.temporizador = {
      restanteSeg: round.tiempoLimiteSeg,
      corriendo: false,
      pausadoPorEvaluacion: false,
      ultimoInicioMs: null
    };
    timeoutNotifiedForRound = false;
    clearSelection();
  }

  function goFromLobby() {
    CazaApp.pushUndoSnapshot(state, Date.now());
    prepareRound(1);
    commitState();
  }

  function runDraw() {
    if (state.pantallaActual === "lobby") {
      goFromLobby();
      return;
    }
    if (state.pantallaActual === "cierre") {
      const nextRound = state.rondaActiva + 1;
      if (nextRound <= 4) {
        CazaApp.pushUndoSnapshot(state, Date.now());
        prepareRound(nextRound);
        commitState();
      }
      return;
    }
    if (state.pantallaActual !== "sorteo") return;

    CazaApp.pushUndoSnapshot(state, Date.now());
    const empateIds = state.rondaActiva === 5
      ? CazaApp.detectarEmpatePrimerLugar(state.equipos, state.ganadorMuerteSubitaId)
      : null;

    const picked = CazaApp.seleccionarEquiposRonda(state.equipos, state.rondaActiva, empateIds);
    state.equiposActivosRonda = picked;
    state.faltasEnRondaPorEquipo = {};
    state.puntosGanadosEnRondaPorEquipo = {};
    picked.forEach(function (id) {
      state.faltasEnRondaPorEquipo[id] = 0;
      state.puntosGanadosEnRondaPorEquipo[id] = 0;
    });

    CazaApp.audio.playDrawSound(state.sonidoActivo);
    commitState();

    const elegibilidad = CazaApp.analizarElegibilidadEquipos(state.equipos, state.rondaActiva);
    const candidatosIds = elegibilidad
      .filter(function (item) { return item.peso !== 0; })
      .map(function (item) { return item.equipo.id; });

    sync.emit(CazaApp.SYNC_EVENTS.SORT_ANIMATION, {
      rondaActiva: state.rondaActiva,
      candidatosIds: candidatosIds,
      seleccionadosIds: picked,
      duracionMs: CazaApp.CONSTANTS.SORT_DURATION_MS
    });
  }

  function applyManualTeams() {
    if (manualOverrideIds.size !== 3 && state.rondaActiva !== 5) return;
    if (manualOverrideIds.size < 2 && state.rondaActiva === 5) return;

    CazaApp.pushUndoSnapshot(state, Date.now());
    const picked = Array.from(manualOverrideIds);
    state.equiposActivosRonda = picked;
    state.faltasEnRondaPorEquipo = {};
    state.puntosGanadosEnRondaPorEquipo = {};
    picked.forEach(function (id) {
      state.faltasEnRondaPorEquipo[id] = 0;
      state.puntosGanadosEnRondaPorEquipo[id] = 0;
    });
    commitState();
  }

  function projectChallenge() {
    if (!state.equiposActivosRonda || state.equiposActivosRonda.length === 0) return;
    CazaApp.pushUndoSnapshot(state, Date.now());
    if (state.rondaActiva <= 4 && state.rondasContabilizadas.indexOf(state.rondaActiva) === -1) {
      state.equiposActivosRonda.forEach(function (eqId) {
        const eq = getTeamById(eqId);
        if (eq) eq.rondasJugadas += 1;
      });
      state.rondasContabilizadas.push(state.rondaActiva);
    }

    const round = getActiveRound();
    state.pantallaActual = "ronda";
    state.temporizador.restanteSeg = round.tiempoLimiteSeg;
    state.temporizador.corriendo = true;
    state.temporizador.pausadoPorEvaluacion = false;
    state.temporizador.ultimoInicioMs = Date.now();
    timeoutNotifiedForRound = false;
    clearSelection();
    commitState();
  }

  function toggleTimer() {
    if (state.pantallaActual !== "ronda" || isRoundClosed()) return;
    const now = Date.now();
    CazaApp.pushUndoSnapshot(state, now);
    if (state.temporizador.corriendo) {
      CazaApp.freezeTimerInPlace(state, now);
      state.temporizador.pausadoPorEvaluacion = true;
    } else if (state.temporizador.restanteSeg > 0) {
      state.temporizador.corriendo = true;
      state.temporizador.pausadoPorEvaluacion = false;
      state.temporizador.ultimoInicioMs = now;
    }
    commitState();
  }

  function addSeconds(delta) {
    if (state.pantallaActual !== "ronda" || isRoundClosed()) return;
    const now = Date.now();
    CazaApp.pushUndoSnapshot(state, now);
    const current = CazaApp.getRemainingSeconds(state.temporizador, now);
    state.temporizador.restanteSeg = Math.max(0, current + delta);
    if (state.temporizador.corriendo) {
      state.temporizador.ultimoInicioMs = now;
    }
    timeoutNotifiedForRound = false;
    commitState();
  }

  function resetClock() {
    if (state.pantallaActual !== "ronda" || isRoundClosed()) return;
    const round = getActiveRound();
    CazaApp.pushUndoSnapshot(state, Date.now());
    state.temporizador = {
      restanteSeg: round.tiempoLimiteSeg,
      corriendo: false,
      pausadoPorEvaluacion: false,
      ultimoInicioMs: null
    };
    timeoutNotifiedForRound = false;
    commitState();
  }

  function applyCooldown(equipoId, tecnicaFallida) {
    if (!equipoId) return;
    const now = Date.now();
    CazaApp.pushUndoSnapshot(state, now);
    if (tecnicaFallida) {
      state.tecnicasFallidasPorRonda = state.tecnicasFallidasPorRonda || {};
      const lista = state.tecnicasFallidasPorRonda[state.rondaActiva] || [];
      if (lista.indexOf(tecnicaFallida) === -1) lista.push(tecnicaFallida);
      state.tecnicasFallidasPorRonda[state.rondaActiva] = lista;
    }
    state.enfriamientos[equipoId] = now + CazaApp.CONSTANTS.COOLDOWN_MS;
    CazaApp.audio.playWaitSound(state.sonidoActivo);
    clearSelection();
    commitState();
  }

  function clearCooldown(equipoId) {
    if (!state.enfriamientos[equipoId]) return;
    CazaApp.pushUndoSnapshot(state, Date.now());
    delete state.enfriamientos[equipoId];
    commitState();
  }

  function confirmValidHit(faltaId) {
    if (!selectedTeamId) return;
    const round = getActiveRound();
    const eq = getTeamById(selectedTeamId);
    if (!eq) return;

    const tope = CazaApp.getRoundCap(round.numero);
    const currentHits = state.faltasEnRondaPorEquipo[eq.id] || 0;
    if (currentHits >= tope) return;

    const now = Date.now();
    CazaApp.pushUndoSnapshot(state, now);

    state.faltasEstadoPorRonda[round.numero][faltaId] = {
      estado: "descubierta",
      equipoGanadorId: eq.id
    };

    eq.puntajeTotal += round.puntosPorFalta;
    if (round.numero <= 4) {
      eq.faltasPorRonda[round.numero - 1] += 1;
    } else {
      state.ganadorMuerteSubitaId = eq.id;
    }

    state.faltasEnRondaPorEquipo[eq.id] = currentHits + 1;
    state.puntosGanadosEnRondaPorEquipo[eq.id] = (state.puntosGanadosEnRondaPorEquipo[eq.id] || 0) + round.puntosPorFalta;

    // Verificar si todas las faltas de la ronda han sido descubiertas
    const liveFaults = getLiveFaultsForRound(round);
    const allFound = liveFaults.every(function (f) { return f.estado === "descubierta"; });
    if (allFound) {
      CazaApp.freezeTimerInPlace(state, now);
      state.temporizador.pausadoPorEvaluacion = false;
    }

    CazaApp.audio.playHitSound(state.sonidoActivo);
    clearSelection();
    commitState();
  }

  function revealPendingFaults() {
    const round = getActiveRound();
    const now = Date.now();
    CazaApp.pushUndoSnapshot(state, now);
    CazaApp.freezeTimerInPlace(state, now);
    state.temporizador.pausadoPorEvaluacion = false;

    const rMap = state.faltasEstadoPorRonda[round.numero];
    round.faltas.forEach(function (f) {
      if (rMap[f.id] && rMap[f.id].estado === "oculta") {
        rMap[f.id] = { estado: "reveladaSinPuntos", equipoGanadorId: null };
      }
    });
    clearSelection();
    commitState();
  }

  function goToScreen(pantalla, subVista) {
    const now = Date.now();
    CazaApp.pushUndoSnapshot(state, now);
    if (pantalla !== "ronda") {
      CazaApp.freezeTimerInPlace(state, now);
      state.temporizador.pausadoPorEvaluacion = false;
    }
    state.pantallaActual = pantalla;
    if (subVista) state.subVistaCierre = subVista;
    clearSelection();
    commitState();
  }

  function launchSuddenDeath() {
    const candidates = CazaApp.detectarEmpatePrimerLugar(state.equipos, state.ganadorMuerteSubitaId);
    if (candidates.length < 2) return;

    CazaApp.pushUndoSnapshot(state, Date.now());
    prepareRound(5);
    state.equiposActivosRonda = candidates;
    candidates.forEach(function (id) {
      state.faltasEnRondaPorEquipo[id] = 0;
      state.puntosGanadosEnRondaPorEquipo[id] = 0;
    });
    commitState();
  }

  function handleUndo() {
    const prev = CazaApp.popUndoSnapshot(state);
    if (!prev) return;
    state = prev;
    timeoutNotifiedForRound = CazaApp.getRemainingSeconds(state.temporizador, Date.now()) <= 0;
    clearSelection();
    commitState();
  }

  function handleResetGame() {
    if (!window.confirm("¿Reiniciar toda la partida? Se borrarán los puntajes y el progreso guardado.")) {
      return;
    }
    CazaApp.clearSavedState();
    state = CazaApp.createInitialState();
    manualOverrideIds.clear();
    timeoutNotifiedForRound = false;
    clearSelection();
    commitState();
  }

  // ---------------- MODAL DE EQUIPOS ----------------
  function openTeamsModal() {
    if (!modalEl || !modalFormEl) return;
    modalFormEl.innerHTML = state.equipos.map(function (eq) {
      const ico = eq.icono || "rocket";
      return (
        '<div class="team-input-row">' +
        '  <button type="button" class="team-icon-pick" data-team-icon-btn="' + eq.id + '" data-team-icon="' + esc(ico) + '" title="Cambiar icono aleatorio" style="background:var(--team-' + eq.id + ");color:var(--team-" + eq.id + '-fg)">' +
        icon(ico, 18) +
        "</button>" +
        '  <label for="team-name-' + eq.id + '" style="min-width:60px;font-weight:700">Eq. ' + eq.id + "</label>" +
        '  <input id="team-name-' + eq.id + '" name="team-' + eq.id + '" type="text" maxlength="24" value="' + esc(eq.nombre) + '" required>' +
        "</div>"
      );
    }).join("") +
    '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:8px;">' +
    '  <button id="btn-randomize-icons" type="button" class="btn btn-secondary">' + icon("shuffle", 16) + "<span>Mezclar iconos</span></button>" +
    '  <button type="submit" class="btn btn-primary">Guardar</button>' +
    "</div>";

    modalEl.hidden = false;
  }

  function closeTeamsModal() {
    if (modalEl) modalEl.hidden = true;
  }

  if (btnCloseModal) {
    btnCloseModal.addEventListener("click", closeTeamsModal);
  }

  if (modalFormEl) {
    modalFormEl.addEventListener("click", function (ev) {
      const iconBtn = ev.target.closest("[data-team-icon-btn]");
      if (iconBtn) {
        const pool = CazaApp.TEAM_ICON_POOL || ["rocket"];
        const allBtns = Array.from(modalFormEl.querySelectorAll("[data-team-icon-btn]"));
        const otherUsed = new Set(
          allBtns.filter(function (b) { return b !== iconBtn; }).map(function (b) { return b.dataset.teamIcon; })
        );
        const currentIcon = iconBtn.dataset.teamIcon;
        const candidates = pool.filter(function (ic) { return ic !== currentIcon && !otherUsed.has(ic); });
        const pickFrom = candidates.length > 0 ? candidates : pool.filter(function (ic) { return ic !== currentIcon; });
        const nextIcon = pickFrom[Math.floor(Math.random() * pickFrom.length)] || currentIcon;
        iconBtn.dataset.teamIcon = nextIcon;
        iconBtn.innerHTML = icon(nextIcon, 18);
        return;
      }

      const rndBtn = ev.target.closest("#btn-randomize-icons");
      if (rndBtn) {
        const allBtns = Array.from(modalFormEl.querySelectorAll("[data-team-icon-btn]"));
        const nextIcons = CazaApp.pickRandomTeamIcons ? CazaApp.pickRandomTeamIcons(allBtns.length) : [];
        allBtns.forEach(function (btn, idx) {
          const ic = nextIcons[idx] || btn.dataset.teamIcon;
          btn.dataset.teamIcon = ic;
          btn.innerHTML = icon(ic, 18);
        });
      }
    });

    modalFormEl.addEventListener("submit", function (ev) {
      ev.preventDefault();
      CazaApp.pushUndoSnapshot(state, Date.now());
      state.equipos.forEach(function (eq) {
        const input = modalFormEl.querySelector('#team-name-' + eq.id);
        if (input && input.value.trim()) {
          eq.nombre = input.value.trim();
        }
        const iconBtn = modalFormEl.querySelector('[data-team-icon-btn="' + eq.id + '"]');
        if (iconBtn && iconBtn.dataset.teamIcon) {
          eq.icono = iconBtn.dataset.teamIcon;
        }
      });
      closeTeamsModal();
      commitState();
    });
  }

  // ---------------- RENDERIZADO ----------------
  function renderTopbar() {
    const connected = sync.isConnected();
    const undoCount = (state.historialAcciones || []).length;
    const activeViewKey = state.pantallaActual === "cierre" ? state.subVistaCierre : state.pantallaActual;

    const steps = [
      { key: "lobby", label: "Lobby" },
      { key: "sorteo", label: "Sorteo" },
      { key: "ronda", label: "Ronda" },
      { key: "repaso", label: "Repaso" },
      { key: "tabla", label: "Tabla" },
      { key: "podio", label: "Podio" }
    ];

    const stepperHtml = steps.map(function (st) {
      return '<button type="button" class="step-btn' + (activeViewKey === st.key ? " is-active" : "") + '" data-nav="' + st.key + '">' + st.label + "</button>";
    }).join("");

    topbarEl.innerHTML =
      '<div class="topbar-group">' +
      CazaApp.brandHtml({ size: "sm", level: 50, className: "topbar-brand" }) +
      '  <button id="btn-open-projector" type="button" class="btn ' + (connected ? "btn-connected" : "btn-warning") + '">' +
      (connected
        ? '<span class="conn-dot is-online" aria-hidden="true"></span><span>Proyector conectado</span>'
        : icon("external-link", 16) + "<span>Abrir Proyector</span>") +
      "</button>" +
      '  <nav class="stepper" aria-label="Pantallas">' + stepperHtml + "</nav>" +
      "</div>" +
      '<div class="topbar-group">' +
      '  <button id="btn-undo" type="button" class="btn btn-secondary"' + (undoCount === 0 ? " disabled" : "") + ">" +
      icon("undo", 16) + "<span>Deshacer (" + undoCount + ")</span></button>" +
      '  <button id="btn-theme" type="button" class="btn btn-secondary">' +
      icon(state.temaVisual === "oscuro" ? "sun" : "moon", 16) +
      "<span>" + (state.temaVisual === "oscuro" ? "Claro" : "Oscuro") + "</span></button>" +
      '  <button id="btn-sound" type="button" class="btn btn-secondary">' +
      icon(state.sonidoActivo ? "volume-on" : "volume-off", 16) +
      "<span>" + (state.sonidoActivo ? "Sonido On" : "Sonido Off") + "</span></button>" +
      '  <button id="btn-teams-modal" type="button" class="btn btn-secondary">Equipos</button>' +
      '  <button id="btn-reset" type="button" class="btn btn-danger">Reiniciar</button>' +
      "</div>";
  }

  function renderLobbyView() {
    const roundBtns = [1, 2, 3, 4].map(function (n) {
      return '<button type="button" class="btn btn-secondary" data-jump-round="' + n + '">Ronda ' + n + "</button>";
    }).join("");

    return (
      '<section class="panel-card center-card">' +
      '  <h1 class="panel-title"><span>Lobby</span><span>Ronda ' + state.rondaActiva + "</span></h1>" +
      '  <div style="display:flex;gap:10px;flex-wrap:wrap;">' +
      '    <button id="btn-start-from-console" type="button" class="btn btn-primary">Iniciar Ronda 1</button>' +
      roundBtns +
      "  </div>" +
      "</section>"
    );
  }

  function renderSorteoView() {
    const round = getActiveRound();
    const elegibilidad = CazaApp.analizarElegibilidadEquipos(state.equipos, state.rondaActiva);
    const activeSet = new Set(state.equiposActivosRonda || []);

    const rowsHtml = elegibilidad.map(function (item) {
      const eq = item.equipo;
      const isPicked = activeSet.has(eq.id);
      return (
        "<tr" + (isPicked ? ' style="background:var(--team-' + eq.id + '-soft);font-weight:700;"' : "") + ">" +
        '  <td><span class="team-cell">' + teamBadge(eq, 14) + "<span>" + esc(eq.nombre) + "</span></span></td>" +
        '  <td class="tabular-nums">' + eq.puntajeTotal + " pts</td>" +
        '  <td class="tabular-nums">' + item.nivel + "</td>" +
        "  <td>" + esc(item.estadoSorteo) + "</td>" +
        '  <td class="tabular-nums">' + esc(item.peso) + "</td>" +
        "  <td>" + (isPicked ? "<strong>SORTEADO</strong>" : "—") + "</td>" +
        "</tr>"
      );
    }).join("");

    const checkListHtml = state.equipos.map(function (eq) {
      const checked = manualOverrideIds.has(eq.id) ? " checked" : "";
      return '<label><input type="checkbox" data-manual-team="' + eq.id + '"' + checked + "> " + teamBadge(eq, 13) + "<span>" + esc(eq.nombre) + "</span></label>";
    }).join("");

    const requiredManual = state.rondaActiva === 5 ? 2 : 3;
    const manualCount = manualOverrideIds.size;
    const manualReady = state.rondaActiva === 5 ? manualCount >= 2 : manualCount === 3;
    const canProject = state.equiposActivosRonda && state.equiposActivosRonda.length >= (state.rondaActiva === 5 ? 2 : 3);

    return (
      '<div class="sorteo-layout">' +
      '  <section class="panel-card">' +
      '    <h1 class="panel-title"><span>Sorteo · ' + (round.numero === 5 ? "Muerte Súbita" : "Ronda " + round.numero + " (" + round.dificultad + ")") + '</span><span class="tabular-nums">' + round.puntosPorFalta + " pts/falta</span></h1>" +
      '    <table class="data-table">' +
      "      <thead><tr><th>Equipo</th><th>Puntaje</th><th>Rondas</th><th>Elegibilidad</th><th>Peso</th><th>Estado</th></tr></thead>" +
      "      <tbody>" + rowsHtml + "</tbody>" +
      "    </table>" +
      "  </section>" +
      '  <aside class="panel-card control-stack">' +
      '    <h2 class="panel-title">Sorteo</h2>' +
      '    <button id="btn-run-draw" type="button" class="btn ' + (canProject ? "btn-secondary" : "btn-primary") + '">' + icon("shuffle", 16) +
      "<span>" + (canProject ? "Re-sortear (S)" : "Sortear (S)") + "</span></button>" +
      '    <button id="btn-project-challenge" type="button" class="btn btn-success"' + (!canProject ? " disabled" : "") + ">" +
      icon("play", 16) + "<span>Iniciar ronda</span></button>" +
      '    <details class="manual-override-box">' +
      "      <summary>Selección manual</summary>" +
      '      <div class="manual-checks">' + checkListHtml + "</div>" +
      '      <button id="btn-apply-manual" type="button" class="btn ' + (manualReady ? "btn-primary" : "btn-secondary") + ' btn-sm"' + (!manualReady ? " disabled" : "") + ">Aplicar (" + manualCount + "/" + requiredManual + ")</button>" +
      "    </details>" +
      "  </aside>" +
      "</div>"
    );
  }

  function renderRondaView() {
    const round = getActiveRound();
    const liveFaults = getLiveFaultsForRound(round);
    const equiposById = {};
    state.equipos.forEach(function (eq) { equiposById[eq.id] = eq; });
    const nowMs = Date.now();
    const tope = CazaApp.getRoundCap(round.numero);
    const activeIds = state.equiposActivosRonda || [];

    // 1. Equipos activos
    const teamPickHtml = activeIds.map(function (eqId, idx) {
      const eq = equiposById[eqId];
      if (!eq) return "";
      const st = CazaApp.getTeamRoundStatus(state, eqId, nowMs);
      const hits = state.faltasEnRondaPorEquipo[eqId] || 0;
      const waitSec = CazaApp.getCooldownRemainingSec(state.enfriamientos, eqId, nowMs);
      const isSelected = selectedTeamId === eqId;
      const disabled = st !== "activo";
      let badge = hits + "/" + tope;
      if (st === "enfriamiento") badge = "Espera " + waitSec + "s";
      if (st === "topeAlcanzado") badge = "TOPE " + tope + "/" + tope;

      return (
        '<div class="team-pick-row">' +
        '  <button type="button" class="btn team-pick-btn' + (isSelected ? " is-selected" : "") + (st === "enfriamiento" ? " is-cooldown" : (st === "topeAlcanzado" ? " is-capped" : "")) + '" style="--team-accent: var(--team-' + eq.id + "); --team-soft: var(--team-" + eq.id + '-soft)" data-select-team="' + eq.id + '"' + (disabled ? " disabled" : "") + ">" +
        '    <span class="team-cell">' + teamBadge(eq, 14) + "<span>[" + (idx + 1) + "] " + esc(eq.nombre) + "</span></span>" +
        '    <span class="tabular-nums team-pick-badge">' + badge + "</span>" +
        "  </button>" +
        (st === "enfriamiento"
          ? '<button type="button" class="btn btn-secondary btn-sm" data-clear-cooldown="' + eq.id + '">Anular</button>'
          : "") +
        "</div>"
      );
    }).join("");

    // 2b. Botonera de técnicas
    const ieeeButtonsHtml = CazaApp.TIPOS_FALTA_IEEE.map(function (t) {
      const isSel = selectedTipo === t.clave;
      return (
        '<button type="button" class="btn ieee-btn' + (isSel ? " is-selected" : "") + '" data-select-tipo="' + t.clave + '" title="' + esc(t.descripcion) + '">' +
        esc(t.etiquetaCorta) +
        "</button>"
      );
    }).join("");

    // Detalle privado de una falta (panel de validación y clave)
    function faultDetailHtml(f, extra) {
      const tipoObj = CazaApp.TIPOS_MAP[f.tipoFaltaIEEE];
      const g = f.ejemploGuia;
      return (
        '<div class="fault-detail">' +
        '  <div class="fault-detail-head">' + esc(f.id + " · " + CazaApp.formatLinesLabel(f.lineasAfectadas) + " · " + (tipoObj ? tipoObj.nombre : f.tipoFaltaIEEE)) + (extra || "") + "</div>" +
        '  <p class="fault-detail-text">' + esc(f.descripcionFalta) + "</p>" +
        '  <dl class="fault-detail-dl">' +
        "    <div><dt>Entrada válida</dt><dd>" + esc(f.criterioEntradaValida) + "</dd></div>" +
        "    <div><dt>Ejemplo</dt><dd>" + esc(g.entrada) + "</dd></div>" +
        "  </dl>" +
        '  <div class="fault-detail-io">' +
        '    <div class="is-expected"><span>Esperado</span><strong>' + esc(g.salidaEsperada) + "</strong></div>" +
        '    <div class="is-obtained"><span>Obtenido</span><strong>' + esc(g.salidaFallida) + "</strong></div>" +
        "  </div>" +
        "</div>"
      );
    }

    // 3. Validación
    let verifyHtml = '<div class="verify-box"><div class="verify-meta">Selecciona equipo, línea y técnica</div></div>';
    if (selectedTeamId && selectedLine && selectedTipo) {
      const res = CazaApp.evaluarIntentoConsola({
        ronda: round,
        faltasEstado: state.faltasEstadoPorRonda[round.numero],
        equipoId: selectedTeamId,
        lineaSeleccionada: selectedLine,
        tipoClave: selectedTipo
      });

      if (res.resultado === "COINCIDE") {
        const f = res.falta;
        verifyHtml =
          '<div class="verify-box is-match">' +
          faultDetailHtml(f) +
          '  <div class="verify-actions">' +
          '    <button id="btn-confirm-hit" type="button" class="btn btn-success" data-hit-fault="' + f.id + '">Válida (+' + round.puntosPorFalta + " pts)</button>" +
          '    <button id="btn-reject-entry" type="button" class="btn btn-warning">No falla (Espera 15 s)</button>' +
          "  </div>" +
          "</div>";
      } else {
        verifyHtml =
          '<div class="verify-box is-miss">' +
          '  <div class="verify-meta">' + esc(res.diagnostico) + "</div>" +
          '  <div class="verify-actions">' +
          '    <button id="btn-apply-miss-wait" type="button" class="btn btn-warning">Espera 15 s</button>' +
          "  </div>" +
          "</div>";
      }
    }

    // Código interactivo y acordeón privado
    const codeHtml = CazaApp.buildCodeLinesHtml(round.lineasPseudocodigo, liveFaults, {
      interactive: true,
      selectedLine: selectedLine,
      showPrivateBadges: true,
      equiposById: equiposById
    });

    const ESTADO_LABEL = { oculta: "Oculta", descubierta: "Descubierta", reveladaSinPuntos: "Revelada" };
    const summaryItemsHtml = liveFaults.map(function (f) {
      return (
        '<div class="private-fault-item">' +
        faultDetailHtml(f, ' <span class="fault-detail-state">' + esc(ESTADO_LABEL[f.estado] || f.estado) + "</span>") +
        "</div>"
      );
    }).join("");

    // Panel lateral en vivo
    const sec = CazaApp.getRemainingSeconds(state.temporizador, nowMs);
    const clockCls = "live-clock tabular-nums" + (sec < 15 ? " is-danger" : (sec < 45 ? " is-warning" : ""));

    const hasHiddenFaults = liveFaults.some(function (f) { return f.estado === "oculta"; });
    const nextActionBtn = round.numero === 5
      ? '<button id="btn-go-podio" type="button" class="btn ' + (!hasHiddenFaults ? "btn-success" : "btn-secondary") + '">Ir a Podio</button>'
      : '<button id="btn-go-repaso" type="button" class="btn ' + (!hasHiddenFaults ? "btn-success" : "btn-secondary") + '">Ir a Repaso</button>';
    const timerBtnCls = state.temporizador.corriendo ? "btn-warning" : "btn-success";
    const clockLocked = !hasHiddenFaults;
    const lockAttr = clockLocked ? " disabled" : "";

    return (
      '<div class="ronda-console-grid">' +
      '  <section class="panel-card validation-stack">' +
      "    <div>" +
      '      <div class="step-label">1. Equipo</div>' +
      '      <div class="team-pick-list">' + teamPickHtml + "</div>" +
      "    </div>" +
      "    <div>" +
      '      <div class="step-label">2. Línea y técnica ' + (selectedLine ? "(L" + (selectedLine < 10 ? "0" + selectedLine : selectedLine) + ")" : "") + "</div>" +
      '      <div class="ieee-grid">' + ieeeButtonsHtml + "</div>" +
      "    </div>" +
      "    <div>" +
      '      <div class="step-label">3. Validación</div>' +
      verifyHtml +
      "    </div>" +
      "  </section>" +
      '  <section class="panel-card">' +
      '    <h2 class="panel-title"><span>' + (round.numero === 5 ? "Muerte Súbita" : "Ronda " + round.numero) + ": " + esc(round.titulo) + '</span><span>' + round.puntosPorFalta + " pts</span></h2>" +
      '    <div class="console-code-box">' + codeHtml + "</div>" +
      '    <details class="private-accordion">' +
      "      <summary>Clave de faltas (" + liveFaults.length + ")</summary>" +
      summaryItemsHtml +
      "    </details>" +
      "  </section>" +
      '  <aside class="panel-card control-stack">' +
      '    <h2 class="panel-title">Reloj</h2>' +
      '    <div id="console-clock" class="' + clockCls + '">' + CazaApp.formatClock(sec) + "</div>" +
      '    <button id="btn-toggle-timer" type="button" class="btn ' + timerBtnCls + '"' + (sec <= 0 || clockLocked ? " disabled" : "") + ">" +
      icon(state.temporizador.corriendo ? "pause" : "play", 16) +
      "<span>" + (state.temporizador.corriendo ? "Pausar (P)" : "Iniciar (P)") + "</span></button>" +
      '    <div class="control-grid-2">' +
      '      <button id="btn-add-30" type="button" class="btn btn-secondary"' + lockAttr + '>+30 s</button>' +
      '      <button id="btn-reset-clock" type="button" class="btn btn-secondary"' + lockAttr + '>Reiniciar</button>' +
      "    </div>" +
      '    <button id="btn-reveal-pending" type="button" class="btn btn-danger" style="margin-top:6px;"' + (!hasHiddenFaults ? " disabled" : "") + ">Revelar pendientes</button>" +
      nextActionBtn +
      "  </aside>" +
      "</div>"
    );
  }

  function renderCierreView() {
    const sorted = CazaApp.ordenarClasificacion(state.equipos, state.ganadorMuerteSubitaId);
    const tiedStrict = CazaApp.detectarEmpatePrimerLugar(state.equipos, state.ganadorMuerteSubitaId);
    const canSuddenDeath = state.rondaActiva === 4 && tiedStrict.length >= 2;

    const rowsHtml = sorted.map(function (eq, idx) {
      return (
        "<tr>" +
        '  <td class="tabular-nums">' + (idx + 1) + ".º</td>" +
        '  <td><span class="team-cell">' + teamBadge(eq, 14) + "<span>" + esc(eq.nombre) + "</span></span></td>" +
        '  <td class="tabular-nums">' + eq.rondasJugadas + "</td>" +
        '  <td class="tabular-nums">' + eq.faltasPorRonda.join(" / ") + "</td>" +
        '  <td class="tabular-nums"><strong>' + eq.puntajeTotal + " pts</strong></td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<section class="panel-card center-card">' +
      '  <h1 class="panel-title"><span>Cierre · Ronda ' + state.rondaActiva + "</span><span>" + (state.subVistaCierre === "tabla" ? "Tabla general" : "Repaso") + "</span></h1>" +
      '  <div style="display:flex;gap:10px;flex-wrap:wrap;">' +
      '    <button id="btn-sub-repaso" type="button" class="btn ' + (state.subVistaCierre === "repaso" ? "btn-primary" : "btn-secondary") + '">Repaso</button>' +
      '    <button id="btn-sub-tabla" type="button" class="btn ' + (state.subVistaCierre === "tabla" ? "btn-primary" : "btn-secondary") + '">Tabla general (M)</button>' +
      (state.rondaActiva < 4
        ? '<button id="btn-next-draw" type="button" class="btn btn-success">Sorteo Ronda ' + (state.rondaActiva + 1) + " (S)</button>"
        : (canSuddenDeath ? "" : '<button id="btn-go-podio-final" type="button" class="btn btn-success">Podio Final</button>')) +
      (canSuddenDeath
        ? '<button id="btn-launch-sudden-death" type="button" class="btn btn-danger">Muerte Súbita (Empate 1.º)</button>'
        : "") +
      "  </div>" +
      '  <table class="data-table">' +
      "    <thead><tr><th>Pos</th><th>Equipo</th><th>Rondas</th><th>Faltas (R1/R2/R3/R4)</th><th>Puntaje</th></tr></thead>" +
      "    <tbody>" + rowsHtml + "</tbody>" +
      "  </table>" +
      "</section>"
    );
  }

  function renderPodioView() {
    const sorted = CazaApp.ordenarClasificacion(state.equipos, state.ganadorMuerteSubitaId);
    const tiedStrict = CazaApp.detectarEmpatePrimerLugar(state.equipos, state.ganadorMuerteSubitaId);

    const listHtml = sorted.map(function (eq, idx) {
      const rank = tiedStrict.indexOf(eq.id) !== -1 ? "1.º (empate)" : (idx + 1) + ".º";
      return '<li style="margin-bottom:6px;"><span class="team-cell">' + teamBadge(eq, 14) + "<strong>" + rank + " " + esc(eq.nombre) + "</strong> — " + eq.puntajeTotal + " pts</span></li>";
    }).join("");

    return (
      '<section class="panel-card center-card">' +
      '  <h1 class="panel-title"><span>Podio Final</span></h1>' +
      "  <ol>" + listHtml + "</ol>" +
      '  <div style="display:flex;gap:10px;flex-wrap:wrap;">' +
      (tiedStrict.length >= 2 && !state.ganadorMuerteSubitaId
        ? '<button id="btn-launch-sudden-death" type="button" class="btn btn-danger">Muerte Súbita</button>'
        : "") +
      '    <button id="btn-back-tabla" type="button" class="btn btn-secondary">Tabla General</button>' +
      "  </div>" +
      "</section>"
    );
  }

  function render() {
    renderTopbar();

    if (state.pantallaActual === "lobby") {
      mainEl.innerHTML = renderLobbyView();
    } else if (state.pantallaActual === "sorteo") {
      mainEl.innerHTML = renderSorteoView();
    } else if (state.pantallaActual === "ronda") {
      mainEl.innerHTML = renderRondaView();
    } else if (state.pantallaActual === "cierre") {
      mainEl.innerHTML = renderCierreView();
    } else if (state.pantallaActual === "podio") {
      mainEl.innerHTML = renderPodioView();
    }
  }

  // ---------------- DELEGACIÓN DE EVENTOS ----------------
  topbarEl.addEventListener("click", function (ev) {
    const target = ev.target.closest("button");
    if (!target) return;

    if (target.id === "btn-open-projector") {
      sync.openProjector();
      setTimeout(function () {
        sync.emit(CazaApp.SYNC_EVENTS.STATE_SYNC, CazaApp.getPublicState(state, getActiveRound()));
      }, 250);
      renderTopbar();
    } else if (target.id === "btn-undo") {
      handleUndo();
    } else if (target.id === "btn-theme") {
      CazaApp.pushUndoSnapshot(state, Date.now());
      state.temaVisual = state.temaVisual === "oscuro" ? "claro" : "oscuro";
      commitState();
    } else if (target.id === "btn-sound") {
      state.sonidoActivo = !state.sonidoActivo;
      commitState(true);
    } else if (target.id === "btn-teams-modal") {
      openTeamsModal();
    } else if (target.id === "btn-reset") {
      handleResetGame();
    } else if (target.dataset.nav) {
      const dest = target.dataset.nav;
      if (dest === "repaso") goToScreen("cierre", "repaso");
      else if (dest === "tabla") goToScreen("cierre", "tabla");
      else goToScreen(dest);
    }
  });

  mainEl.addEventListener("click", function (ev) {
    const target = ev.target.closest("button");
    if (!target) return;

    if (target.id === "btn-start-from-console") {
      goFromLobby();
    } else if (target.dataset.jumpRound) {
      CazaApp.pushUndoSnapshot(state, Date.now());
      prepareRound(Number(target.dataset.jumpRound));
      commitState();
    } else if (target.id === "btn-run-draw") {
      runDraw();
    } else if (target.id === "btn-apply-manual") {
      applyManualTeams();
    } else if (target.id === "btn-project-challenge") {
      projectChallenge();
    } else if (target.dataset.selectTeam) {
      selectedTeamId = Number(target.dataset.selectTeam);
      render();
    } else if (target.dataset.clearCooldown) {
      clearCooldown(Number(target.dataset.clearCooldown));
    } else if (target.dataset.line) {
      selectedLine = Number(target.dataset.line);
      render();
    } else if (target.dataset.selectTipo) {
      selectedTipo = target.dataset.selectTipo;
      render();
    } else if (target.id === "btn-confirm-hit" && target.dataset.hitFault) {
      confirmValidHit(target.dataset.hitFault);
    } else if (target.id === "btn-reject-entry") {
      applyCooldown(selectedTeamId);
    } else if (target.id === "btn-apply-miss-wait") {
      applyCooldown(selectedTeamId, selectedTipo);
    } else if (target.id === "btn-toggle-timer") {
      toggleTimer();
    } else if (target.id === "btn-add-30") {
      addSeconds(30);
    } else if (target.id === "btn-reset-clock") {
      resetClock();
    } else if (target.id === "btn-reveal-pending") {
      revealPendingFaults();
    } else if (target.id === "btn-go-repaso") {
      goToScreen("cierre", "repaso");
    } else if (target.id === "btn-go-podio" || target.id === "btn-go-podio-final") {
      goToScreen("podio");
    } else if (target.id === "btn-sub-repaso") {
      goToScreen("cierre", "repaso");
    } else if (target.id === "btn-sub-tabla") {
      goToScreen("cierre", "tabla");
    } else if (target.id === "btn-next-draw") {
      runDraw();
    } else if (target.id === "btn-launch-sudden-death") {
      launchSuddenDeath();
    } else if (target.id === "btn-back-tabla") {
      goToScreen("cierre", "tabla");
    }
  });

  mainEl.addEventListener("change", function (ev) {
    const input = ev.target;
    if (input && input.dataset && input.dataset.manualTeam) {
      const id = Number(input.dataset.manualTeam);
      if (input.checked) manualOverrideIds.add(id);
      else manualOverrideIds.delete(id);
      const applyBtn = document.getElementById("btn-apply-manual");
      if (applyBtn) {
        const req = state.rondaActiva === 5 ? 2 : 3;
        const cnt = manualOverrideIds.size;
        const ok = state.rondaActiva === 5 ? cnt >= 2 : cnt === 3;
        applyBtn.disabled = !ok;
        applyBtn.className = "btn " + (ok ? "btn-primary" : "btn-secondary") + " btn-sm";
        applyBtn.textContent = "Aplicar (" + cnt + "/" + req + ")";
      }
    }
  });

  // Atajos de teclado oficiales
  document.addEventListener("keydown", function (ev) {
    const tag = ev.target ? ev.target.tagName : "";
    const isTyping = tag === "INPUT" || tag === "TEXTAREA";

    if (ev.key === "Escape") {
      if (modalEl && !modalEl.hidden) {
        closeTeamsModal();
      } else {
        clearSelection();
        render();
      }
      return;
    }

    if (isTyping) return;

    if ((ev.ctrlKey || ev.metaKey) && (ev.key === "z" || ev.key === "Z")) {
      ev.preventDefault();
      handleUndo();
      return;
    }

    if (ev.key === " " || ev.key === "p" || ev.key === "P") {
      if (state.pantallaActual === "ronda") {
        ev.preventDefault();
        toggleTimer();
      } else if (state.pantallaActual === "lobby") {
        ev.preventDefault();
        goFromLobby();
      }
    } else if (ev.key === "s" || ev.key === "S") {
      ev.preventDefault();
      runDraw();
    } else if (ev.key === "m" || ev.key === "M") {
      ev.preventDefault();
      if (state.pantallaActual === "cierre" && state.subVistaCierre === "tabla") {
        goToScreen("cierre", "repaso");
      } else {
        goToScreen("cierre", "tabla");
      }
    } else if ((ev.key === "1" || ev.key === "2" || ev.key === "3") && state.pantallaActual === "ronda") {
      const idx = Number(ev.key) - 1;
      const eqId = state.equiposActivosRonda[idx];
      if (eqId && CazaApp.getTeamRoundStatus(state, eqId, Date.now()) === "activo") {
        selectedTeamId = eqId;
        render();
      }
    }
  });

  // Sincronización
  const sync = CazaApp.createSyncClient({
    role: "presenter",
    onStatusChange: function () {
      renderTopbar();
    },
    onMessage: function (envelope) {
      if (envelope.type === CazaApp.SYNC_EVENTS.PING) {
        sync.emit(CazaApp.SYNC_EVENTS.STATE_SYNC, CazaApp.getPublicState(state, getActiveRound()));
      } else if (envelope.type === CazaApp.SYNC_EVENTS.PROJECTOR_START_CLICK) {
        const action = envelope.payload && envelope.payload.accion;
        if (action === "INICIAR_DESDE_LOBBY" && state.pantallaActual === "lobby") {
          goFromLobby();
        } else if (action === "TOGGLE_TIMER" && state.pantallaActual === "ronda") {
          toggleTimer();
        } else if (action === "EJECUTAR_SORTEO") {
          runDraw();
        } else if (action === "ALTERNAR_MARCADOR") {
          if (state.pantallaActual === "cierre" && state.subVistaCierre === "tabla") {
            goToScreen("cierre", "repaso");
          } else {
            goToScreen("cierre", "tabla");
          }
        }
      }
    }
  });

  // Ticker ligero de reloj y enfriamientos en consola (sin apilar Undo)
  function startLiveTicker() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(function () {
      if (state.pantallaActual !== "ronda") return;
      const now = Date.now();
      const sec = CazaApp.getRemainingSeconds(state.temporizador, now);
      const clockEl = document.getElementById("console-clock");
      if (clockEl) {
        clockEl.textContent = CazaApp.formatClock(sec);
        clockEl.classList.toggle("is-warning", sec < 45 && sec >= 15);
        clockEl.classList.toggle("is-danger", sec < 15);
      }

      if (state.temporizador.corriendo && sec <= 0 && !timeoutNotifiedForRound) {
        timeoutNotifiedForRound = true;
        CazaApp.freezeTimerInPlace(state, now);
        state.temporizador.restanteSeg = 0;
        CazaApp.audio.playTimeoutSound(state.sonidoActivo);
        commitState();
      }

      // Actualizar contadores de espera 15 s si hay alguno activo
      const cooledIds = Object.keys(state.enfriamientos || {});
      if (cooledIds.length > 0) {
        let changed = false;
        cooledIds.forEach(function (idStr) {
          if (state.enfriamientos[idStr] <= now) {
            delete state.enfriamientos[idStr];
            changed = true;
          }
        });
        if (changed) {
          commitState();
        } else {
          // Refrescar solo etiqueta de segundos en botones sin destruir foco
          cooledIds.forEach(function (idStr) {
            const badgeEl = mainEl.querySelector('[data-select-team="' + idStr + '"] .team-pick-badge');
            if (badgeEl) {
              const rem = CazaApp.getCooldownRemainingSec(state.enfriamientos, Number(idStr), now);
              badgeEl.textContent = "Espera " + rem + "s";
            }
          });
        }
      }
    }, 250);
  }

  applyTheme(state.temaVisual);
  render();
  startLiveTicker();
  sync.emit(CazaApp.SYNC_EVENTS.STATE_SYNC, CazaApp.getPublicState(state, getActiveRound()));
})(window.CazaApp = window.CazaApp || {});
