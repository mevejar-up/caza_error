(function (CazaApp) {
  "use strict";

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function buildInitialFaultStates() {
    const map = {};
    const rounds = CazaApp.ROUNDS_DATA || [];
    for (let i = 0; i < rounds.length; i += 1) {
      const r = rounds[i];
      map[r.numero] = {};
      for (let j = 0; j < r.faltas.length; j += 1) {
        const f = r.faltas[j];
        map[r.numero][f.id] = {
          estado: "oculta",
          equipoGanadorId: null
        };
      }
    }
    return map;
  }

  function createInitialState() {
    return {
      version: 2,
      pantallaActual: "lobby",
      subVistaCierre: "repaso",
      rondaActiva: 1,
      equipos: CazaApp.createInitialTeams(),
      equiposActivosRonda: [],
      faltasEstadoPorRonda: buildInitialFaultStates(),
      faltasEnRondaPorEquipo: {},
      puntosGanadosEnRondaPorEquipo: {},
      enfriamientos: {},
      tecnicasFallidasPorRonda: {},
      rondasContabilizadas: [],
      ganadorMuerteSubitaId: null,
      temporizador: {
        restanteSeg: 240,
        corriendo: false,
        pausadoPorEvaluacion: false,
        ultimoInicioMs: null
      },
      temaVisual: "claro",
      sonidoActivo: true,
      historialAcciones: []
    };
  }

  function getRemainingSeconds(temporizador, nowMs) {
    if (!temporizador) return 0;
    const base = Math.max(0, Number(temporizador.restanteSeg) || 0);
    if (!temporizador.corriendo || !temporizador.ultimoInicioMs) {
      return base;
    }
    const elapsed = Math.max(0, Math.floor(((nowMs || Date.now()) - temporizador.ultimoInicioMs) / 1000));
    return Math.max(0, base - elapsed);
  }

  function freezeTimerInPlace(state, nowMs) {
    if (!state.temporizador.corriendo) return;
    state.temporizador.restanteSeg = getRemainingSeconds(state.temporizador, nowMs);
    state.temporizador.corriendo = false;
    state.temporizador.ultimoInicioMs = null;
  }

  /**
   * Sanitización obligatoria Expositor -> Proyector (docs/ARCHITECTURE.md 2.3).
   * Ninguna falta con estado === "oculta" viaja con líneas, tipo, descripción, criterio ni ejemplo.
   */
  function getPublicState(state, rondaActual) {
    const rondaObj = rondaActual || (CazaApp.getRoundByNumber ? CazaApp.getRoundByNumber(state.rondaActiva) : null);
    const estadoFaltasRonda = (rondaObj && state.faltasEstadoPorRonda && state.faltasEstadoPorRonda[rondaObj.numero]) || {};

    const faltasPublicas = (rondaObj ? rondaObj.faltas : []).map(function (falta) {
      const vivo = estadoFaltasRonda[falta.id] || {};
      const estado = vivo.estado || falta.estado || "oculta";
      const ganador = vivo.equipoGanadorId !== undefined ? vivo.equipoGanadorId : falta.equipoGanadorId;

      if (estado === "oculta") {
        return {
          id: falta.id,
          estado: "oculta"
        };
      }

      return {
        id: falta.id,
        estado: estado,
        lineasAfectadas: falta.lineasAfectadas.slice(),
        tipoFaltaIEEE: falta.tipoFaltaIEEE,
        descripcionFalta: falta.descripcionFalta,
        ejemploGuia: {
          entrada: falta.ejemploGuia.entrada,
          salidaEsperada: falta.ejemploGuia.salidaEsperada,
          salidaFallida: falta.ejemploGuia.salidaFallida
        },
        equipoGanadorId: ganador
      };
    });

    // Pista: técnicas que un equipo usó al fallar y que ya no tiene ninguna falta oculta.
    const fallidas = (rondaObj && state.tecnicasFallidasPorRonda && state.tecnicasFallidasPorRonda[rondaObj.numero]) || [];
    const tecnicasTachadas = fallidas.filter(function (clave) {
      return !(rondaObj ? rondaObj.faltas : []).some(function (falta) {
        const vivo = estadoFaltasRonda[falta.id] || {};
        return (vivo.estado || falta.estado || "oculta") === "oculta" && falta.tipoFaltaIEEE === clave;
      });
    });

    return {
      pantallaActual: state.pantallaActual,
      subVistaCierre: state.subVistaCierre,
      tecnicasTachadas: tecnicasTachadas,
      rondaActiva: state.rondaActiva,
      temaVisual: state.temaVisual,
      equipos: state.equipos.map(function (eq) {
        return {
          id: eq.id,
          nombre: eq.nombre,
          color: eq.color,
          icono: eq.icono || "rocket",
          puntajeTotal: eq.puntajeTotal,
          rondasJugadas: eq.rondasJugadas,
          faltasPorRonda: eq.faltasPorRonda.slice()
        };
      }),
      equiposActivosRonda: state.equiposActivosRonda.slice(),
      faltasEnRondaPorEquipo: Object.assign({}, state.faltasEnRondaPorEquipo),
      puntosGanadosEnRondaPorEquipo: Object.assign({}, state.puntosGanadosEnRondaPorEquipo || {}),
      enfriamientos: Object.assign({}, state.enfriamientos),
      ganadorMuerteSubitaId: state.ganadorMuerteSubitaId || null,
      temporizador: {
        restanteSeg: state.temporizador.restanteSeg,
        corriendo: state.temporizador.corriendo,
        pausadoPorEvaluacion: state.temporizador.pausadoPorEvaluacion,
        ultimoInicioMs: state.temporizador.ultimoInicioMs
      },
      rondaPublica: rondaObj ? {
        numero: rondaObj.numero,
        titulo: rondaObj.titulo,
        dificultad: rondaObj.dificultad,
        puntosPorFalta: rondaObj.puntosPorFalta,
        tiempoLimiteSeg: rondaObj.tiempoLimiteSeg,
        especificacion: {
          contexto: rondaObj.especificacion.contexto,
          entradas: rondaObj.especificacion.entradas,
          salidaEsperada: rondaObj.especificacion.salidaEsperada,
          reglas: rondaObj.especificacion.reglas.slice()
        },
        lineasPseudocodigo: rondaObj.lineasPseudocodigo.slice(),
        faltas: faltasPublicas
      } : null
    };
  }

  function createUndoSnapshot(state, nowMs) {
    const snap = deepClone(state);
    snap.historialAcciones = [];
    // Guardar instante real de tiempo en el snapshot sin deriva al deshacer
    if (snap.temporizador.corriendo) {
      snap.temporizador.restanteSeg = getRemainingSeconds(snap.temporizador, nowMs);
      snap.temporizador.corriendo = false;
      snap.temporizador.ultimoInicioMs = null;
    }
    return snap;
  }

  function pushUndoSnapshot(state, nowMs) {
    const maxUndo = (CazaApp.CONSTANTS && CazaApp.CONSTANTS.MAX_UNDO) || 20;
    const snap = createUndoSnapshot(state, nowMs);
    if (!Array.isArray(state.historialAcciones)) {
      state.historialAcciones = [];
    }
    state.historialAcciones.push(snap);
    if (state.historialAcciones.length > maxUndo) {
      state.historialAcciones = state.historialAcciones.slice(state.historialAcciones.length - maxUndo);
    }
  }

  function popUndoSnapshot(state) {
    if (!Array.isArray(state.historialAcciones) || state.historialAcciones.length === 0) {
      return null;
    }
    const remainingHistory = state.historialAcciones.slice(0, state.historialAcciones.length - 1);
    const prev = state.historialAcciones[state.historialAcciones.length - 1];
    prev.historialAcciones = remainingHistory;
    return prev;
  }

  function saveState(state) {
    try {
      const key = CazaApp.CONSTANTS.STORAGE_KEY;
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch (err) {
      // Ignorar silenciosamente si storage estuviera restringido
    }
  }

  function loadState() {
    try {
      const key = CazaApp.CONSTANTS.STORAGE_KEY;
      const raw = window.localStorage.getItem(key);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        parsed.version !== 2 ||
        !Array.isArray(parsed.equipos) ||
        parsed.equipos.length !== 6 ||
        parsed.equipos.some(function (e) { return e.id < 2 || e.id > 7; })
      ) {
        return createInitialState();
      }
      const pool = (CazaApp.TEAM_ICON_POOL && CazaApp.TEAM_ICON_POOL.slice()) || [];
      const usedIcons = new Set();
      parsed.equipos.forEach(function (eq) {
        if (eq.icono && pool.indexOf(eq.icono) !== -1 && !usedIcons.has(eq.icono)) {
          usedIcons.add(eq.icono);
        } else {
          eq.icono = null;
        }
      });
      const available = CazaApp.pickRandomTeamIcons
        ? CazaApp.pickRandomTeamIcons(pool.length).filter(function (ic) { return !usedIcons.has(ic); })
        : pool.filter(function (ic) { return !usedIcons.has(ic); });
      parsed.equipos.forEach(function (eq) {
        if (!eq.icono) {
          eq.icono = available.shift() || "rocket";
        }
      });
      if (parsed.temporizador && parsed.temporizador.corriendo && parsed.temporizador.ultimoInicioMs) {
        const now = Date.now();
        parsed.temporizador.restanteSeg = getRemainingSeconds(parsed.temporizador, now);
        parsed.temporizador.ultimoInicioMs = now;
        if (parsed.temporizador.restanteSeg <= 0) {
          parsed.temporizador.corriendo = false;
          parsed.temporizador.ultimoInicioMs = null;
        }
      }
      return parsed;
    } catch (err) {
      return createInitialState();
    }
  }

  function clearSavedState() {
    try {
      window.localStorage.removeItem(CazaApp.CONSTANTS.STORAGE_KEY);
    } catch (err) {
      // Ignorar
    }
  }

  CazaApp.createInitialState = createInitialState;
  CazaApp.getRemainingSeconds = getRemainingSeconds;
  CazaApp.freezeTimerInPlace = freezeTimerInPlace;
  CazaApp.getPublicState = getPublicState;
  CazaApp.pushUndoSnapshot = pushUndoSnapshot;
  CazaApp.popUndoSnapshot = popUndoSnapshot;
  CazaApp.saveState = saveState;
  CazaApp.loadState = loadState;
  CazaApp.clearSavedState = clearSavedState;
})(window.CazaApp = window.CazaApp || {});
