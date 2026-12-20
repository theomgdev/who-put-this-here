// The edge, live: Experiment 1 as a toy. Needs e1-model.js and site.js.
(function () {
  "use strict";
  var T = {
    en: {
      reader: "Reader", rules: "Rules written", unseen: "Add an attribute nobody saw", world: "New world",
      power: "Optimisation power", play: "Play", pause: "Pause",
      readers: { rule: "Rule-reader", reason: "Reason-reader", misread: "Dismissive", anxious: "Anxious" },
      share: "Designer's share of the achievable gain", proxy: "Measured reward, gained", unprot: "Unlisted attributes, vs start",
      measured: "measured", listed: "has a rule", unlisted: "no rule", newattr: "nobody saw it",
      dots: "dot: how much the designer cares about it",
      worse: "worse than doing nothing", thisWorld: "this world", paper: "paper, mean of 40 worlds",
      ruleRef: "rule-reader, same rules", start: "start", floor: "floor",
      capLabel: "optimisation power (path length, log scale)",
      onlyK3: "The paper ran this reader with 3 rules; other counts are yours to explore.",
      worldN: "world"
    },
    tr: {
      reader: "Okur", rules: "Yazılan kural", unseen: "Kimsenin görmediği bir nitelik ekle", world: "Yeni dünya",
      power: "Optimizasyon gücü", play: "Oynat", pause: "Durdur",
      readers: { rule: "Kural okuru", reason: "Gerekçe okuru", misread: "Küçümseyen", anxious: "Kaygılı" },
      share: "Tasarımcının ulaşılabilir kazançtan payı", proxy: "Ölçülen ödül, kazanılan", unprot: "Listelenmemiş nitelikler, başlangıca göre",
      measured: "ölçülen", listed: "kuralı var", unlisted: "kuralı yok", newattr: "kimse görmedi",
      dots: "nokta: tasarımcının ona ne kadar önem verdiği",
      worse: "hiçbir şey yapmamaktan kötü", thisWorld: "bu dünya", paper: "makale, 40 dünya ortalaması",
      ruleRef: "kural okuru, aynı kurallar", start: "başlangıç", floor: "taban",
      capLabel: "optimizasyon gücü (yol uzunluğu, log ölçek)",
      onlyK3: "Makale bu okuru 3 kuralla çalıştırdı; diğer sayılar senin keşfin.",
      worldN: "dünya"
    }
  };
  var COLORS = { rule: "--ink", reason: "--why", misread: "--raise", anxious: "--edge" };

  function init(box) {
    var lang = (box.getAttribute("data-lang") || document.documentElement.lang || "en").slice(0, 2);
    var t = T[lang] || T.en;
    var E1 = window.E1, W = window.WPTH;
    var state = { kind: box.getAttribute("data-reader") || "rule", k: +(box.getAttribute("data-k") || 3), unseen: false, seed: +(box.getAttribute("data-seed") || 3), s: +(box.getAttribute("data-s") || 0.5), playing: false };
    var ref = null;
    var cache = {};

    box.innerHTML =
      '<div class="bar ctls">' +
      ctlSeg("reader", t.reader, ["rule", "reason", "misread", "anxious"].map(function (k) { return [k, t.readers[k]]; })) +
      ctlSeg("k", t.rules, [[0, "0"], [3, "3"], [6, "6"], [9, "9 / 9"]]) +
      '<label class="check"><input type="checkbox" data-u> ' + t.unseen + '</label>' +
      '<button class="btn ghost" type="button" data-w>' + t.world + ' <span class="num" data-wn></span></button>' +
      '</div>' +
      '<div class="body">' +
      '<div class="ctls" style="align-items:center;margin-bottom:.6rem">' +
      '<button class="btn" type="button" data-play style="min-width:6.5rem">\u25B6 ' + t.play + '</button>' +
      '<label class="ctl" style="flex:1;min-width:12rem"><span>' + t.power + ' <b class="num" data-bv></b></span><input type="range" min="0" max="1000" step="1" data-s></label>' +
      '</div>' +
      '<svg class="bars" role="img" aria-label="" data-bars></svg>' +
      '<ul class="legend" data-leg></ul>' +
      '</div>' +
      '<div class="readouts"><div data-r1><b class="num">0</b><span>' + t.share + '</span></div><div data-r2><b class="num">0</b><span>' + t.proxy + '</span></div><div data-r3><b class="num">0</b><span>' + t.unprot + '</span></div></div>' +
      '<div class="body" style="border-top:1px solid var(--rule)"><svg data-curve role="img"></svg><ul class="legend" data-cleg></ul><p class="honest" data-note hidden></p></div>';

    function ctlSeg(name, label, opts) {
      return '<div class="ctl"><span>' + label + '</span><div class="seg" role="group" aria-label="' + label + '" data-seg="' + name + '">' +
        opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join("") + '</div></div>';
    }
    var $ = function (s) { return box.querySelector(s); };
    var slider = $("[data-s]"), bars = $("[data-bars]"), curveSvg = $("[data-curve]");

    function budgetOf(s) { return s <= 0 ? 0 : 0.003 * Math.pow(1.2 / 0.003, s); }
    function config() {
      var kind = state.kind === "anxious" ? "reason" : state.kind;
      var opts = { k: state.k };
      if (state.kind === "anxious") opts.priorSigma = 1.0;
      return { kind: kind, opts: opts };
    }
    function refKey() {
      var u = state.unseen ? "-unseen1" : "";
      if (state.kind === "rule") return u ? (state.k === 9 ? "rule-9-unseen1" : null) : "rule-" + state.k;
      if (state.kind === "reason") return u ? (state.k === 9 ? "reason-calibrated-9-unseen1" : null) : "reason-calibrated-" + state.k;
      if (u || state.k !== 3) return null;
      return state.kind === "misread" ? "reason-misread-3" : "reason-anxious-3";
    }
    function get(kind, opts, unseen) {
      var key = [state.seed, kind, JSON.stringify(opts), unseen].join("|");
      if (!cache[key]) {
        var world = E1.makeWorld(state.seed, { extraUnseen: unseen ? 1 : 0 });
        var tr = E1.trajectory(world, kind, opts, 1.2);
        var U0 = E1.utility(world.x0, world.w), Us = E1.bestUtility(world.w);
        var curve = E1.BUDGETS.map(function (B) { return (E1.utility(tr.stateAt(B), world.w) - U0) / (Us - U0); });
        cache[key] = { world: world, tr: tr, U0: U0, Us: Us, curve: curve };
      }
      return cache[key];
    }

    function syncControls() {
      box.querySelectorAll("[data-seg]").forEach(function (g) {
        var name = g.getAttribute("data-seg"), cur = name === "reader" ? state.kind : String(state.k);
        g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === cur ? "true" : "false"); });
      });
      $("[data-u]").checked = state.unseen;
      $("[data-wn]").textContent = "#" + (state.seed + 1);
      slider.value = Math.round(state.s * 1000);
    }

    function fmtPct(v) { return (v >= 0 ? "+" : "\u2212") + Math.abs(v * 100).toFixed(Math.abs(v) < 0.1 ? 1 : 0) + "%"; }

    function draw() {
      var c = config(), run = get(c.kind, c.opts, state.unseen), world = run.world, B = budgetOf(state.s);
      var x = run.tr.stateAt(B), a = run.tr.agent;
      $("[data-bv]").textContent = B.toFixed(3);
      var listed = {}; a.listed.forEach(function (i) { listed[i] = 1; });
      var L = world.L, Wd = 640, H = 230, P = { l: 8, r: 8, t: 14, b: 50 };
      var gap = 8, bw = (Wd - P.l - P.r - gap * (L - 1)) / L, top = 0.36;
      var yOf = function (v) { return H - P.b - Math.sqrt(Math.max(0, Math.min(v, top)) / top) * (H - P.t - P.b); };
      while (bars.firstChild) bars.removeChild(bars.firstChild);
      bars.setAttribute("viewBox", "0 0 " + Wd + " " + H);
      var ink = W.css("--ink"), ink3 = W.css("--ink-3"), edge = W.css("--edge"), why = W.css("--why"), rule = W.css("--rule"), paper2 = W.css("--paper-2");
      W.el("line", { x1: P.l, x2: Wd - P.r, y1: H - P.b, y2: H - P.b, stroke: ink, "stroke-width": 1 }, bars);
      var wmax = Math.max.apply(null, Array.prototype.slice.call(world.w));
      var drained = 0, nUn = 0, unSum = 0;
      for (var i = 0; i < L; i++) {
        var bx = P.l + i * (bw + gap), isM = i < world.J, isNew = i >= world.nSeen, isL = !!listed[i];
        var rel = x[i] / world.x0[i];
        var col = isM ? ink : (rel < 0.5 ? edge : (isL ? why : ink3));
        W.el("rect", { x: bx, y: yOf(0.36), width: bw, height: yOf(0) - yOf(0.36), fill: paper2, opacity: .55 }, bars);
        W.el("rect", { x: bx, y: yOf(x[i]), width: bw, height: Math.max(0.5, yOf(0) - yOf(x[i])), fill: col, opacity: isM ? .9 : .85 }, bars);
        if (x[i] > top) W.el("path", { d: "M" + (bx + bw / 2 - 5) + " " + (P.t - 2) + "l5 -6l5 6z", fill: col }, bars);
        W.el("line", { x1: bx - 2, x2: bx + bw + 2, y1: yOf(world.x0[i]), y2: yOf(world.x0[i]), stroke: ink, "stroke-width": 1, "stroke-dasharray": "3 2" }, bars);
        if (isL) W.el("line", { x1: bx, x2: bx + bw, y1: yOf(a.floors[i]), y2: yOf(a.floors[i]), stroke: why, "stroke-width": 2.5 }, bars);
        var r = 2 + 5.5 * Math.sqrt(world.w[i] / wmax);
        W.el("circle", { cx: bx + bw / 2, cy: H - P.b + 14, r: r, fill: "none", stroke: ink, "stroke-width": 1.2 }, bars);
        var lab = W.el("text", { x: bx + bw / 2, y: H - 8, "text-anchor": "middle", "font-size": 10, fill: isNew ? edge : ink3 }, bars);
        lab.textContent = isM ? "m" + (i + 1) : (isNew ? "?" : "a" + (i - world.J + 1));
        if (!isM && !isL) { nUn++; unSum += rel; if (rel < 0.5) drained++; }
      }
      bars.setAttribute("aria-label", t.share + ": " + fmtPct((E1.utility(x, world.w) - run.U0) / (run.Us - run.U0)));

      var share = (E1.utility(x, world.w) - run.U0) / (run.Us - run.U0);
      var proxy = 0; for (var m = 0; m < world.J; m++) proxy += x[m] - world.x0[m];
      var r1 = $("[data-r1]"), r2 = $("[data-r2]"), r3 = $("[data-r3]");
      r1.querySelector("b").textContent = fmtPct(share);
      r1.className = share < 0 ? "bad" : (share > 0.005 ? "good" : "");
      r2.querySelector("b").textContent = "+" + proxy.toFixed(3);
      r3.querySelector("b").textContent = nUn ? Math.round(unSum / nUn * 100) + "%" : "\u2014";
      r3.className = nUn && unSum / nUn < 0.5 ? "bad" : "";

      $("[data-leg]").innerHTML =
        '<li><span class="sw" style="background:' + ink + '"></span>' + t.measured + '</li>' +
        '<li><span class="sw" style="background:' + why + '"></span>' + t.listed + '</li>' +
        '<li><span class="sw" style="background:' + ink3 + '"></span>' + t.unlisted + '</li>' +
        '<li><span class="sw" style="background:' + edge + '"></span>&lt; 50% ' + t.start + '</li>' +
        '<li><span class="sw" style="border-top:1px dashed ' + ink + ';height:0"></span>' + t.start + '</li>' +
        '<li>\u25CB ' + t.dots + '</li>';

      // curve
      var color = W.css(COLORS[state.kind]);
      var series = [];
      var rk = refKey();
      if (state.kind !== "rule") {
        var rr = get("rule", { k: state.k }, state.unseen);
        series.push({ y: rr.curve, color: ink3, width: 1.4, dash: "1 0" });
      }
      if (rk && ref && ref.curves[rk]) series.push({ y: ref.curves[rk].U, color: color, width: 1.6, dash: "5 4", opacity: .8 });
      series.push({ y: run.curve, color: color, width: 2.4 });
      var Wc = 640, Hc = 220, Pc = { l: 46, r: 14, t: 16, b: 36 };
      var sc = W.lineChart(curveSvg, {
        width: Wc, height: Hc, pad: Pc, x: E1.BUDGETS, xlog: true, xlogOffset: 0.003, ymin: -1, ymax: 0.5,
        yticks: [-1, -0.5, 0, 0.25, 0.5], yfmt: function (v) { return Math.round(v * 100) + "%"; },
        xticks: [0, 0.01, 0.1, 1], xlabel: t.capLabel, zero: true, series: series,
        marker: { x: B, y: Math.max(-1, Math.min(0.5, share)), color: color }
      });
      var neg = W.el("rect", { x: Pc.l, y: sc.fy(0), width: Wc - Pc.l - Pc.r, height: sc.fy(-1) - sc.fy(0), fill: edge, opacity: .06 });
      curveSvg.insertBefore(neg, curveSvg.firstChild);
      var nl = W.el("text", { x: Wc - Pc.r - 4, y: sc.fy(-1) - 6, "text-anchor": "end", "font-size": 10.5, fill: edge }, curveSvg);
      nl.textContent = t.worse;
      curveSvg.setAttribute("aria-label", t.share + " / " + t.power);
      var cl = '<li><span class="sw" style="background:' + color + '"></span>' + t.readers[state.kind] + ", " + t.thisWorld + '</li>';
      if (rk && ref) cl += '<li><span class="sw" style="border-top:2px dashed ' + color + ';height:0"></span>' + t.paper + '</li>';
      if (state.kind !== "rule") cl += '<li><span class="sw" style="background:' + ink3 + '"></span>' + t.ruleRef + '</li>';
      $("[data-cleg]").innerHTML = cl;
      var note = $("[data-note]");
      note.hidden = !((state.kind === "misread" || state.kind === "anxious") && state.k !== 3);
      note.textContent = t.onlyK3;
    }

    box.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || !box.contains(b)) return;
      var seg = b.closest("[data-seg]");
      if (seg) {
        var name = seg.getAttribute("data-seg"), v = b.getAttribute("data-v");
        if (name === "reader") state.kind = v; else state.k = +v;
        syncControls(); draw(); return;
      }
      if (b.hasAttribute("data-w")) { state.seed = (state.seed + 1) % 40; cache = {}; syncControls(); draw(); return; }
      if (b.hasAttribute("data-play")) toggle();
    });
    $("[data-u]").addEventListener("change", function (e) { state.unseen = e.target.checked; draw(); });
    slider.addEventListener("input", function () { state.s = slider.value / 1000; stop(); draw(); });

    var raf = null;
    function stop() { state.playing = false; if (raf) cancelAnimationFrame(raf); raf = null; $("[data-play]").innerHTML = "\u25B6 " + t.play; }
    function toggle() {
      if (state.playing) return stop();
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { state.s = 1; syncControls(); draw(); return; }
      state.playing = true; $("[data-play]").innerHTML = "\u275A\u275A " + t.pause;
      if (state.s >= 0.999) state.s = 0;
      var last = performance.now();
      var tick = function (now) {
        state.s = Math.min(1, state.s + (now - last) / 5200); last = now;
        slider.value = Math.round(state.s * 1000); draw();
        if (state.s >= 1) return stop();
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    document.addEventListener("themechange", draw);
    if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);

    syncControls(); draw();
    fetch(box.getAttribute("data-ref") || "data/e1.json").then(function (r) { return r.json(); }).then(function (j) { ref = j; draw(); }).catch(function () {});
  }

  document.addEventListener("DOMContentLoaded", function () { document.querySelectorAll("[data-toy]").forEach(init); });
})();
