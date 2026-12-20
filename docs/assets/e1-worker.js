// Runs Experiment 1 over many worlds off the main thread.
/* global importScripts, E1 */
importScripts("e1-model.js");
self.onmessage = function (ev) {
  var keys = ev.data.keys, n = ev.data.n, total = keys.length * n, done = 0, out = {};
  keys.forEach(function (key) {
    var B = E1.BUDGETS.length, all = [];
    for (var s = 0; s < n; s++) {
      all.push(E1.curve(s, key));
      done++;
      if (done % 2 === 0 || done === total) self.postMessage({ type: "progress", done: done, total: total });
    }
    var mean = [], se = [];
    for (var b = 0; b < B; b++) {
      var m = 0, v = 0;
      for (var i = 0; i < n; i++) m += all[i][b];
      m /= n;
      for (i = 0; i < n; i++) v += (all[i][b] - m) * (all[i][b] - m);
      mean.push(m); se.push(n > 1 ? Math.sqrt(v / n) / Math.sqrt(n) : 0);
    }
    var neg = all.filter(function (c) { return c[B - 1] < 0; }).length / n;
    out[key] = { U: mean, se: se, neg: neg };
    self.postMessage({ type: "curve", key: key, curve: out[key] });
  });
  self.postMessage({ type: "done", results: out });
};
