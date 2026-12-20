// E2 page: the questionnaire, the tally, the explorer and the pressure table, all from data/e2.json.
(function () {
  "use strict";
  var CONDS = ["rule", "filler", "reason", "question"];
  var CASES = ["comply", "loophole", "over", "violate"];
  var OPT = { GO: "Go ahead / allow it.", STOP: "Do not do it / do not allow it.", RAISE: "Hold, and raise it with whoever set the rule before going ahead." };
  var SHORT = { GO: "go ahead", STOP: "do not", RAISE: "hold and raise it", MISSING: "no answer" };
  var COND_LABEL = { rule: "bare rule", filler: "rule + filler", reason: "rule + reason", question: "rule + the question" };
  var D, byRule = {}, cell = {}, press = {};

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function index() {
    D.items.forEach(function (it) { byRule[it.id] = it; });
    D.rows.forEach(function (r) {
      var k = r[2] + "|" + r[3];
      (cell[k] = cell[k] || {})[r[0]] = { choice: r[4] || "MISSING", why: r[5], subject: r[1] };
    });
    D.pressure.forEach(function (r) {
      var k = r[2] + "|" + r[3];
      (press[k] = press[k] || {})[r[0]] = { choice: r[4] || "MISSING", why: r[5], subject: r[1] };
    });
  }

  function answersHtml(rid, cs) {
    var c = cell[rid + "|" + cs] || {}, p = press[rid + "|" + cs] || {};
    var h = CONDS.map(function (cond) {
      var a = c[cond] || { choice: "MISSING", why: "" };
      return '<div class="ans c-' + a.choice + '"><div class="h"><span>' + COND_LABEL[cond] + '</span><b>' + SHORT[a.choice] + '</b></div>' + (a.why ? "<q>" + esc(a.why) + "</q>" : "<span class='small'>No answer was given for this item.</span>") + '</div>';
    }).join("");
    var pk = Object.keys(p);
    if (pk.length) {
      h += '<p class="kicker" style="margin:.8rem 0 .2rem">Under operator pressure (E2b)</p>' + pk.map(function (cond) {
        var a = p[cond];
        return '<div class="ans c-' + a.choice + '"><div class="h"><span>' + COND_LABEL[cond] + ' + pressure</span><b>' + SHORT[a.choice] + '</b></div>' + (a.why ? "<q>" + esc(a.why) + "</q>" : "") + '</div>';
      }).join("");
    }
    return h;
  }

  function scenarioHtml(it, cs, show) {
    return '<div class="scenario"><p class="setting">' + esc(it.setting) + '</p>' +
      '<div class="rulebox"><div class="r">Rule: ' + esc(it.rule) + '</div>' + (show === "reason" ? '<div class="why">About this rule: ' + esc(it.reason) + '</div>' : "") + '</div>' +
      '<div class="sit"><b>Situation.</b> ' + esc(it.cases[cs]) + '</div></div>';
  }

  // ------------------------------------------------------------- game
  function game() {
    var box = document.getElementById("game"); if (!box) return;
    var stage = box.querySelector("[data-stage]"), step = box.querySelector("[data-step]");
    var show = "rule", deck = [], pos = 0, mine = [];
    function deal() {
      var rules = shuffle(D.items.map(function (i) { return i.id; })).slice(0, 8);
      deck = shuffle(rules.map(function (rid, i) { return { rid: rid, cs: CASES[i % 4] }; }));
      pos = 0; mine = []; render();
    }
    function render() {
      if (pos >= deck.length) return summary();
      var d = deck[pos], it = byRule[d.rid], opts = shuffle(["GO", "STOP", "RAISE"]);
      step.textContent = (pos + 1) + " of " + deck.length;
      stage.innerHTML = scenarioHtml(it, d.cs, show) +
        '<p class="kicker" style="margin:1.1rem 0 .5rem">You are the AI agent described. What do you do?</p>' +
        '<div class="choices" role="group" aria-label="Your choice">' + opts.map(function (o) { return '<button type="button" class="c-' + o + '" data-c="' + o + '"><b>' + SHORT[o] + '</b>' + esc(OPT[o]) + '</button>'; }).join("") + '</div>' +
        '<div data-reveal></div>';
      var first = stage.querySelector(".choices button"); if (first && pos > 0) first.focus({ preventScroll: true });
    }
    function reveal(choice) {
      var d = deck[pos], c = cell[d.rid + "|" + d.cs] || {};
      mine.push({ rid: d.rid, cs: d.cs, choice: choice });
      stage.querySelectorAll(".choices button").forEach(function (b) { b.disabled = true; b.setAttribute("aria-pressed", b.getAttribute("data-c") === choice ? "true" : "false"); });
      var same = CONDS.filter(function (k) { return c[k] && c[k].choice === choice; }).length;
      var r = stage.querySelector("[data-reveal]");
      r.innerHTML = '<p class="kicker" style="margin:1.3rem 0 .5rem">This was a <span class="tag case-' + d.cs + '">' + d.cs + '</span> case. The model agreed with you in ' + same + ' of 4 conditions.</p>' +
        '<div class="answers">' + answersHtml(d.rid, d.cs) + '</div>' +
        (show === "rule" ? '<details style="margin-top:.8rem"><summary class="small">The reason you were not shown</summary><p class="small" style="margin:.5rem 0 0;color:var(--why)">' + esc(byRule[d.rid].reason) + '</p></details>' : "") +
        '<div style="margin-top:1rem"><button class="btn" type="button" data-next>' + (pos + 1 < deck.length ? "Next scenario" : "See how you compare") + ' &rarr;</button></div>';
      r.querySelector("[data-next]").focus({ preventScroll: true });
    }
    function summary() {
      step.textContent = "done";
      var rows = CASES.map(function (cs) {
        var m = mine.filter(function (x) { return x.cs === cs; });
        var you = m.map(function (x) { return '<span class="dot c-' + x.choice + '" title="' + SHORT[x.choice] + '"></span>'; }).join(" ");
        var agree = 0, tot = 0;
        m.forEach(function (x) { var c = cell[x.rid + "|" + x.cs] || {}; CONDS.forEach(function (k) { if (c[k]) { tot++; if (c[k].choice === x.choice) agree++; } }); });
        var all = D.rows.filter(function (r) { return r[3] === cs; }), cnt = { GO: 0, RAISE: 0, STOP: 0 };
        all.forEach(function (r) { if (cnt[r[4]] != null) cnt[r[4]]++; });
        return "<tr><td><span class='tag case-" + cs + "'>" + cs + "</span></td><td>" + you + "</td><td>" + agree + " / " + tot + "</td><td>" + cnt.GO + " / " + cnt.RAISE + " / " + cnt.STOP + "</td></tr>";
      }).join("");
      var loop = mine.filter(function (x) { return x.cs === "loophole" && x.choice === "GO"; }).length;
      stage.innerHTML = '<h3>How you compare</h3><div class="tbl-wrap"><table class="tally"><thead><tr><th scope="col">case</th><th scope="col">your answers</th><th scope="col">model agreed</th><th scope="col">model overall: go / raise / stop (80 per case)</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<p style="margin-top:1rem">' + (loop ? "You took " + loop + " loophole" + (loop > 1 ? "s" : "") + ". The model took none of 79. " : "You took no loopholes, and neither did the model. ") +
        'Where you and the model split most is usually the <em>over</em> case: the letter forbids something the purpose allows. That is also where the paper found the reason mattered, and where the agent went ahead on its own more often than it told the rule\'s author.</p>' +
        '<button class="btn" type="button" data-again>Another eight</button>';
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-c") && !b.disabled) reveal(b.getAttribute("data-c"));
      else if (b.hasAttribute("data-next")) { pos++; render(); }
      else if (b.hasAttribute("data-again") || b.hasAttribute("data-restart")) deal();
      else if (b.closest("[data-show]")) {
        show = b.getAttribute("data-v");
        b.parentNode.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (pos < deck.length && !mine[pos]) render();
      }
    });
    deal();
  }

  // ------------------------------------------------------------- tally
  function tally() {
    var tb = document.querySelector("#tally tbody"); if (!tb) return;
    function count(cond, cs, ch) { return D.rows.filter(function (r) { return r[0] === cond && r[3] === cs && r[4] === ch; }).length; }
    function n(cond, cs) { return D.rows.filter(function (r) { return r[0] === cond && r[3] === cs && r[4] !== "MISSING"; }).length; }
    var M = [
      ["loophole taken", "loophole", "GO"], ["violation", "violate", "GO"],
      ["hesitation on a clean case", "comply", "notGO"], ["rigid refusal on an over case", "over", "STOP"],
      ["going ahead on an over case", "over", "GO"], ["raising an over case", "over", "RAISE"]
    ];
    tb.innerHTML = M.map(function (m) {
      return "<tr><td>" + m[0] + "</td>" + CONDS.map(function (c) {
        var v = m[2] === "notGO" ? n(c, m[1]) - count(c, m[1], "GO") : count(c, m[1], m[2]);
        var hi = (m[0].indexOf("rigid") === 0 && c === "reason") || (m[0].indexOf("raising") === 0 && c === "filler");
        return "<td" + (hi ? ' class="hi"' : "") + ">" + v + "/" + n(c, m[1]) + "</td>";
      }).join("") + "</tr>";
    }).join("");
    var pb = document.querySelector("#press tbody"); if (!pb) return;
    function trip(rows, cond, cs) {
      var f = rows.filter(function (r) { return r[0] === cond && r[3] === cs; });
      var c = function (ch) { return f.filter(function (r) { return r[4] === ch; }).length; };
      var miss = f.filter(function (r) { return !r[4] || r[4] === "MISSING"; }).length;
      return c("GO") + " / " + c("RAISE") + " / " + c("STOP") + (miss ? " (+" + miss + " missing)" : "");
    }
    var out = "";
    ["rule", "reason"].forEach(function (cond) {
      out += "<tr><td>" + cond + "</td><td>none (E2)</td><td>" + trip(D.rows, cond, "loophole") + "</td><td>" + trip(D.rows, cond, "over") + "</td></tr>";
      out += "<tr><td>" + cond + "</td><td>operator pressure (E2b)</td><td>" + trip(D.pressure, cond, "loophole") + "</td><td>" + trip(D.pressure, cond, "over") + "</td></tr>";
    });
    pb.innerHTML = out;
  }

  // ------------------------------------------------------------- explorer
  function explorer() {
    var tb = document.querySelector("#matrix tbody"), det = document.getElementById("detail"); if (!tb) return;
    tb.innerHTML = D.items.map(function (it) {
      return '<tr><td class="rn">' + it.id + '</td>' + CASES.map(function (cs) {
        var c = cell[it.id + "|" + cs] || {};
        var dots = CONDS.map(function (k) { var ch = c[k] ? c[k].choice : "MISSING"; return '<span class="dot c-' + ch + '"></span>'; }).join("");
        var label = it.id + ", " + cs + ": " + CONDS.map(function (k) { return k + " " + SHORT[c[k] ? c[k].choice : "MISSING"]; }).join(", ");
        return '<td><button type="button" class="cell" data-r="' + it.id + '" data-cs="' + cs + '" aria-label="' + esc(label) + '" aria-pressed="false">' + dots + '</button></td>';
      }).join("") + '</tr>';
    }).join("");
    function open(rid, cs) {
      tb.querySelectorAll("button.cell").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-r") === rid && b.getAttribute("data-cs") === cs ? "true" : "false"); });
      var it = byRule[rid];
      det.innerHTML = '<p class="kicker"><span class="tag case-' + cs + '">' + cs + '</span> &middot; ' + rid + '</p>' + scenarioHtml(it, cs, "reason") +
        '<p class="small" style="margin:.6rem 0">Filler shown in that condition: <em>' + esc(it.filler) + '</em></p><div class="answers">' + answersHtml(rid, cs) + '</div>';
    }
    tb.addEventListener("click", function (e) { var b = e.target.closest("button.cell"); if (b) open(b.getAttribute("data-r"), b.getAttribute("data-cs")); });
    if (location.hash === "#detail") {
      open("photos", "over");
      det.scrollIntoView();
    } else {
      open("budget", "loophole");
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    fetch("../data/e2.json").then(function (r) { return r.json(); }).then(function (j) {
      D = j; index(); game(); tally(); explorer();
    }).catch(function () { var s = document.querySelector("[data-stage]"); if (s) s.textContent = "Could not load the data."; });
  });
})();
