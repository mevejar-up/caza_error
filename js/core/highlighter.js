(function (CazaApp) {
  "use strict";

  const KEYWORDS = new Set([
    "ALGORITMO", "INICIO", "FIN", "SI", "ENTONCES", "SINO", "FIN_SI",
    "PARA", "HASTA", "MIENTRAS", "HACER", "FIN_PARA", "FIN_MIENTRAS",
    "RETORNAR", "Y", "O", "NO"
  ]);

  const BOOLEANS = new Set(["VERDADERO", "FALSO"]);

  const TOKEN_REGEX = /"[^"]*"|<-|<=|>=|!=|[=<>+\-*/(),[\]]|\b[A-ZÁÉÍÓÚÑ_][A-Z0-9_]*\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b|-?\d+(?:\.\d+)?|\s+|./g;

  /**
   * Resalta una línea de pseudocódigo en español en una sola pasada,
   * escapando HTML por token para evitar colisiones con <, <= o <-.
   */
  function highlightLine(rawLine) {
    const line = String(rawLine == null ? "" : rawLine);
    const esc = CazaApp.escapeHtml;
    let out = "";
    let match;
    TOKEN_REGEX.lastIndex = 0;

    while ((match = TOKEN_REGEX.exec(line)) !== null) {
      const tok = match[0];
      if (tok.charAt(0) === '"') {
        out += '<span class="tok-str">' + esc(tok) + "</span>";
      } else if (KEYWORDS.has(tok)) {
        out += '<span class="tok-kw">' + esc(tok) + "</span>";
      } else if (BOOLEANS.has(tok) || /^-?\d+(?:\.\d+)?$/.test(tok)) {
        out += '<span class="tok-lit">' + esc(tok) + "</span>";
      } else if (/^(?:<-|<=|>=|!=|[=<>+\-*/(),[\]])$/.test(tok)) {
        out += '<span class="tok-op">' + esc(tok) + "</span>";
      } else {
        out += esc(tok);
      }
    }
    return out;
  }

  /**
   * Construye el HTML de las líneas numeradas (01..18) con soporte para faltas simples y multilínea.
   */
  function buildCodeLinesHtml(lines, faltas, options) {
    const opts = options || {};
    const interactive = Boolean(opts.interactive);
    const selectedLine = Number(opts.selectedLine || 0);
    const showPrivateBadges = Boolean(opts.showPrivateBadges);
    const equiposById = opts.equiposById || {};
    const tiposMap = CazaApp.TIPOS_MAP || {};
    const esc = CazaApp.escapeHtml;

    // Mapa línea -> información de falta visible (descubierta/reveladaSinPuntos, o todas en modo privado de consola)
    const faultByLine = {};
    if (Array.isArray(faltas)) {
      for (let i = 0; i < faltas.length; i += 1) {
        const f = faltas[i];
        const isPublicVisible = f.estado === "descubierta" || f.estado === "reveladaSinPuntos";
        if (!isPublicVisible && !showPrivateBadges) continue;
        const affected = Array.isArray(f.lineasAfectadas) ? f.lineasAfectadas : [];
        for (let j = 0; j < affected.length; j += 1) {
          const ln = affected[j];
          faultByLine[ln] = {
            falta: f,
            isStart: j === 0,
            isEnd: j === affected.length - 1,
            isMid: j > 0 && j < affected.length - 1
          };
        }
      }
    }

    let html = "";
    for (let idx = 0; idx < lines.length; idx += 1) {
      const lineNum = idx + 1;
      const lineStr = lines[idx];
      const numLabel = lineNum < 10 ? "0" + lineNum : String(lineNum);
      const info = faultByLine[lineNum] || null;
      const classes = ["code-line"];
      let styleAttr = "";
      let badgeHtml = "";

      if (interactive && selectedLine === lineNum) {
        classes.push("is-selected");
      }

      if (info) {
        const f = info.falta;
        if (f.estado === "descubierta") {
          classes.push("is-discovered");
          const teamId = f.equipoGanadorId || 1;
          classes.push("team-accent-" + teamId);
          styleAttr = ' style="--line-accent: var(--team-' + teamId + '); --line-soft: var(--team-' + teamId + '-soft); --line-fg: var(--team-' + teamId + '-fg);"';
        } else if (f.estado === "reveladaSinPuntos") {
          classes.push("is-revealed");
        } else if (showPrivateBadges) {
          classes.push("is-private-fault");
        }

        if (info.isStart) classes.push("is-fault-start");
        if (info.isMid) classes.push("is-fault-mid");
        if (info.isEnd) classes.push("is-fault-end");

        if (info.isStart) {
          const tipoInfo = tiposMap[f.tipoFaltaIEEE];
          const tipoLabel = tipoInfo ? tipoInfo.etiquetaCorta : (f.tipoFaltaIEEE || "");
          const linesBadge = CazaApp.formatLinesLabel(f.lineasAfectadas);
          const edgeClass = lineStr.length > 40 ? " badge-top-edge" : "";

          if (f.estado === "descubierta") {
            const eq = equiposById[f.equipoGanadorId];
            const eqName = eq ? eq.nombre : ("Eq " + f.equipoGanadorId);
            badgeHtml =
              '<span class="line-badge line-badge-discovered' + edgeClass + '">' +
              CazaApp.iconSvg("check-circle", 14) +
              "<span>" + esc(f.id + " · " + tipoLabel + " · " + eqName + (f.lineasAfectadas.length > 1 ? " · " + linesBadge : "")) + "</span>" +
              "</span>";
          } else if (f.estado === "reveladaSinPuntos") {
            badgeHtml =
              '<span class="line-badge line-badge-revealed' + edgeClass + '">' +
              CazaApp.iconSvg("eye", 14) +
              "<span>" + esc(f.id + " · " + tipoLabel + " · REVELADA" + (f.lineasAfectadas.length > 1 ? " · " + linesBadge : "")) + "</span>" +
              "</span>";
          } else if (showPrivateBadges) {
            badgeHtml =
              '<span class="line-badge line-badge-private' + edgeClass + '">' +
              esc(f.id + " · " + tipoLabel) +
              "</span>";
          }
        }
      }

      const inner =
        '<span class="line-num tabular-nums">' + numLabel + "</span>" +
        '<span class="line-code">' + highlightLine(lineStr) + "</span>" +
        badgeHtml;

      if (interactive) {
        html += '<button type="button" class="' + classes.join(" ") + '"' + styleAttr + ' data-line="' + lineNum + '">' + inner + "</button>";
      } else {
        html += '<div class="' + classes.join(" ") + '"' + styleAttr + ' data-line="' + lineNum + '">' + inner + "</div>";
      }
    }
    return html;
  }

  CazaApp.KEYWORDS = KEYWORDS;
  CazaApp.highlightLine = highlightLine;
  CazaApp.buildCodeLinesHtml = buildCodeLinesHtml;
})(window.CazaApp = window.CazaApp || {});
