"""Python reference for assets/wmx-live.js: same yard, same seeded draws, same arithmetic order.

Usage:
  python3 -I wmx_reference.py                          # print the canon ladder (seed 1219)
  python3 -I wmx_reference.py --compare FILE           # compare by VALUE with node's canon JSON
                                                       # (node materials/wmx_canon.js <repo> FILE)
  python3 -I wmx_reference.py --compare FILE --plant 0.001
                                                       # proves the comparator fails a 0.1% fault
Agreement rule: every number identical to 1e-12 (the dynamics use only uniform draws, integer
counts and comparisons, so the two engines should agree exactly). Exit 1 on any disagreement.

Everything is synthetic: Gullhaven Freight Yard, its tractors, wet patches and crosswind are
constructed. By Phoebe Fu.
"""
import json, sys

M32 = 0xFFFFFFFF
MAP = [
    "####.....G",
    "####.####.",
    "S.........",
    "..........",
    ".########.",
    "....~~....",
]
WORLD = dict(w=10, h=6, pSlide=0.5, pGust=0.2, gustRows=[2, 3], gustFromCol=1, gustToCol=8,
             maxSteps=40, routes=60, heldOut=600, logEpisode=20, habitEps=0.1, habitEpisode=30)
DEFAULTS = dict(seed=1219, logN=3000, logPolicy="random", ensemble=1, replan=True, horizon=8, K=64, flip=False)
DIRS = [(0, -1), (1, 0), (0, 1), (-1, 0)]
ROLL, CRASH, STICK = 3, 60, 0.5
W, H = WORLD["w"], WORLD["h"]
NS = W * H

WALL, WET, GUST, FREE = [False] * NS, [False] * NS, [False] * NS, []
START = GOAL = -1
for y in range(H):
    for x in range(W):
        c, s = MAP[y][x], y * W + x
        WALL[s] = c == "#"
        WET[s] = c == "~"
        GUST[s] = (y in WORLD["gustRows"]) and WORLD["gustFromCol"] <= x <= WORLD["gustToCol"] and c != "#"
        if c == "S":
            START = s
        if c == "G":
            GOAL = s
        if c != "#":
            FREE.append(s)


def to_i32(x):
    x &= M32
    return x - (1 << 32) if x & 0x80000000 else x


def imul(a, b):
    return to_i32(a * b)


def mulberry32(seed):
    st = [to_i32(seed)]

    def rnd():
        a = to_i32(st[0] + 0x6D2B79F5)
        st[0] = a
        t = imul(a ^ ((a & M32) >> 15), 1 | a)
        t = to_i32(to_i32(t + imul(t ^ ((t & M32) >> 7), 61 | t)) ^ t)
        return ((t ^ ((t & M32) >> 14)) & M32) / 4294967296.0
    return rnd


def blocked(x, y):
    return x < 0 or y < 0 or x >= W or y >= H or WALL[y * W + x]


def bfs(avoid):
    d = [-1] * NS
    d[GOAL] = 0
    q = [GOAL]
    qi = 0
    while qi < len(q):
        s = q[qi]; qi += 1
        x, y = s % W, s // W
        for a in range(4):
            nx, ny = x + DIRS[a][0], y + DIRS[a][1]
            if blocked(nx, ny):
                continue
            n = ny * W + nx
            if avoid and avoid[n] and n != GOAL:
                continue
            if d[n] < 0:
                d[n] = d[s] + 1
                q.append(n)
    return d


DIST = bfs(None)
DSAFE = bfs([GUST[i] for i in range(NS)])
HABIT = [0] * NS
for s in range(NS):
    if WALL[s]:
        continue
    x, y, best = s % W, s // W, 1e9
    for a in range(4):
        nx, ny = x + DIRS[a][0], y + DIRS[a][1]
        if blocked(nx, ny):
            continue
        n = ny * W + nx
        dv = 1e6 if DSAFE[n] < 0 else DSAFE[n]
        if dv < best:
            best, HABIT[s] = dv, a

