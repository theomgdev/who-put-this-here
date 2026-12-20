// Shared behaviour: theme, copy buttons, table of contents, and a small SVG chart helper.
(function () {
  "use strict";
  var root = document.documentElement;

  // theme: follows the system until the reader picks one
  var saved = null;
  try { saved = localStorage.getItem("wpth-theme"); } catch (e) {}
  if (saved) root.setAttribute("data-theme", saved);
  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  }
  document.addEventListener("DOMContentLoaded", function () {
    const menu = document.querySelector(".experiments");
    if (menu) {
      const close = event => { if (!menu.contains(event.target)) menu.open = false; };
      document.addEventListener("click", close);
      document.addEventListener("focusin", close);
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && menu.open) {
          menu.open = false;
          menu.querySelector("summary").focus();
        }
      });
    }
    var b = document.getElementById("theme");
    if (b) {
      var label = function () { b.setAttribute("aria-label", isDark() ? (b.dataset.light || "Light theme") : (b.dataset.dark || "Dark theme")); b.textContent = isDark() ? (b.dataset.lightShort || "light") : (b.dataset.darkShort || "dark"); };
      label();
      b.addEventListener("click", function () {
        var next = isDark() ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("wpth-theme", next); } catch (e) {}
        label();
        document.dispatchEvent(new CustomEvent("themechange"));
      });
    }
    document.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var el = document.getElementById(btn.dataset.copy);
        var txt = el ? el.textContent : "";
        var done = function () { var o = btn.textContent; btn.textContent = btn.dataset.done || "copied"; setTimeout(function () { btn.textContent = o; }, 1400); };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () {});
      });
    });
    var toc = document.querySelector(".toc");
    if (toc && matchMedia("(max-width: 63.99rem)").matches) toc.querySelector("details").open = false;
    if (toc && "IntersectionObserver" in window) {
      var links = {};
      toc.querySelectorAll("a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting && links[e.target.id]) {
            Object.keys(links).forEach(function (k) { links[k].classList.remove("on"); });
            links[e.target.id].classList.add("on");
          }
        });
      }, { rootMargin: "-20% 0px -70% 0px" });
      Object.keys(links).forEach(function (id) { var h = document.getElementById(id); if (h) io.observe(h); });
    }
  });

  // ---- tiny SVG line chart ------------------------------------------------
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function css(v) { return getComputedStyle(root).getPropertyValue(v).trim(); }

  // opts: {width, height, x:[...], series:[{y:[], color, dash, width, label}], xlog, ymin, ymax,
  //        xlabel, ylabel, zero:true, yfmt, xticks:[...], yticks:[...], marker:{x}, pad}
  function lineChart(svg, opts) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = opts.width || 640, H = opts.height || 300;
    var P = opts.pad || { l: 46, r: 14, t: 12, b: 36 };
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", opts.aspect || "xMidYMid meet");
    var xs = opts.x, xmin = opts.xmin != null ? opts.xmin : xs[0], xmax = opts.xmax != null ? opts.xmax : xs[xs.length - 1];
    var ymin = opts.ymin, ymax = opts.ymax;
    if (ymin == null || ymax == null) {
      var all = [];
      opts.series.forEach(function (s) { s.y.forEach(function (v) { if (v != null && isFinite(v)) all.push(v); }); });
      if (ymin == null) ymin = Math.min.apply(null, all);
      if (ymax == null) ymax = Math.max.apply(null, all);
    }
    var fx = opts.xlog ? function (v) { var a = Math.log(opts.xlogOffset + xmin), b = Math.log(opts.xlogOffset + xmax); return P.l + (Math.log(opts.xlogOffset + v) - a) / (b - a) * (W - P.l - P.r); }
      : function (v) { return P.l + (v - xmin) / (xmax - xmin || 1) * (W - P.l - P.r); };
    var fy = function (v) { return H - P.b - (Math.max(ymin, Math.min(ymax, v)) - ymin) / (ymax - ymin || 1) * (H - P.t - P.b); };
    var ink3 = css("--ink-3"), rule = css("--rule"), ink = css("--ink");
    var g = el("g", {}, svg);
    (opts.yticks || []).forEach(function (t) {
      el("line", { x1: P.l, x2: W - P.r, y1: fy(t), y2: fy(t), stroke: rule, "stroke-width": 1 }, g);
      var tx = el("text", { x: P.l - 6, y: fy(t) + 3.5, "text-anchor": "end", "font-size": 10.5, fill: ink3 }, g);
      tx.textContent = opts.yfmt ? opts.yfmt(t) : t;
    });
    (opts.xticks || []).forEach(function (t) {
      var tx = el("text", { x: fx(t), y: H - P.b + 15, "text-anchor": "middle", "font-size": 10.5, fill: ink3 }, g);
      tx.textContent = opts.xfmt ? opts.xfmt(t) : t;
    });
    if (opts.zero && ymin < 0 && ymax > 0) el("line", { x1: P.l, x2: W - P.r, y1: fy(0), y2: fy(0), stroke: ink, "stroke-width": 1 }, g);
    if (opts.xlabel) { var xl = el("text", { x: W - P.r, y: H - 4, "text-anchor": "end", "font-size": 10.5, fill: ink3 }, g); xl.textContent = opts.xlabel; }
    if (opts.ylabel) { var yl = el("text", { x: P.l, y: P.t - 2 + 8, "font-size": 10.5, fill: ink3, "text-anchor": "start", dx: 4 }, g); yl.textContent = opts.ylabel; }
    opts.series.forEach(function (s) {
      var d = "", started = false;
      s.y.forEach(function (v, i) {
        if (v == null || !isFinite(v)) { started = false; return; }
        d += (started ? "L" : "M") + fx(xs[i]).toFixed(1) + " " + fy(v).toFixed(1) + " ";
        started = true;
      });
      if (s.band) {
        var up = "", dn = "";
        s.y.forEach(function (v, i) { up += (i ? "L" : "M") + fx(xs[i]).toFixed(1) + " " + fy(v + s.band[i]).toFixed(1) + " "; });
        for (var i = s.y.length - 1; i >= 0; i--) dn += "L" + fx(xs[i]).toFixed(1) + " " + fy(s.y[i] - s.band[i]).toFixed(1) + " ";
        el("path", { d: up + dn + "Z", fill: s.color, opacity: .12 }, g);
      }
      el("path", { d: d, fill: "none", stroke: s.color, "stroke-width": s.width || 2, "stroke-dasharray": s.dash || "", "stroke-linejoin": "round", "stroke-linecap": "round", opacity: s.opacity || 1 }, g);
      if (s.dots) s.y.forEach(function (v, i) { if (v != null) el("circle", { cx: fx(xs[i]), cy: fy(v), r: 2.6, fill: s.color }, g); });
      if (s.label) {
        var li = s.labelAt != null ? s.labelAt : s.y.length - 1;
        var lt = el("text", { x: fx(xs[li]) + (s.labelDx || -4), y: fy(s.y[li]) + (s.labelDy || -6), "text-anchor": s.labelAnchor || "end", "font-size": 11, fill: s.color, "font-weight": 600 }, g);
        lt.textContent = s.label;
      }
    });
    if (opts.marker) {
      var mx = fx(opts.marker.x);
      el("line", { x1: mx, x2: mx, y1: P.t, y2: H - P.b, stroke: ink, "stroke-width": 1, "stroke-dasharray": "2 3" }, g);
      if (opts.marker.y != null) el("circle", { cx: mx, cy: fy(opts.marker.y), r: 4.5, fill: opts.marker.color || ink, stroke: css("--paper"), "stroke-width": 2 }, g);
    }
    return { fx: fx, fy: fy };
  }

  window.WPTH = { el: el, css: css, lineChart: lineChart, isDark: isDark };
})();
