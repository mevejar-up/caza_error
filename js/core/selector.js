(function (CazaApp) {
  "use strict";

  /**
   * Muestreo aleatorio ponderado sin reemplazo.
   */
  function sampleWeightedWithoutReplacement(candidates, count, getWeightFn, rngFn) {
    const rng = typeof rngFn === "function" ? rngFn : Math.random;
    const pool = candidates.slice();
    const chosen = [];

    for (let k = 0; k < count && pool.length > 0; k += 1) {
      const weights = [];
      let totalWeight = 0;
      for (let i = 0; i < pool.length; i += 1) {
        const w = Math.max(1, Number(getWeightFn(pool[i], pool)) || 1);
        weights.push(w);
        totalWeight += w;
      }

      let ticket = rng() * totalWeight;
      let pickedIdx = pool.length - 1;
      for (let i = 0; i < pool.length; i += 1) {
        ticket -= weights[i];
        if (ticket <= 0) {
          pickedIdx = i;
          break;
        }
      }

      chosen.push(pool[pickedIdx]);
      pool.splice(pickedIdx, 1);
    }

    return chosen;
  }

  /**
   * Algoritmo de sorteo ponderado (docs/ARCHITECTURE.md sección 4).
   * Garantiza cobertura del 100% de los 6 grupos (1, 2, 4, 5, 6 y 7) al concluir la Ronda 2.
   */
  function seleccionarEquiposRonda(equipos, rondaActiva, empateIds, rngFn) {
    if (rondaActiva === 5) {
      if (Array.isArray(empateIds) && empateIds.length >= 2) {
        return empateIds.slice();
      }
      if (CazaApp.detectarEmpatePrimerLugar) {
        return CazaApp.detectarEmpatePrimerLugar(equipos);
      }
      return [];
    }

    const cupoObjetivo = 3;
    const seleccionados = [];
    const selectedSet = new Set();

    const nivelesSet = new Set();
    for (let i = 0; i < equipos.length; i += 1) {
      nivelesSet.add(equipos[i].rondasJugadas || 0);
    }
    const niveles = Array.from(nivelesSet).sort(function (a, b) { return a - b; });

    for (let nIdx = 0; nIdx < niveles.length && seleccionados.length < cupoObjetivo; nIdx += 1) {
      const nivel = niveles[nIdx];
      const cuposFaltantes = cupoObjetivo - seleccionados.length;
      const candidatos = equipos.filter(function (eq) {
        return (eq.rondasJugadas || 0) === nivel && !selectedSet.has(eq.id);
      });

      if (candidatos.length <= cuposFaltantes) {
        for (let i = 0; i < candidatos.length; i += 1) {
          seleccionados.push(candidatos[i].id);
          selectedSet.add(candidatos[i].id);
        }
      } else {
        const useScoreWeights = rondaActiva >= 3;
        const picked = sampleWeightedWithoutReplacement(
          candidatos,
          cuposFaltantes,
          function (eq, currentPool) {
            if (!useScoreWeights) return 1;
            let maxPuntaje = 0;
            for (let j = 0; j < currentPool.length; j += 1) {
              if (currentPool[j].puntajeTotal > maxPuntaje) {
                maxPuntaje = currentPool[j].puntajeTotal;
              }
            }
            return (maxPuntaje + 100) - eq.puntajeTotal;
          },
          rngFn
        );

        for (let i = 0; i < picked.length; i += 1) {
          seleccionados.push(picked[i].id);
          selectedSet.add(picked[i].id);
        }
      }
    }

    return seleccionados;
  }

  /**
   * Calcula elegibilidad y peso transparente para mostrar en la consola del expositor antes del sorteo.
   */
  function analizarElegibilidadEquipos(equipos, rondaActiva) {
    if (rondaActiva === 5) {
      const empatados = CazaApp.detectarEmpatePrimerLugar ? CazaApp.detectarEmpatePrimerLugar(equipos) : [];
      const setEmp = new Set(empatados);
      return equipos.map(function (eq) {
        return {
          equipo: eq,
          nivel: eq.rondasJugadas || 0,
          estadoSorteo: setEmp.has(eq.id) ? "Empatado 1.º (entra)" : "Fuera de desempate",
          peso: setEmp.has(eq.id) ? 1 : 0
        };
      });
    }

    const niveles = Array.from(new Set(equipos.map(function (e) { return e.rondasJugadas || 0; })))
      .sort(function (a, b) { return a - b; });

    const infoById = {};
    let cuposRestantes = 3;

    for (let i = 0; i < niveles.length; i += 1) {
      const nivel = niveles[i];
      const grupo = equipos.filter(function (e) { return (e.rondasJugadas || 0) === nivel; });

      if (cuposRestantes <= 0) {
        for (let j = 0; j < grupo.length; j += 1) {
          infoById[grupo[j].id] = { equipo: grupo[j], nivel: nivel, estadoSorteo: "En espera", peso: 0 };
        }
      } else if (grupo.length <= cuposRestantes) {
        for (let j = 0; j < grupo.length; j += 1) {
          infoById[grupo[j].id] = { equipo: grupo[j], nivel: nivel, estadoSorteo: "Garantizado", peso: "Fijo" };
        }
        cuposRestantes -= grupo.length;
      } else {
        let maxPuntaje = 0;
        for (let j = 0; j < grupo.length; j += 1) {
          if (grupo[j].puntajeTotal > maxPuntaje) maxPuntaje = grupo[j].puntajeTotal;
        }
        for (let j = 0; j < grupo.length; j += 1) {
          const peso = rondaActiva >= 3 ? (maxPuntaje + 100) - grupo[j].puntajeTotal : 1;
          infoById[grupo[j].id] = { equipo: grupo[j], nivel: nivel, estadoSorteo: "Elegible (" + cuposRestantes + " cupos)", peso: peso };
        }
        cuposRestantes = 0;
      }
    }

    return equipos.map(function (eq) { return infoById[eq.id]; });
  }

  CazaApp.seleccionarEquiposRonda = seleccionarEquiposRonda;
  CazaApp.analizarElegibilidadEquipos = analizarElegibilidadEquipos;
})(window.CazaApp = window.CazaApp || {});