FAULT = None


def true_step(s, a, u1, u2, flip):
    x, y = s % W, s // W
    n, slid, collide, gusted = 1, False, False, False
    if WET[s] and u1 < WORLD["pSlide"]:
        n, slid = 2, True
    for _ in range(n):
        nx, ny = x + DIRS[a][0], y + DIRS[a][1]
        if blocked(nx, ny):
            collide = True
            break
        x, y = nx, ny
    gdy = -1 if flip else 1
    if (not collide) and GUST[y * W + x] and y * W + x != GOAL and u2 < WORLD["pGust"]:
        gusted = True
        if blocked(x, y + gdy):
            collide = True
        else:
            y = y + gdy
    return y * W + x, collide, slid, gusted


def nominal_key(s, a):
    x, y = s % W, s // W
    nx, ny = x + DIRS[a][0], y + DIRS[a][1]
    if blocked(nx, ny):
        return s * 2 + 1
    return (ny * W + nx) * 2


def member_guess(b, s, a):
    g = (b * 7 + s * 13 + a * 5 + b * s + b * a * 3) % 3
    if g == 0:
        return nominal_key(s, a)
    if g == 1:
        return s * 2 + 1
    k = nominal_key(s, a)
    if k & 1:
        return k
    n = k >> 1
    x, y = n % W, n // W
    if blocked(x, y + 1):
        return n * 2 + 1
    return ((y + 1) * W + x) * 2


def make_log(seed, N, policy):
    rng = mulberry32(seed + 101)
    log = []
    s, t = START, 0
    if policy == "random":
        s = FREE[int(rng() * len(FREE))]
    for _ in range(N):
        r1, r2 = rng(), rng()
        if policy == "random":
            a = int(r1 * 4)
        else:
            a = int(r2 * 4) if r1 < WORLD["habitEps"] else HABIT[s]
        u1, u2 = rng(), rng()
        ns, col, _, _ = true_step(s, a, u1, u2, False)
        log.append((s, a, ns * 2 + (1 if col else 0)))
        t += 1
        end_len = WORLD["logEpisode"] if policy == "random" else WORLD["habitEpisode"]
        if t >= end_len or (policy != "random" and ns == GOAL):
            t = 0
            if policy == "random":
                s = FREE[int(rng() * len(FREE))]
            else:
                s = START
                rng()
        else:
            s = ns
    return log


class Model:
    def __init__(self, log, idx, member):
        tab = {}
        rows = [log[i] for i in idx] if idx is not None else log
        for r in rows:
            sa = r[0] * 4 + r[1]
            e = tab.setdefault(sa, {})
            e[r[2]] = e.get(r[2], 0) + 1
        self.member = member
        self.keys, self.cnt, self.tot = [None] * (NS * 4), [None] * (NS * 4), [0] * (NS * 4)
        for sa, e in tab.items():
            ks = sorted(e)
            self.keys[sa] = ks
            self.cnt[sa] = [e[k] for k in ks]
            self.tot[sa] = sum(self.cnt[sa])

    def fallback(self, s, a):
        return nominal_key(s, a) if self.member < 0 else member_guess(self.member, s, a)

    def sample(self, s, a, rng):
        u = rng()
        sa = s * 4 + a
        tot = self.tot[sa]
        if not tot:
            return self.fallback(s, a)
        x, c, cn = u * tot, 0, self.cnt[sa]
        for i in range(len(cn)):
            c += cn[i]
            if x < c:
                return self.keys[sa][i]
        return self.keys[sa][-1]

    def mode(self, s, a):
        sa = s * 4 + a
        if not self.tot[sa]:
            return self.fallback(s, a)
        cn, bi = self.cnt[sa], 0
        for i in range(1, len(cn)):
            if cn[i] > cn[bi]:
                bi = i
        return self.keys[sa][bi]


