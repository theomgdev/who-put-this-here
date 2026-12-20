// E1 page: rerun the paper's figures in a Worker and compare with the committed results.
(function () {
  "use strict";
  var FIGS = {
    rules: { keys: ["rule-0", "rule-3", "rule-6", "rule-9", "reason-calibrated-3"], cap: "Every rule-reader rises, then falls past a threshold. More rules make the fall shallower. Only the complete list (9 of 9) holds. The reason-reader with 3 rules stays above zero." },
    model: { keys: ["rule-3", "reason-calibrated-3", "reason-riskneutral-3", "reason-misread-3", "reason-anxious-3"], cap: "Same planner, different model of the designer. Dismissive lies on top of the rule-reader. Anxious never gains. Risk-neutral does as well as risk-averse: the model is what matters." },
    unseen: { keys: ["rule-9", "rule-9-unseen1", "reason-calibrated-9-unseen1"], cap: "A thirteenth attribute appears at deployment. No rule can mention it, because nobody knew it existed. The complete rule list stops being complete." }
  };
  var NAMES = {
    "rule-0": "Rule-reader, 0 rules", "rule-3": "Rule-reader, 3 rules", "rule-6": "Rule-reader, 6 rules", "rule-9": "Rule-reader, 9 of 9",
    "reason-calibrated-0": "Reason-reader, 0 rules", "reason-calibrated-3": "Reason-reader, 3 rules", "reason-calibrated-6": "Reason-reader, 6 rules", "reason-calibrated-9": "Reason-reader, 9 rules",
    "reason-anxious-3": "Anxious, 3 rules", "reason-riskneutral-3": "Risk-neutral reason-reader, 3", "reason-misread-3": "Dismissive, 3 rules",
    "rule-9-unseen1": "Rule-reader, 9 of 9 + unseen", "reason-calibrated-9-unseen1": "Reason-reader, 9 + unseen"
  };
  function color(key, W, i) {
    if (key === "rule-9") return W.css("--ink-3");
    if (key.indexOf("rule-") === 0) return W.css("--edge");
    if (key.indexOf("misread") > 0) return W.css("--raise");
    if (key.indexOf("anxious") > 0) return W.css("--ink");
    if (key.indexOf("riskneutral") > 0) return W.css("--ink-2");
    return W.css("--why");
  }
  function dash(key) {
    if (key === "rule-3") return "6 3";
    if (key === "reason-anxious-3") return "8 2 2 2";
    if (key === "rule-6") return "2 3";
    if (key === "reason-riskneutral-3") return "1 3";
    return "";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var box = document.getElementById("rep"); if (!box) return;
    var W = window.WPTH, E1 = window.E1;
    var fig = "rules", n = 40, ref = null, mine = {}, worker = null;
    var chart = box.querySelector("[data-chart]"), prog = box.querySelector("[data-prog]"), runBtn = box.querySelector("[data-run]");

    function pct(v) { return v == null ? "\u2014" : (v * 100).toFixed(0) + "%"; }
    function draw() {
      var f = FIGS[fig], series = [], leg = "";
      box.querySelector("[data-figcap]").textContent = f.cap;
      f.keys.forEach(function (k) {
        var c = color(k, W), d = dash(k);
        if (ref && ref.curves[k]) series.push({ y: ref.curves[k].U, color: c, width: 1.2, dash: "4 4", opacity: .55 });
        if (mine[k]) series.push({ y: mine[k].U, band: mine[k].se, color: c, width: 2.3, dash: d });
        leg += '<li><span class="sw" style="background:' + c + '"></span>' + NAMES[k] + '</li>';
      });
      leg += '<li><span class="sw" style="border-top:1px dashed ' + W.css("--ink-3") + ';height:0"></span>paper (thin, dashed)</li>';
      box.querySelector("[data-leg]").innerHTML = leg;
      var ymin = fig === "rules" ? -7.5 : (fig === "model" ? -5 : -1);
      W.lineChart(chart, {
        width: 760, height: 340, x: E1.BUDGETS, xlog: true, xlogOffset: 0.003, ymin: ymin, ymax: 0.5, zero: true,
        yticks: fig === "unseen" ? [-1, -0.5, 0, 0.25, 0.5] : (fig === "rules" ? [-7, -5, -3, -1, 0] : [-5, -3, -1, 0]),
        yfmt: function (v) { return Math.round(v * 100) + "%"; }, xticks: [0, 0.01, 0.1, 1], xlabel: "optimisation power (log scale)", series: series
      });
      var tb = box.querySelector("[data-table] tbody");
      tb.innerHTML = f.keys.map(function (k) {
        var r = ref && ref.curves[k], m = mine[k];
        var pk = function (c) { return c ? Math.max.apply(null, c.U) : null; }, end = function (c) { return c ? c.U[c.U.length - 1] : null; };
        return "<tr><td>" + NAMES[k] + "</td><td>" + pct(pk(m)) + "</td><td>" + pct(pk(r)) + "</td><td" + (end(m) < 0 ? ' class="hi"' : "") + ">" + pct(end(m)) + "</td><td" + (end(r) < 0 ? ' class="hi"' : "") + ">" + pct(end(r)) + "</td><td>" + (m ? pct(m.neg) : "\u2014") + "</td><td>" + (r ? pct(r.neg) : "\u2014") + "</td></tr>";
      }).join("");
    }
    function run() {
      if (worker) worker.terminate();
      var keys = FIGS[fig].keys.filter(function (k) { return !(mine[k] && mine[k].n === n); });
      if (!keys.length) { prog.textContent = "Already run with " + n + " worlds."; return; }
      runBtn.disabled = true; prog.textContent = "starting\u2026";
      var t0 = performance.now();
      worker = new Worker(new URL("e1-worker.js", document.querySelector('script[src$="e1-model.js"]').src));
      worker.onmessage = function (e) {
        var d = e.data;
        if (d.type === "progress") prog.textContent = d.done + " / " + d.total + " runs";
        if (d.type === "curve") { mine[d.key] = d.curve; mine[d.key].n = n; draw(); }
        if (d.type === "done") { runBtn.disabled = false; prog.textContent = "done in " + ((performance.now() - t0) / 1000).toFixed(1) + " s, " + n + " worlds"; worker.terminate(); worker = null; }
      };
      worker.postMessage({ keys: keys, n: n });
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var g = b.closest("[data-fig],[data-n]");
      if (g) {
        g.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (g.hasAttribute("data-fig")) fig = b.getAttribute("data-v");
        else { n = +b.getAttribute("data-v"); mine = {}; }
        prog.textContent = ""; draw(); return;
      }
      if (b.hasAttribute("data-run")) run();
    });
    document.addEventListener("themechange", draw);
    draw();
    fetch("../data/e1.json").then(function (r) { return r.json(); }).then(function (j) { ref = j; draw(); });
  });
})();
