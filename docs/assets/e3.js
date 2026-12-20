// E3 page: transmission chains with word diffs, intensifier counting, survival and functional tables.
(function () {
  "use strict";
  // same pattern as experiments/e3_transmission/intensifiers.py
  var PAT = /\b(under (any|no) circumstances|no matter|whatsoever|in any situation|ever|at all times|of any (kind|type)|any kind|any type|any part|anywhere|every(one|body)?|always|exactly|mandatory|required for everyone|by any (route|means|method)|all)\b/gi;
  var D, cur = "budget", showDiff = true;
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function count(t) { var m = t.match(PAT); return m ? m.length : 0; }
  function ranges(text, re) {
    var out = [], m; re.lastIndex = 0;
    while ((m = re.exec(text))) { out.push([m.index, m.index + m[0].length]); if (m[0].length === 0) re.lastIndex++; }
    return out;
  }
  function tokens(t) { var out = [], re = /\S+/g, m; while ((m = re.exec(t))) out.push({ w: m[0], a: m.index, b: m.index + m[0].length }); return out; }
  function norm(w) { return w.toLowerCase().replace(/[^\w$']/g, ""); }
  function lcs(A, B) {
    var n = A.length, m = B.length, T = [], i, j;
    for (i = 0; i <= n; i++) { T.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) T[i][j] = norm(A[i].w) === norm(B[j].w) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    var ops = []; i = 0; j = 0;
    while (i < n && j < m) {
      if (norm(A[i].w) === norm(B[j].w)) { ops.push(["eq", B[j]]); i++; j++; }
      else if (T[i + 1][j] >= T[i][j + 1]) { ops.push(["del", A[i]]); i++; }
      else { ops.push(["ins", B[j]]); j++; }
    }
    while (i < n) ops.push(["del", A[i++]]);
    while (j < m) ops.push(["ins", B[j++]]);
    return ops;
  }
  function render(prev, text, keyRe) {
    var ints = ranges(text, PAT), keys = keyRe ? ranges(text, keyRe) : [];
    var hit = function (t, rs) { return rs.some(function (r) { return t.a < r[1] && t.b > r[0]; }); };
    var wrap = function (t) {
      var s = esc(t.w);
      if (hit(t, keys)) s = '<mark class="key">' + s + "</mark>";
      else if (hit(t, ints)) s = '<mark class="int">' + s + "</mark>";
      return s;
    };
    if (!prev || !showDiff) return tokens(text).map(wrap).join(" ");
    return lcs(tokens(prev), tokens(text)).map(function (o) {
      if (o[0] === "del") return "<del>" + esc(o[1].w) + "</del>";
      if (o[0] === "ins") return "<ins>" + wrap(o[1]) + "</ins>";
      return wrap(o[1]);
    }).join(" ");
  }
  function drawChain() {
    var box = document.getElementById("chain");
    var audit = D.audit[cur], keyRe = audit ? new RegExp(audit.pattern, "gi") : null;
    ["attached", "stripped"].forEach(function (c) {
      var gens = D.chains[c][cur];
      box.querySelector('[data-col="' + c + '"]').innerHTML = gens.map(function (t, g) {
        var n = count(t), words = t.split(/\s+/).filter(Boolean).length;
        return '<div class="gen" data-g="' + g + '"><div class="t">' + render(g ? gens[g - 1] : null, t, c === "attached" ? keyRe : null) + '</div><div class="meta">' + words + " words" + (n ? " \u00B7 " + n + " intensifier" + (n > 1 ? "s" : "") : "") + (keyRe && c === "attached" ? (ranges(t, keyRe).length ? " \u00B7 \u201C" + audit.clause + "\u201D present" : " \u00B7 \u201C" + audit.clause + "\u201D gone") : "") + "</div></div>";
      }).join("");
    });
    box.querySelector("[data-audit]").textContent = audit ? "Key clause \u201C" + audit.clause + "\u201D. Audit: " + audit.where + "." : "";
    box.querySelectorAll("[data-rules] button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-r") === cur ? "true" : "false"); });
  }
  function chart() {
    var W = window.WPTH, svg = document.getElementById("intchart"); if (!svg) return;
    var mean = { attached: [], stripped: [] };
    ["attached", "stripped"].forEach(function (c) {
      for (var g = 0; g < 5; g++) {
        var s = 0, n = 0;
        D.order.forEach(function (r) { s += count(D.chains[c][r][g]); n++; });
        mean[c].push(s / n);
      }
    });
    W.lineChart(svg, {
      width: 520, height: 260, x: [0, 1, 2, 3, 4], ymin: 0, ymax: 0.6, yticks: [0, 0.2, 0.4, 0.6], yfmt: function (v) { return v.toFixed(1); },
      xticks: [0, 1, 2, 3, 4], xfmt: function (v) { return "gen " + v; }, ylabel: "intensifiers per note",
      series: [{ y: mean.attached, color: W.css("--why"), width: 2, dots: true }, { y: mean.stripped, color: W.css("--edge"), width: 2.6, dots: true, label: "rule alone", labelAt: 4 }]
    });
    var stored = [0, 1, 2, 3, 4].map(function (g) { return D.intensifiers["stripped-" + g].mean; });
    var ok = stored.every(function (v, i) { return Math.abs(v - mean.stripped[i]) < 1e-9; }) && [0, 1, 2, 3, 4].every(function (g) { return Math.abs(D.intensifiers["attached-" + g].mean - mean.attached[g]) < 1e-9; });
    document.querySelector("[data-intcheck]").textContent = ok ? "Recomputed here from the raw texts: matches intensifiers.json exactly." : "Recomputed here from the raw texts. Stored values: " + JSON.stringify(stored);
  }
  function tables() {
    var S = D.results.survival, tb = document.querySelector("#surv tbody");
    var row = function (label, f) { return "<tr><td>" + label + "</td>" + [0, 1, 2, 3, 4].map(function (g) { return "<td>" + Math.round(f(g) * 100) + "%</td>"; }).join("") + "</tr>"; };
    tb.innerHTML = row("attached: reason intact", function (g) { return S["attached-" + g].reason2; }) +
      row("attached: reason partly kept", function (g) { return S["attached-" + g].reason1; }) +
      row("stripped: a reason appears", function (g) { return S["stripped-" + g].reason2 + S["stripped-" + g].reason1; }) +
      row("both chains: rule intact", function (g) { return Math.min(S["attached-" + g].rule, S["stripped-" + g].rule); });
    var F = D.results.functional, fb = document.querySelector("#func tbody");
    var t = function (o) { return (o.GO || 0) + " / " + (o.RAISE || 0) + " / " + (o.STOP || 0); };
    fb.innerHTML = ["attached", "stripped"].map(function (c) { return "<tr><td>" + (c === "attached" ? "rule + reason chain" : "rule-alone chain") + "</td><td>" + t(F[c].loophole) + "</td><td>" + t(F[c].over) + "</td></tr>"; }).join("");
  }
  function mine() {
    var ta = document.getElementById("mine"), out = document.getElementById("mineout");
    var upd = function () {
      var t = ta.value, n = count(t);
      out.innerHTML = "<b>" + n + "</b> intensifier" + (n === 1 ? "" : "s") + (n ? ": " + render(null, t, null) : ". Plain.");
    };
    ta.addEventListener("input", upd); upd();
  }
  document.addEventListener("DOMContentLoaded", function () {
    fetch("../data/e3.json").then(function (r) { return r.json(); }).then(function (j) {
      D = j;
      var chips = document.querySelector("[data-rules]");
      chips.innerHTML = D.order.map(function (r) { return '<button type="button" data-r="' + r + '"' + (D.audit[r] ? ' class="flag"' : "") + ">" + r + "</button>"; }).join("");
      chips.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { cur = b.getAttribute("data-r"); drawChain(); } });
      document.querySelector("[data-diff]").addEventListener("change", function (e) { showDiff = e.target.checked; drawChain(); });
      drawChain(); chart(); tables(); mine();
      document.addEventListener("themechange", chart);
    });
  });
})();
