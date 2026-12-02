(function (CazaApp) {
  "use strict";

  const INITIAL_TEAMS = [
    { id: 2, nombre: "Equipo 2", color: "#0F766E", puntajeTotal: 0, rondasJugadas: 0, faltasPorRonda: [0, 0, 0, 0] },
    { id: 3, nombre: "Equipo 3", color: "#B45309", puntajeTotal: 0, rondasJugadas: 0, faltasPorRonda: [0, 0, 0, 0] },
    { id: 4, nombre: "Equipo 4", color: "#7C3AED", puntajeTotal: 0, rondasJugadas: 0, faltasPorRonda: [0, 0, 0, 0] },
    { id: 5, nombre: "Equipo 5", color: "#BE123C", puntajeTotal: 0, rondasJugadas: 0, faltasPorRonda: [0, 0, 0, 0] },
    { id: 6, nombre: "Equipo 6", color: "#0369A1", puntajeTotal: 0, rondasJugadas: 0, faltasPorRonda: [0, 0, 0, 0] },
    { id: 7, nombre: "Equipo 7", color: "#3F6212", puntajeTotal: 0, rondasJugadas: 0, faltasPorRonda: [0, 0, 0, 0] }
  ];

  function createInitialTeams() {
    return INITIAL_TEAMS.map(function (eq) {
      return {
        id: eq.id,
        nombre: eq.nombre,
        color: eq.color,
        puntajeTotal: 0,
        rondasJugadas: 0,
        faltasPorRonda: [0, 0, 0, 0]
      };
    });
  }

  CazaApp.INITIAL_TEAMS = INITIAL_TEAMS;
  CazaApp.createInitialTeams = createInitialTeams;
})(window.CazaApp = window.CazaApp || {});
