/* wmx-live.js - the computed engine for learn-world-models-with-phoebe, by Phoebe Fu.
   One file for node and the browser. Python mirror: materials/wmx_reference.py (must agree).

   EVERYTHING HERE IS SYNTHETIC AND CONSTRUCTED. Gullhaven Freight Yard is a fictional container
   yard. Its autonomous yard tractors move cell by cell between container stacks. The "true" yard is
   a seeded generator; the world model is learned from the yard's movement logs.

   How the constructed yard is wired (each line is a modelling choice, declared on the widget):
   - a 10 x 6 grid. Gate S at the west end of the crosswind lane, quay crane G top right. '#' cells
     are container stacks; they line the lane above and below. Four moves: north, east, south, west.
   - the crosswind lane (rows 2 and 3, columns 1 to 8): a tractor that lands there is pushed one
     cell sideways (south) with probability pGust 0.20.
   - wet patches '~' on the south row: a tractor that starts a move on a wet cell slides one extra
     cell with probability pSlide 0.50.
   - hitting a stack or the yard edge is a collision: the tractor stops, the route counts as failed.
   - a route succeeds if the tractor reaches G within 40 moves with no collision.
   Pipeline, all computed: (1) log N moves with a logging policy; (2) learn a count-based model of
   next state given state and action; unseen pairs fall back to the nominal move (no slide, no gust);
   (3) plan in imagination by random shooting: K = 64 random action sequences of horizon H = 8, each
   scored by rolling it out 3 times in the learned model; (4) execute in the TRUE yard over seeded routes, and also in
   the learned model itself ("imagined"), so imagined and real success can be compared.
   Ladder: small random log -> bigger random log -> + replanning every move -> + ensemble of
   bootstrap models with a disagreement penalty -> scorecard.
   Anti-levers: (a) habitual logging (the old depot route, 10 percent random): coverage collapses,
   imagined success stays high, real success drops. (b) a long horizon executed without replanning.
   Break button: the crosswind flips to push north after the model was learned.
   Only uniform draws, integer counts and comparisons drive the dynamics, so the Python mirror
   agrees exactly. selfTest() runs on load; each check is proven to fail on a planted fault.
*/
(function (root) {
  "use strict";

  var FAULT = null; // set only inside selfTest to prove a check can fail

  var MAP = [
    "####.....G",
    "####.####.",
    "S.........",
    "..........",
    ".########.",
    "....~~...."
  ];
  var WORLD = {
    w: 10, h: 6, pSlide: 0.5, pGust: 0.2, gustRows: [2, 3], gustFromCol: 1, gustToCol: 8,
    maxSteps: 40, routes: 60, heldOut: 600, logEpisode: 20, habitEps: 0.1, habitEpisode: 30
  };
  var DEFAULTS = { seed: 1219, logN: 3000, logPolicy: "random", ensemble: 1, replan: true, horizon: 8, K: 64, flip: false };
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  var NAMES = ["north", "east", "south", "west"];

  var W = WORLD.w, H = WORLD.h, NS = W * H;
  var WALL = [], WET = [], GUST = [], FREE = [], START = -1, GOAL = -1;
  (function build() {
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var c = MAP[y].charAt(x), s = y * W + x;
      WALL[s] = c === "#"; WET[s] = c === "~";
      GUST[s] = WORLD.gustRows.indexOf(y) >= 0 && x >= WORLD.gustFromCol && x <= WORLD.gustToCol && c !== "#";
      if (c === "S") START = s;
      if (c === "G") GOAL = s;
      if (c !== "#") FREE.push(s);
    }
  })();

  function mulberry32(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function blocked(x, y) { return x < 0 || y < 0 || x >= W || y >= H || WALL[y * W + x]; }

  // BFS distance to the goal over free cells; avoid[] cells are treated as stacks.
  function bfs(avoid) {
    var d = [], q = [GOAL], i;
    for (i = 0; i < NS; i++) d[i] = -1;
    d[GOAL] = 0;
    for (var qi = 0; qi < q.length; qi++) {
      var s = q[qi], x = s % W, y = (s - x) / W;
      for (var a = 0; a < 4; a++) {
        var nx = x + DIRS[a][0], ny = y + DIRS[a][1];
        if (blocked(nx, ny)) continue;
        var n = ny * W + nx;
        if (avoid && avoid[n] && n !== GOAL) continue;
        if (d[n] < 0) { d[n] = d[s] + 1; q.push(n); }
      }
    }
    return d;
  }
  var DIST = bfs(null);
  var RISKY = []; (function () { for (var i = 0; i < NS; i++) RISKY[i] = GUST[i]; })();
  var DSAFE = bfs(RISKY);
  // The habitual depot route: from every cell, the first move of the shortest path that avoids
  // the crosswind lane (the route drivers learned before the yard was automated).
  var HABIT = (function () {
    var p = [];
    for (var s = 0; s < NS; s++) {
      p[s] = 0;
      if (WALL[s]) continue;
      var x = s % W, y = (s - x) / W, best = 1e9;
      for (var a = 0; a < 4; a++) {
        var nx = x + DIRS[a][0], ny = y + DIRS[a][1];
        if (blocked(nx, ny)) continue;
        var n = ny * W + nx, dv = DSAFE[n] < 0 ? 1e6 : DSAFE[n];
        if (dv < best) { best = dv; p[s] = a; }
      }
    }
    return p;
  })();

  // One move in the TRUE yard. Always consumes exactly two uniforms (u1 slide, u2 gust).
  function trueStep(s, a, u1, u2, flip) {
    var x = s % W, y = (s - x) / W, n = 1, slid = false, collide = false, gusted = false;
    if (WET[s] && u1 < WORLD.pSlide) { n = 2; slid = true; }
    if (FAULT === "slideAlways" && WET[s]) { n = 2; slid = true; }
    for (var i = 0; i < n; i++) {
      var nx = x + DIRS[a][0], ny = y + DIRS[a][1];
      if (blocked(nx, ny)) { collide = true; break; }
      x = nx; y = ny;
    }
    var gdy = flip ? -1 : 1;
    if (FAULT === "flipNoop") gdy = 1;
    if (!collide && GUST[y * W + x] && y * W + x !== GOAL && u2 < WORLD.pGust) {
      gusted = true;
      if (blocked(x, y + gdy)) collide = true; else y = y + gdy;
    }
    return { s: y * W + x, collide: collide, slid: slid, gusted: gusted };
  }
  function nominalKey(s, a) {
    var x = s % W, y = (s - x) / W, nx = x + DIRS[a][0], ny = y + DIRS[a][1];
    if (blocked(nx, ny)) return s * 2 + 1;
    return (ny * W + nx) * 2;
  }
  // An ensemble member's guess for a pair nobody logged: members disagree, as untrained networks
  // do away from their data. 0 nominal, 1 collide in place, 2 nominal then pushed south.
  function memberGuess(b, s, a) {
    var g = (b * 7 + s * 13 + a * 5 + b * s + b * a * 3) % 3;
    if (g === 0) return nominalKey(s, a);
    if (g === 1) return s * 2 + 1;
    var k = nominalKey(s, a);
    if (k & 1) return k;
    var n = k >> 1, x = n % W, y = (n - x) / W;
    if (blocked(x, y + 1)) return n * 2 + 1;
    return ((y + 1) * W + x) * 2;
  }

  // ---------- logging ----------
  function makeLog(seed, N, policy) {
    var rng = mulberry32(seed + 101), log = [], s = START, t = 0;
    var randStart = function () { return FREE[Math.floor(rng() * FREE.length)]; };
    if (policy === "random") s = randStart();
    for (var i = 0; i < N; i++) {
      var r1 = rng(), r2 = rng(), a;
      if (policy === "random") a = Math.floor(r1 * 4);
      else a = r1 < WORLD.habitEps ? Math.floor(r2 * 4) : HABIT[s];
      var u1 = rng(), u2 = rng();
      var o = trueStep(s, a, u1, u2, false);
      log.push([s, a, o.s * 2 + (o.collide ? 1 : 0)]);
      t++;
      var endLen = policy === "random" ? WORLD.logEpisode : WORLD.habitEpisode;
      if (t >= endLen || (policy !== "random" && o.s === GOAL)) {
        t = 0; s = policy === "random" ? randStart() : START;
        if (policy !== "random") rng();
      } else s = o.s;
    }
    return log;
  }

  // ---------- the learned model ----------
  // Count-based: for each (state, action), the logged next-state keys and their counts, keys sorted.
  function fit(log, idx, member) {
    var tab = {}, n = idx ? idx.length : log.length;
    for (var i = 0; i < n; i++) {
      var r = log[idx ? idx[i] : i];
      if (FAULT === "dropCounts" && i % 2 === 1) continue;
      var sa = r[0] * 4 + r[1];
      if (!tab[sa]) tab[sa] = {};
      tab[sa][r[2]] = (tab[sa][r[2]] || 0) + 1;
    }
    var m = { keys: [], cnt: [], tot: [], member: member };
    for (var j = 0; j < NS * 4; j++) {
      var e = tab[j];
      if (!e) { m.keys[j] = null; m.cnt[j] = null; m.tot[j] = 0; continue; }
      var ks = Object.keys(e).map(Number).sort(function (p, q) { return p - q; }), c = [], tt = 0;
      for (var k = 0; k < ks.length; k++) { c.push(e[ks[k]]); tt += e[ks[k]]; }
      m.keys[j] = ks; m.cnt[j] = c; m.tot[j] = tt;
    }
    return m;
  }
  function fallback(m, s, a) { return m.member < 0 ? nominalKey(s, a) : memberGuess(m.member, s, a); }
  // Sample one next-state key. Always consumes exactly one uniform.
  function sample(m, s, a, rng) {
    var u = rng(), sa = s * 4 + a, tot = m.tot[sa];
    if (!tot) return fallback(m, s, a);
    var x = u * tot, c = 0, cn = m.cnt[sa];
    for (var i = 0; i < cn.length; i++) { c += cn[i]; if (x < c) return m.keys[sa][i]; }
    return m.keys[sa][cn.length - 1];
  }
  function mode(m, s, a) {
    var sa = s * 4 + a;
    if (!m.tot[sa]) return fallback(m, s, a);
    var bi = 0, cn = m.cnt[sa];
    for (var i = 1; i < cn.length; i++) if (cn[i] > cn[bi]) bi = i;
    return m.keys[sa][bi];
  }
  function models(log, seed, B) {
    if (B <= 1) return [fit(log, null, -1)];
    var rng = mulberry32(seed + 303), out = [];
    for (var b = 0; b < B; b++) {
      var idx = [];
      for (var i = 0; i < log.length; i++) idx.push(Math.floor(rng() * log.length));
      out.push(fit(log, idx, b));
    }
    return out;
  }

  // ---------- planning in imagination: random shooting ----------
  // Score of one imagined rollout of a sequence: minus the shortest-path distance to G after every
  // imagined move (so early progress counts); +30 on reaching G; a collision at step t (0-based)
  // costs CRASH + DIST[cell the move started from] x (H - t), i.e. a flat 60 plus the distance the
  // tractor would have to cover for every remaining move, because it stays put for the rest of the
  // horizon. Each sequence is rolled out ROLL times per model member.
  // Ensemble: J = 2 x sum - n x (max - min) over all n rollouts, i.e. the mean minus half the
  // spread between rollouts and members (penalise disagreement). Single model: same formula.
  var ROLL = 3; // imagined rollouts per member per sequence
  var CRASH = 60; // crash penalty in the imagined score
  var STICK = 0.5; // proposal: each move repeats the previous one with this probability
  function judge(sum, mx, mn, B) { return 2 * sum - (FAULT === "noPenalty" ? 0 : B * (mx - mn)); }
  function plan(ms, s, Hh, K, rng) {
    var best = null, bestJ = -1e18, B = ms.length;
    for (var k = 0; k < K; k++) {
      var seq = [];
      for (var t = 0; t < Hh; t++) {
        var keep = rng(), pick = Math.floor(rng() * 4);
        seq.push(t > 0 && keep < STICK ? seq[t - 1] : pick);
      }
      var sum = 0, mx = -1e9, mn = 1e9;
      for (var b = 0; b < B * ROLL; b++) {
        var cur = s, sc = 0, mb = ms[b % B];
        for (t = 0; t < Hh; t++) {
          var key = sample(mb, cur, seq[t], rng);
          if (key & 1) { sc -= CRASH + DIST[cur] * (Hh - t); break; }
          cur = key >> 1;
          if (cur === GOAL) { sc += 30; break; }
          sc -= DIST[cur];
        }
        sum += sc; if (sc > mx) mx = sc; if (sc < mn) mn = sc;
      }
      var J = judge(sum, mx, mn, B * ROLL);
      if (J > bestJ) { bestJ = J; best = seq; }
    }
    return best;
  }

  // Run the agent for `routes` routes, in the true yard (world === null) or inside a model.
  function drive(ms, world, o, seed) {
    var envRng = mulberry32(seed + 505), planRng = mulberry32(seed + 707);
    var succ = 0, coll = 0, slides = 0, gusts = 0, steps = 0;
    for (var e = 0; e < WORLD.routes; e++) {
      var s = START, queue = [], done = false, ok = false;
      for (var t = 0; t < WORLD.maxSteps && !done; t++) {
        if (o.replan || queue.length === 0) queue = plan(ms, s, o.horizon, o.K, planRng).slice();
        var a = queue.shift(), key;
        if (world === null) {
          var r = trueStep(s, a, envRng(), envRng(), o.flip);
          if (r.slid) slides++;
          if (r.gusted) gusts++;
          key = r.s * 2 + (r.collide ? 1 : 0);
        } else key = sample(world, s, a, envRng);
        steps++;
        if (key & 1) { coll++; done = true; break; }
        s = key >> 1;
        if (s === GOAL) { ok = true; done = true; }
      }
      if (ok) succ++;
    }
    var R = WORLD.routes;
    return { success: succ / R, collisions: coll / R, slides: slides / R, gusts: gusts / R, moves: steps / R };
  }

  function heldOut(seed, m, flip) {
    var rng = mulberry32(seed + 909), ok = 0, N = WORLD.heldOut;
    var cells = FREE.filter(function (c) { return c !== GOAL; });
    for (var i = 0; i < N; i++) {
      var s = cells[Math.floor(rng() * cells.length)], a = Math.floor(rng() * 4);
      var r = trueStep(s, a, rng(), rng(), flip), truth = r.s * 2 + (r.collide ? 1 : 0);
      var pred = FAULT === "testOnTrain" ? truth : mode(m, s, a);
      if (pred === truth) ok++;
    }
    return ok / N;
  }
  // Compounding error: the patrol loop (east 9 along the lane, south 3, west 9 along the wet row,
  // north 3; 24 moves from the gate). Roll it 500 times in the TRUE yard and 500 times inside the
  // learned model; after h moves report the share of tractors with no crash yet in each. A small
  // per-move bias in the model compounds into a widening gap between the two survival curves.
  var HS = [1, 2, 4, 8, 12, 16, 24];
  var PATROL = (function () {
    var p = [], i;
    for (i = 0; i < 9; i++) p.push(1);
    for (i = 0; i < 3; i++) p.push(2);
    for (i = 0; i < 9; i++) p.push(3);
    for (i = 0; i < 3; i++) p.push(0);
    return p;
  })();
  function compound(seed, m, flip) {
    var rng = mulberry32(seed + 1111), N = 500, h, i, t, okT = [], okM = [];
    for (h = 0; h < HS.length; h++) { okT.push(0); okM.push(0); }
    for (i = 0; i < N; i++) {
      var st = START, sm = START, crT = false, crM = false, hi = 0;
      for (t = 1; t <= PATROL.length; t++) {
        var a = PATROL[t - 1], u1 = rng(), u2 = rng();
        if (!crT) { var r = trueStep(st, a, u1, u2, flip); if (r.collide) crT = true; st = r.s; }
        if (!crM) { var k = sample(m, sm, a, rng); if (k & 1) crM = true; sm = k >> 1; } else rng();
        if (t === HS[hi]) { if (!crT) okT[hi]++; if (!crM) okM[hi]++; hi++; }
      }
    }
    return HS.map(function (hh, j) { return { h: hh, real: okT[j] / N, imagined: okM[j] / N }; });
  }
  function unseenShare(m) {
    var tot = 0, un = 0;
    for (var i = 0; i < FREE.length; i++) {
      if (FREE[i] === GOAL) continue;
      for (var a = 0; a < 4; a++) { tot++; if (!m.tot[FREE[i] * 4 + a]) un++; }
    }
    return un / tot;
  }

  function extend(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b || {}) o[k] = b[k]; return o; }

  // One full run of the pipeline with the given settings.
  function run(opts) {
    var o = extend(DEFAULTS, opts);
    var logN = FAULT === "logIgnored" ? 300 : o.logN;
    var log = makeLog(o.seed, logN, o.logPolicy);
    var full = fit(log, null, -1);
    var ms = o.ensemble > 1 ? models(log, o.seed, o.ensemble) : [full];
    var real = drive(ms, null, o, o.seed);
    var imag = drive(ms, full, o, o.seed);
    return {
      opts: o, logN: logN,
      oneStep: heldOut(o.seed, full, o.flip),
      compound: compound(o.seed, full, o.flip),
      unseen: unseenShare(full),
      imagined: imag.success, real: real.success, gap: imag.success - real.success,
      collisions: real.collisions, slides: real.slides, gusts: real.gusts, moves: real.moves
    };
  }

  var RUNGS = [
    { id: "small", label: "Small random log (300 moves)", opts: { logN: 300, replan: false } },
    { id: "big", label: "Bigger random log (3,000 moves)", opts: { logN: 3000, replan: false } },
    { id: "replan", label: "+ replanning every move", opts: { logN: 3000, replan: true } },
    { id: "ensemble", label: "+ ensemble of 5, disagreement penalised", opts: { logN: 3000, replan: true, ensemble: 5 } }
  ];
  var ANTI = [
    { id: "habit", label: "Anti-lever: habitual logging (depot route)", opts: { logN: 3000, replan: true, logPolicy: "habit" } },
    { id: "long", label: "Anti-lever: horizon 24, no replanning", opts: { logN: 3000, replan: false, horizon: 24 } }
  ];
  var BREAK = { id: "flip", label: "Break: the crosswind flips north", opts: { logN: 3000, replan: true, ensemble: 5, flip: true } };

  function ladder(opts) {
    var base = extend({ seed: DEFAULTS.seed }, opts);
    function go(r) { var x = run(extend(base, r.opts)); x.id = r.id; x.label = r.label; return x; }
    return { seed: base.seed, rungs: RUNGS.map(go), anti: ANTI.map(go), brk: go(BREAK) };
  }

  // Each check is a property; selfTest(fault) re-runs them with a fault planted in the REAL code path.
  function selfTest(fault) {
    var prev = FAULT; FAULT = fault || null;
    var checks = [];
    try {
      // 1. a dry move: no slide, no gust, lands on the intended cell
      var s0 = 5 * W + 0, r0 = trueStep(s0, 1, 0.99, 0.99, false);
      checks.push({ name: "a move from a dry cell outside the crosswind lands exactly one cell on", pass: r0.s === s0 + 1 && !r0.collide && !r0.slid });
      // 2. a wet cell with u1 above pSlide does not slide; below it slides two cells
      var wet = 5 * W + 4, a1 = trueStep(wet, 3, 0.9, 0.9, false), a2 = trueStep(wet, 3, 0.1, 0.9, false);
      checks.push({ name: "a wet cell slides only when the draw falls under the slide probability", pass: !a1.slid && a1.s === 5 * W + 3 && a2.slid && a2.s === 5 * W + 2 });
      // 3. counts: a model fitted on a log holds every logged move once
      var lg = makeLog(5, 400, "random"), fm = fit(lg, null, -1), tt = 0;
      for (var i = 0; i < NS * 4; i++) tt += fm.tot[i];
      checks.push({ name: "the count model holds every logged move exactly once (400 of 400)", pass: tt === 400 });
      // 4. a bigger log covers more state-action pairs than a small one
      var small = fit(makeLog(9, 300, "random"), null, -1), big = fit(makeLog(9, FAULT === "logIgnored" ? 300 : 3000, "random"), null, -1);
      checks.push({ name: "a 3,000-move random log leaves fewer pairs unseen than a 300-move log", pass: unseenShare(big) < unseenShare(small) });
      // 5. the crosswind flip changes the true yard: a gusted move in the lane lands differently
      var lane = 2 * W + 3, f0 = trueStep(lane, 3, 0.9, 0.0, false), f1 = trueStep(lane, 3, 0.9, 0.0, true);
      checks.push({ name: "flipping the crosswind changes where a gusted move lands", pass: f0.s !== f1.s });
      // 6. held-out accuracy is scored against fresh true transitions, so a stochastic yard caps it below 1
      var acc = heldOut(11, big, false);
      checks.push({ name: "held-out one-step accuracy stays below 1 in a stochastic yard", pass: acc < 1 });
      // 7. the disagreement penalty is live: two members that split 10 and -60 score below two that agree on -25
      checks.push({ name: "the ensemble planner subtracts the members' spread", pass: judge(-50, 10, -60, 2) < judge(-50, -25, -25, 2) });
      // 8. the true yard and the dropCounts fault: sampled frequencies follow the counts
      var m2 = fit([[START, 0, 10], [START, 0, 10], [START, 0, 10], [START, 0, 12]], null, -1), rg = mulberry32(17), hit = 0;
      for (i = 0; i < 4000; i++) if (sample(m2, START, 0, rg) === 10) hit++;
      checks.push({ name: "sampling follows the logged counts (3 of 4 go to the common outcome)", pass: hit > 2800 && hit < 3200 });
    } catch (err) {
      checks.push({ name: "engine threw: " + String(err), pass: false });
    }
    FAULT = prev;
    var pass = checks.every(function (c) { return c.pass; });
    return { pass: pass, checks: checks, fault: fault || null };
  }

  var WMX = {
    WORLD: WORLD, MAP: MAP, DEFAULTS: DEFAULTS, RUNGS: RUNGS, ANTI: ANTI, BREAK: BREAK, NAMES: NAMES,
    START: START, GOAL: GOAL, DIST: DIST, HABIT: HABIT, WET: WET, GUST: GUST, WALL: WALL, FREE: FREE,
    mulberry32: mulberry32, trueStep: trueStep, makeLog: makeLog, fit: fit, sample: sample, mode: mode,
    models: models, plan: plan, drive: drive, heldOut: heldOut, unseenShare: unseenShare, compound: compound, HS: HS, PATROL: PATROL,
    run: run, ladder: ladder, selfTest: selfTest,
    FAULTS: ["slideAlways", "dropCounts", "logIgnored", "flipNoop", "testOnTrain", "noPenalty"]
  };

  if (typeof module !== "undefined" && module.exports) module.exports = WMX;
  if (root) {
    root.WMX = WMX;
    try {
      WMX.selfTestResult = selfTest();
      if (!WMX.selfTestResult.pass && root.console) root.console.error("wmx-live selfTest failed", WMX.selfTestResult);
    } catch (e) { WMX.selfTestResult = { pass: false, error: String(e) }; }
  }
})(typeof window !== "undefined" ? window : null);
