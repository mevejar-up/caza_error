(function (CazaApp) {
  "use strict";

  function getRoundCap(rondaNumero) {
    return rondaNumero === 5 ? 1 : 2;
  }

  function isTeamInCooldown(enfriamientos, equipoId, nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    const until = enfriamientos && enfriamientos[equipoId] ? enfriamientos[equipoId] : 0;
    return until > now;
  }

  function getCooldownRemainingSec(enfriamientos, equipoId, nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    const until = enfriamientos && enfriamientos[equipoId] ? enfriamientos[equipoId] : 0;
    if (until <= now) return 0;
    return Math.ceil((until - now) / 1000);
  }

  function getTeamRoundStatus(state, equipoId, nowMs) {
    const tope = getRoundCap(state.rondaActiva);
    const count = (state.faltasEnRondaPorEquipo && state.faltasEnRondaPorEquipo[equipoId]) || 0;
    if (count >= tope) return "topeAlcanzado";
    if (isTeamInCooldown(state.enfriamientos, equipoId, nowMs)) return "enfriamiento";
    return "activo";
  }

  /**
   * Evalúa en privado la terna (equipo, línea, tipo IEEE) seleccionada por el expositor.
   * Nunca expone pistas al proyector.
   */
  function evaluarIntentoConsola(params) {
    const ronda = params.ronda;
    const faltasEstado = params.faltasEstado || {};
    const linea = Number(params.lineaSeleccionada || 0);
    const tipoClave = params.tipoClave || "";

    if (!ronda || !linea || !tipoClave) {
      return { resultado: "INCOMPLETO", diagnostico: "Selecciona equipo, línea y tipo IEEE." };
    }

    const faltasOcultas = ronda.faltas.filter(function (f) {
      const st = faltasEstado[f.id] ? faltasEstado[f.id].estado : f.estado;
      return st === "oculta";
    });

    // 1. Coincidencia exacta línea + tipo IEEE
    for (let i = 0; i < faltasOcultas.length; i += 1) {
      const f = faltasOcultas[i];
      if (f.lineasAfectadas.indexOf(linea) !== -1 && f.tipoFaltaIEEE === tipoClave) {
        return {
          resultado: "COINCIDE",
          falta: f,
          diagnostico: "Coincidencia exacta (" + f.id + "). Valida la entrada de prueba del representante."
        };
      }
    }

    // 2. La línea tiene falta oculta, pero el tipo IEEE propuesto es incorrecto
    for (let i = 0; i < faltasOcultas.length; i += 1) {
      const f = faltasOcultas[i];
      if (f.lineasAfectadas.indexOf(linea) !== -1) {
        return {
          resultado: "TIPO_INCORRECTO",
          diagnostico: "Tipo IEEE incorrecto"
        };
      }
    }

    // 3. Verificar si la línea pertenece a una falta ya descubierta
    for (let i = 0; i < ronda.faltas.length; i += 1) {
      const f = ronda.faltas[i];
      const st = faltasEstado[f.id] ? faltasEstado[f.id].estado : f.estado;
      if (st !== "oculta" && f.lineasAfectadas.indexOf(linea) !== -1) {
        return {
          resultado: "YA_RESUELTA",
          diagnostico: "Falta ya resuelta"
        };
      }
    }

    // 4. Línea sin falta oculta
    return {
      resultado: "SIN_FALTA",
      diagnostico: "Línea sin falta"
    };
  }

  function compareTeamsTieBreak(a, b, ganadorMuerteSubitaId) {
    if (ganadorMuerteSubitaId) {
      if (a.id === ganadorMuerteSubitaId && b.id !== ganadorMuerteSubitaId) return -1;
      if (b.id === ganadorMuerteSubitaId && a.id !== ganadorMuerteSubitaId) return 1;
    }

    if (b.puntajeTotal !== a.puntajeTotal) {
      return b.puntajeTotal - a.puntajeTotal;
    }

    // Desempate por dificultad: R4 > R3 > R2 > R1
    for (let r = 3; r >= 0; r -= 1) {
      const fa = (a.faltasPorRonda && a.faltasPorRonda[r]) || 0;
      const fb = (b.faltasPorRonda && b.faltasPorRonda[r]) || 0;
      if (fb !== fa) return fb - fa;
    }

    if ((a.rondasJugadas || 0) !== (b.rondasJugadas || 0)) {
      return (a.rondasJugadas || 0) - (b.rondasJugadas || 0);
    }

    return a.id - b.id;
  }

  function ordenarClasificacion(equipos, ganadorMuerteSubitaId) {
    return equipos.slice().sort(function (a, b) {
      return compareTeamsTieBreak(a, b, ganadorMuerteSubitaId);
    });
  }

  /**
   * Detecta empate en el 1.er lugar tras la Ronda 4 (después de aplicar R4 > R3 > R2 > R1).
   * También provee detectarEmpatePuntajeMaximo para casos de aula empatados en puntajeTotal.
   */
  function detectarEmpatePrimerLugar(equipos, ganadorMuerteSubitaId) {
    if (ganadorMuerteSubitaId) return [];
    const sorted = ordenarClasificacion(equipos, null);
    if (sorted.length < 2) return [];
    const top = sorted[0];

    const strictTied = sorted.filter(function (eq) {
      if (eq.puntajeTotal !== top.puntajeTotal) return false;
      for (let r = 3; r >= 0; r -= 1) {
        const fa = (eq.faltasPorRonda && eq.faltasPorRonda[r]) || 0;
        const fb = (top.faltasPorRonda && top.faltasPorRonda[r]) || 0;
        if (fa !== fb) return false;
      }
      return true;
    });

    if (strictTied.length >= 2) {
      return strictTied.map(function (eq) { return eq.id; });
    }
    return [];
  }

  function detectarEmpatePuntajeMaximo(equipos, ganadorMuerteSubitaId) {
    if (ganadorMuerteSubitaId) return [];
    const sorted = ordenarClasificacion(equipos, null);
    if (sorted.length < 2) return [];
    const maxPts = sorted[0].puntajeTotal;
    const sameScore = sorted.filter(function (eq) { return eq.puntajeTotal === maxPts; });
    return sameScore.length >= 2 ? sameScore.map(function (eq) { return eq.id; }) : [];
  }

  CazaApp.getRoundCap = getRoundCap;
  CazaApp.isTeamInCooldown = isTeamInCooldown;
  CazaApp.getCooldownRemainingSec = getCooldownRemainingSec;
  CazaApp.getTeamRoundStatus = getTeamRoundStatus;
  CazaApp.evaluarIntentoConsola = evaluarIntentoConsola;
  CazaApp.ordenarClasificacion = ordenarClasificacion;
  CazaApp.detectarEmpatePrimerLugar = detectarEmpatePrimerLugar;
  CazaApp.detectarEmpatePuntajeMaximo = detectarEmpatePuntajeMaximo;
})(window.CazaApp = window.CazaApp || {});