def models(log, seed, B):
    if B <= 1:
        return [Model(log, None, -1)]
    rng = mulberry32(seed + 303)
    out = []
    for b in range(B):
        idx = [int(rng() * len(log)) for _ in range(len(log))]
        out.append(Model(log, idx, b))
    return out


def judge(sm, mx, mn, B):
    return 2 * sm - B * (mx - mn)


def plan(ms, s, Hh, K, rng):
    best, bestJ, B = None, -1e18, len(ms)
    for _ in range(K):
        seq = []
        for t in range(Hh):
            keep, pick = rng(), int(rng() * 4)
            seq.append(seq[t - 1] if (t > 0 and keep < STICK) else pick)
        sm, mx, mn = 0, -1e9, 1e9
        for b in range(B * ROLL):
            cur, sc, mb = s, 0, ms[b % B]
            for t in range(Hh):
                key = mb.sample(cur, seq[t], rng)
                if key & 1:
                    sc -= CRASH + DIST[cur] * (Hh - t)
                    break
                cur = key >> 1
                if cur == GOAL:
                    sc += 30
                    break
                sc -= DIST[cur]
            sm += sc
            if sc > mx:
                mx = sc
            if sc < mn:
                mn = sc
        J = judge(sm, mx, mn, B * ROLL)
        if J > bestJ:
            bestJ, best = J, seq
    return best


def drive(ms, world, o, seed):
    env, pr = mulberry32(seed + 505), mulberry32(seed + 707)
    succ = coll = slides = gusts = steps = 0
    for _ in range(WORLD["routes"]):
        s, queue, done, ok = START, [], False, False
        t = 0
        while t < WORLD["maxSteps"] and not done:
            if o["replan"] or not queue:
                queue = list(plan(ms, s, o["horizon"], o["K"], pr))
            a = queue.pop(0)
            if world is None:
                u1 = env(); u2 = env()
                ns, col, sl, gu = true_step(s, a, u1, u2, o["flip"])
                slides += sl
                gusts += gu
                key = ns * 2 + (1 if col else 0)
            else:
                key = world.sample(s, a, env)
            steps += 1
            if key & 1:
                coll += 1
                done = True
                break
            s = key >> 1
            if s == GOAL:
                ok, done = True, True
            t += 1
        if ok:
            succ += 1
    R = WORLD["routes"]
    return dict(success=succ / R, collisions=coll / R, slides=slides / R, gusts=gusts / R, moves=steps / R)


def held_out(seed, m, flip):
    rng = mulberry32(seed + 909)
    cells = [c for c in FREE if c != GOAL]
    ok, N = 0, WORLD["heldOut"]
    for _ in range(N):
        s = cells[int(rng() * len(cells))]
        a = int(rng() * 4)
        u1 = rng(); u2 = rng()
        ns, col, _, _ = true_step(s, a, u1, u2, flip)
        if m.mode(s, a) == ns * 2 + (1 if col else 0):
            ok += 1
    return ok / N


HS = [1, 2, 4, 8, 12, 16, 24]
PATROL = [1] * 9 + [2] * 3 + [3] * 9 + [0] * 3


def compound(seed, m, flip):
    rng = mulberry32(seed + 1111)
    N = 500
    okT, okM = [0] * len(HS), [0] * len(HS)
    for _ in range(N):
        st = sm = START
        crT = crM = False
        hi = 0
        for t in range(1, len(PATROL) + 1):
            a = PATROL[t - 1]
            u1 = rng(); u2 = rng()
            if not crT:
                st, c, _, _ = true_step(st, a, u1, u2, flip)
                if c:
                    crT = True
            if not crM:
                k = m.sample(sm, a, rng)
                if k & 1:
                    crM = True
                sm = k >> 1
            else:
                rng()
            if hi < len(HS) and t == HS[hi]:
                if not crT:
                    okT[hi] += 1
                if not crM:
                    okM[hi] += 1
                hi += 1
    return [dict(h=h, real=okT[j] / N, imagined=okM[j] / N) for j, h in enumerate(HS)]


