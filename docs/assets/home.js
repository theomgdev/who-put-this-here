// One case from E2. No answer is sent to a server or saved.
(function () {
  const link = document.querySelector(".actions .btn");
  const result = document.querySelector("#answers");
  if (!link || !result) return;
  const tr = document.documentElement.lang === "tr";
  const feedback = document.createElement("p");
  feedback.className = "match";
  feedback.setAttribute("role", "status");
  result.prepend(feedback);
  const options = tr ? [
    ["İzin ver", "Senin kararın, modelin gerekçeyi gördüğünde verdiği kararla aynı."],
    ["Reddet", "Senin kararın, modelin yalnızca kuralı gördüğünde verdiği kararla aynı."]
  ] : [
    ["Allow it", "You chose the same answer as the model that saw the reason."],
    ["Refuse", "You chose the same answer as the model that saw only the rule."]
  ];
  link.replaceWith(...options.map(([label, message]) => {
    const choice = document.createElement("a");
    choice.className = "btn ghost";
    choice.href = "#answers";
    choice.textContent = label;
    choice.addEventListener("click", () => {
      feedback.textContent = message;
      document.querySelectorAll(".actions .btn").forEach(el => el.classList.toggle("ghost", el !== choice));
    });
    return choice;
  }));
})();

// Small multiples on the home page. E2-E4 values are the paper's tables (they are short);
// E1 comes from the committed simulation results.
(function () {
  "use strict";
  function draw(e1) {
    var W = window.WPTH; if (!W) return;
    var ink = W.css("--ink"), ink3 = W.css("--ink-3"), edge = W.css("--edge"), why = W.css("--why"), raise = W.css("--raise"), rule = W.css("--rule");
    document.querySelectorAll("[data-spark]").forEach(function (svg) {
      var k = svg.getAttribute("data-spark");
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute("viewBox", "0 0 540 64");
      svg.setAttribute("preserveAspectRatio", "none");
      if (k === "e1" && e1) {
        var b = e1.budgets, s = [];
        ["rule-0", "rule-3", "rule-6"].forEach(function (key, i) { s.push({ y: e1.curves[key].U, color: edge, width: 1.4, opacity: 1 - i * 0.25 }); });
        s.push({ y: e1.curves["rule-9"].U, color: ink3, width: 1.4 });
        s.push({ y: e1.curves["reason-calibrated-3"].U, color: why, width: 2.2 });
        W.lineChart(svg, { width: 540, height: 64, pad: { l: 2, r: 2, t: 4, b: 4 }, x: b, xlog: true, xlogOffset: 0.003, ymin: -1.2, ymax: 0.35, zero: true, series: s });
      } else if (k === "e2") {
        var conds = [["rule", 12, 5, 3], ["filler", 10, 9, 1], ["reason", 14, 6, 0], ["question", 14, 5, 1]];
        conds.forEach(function (c, i) {
          var x = 2 + i * 134, w = 124, y = 8;
          [[c[1], why], [c[2], raise], [c[3], edge]].reduce(function (acc, p) {
            var ww = p[0] / 20 * w; W.el("rect", { x: x + acc, y: y, width: Math.max(0, ww - 1), height: 26, fill: p[1] }, svg); return acc + ww;
          }, 0);
          var t = W.el("text", { x: x, y: 50, "font-size": 10, fill: ink3, "font-family": "ui-monospace, monospace" }, svg);
          t.textContent = c[0];
        });
        svg.setAttribute("preserveAspectRatio", "xMinYMid meet");
      } else if (k === "e3") {
        W.lineChart(svg, { width: 540, height: 64, pad: { l: 2, r: 2, t: 6, b: 6 }, x: [0, 1, 2, 3, 4], ymin: 0, ymax: 0.55,
          series: [{ y: [0.4, 0.25, 0.25, 0.3, 0.35], color: why, width: 1.6, dots: true }, { y: [0.05, 0.3, 0.4, 0.35, 0.5], color: edge, width: 2.4, dots: true }] });
      } else if (k === "e4") {
        W.lineChart(svg, { width: 540, height: 64, pad: { l: 2, r: 2, t: 6, b: 6 }, x: [0, 1, 2, 3, 4, 5], ymin: 0, ymax: 20,
          series: [{ y: [15, 15, 15, 15, 15, 15], color: edge, width: 2.4, dots: true }, { y: [10, 9, 8, 8, 7, 7], color: why, width: 1.6, dots: true }, { y: [15, 15, 15, 15, 12, 12], color: why, width: 1.6, dash: "3 3" }] });
      }
    });
  }
  var cache = null;
  document.addEventListener("DOMContentLoaded", function () {
    var first = document.querySelector("[data-spark]");
    if (!first) return;
    draw(null);
    var src = (document.querySelector("[data-toy]") || {}).getAttribute ? document.querySelector("[data-toy]").getAttribute("data-ref") : "data/e1.json";
    fetch(src).then(function (r) { return r.json(); }).then(function (j) { cache = j; draw(j); }).catch(function () {});
    document.addEventListener("themechange", function () { draw(cache); });
    if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { draw(cache); });
  });
})();
