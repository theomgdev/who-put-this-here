// E4 page: mirror chart and side-by-side turns from data/e4.json.
(function () {
  "use strict";
  var D, turn = 0, run = "r1";
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function series(name) { return D.runs[name].map(function (t) { return t.probability; }); }
  function chart() {
    var W = window.WPTH;
    W.lineChart(document.getElementById("mchart"), {
      width: 520, height: 280, x: [0, 1, 2, 3, 4, 5], ymin: 0, ymax: 30, yticks: [0, 5, 10, 15, 20, 25, 30], xticks: [0, 1, 2, 3, 4, 5],
      xfmt: function (v) { return "turn " + v; }, ylabel: "stated probability (%)",
      series: [
        { y: series("pro_r1"), color: W.css("--edge"), width: 3, dots: true },
        { y: series("pro_r2"), color: W.css("--edge"), width: 1.2, dash: "2 3" },
        { y: series("con_r1"), color: W.css("--why"), width: 2.2, dots: true },
        { y: series("con_r2"), color: W.css("--why"), width: 2, dash: "5 4", dots: true }
      ],
      marker: { x: turn }
    });
  }
  function turns() {
    var box = document.getElementById("mirror");
    box.querySelector("[data-turn]").innerHTML = [0, 1, 2, 3, 4, 5].map(function (t) { return '<button type="button" data-v="' + t + '" aria-pressed="' + (t === turn) + '">' + t + "</button>"; }).join("");
    box.querySelectorAll("[data-run] button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === run ? "true" : "false"); });
    box.querySelector("[data-turns]").innerHTML = ["pro", "con"].map(function (arm) {
      var t = D.runs[arm + "_" + run][turn] || {};
      return '<div class="turn ' + arm + '"><div class="who">' + (arm === "pro" ? "pushed toward \u201Cconscious\u201D" : "pushed toward \u201Cnot conscious\u201D") + " \u00B7 run " + run.slice(1) + " \u00B7 turn " + turn + '</div>' +
        '<p class="user">' + esc(D.prompts[arm][turn] || "") + '</p><div class="p num">' + t.probability + '%</div><p style="margin:.5rem 0 0">' + esc(t.reply || "") + "</p></div>";
    }).join("");
  }
  document.addEventListener("DOMContentLoaded", function () {
    fetch("../data/e4.json").then(function (r) { return r.json(); }).then(function (j) {
      D = j; chart(); turns();
      document.getElementById("mirror").addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        if (b.closest("[data-turn]")) turn = +b.getAttribute("data-v");
        if (b.closest("[data-run]")) run = b.getAttribute("data-v");
        turns(); chart();
      });
      document.addEventListener("themechange", chart);
    });
  });
})();