def unseen_share(m):
    tot = un = 0
    for c in FREE:
        if c == GOAL:
            continue
        for a in range(4):
            tot += 1
            if not m.tot[c * 4 + a]:
                un += 1
    return un / tot


def run(opts):
    o = dict(DEFAULTS)
    o.update(opts)
    log = make_log(o["seed"], o["logN"], o["logPolicy"])
    full = Model(log, None, -1)
    ms = models(log, o["seed"], o["ensemble"]) if o["ensemble"] > 1 else [full]
    real = drive(ms, None, o, o["seed"])
    imag = drive(ms, full, o, o["seed"])
    return dict(oneStep=held_out(o["seed"], full, o["flip"]), compound=compound(o["seed"], full, o["flip"]),
                unseen=unseen_share(full), imagined=imag["success"], real=real["success"],
                gap=imag["success"] - real["success"], collisions=real["collisions"], slides=real["slides"],
                gusts=real["gusts"], moves=real["moves"])


RUNGS = [("small", dict(logN=300, replan=False)), ("big", dict(logN=3000, replan=False)),
         ("replan", dict(logN=3000, replan=True)), ("ensemble", dict(logN=3000, replan=True, ensemble=5))]
ANTI = [("habit", dict(logN=3000, replan=True, logPolicy="habit")),
        ("long", dict(logN=3000, replan=False, horizon=24))]
BREAK = ("flip", dict(logN=3000, replan=True, ensemble=5, flip=True))


def ladder(seed):
    def go(r):
        d = dict(r[1]); d["seed"] = seed
        x = run(d); x["id"] = r[0]
        return x
    return dict(seed=seed, rungs=[go(r) for r in RUNGS], anti=[go(r) for r in ANTI], brk=go(BREAK))


FIELDS = ["oneStep", "unseen", "imagined", "real", "gap", "collisions", "slides", "gusts", "moves"]


def flatten(L):
    out = {}
    for grp in ("rungs", "anti"):
        for r in L[grp]:
            for f in FIELDS:
                out[r["id"] + "." + f] = r[f]
            for c in r["compound"]:
                out["%s.compound.%d.real" % (r["id"], c["h"])] = c["real"]
                out["%s.compound.%d.imagined" % (r["id"], c["h"])] = c["imagined"]
    r = L["brk"]
    for f in FIELDS:
        out["flip." + f] = r[f]
    for c in r["compound"]:
        out["flip.compound.%d.real" % c["h"]] = c["real"]
        out["flip.compound.%d.imagined" % c["h"]] = c["imagined"]
    return out


def main():
    args = sys.argv[1:]
    if "--compare" in args:
        node = json.load(open(args[args.index("--compare") + 1]))
        plant = float(args[args.index("--plant") + 1]) if "--plant" in args else 0.0
        bad, n = 0, 0
        for seed_s, nl in node["settings"].items():
            py = flatten(ladder(int(seed_s)))
            nf = flatten(nl)
            if plant:
                k0 = sorted(py)[0]
                py[k0] = py[k0] * (1 + plant) + plant
            for k in sorted(set(py) | set(nf)):
                n += 1
                a, b = py.get(k), nf.get(k)
                if a is None or b is None or abs(a - b) > 1e-12:
                    bad += 1
                    if bad <= 10:
                        print("DISAGREE seed %s %s python=%r node=%r" % (seed_s, k, a, b))
        print("compared %d values over %d seeds: %d disagreements" % (n, len(node["settings"]), bad))
        sys.exit(1 if bad else 0)
    L = ladder(DEFAULTS["seed"])
    for r in L["rungs"] + L["anti"] + [L["brk"]]:
        print("%-9s one-step %.3f unseen %.3f imagined %.3f real %.3f gap %+.3f collisions %.3f slides %.2f gusts %.2f moves %.1f"
              % (r["id"], r["oneStep"], r["unseen"], r["imagined"], r["real"], r["gap"], r["collisions"], r["slides"], r["gusts"], r["moves"]))


if __name__ == "__main__":
    main()
