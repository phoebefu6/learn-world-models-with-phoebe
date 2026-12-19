/* Writes the bench ladder for every seed the widget offers, computed by assets/wmx-live.js, as JSON.
   Usage: node materials/wmx_canon.js <repo> <out.json>   (by Phoebe Fu) */
var path = require("path"), fs = require("fs");
var repo = process.argv[2] || ".", out = process.argv[3];
var M = require(path.resolve(repo, "assets/wmx-live.js"));
var res = { generated: "2026-12-19", defaults: M.DEFAULTS, world: M.WORLD, map: M.MAP, selfTest: M.selfTest(), faults: {}, settings: {} };
M.FAULTS.forEach(function (f) { res.faults[f] = M.selfTest(f).pass; });
[1219, 7, 42, 2026].forEach(function (seed) {
  var L = M.ladder({ seed: seed });
  function slim(r) { var o = {}; ["id", "oneStep", "unseen", "imagined", "real", "gap", "collisions", "slides", "gusts", "moves", "compound"].forEach(function (k) { o[k] = r[k]; }); return o; }
  res.settings[String(seed)] = { rungs: L.rungs.map(slim), anti: L.anti.map(slim), brk: slim(L.brk) };
});
var st = JSON.stringify(res, null, 1);
if (out) fs.writeFileSync(out, st); else console.log(st);
