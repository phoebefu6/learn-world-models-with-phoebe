# Agent brief - shared by every fan-out page of learn-world-models-with-phoebe

You are writing ONE static HTML session page. No servers, no npm, no git. **If your target file
already exists on disk, do not write it; report that and stop.** Write the file, return its path and
one line of coverage. No HTML in your reply.

## Read first, in this order

1. The template page for YOUR track. Copy its structure, classes, SVG grammar, widget markup and quiz
   markup EXACTLY, including 3 options per question:
   - Leader track: `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-world-models-with-phoebe/courses/a1-what-a-world-model-is.html`
   - Practitioner track: `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-world-models-with-phoebe/courses/p1-state-action-next-state.html`
   - The bench page (how a page uses the engine): `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-world-models-with-phoebe/courses/p10-the-gullhaven-bench.html`
2. The source map: every verified fact (F1-F15) and its tier, the contested list, the bench canon,
   per-session coverage, the seams. Use ONLY its numbers; never invent a statistic; if a fact is
   missing, teach the uncertainty.
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-world-models-with-phoebe/materials/official-course-map.md`
3. The stylesheet `:root` block for the palette tokens (first 40 lines):
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-world-models-with-phoebe/assets/style.css`
4. If your page uses the engine: `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-world-models-with-phoebe/assets/wmx-live.js`
   API (global `WMX` in the browser, `require('./assets/wmx-live.js')` in node):
   - `WMX.ladder({seed})` -> {seed, rungs[4] (ids small, big, replan, ensemble), anti[2] (habit, long),
     brk (flip)}; each row has id, label, oneStep, unseen, imagined, real, gap, collisions, slides,
     gusts, moves, compound[7] ({h, real, imagined} for h in WMX.HS = 1, 2, 4, 8, 12, 16, 24), opts.
     About 0.2 s; call it once per page and cache it.
   - `WMX.run({seed, logN, logPolicy: "random"|"habit", ensemble: 1|3|5, replan, horizon, K, flip})`
     -> one row as above. Defaults in `WMX.DEFAULTS` (ensemble 1, replan true, horizon 8, K 64).
   - `WMX.makeLog(seed, N, policy)` -> array of [state, action, key] with key = nextCell*2 + crashed.
     Cells are numbered y*10 + x; actions 0 N, 1 E, 2 S, 3 W.
   - `WMX.fit(log, null, -1)` -> {keys[sa], cnt[sa], tot[sa], member}; sa = state*4 + action.
   - `WMX.trueStep(s, a, u1, u2, flip)` -> {s, collide, slid, gusted}; slide when u1 < 0.5 on a wet
     cell, gust when u2 < 0.2 in the lane. Enumerate probabilities as p1 does.
   - `WMX.heldOut(seed, model, flip)`, `WMX.unseenShare(model)`, `WMX.compound(seed, model, flip)`.
   - Tables: `WMX.MAP` (6 strings), `WMX.WORLD`, `WMX.START` (20), `WMX.GOAL` (9), `WMX.FREE` (40
     cells incl. G), `WMX.GUST[c]`, `WMX.WET[c]`, `WMX.DIST[c]`.
   - `WMX.selfTestResult` {pass, checks[8]}; `WMX.FAULTS` (6 names).
   Load it with `<script src="../assets/wmx-live.js?v=1"></script>` BEFORE `../assets/app.js?v=1`.
   Any number your prose quotes from a widget must be computed first: `cd` to the repo and run
   `node -e "var M=require('./assets/wmx-live.js'); ..."`. A widget that runs `run()` should defer
   it with `setTimeout` and show a one-line "computing" note, as p10 does.

## Page skeleton (keep every component, in the template's order)

toolbar (crumb EXACTLY "learn-world-models-with-phoebe / Leader session N of 6" or "/ Practitioner
session N of 10", linked as in the template, #toggle-all, #zoom-toggle) · masthead (eyebrow "Learn
World Models with Phoebe · Leader session N of 6" or "· Practitioner session N of 10", h1 with one
`<span class="accent">`, .sub, .chip-row with the level chip (🟢 Foundations, 🟡 Working depth, 🟠
Advanced, matching the card colour listed below), two audience chips and the time chip, .agenda a1-a4)
· main.wrap · section#intro (Part 0: kicker, .lede, .legend pills, .callout.win "★ What you walk out
with tonight.", one open details.card with a `.callout.example` "Real world", one self-study card) ·
3 Parts, each `section.section#part-N` with section-kicker (klabel "Part N · covers ...", h2,
`.tag.concept "N min live"`), a `.lede`, ONE figure, `details.card` accordions (summary: `.mode.live`
or `.mode.self`, title, `.mini`, `.caret ▶`) · ONE live widget (`div.wk` with wk-head / wk-body /
wk-foot, as in the templates) in one of the Parts, computed in the page, constructed inputs declared
in its wk-hint or wk-foot · the build-along (leader pages: Part 3 is the build-along as in a1,
`.tag.demo "★ 17 min · everyone builds"`, no code; practitioner pages: section#demo-1 after Part 3 as
in p1, `.tag.demo "★ 22 min · everyone builds"`) with .lede, ONE figure, `.steps > .step > div > h4 +
p`; practitioner steps carry a `.prompt-box.good` with a `span.label` BELOW the p · section#quiz (3 x
`.quiz-q data-answer="0-based"`, `p.qtext`, three `button.qopt` "A · ...", `p.qwhy`; one
`div.quiz-score` after the last; vary the correct letter) · section#homework (leader: .steps like a1;
practitioner: an `ol` of 4 items like p1) · section#official, h2 EXACTLY "What this session teaches,
and where it came from", `.covered > .covered-row` (pill solid ✓ / inkpill ◐ / light ○ + name +
note), then `<p class="mono">Every fact on this page, and its verification tier, is recorded in the
course's source map.</p>` · section#cheatsheet (h2 "Cheat sheet", `.cheat` of eight `.cheat-item`) ·
`.callout.next` with `.nx-pill` "Next session" · footer.pagefoot · scripts as the template.

Head: the template's social meta block with this page's own title/description/url;
`<title>Leader session N · Title - learn world models with phoebe</title>` (or Practitioner);
`<link rel="stylesheet" href="../assets/style.css?v=1">`. Nothing else external.

First `details.card` in the intro and the first card in Part 1 are `open`. Sentence case headings.
Warm practitioner voice, concrete, never dry. Inside prompt-boxes and widgets escape `&` `<` `>`.
450 to 750 lines is guidance about depth, never a target: never collapse whitespace, dissolve a list
into a paragraph, or drop a component to fit.

## Hard rules (a violation is rework)

- NEVER an em dash or en dash, anywhere (prose, code, aria-labels, comments). Hyphen only.
- **Methods only.** NO product, vendor, company, lab, platform, game or lab-system names anywhere,
  including figures, quizzes, aria-labels and covered rows. Method names (latent dynamics model,
  joint-embedding predictive architecture, model-predictive control, random shooting, ensemble,
  Dyna) are fine. Papers by author and year only; titles that contain a system name are never
  written out (see the map's appendix note). Say "a block-building game", never its name.
- No meta text: never "this course", "in this course", "the course teaches", "banned here". State
  the professional norm directly with its reason. "Leader session 5" / "practitioner session 7"
  cross-references are fine.
- Attribution "by Phoebe Fu". Never "built with" a tool.
- Every number comes from the map or is labelled constructed. A widget may compute new constructed
  numbers; prose may quote ONLY numbers the map records or that your widget prints at its default
  settings (compute them with node and the engine before quoting). For constructed data print "your
  numbers will differ", never invented outputs as if run.
- Practitioner code: if you show an "Output" box, you must have run the code (`python3 -I` from a
  scratch directory under /private/tmp, never the repo) and copied the output exactly. Otherwise show
  no output block, say "run it and read the output".
- Contested: world models as the path to general intelligence; whether video generators learn
  physics (Bruce et al. 2024 vs Kang et al. 2024); pixel vs embedding objectives. Teach the
  disagreement; never resolve it. No dates, timelines or forecasts for anything.
- Not investment advice: say it once on any page where money, cost or business value is near.
- NEVER "draw" or "draws"; say the mechanism. Never mention choosing or chance.
- Default to English words; no Chinese terms.
- Titles, widget ids and class names must not collide: use ONLY the prefix scheme below. The family
  title "Why the traditional playbook breaks here" for a5 is deliberate.
- Gullhaven Freight Yard is CONSTRUCTED: say so on the page (masthead .sub and wherever its numbers
  appear). It is a container yard with autonomous yard tractors; never a real port or operator.
- Seams: link, never reteach (absolute URLs below). Demonstrations, arm calibration, sim-to-real ->
  learn-physical-ai-robotics; hand-built calibrated models and the Kalman filter -> learn-digital-twins
  (contrast in a4 only); network training -> learn-deep-learning; road scenario evaluation ->
  learn-autonomous-driving. Value learning / Q-learning (a planned reinforcement learning sibling) and
  next-token prediction internals (a planned language model sibling): mention in text, NO link.

## Figure grammar (hand-drawn, every figure)

Palette, ONLY these hexes (no invented greys): ink `#0E2530` · deep `#034A64` · primary `#046B90` ·
mid `#2E86A8` · soft `#B5DDEB` · tint `#EAF5F9` · muted `#4A5F69` · faint `#C3D4DB` · hairline
`#E1EBEF` · coral `#E8835F` · coral tint `#FCEEE8` · warm text `#A3401F` · `#FFFFFF` · universal reds
`#991B1B` `#FEF2F2` `#FCA5A5` only for a wrong-way panel.
Text on fills: INK ONLY on coral `#E8835F` (white 2.68, primary 2.23: both FAIL); ink on
white/tint/soft/coral tint/hachure; WHITE only on primary `#046B90` and deep `#034A64`. Never text on
mid `#2E86A8` or faint. Muted text only on white, tint or coral tint. Value text (deep) only on
white/tint/soft.

- `<figure class="zoomable">` > `<svg viewBox="0 0 880 H" xmlns="http://www.w3.org/2000/svg"
  role="img" aria-label="the data, not the shape">` > `<defs>` + `<style>` + content, then
  `<figcaption>🔍 Click to zoom - takeaway</figcaption>`. Grow H, never W.
- Prefix unique per figure, used for every class and id: `gul` + page id + letter, e.g. `gula2a`,
  `gula2b`, `gulp7a`. Widget ids: `gul<page>-name`, e.g. `gulp7-plan`. No other prefixes.
- `<defs>` holds three things with the figure prefix P: a wobble filter `id="PSk"`
  (`feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="<int>"` +
  `feDisplacementMap scale="2.4" xChannelSelector="R" yChannelSelector="G"`, `x="-3%" y="-3%"
  width="106%" height="106%"`), a hachure pattern `id="PHc"` (7x7 userSpaceOnUse, rotate(-38), one
  `#046B90` line, opacity .5), an open arrowhead `id="PAr"` (path `M1 1 L9 5 L1 9`, fill none, ink
  stroke 1.6). ALL shapes sit inside ONE `<g filter="url(#PSk)" fill="none" stroke="#0E2530"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` (a second filtered group is fine
  for a toggled layer); rects carry a tiny rotation (under 1 degree for panels). Fills: white, tint,
  soft, the hachure for "the data" or "what the model imagined", and coral ONLY for the one thing the
  figure is about. One doodle anchor per figure (a container, a tractor, a crane, a wind streak),
  simple strokes, never a mascot. Text classes: `.PH` 800 12px ink heading · `.PL` 600 12px ink
  label · `.PS` 400 11px muted · `.PK` 400 11px ink (use on coral or hachure fills) · `.PV` 800
  14-20px deep value (never on coral) · `.PW` 800 12px white on a primary/deep fill · `.PA` 700 11px
  primary axis caption · `.PN` 400 12px muted note · `.PB` 800 12px `#991B1B` (only inside a reds
  panel or for a "gap" call-out).
- ALL `<text>` OUTSIDE any filtered group AND AFTER the filled shapes in source order (a white panel
  drawn after a heading hides it), `font: ... Inter, sans-serif`, never below 10.5px.
- Fit: max chars ≈ (box width - 20) / 7 at 12px, 6.4px/char at 11px; full-width note under 110
  chars; 40px between neighbouring point labels; bottom note 22px below the last row, H clears it by
  8px. No path may cross a label (the gate flags line-through-text); no two rects may partially
  overlap unless one fully contains the other. When in doubt, shorten.
- Floor: practitioner pages one figure per Part plus one in the build-along (4 figures); leader pages one
  per Part, Part 3 being the build-along (3 figures, as a1). Draw the MECHANISM (the loop,
  the yard and where the logs went, a rollout fanning out, the plan being replanned, the ensemble
  members disagreeing in the lane, the gap opening), never a metaphor literally, never decoration.
- a5 is the family session: five mechanisms (the source, the identity, the ground truth, the
  feedback loop, the cost of being wrong), EACH drawn as a contrast figure (warehouse on one side,
  world model on the other). Spread across the three Parts and the build-along, so a5 may carry more
  than 4 figures. Per the map: source = logs written by a policy; identity = a state is not a row;
  ground truth = counterfactual moves never observed; feedback loop = the planner chooses the data
  it will be judged on; cost of being wrong = a crash.
- a6 is the transfer map: three columns CARRIES OVER / MUST LEARN / MUST UNLEARN (four or more
  concrete items each: the skill, the method, the tool class, the reading), consistent with the
  landing page's "If you come from a data team" block in `index.html`, plus a 90-day self-study
  ladder on free sources (the arXiv papers in the map, named by author and year; open course
  material named by type only, e.g. "a university reinforcement learning course's public lecture
  notes"; say which are primary). No product names.

## Voice and honesty

Every Part gets a real-world story from the map's research (by author and year). Gullhaven is
constructed and says so. Facts tiered R are described as reported, never quoted with a number.

## Cross-links (absolute URLs, only these)

- https://phoebefu6.github.io/learn-physical-ai-robotics-with-phoebe/ (demonstrations, sim-to-real)
- https://phoebefu6.github.io/learn-digital-twins-with-phoebe/ (calibrated twins, Kalman; a4 only)
- https://phoebefu6.github.io/learn-deep-learning-with-phoebe/ (network training)
- https://phoebefu6.github.io/learn-autonomous-driving-with-phoebe/ (road scenario evaluation)
- Hub: https://phoebefu6.github.io/learn-with-phoebe/
Internal links use relative file names from the list below.

## Footer chain and session titles

Footer `<p>`: "Leader session N of 6 · learn-world-models-with-phoebe · by Phoebe Fu &nbsp;·&nbsp;
📚 <a href="https://phoebefu6.github.io/learn-with-phoebe/">Learn with Phoebe ↗</a>" (Practitioner
session N of 10 likewise). `nav.pagenav`: "← Prev: <title>" and "Next: <title> →"; a6 next is
"Course home →" to ../index.html; p9 next is p10. `.callout.next` names the next session in the
same track (a6: "Back to the practitioner track" pointing at p1, like p10 does for the leader track).

Leader (files in courses/; h1 text is the title; level chip and landing card colour):
- a1-what-a-world-model-is.html · What a world model is · 🟢
- a2-three-families-of-world-model.html · Three families of world model · 🟡
- a3-where-the-world-comes-from.html · Where the world comes from · 🟡
- a4-learned-hand-built-or-twin.html · Learned, hand-built or twin? · 🟠
- a5-why-the-traditional-playbook-breaks-here.html · Why the traditional playbook breaks here · 🟠
- a6-from-warehouse-to-world-models.html · From warehouse to world models: the transfer map · 🟠
Practitioner:
- p1-state-action-next-state.html · State, action, next state · 🟢
- p2-learning-the-dynamics-from-logs.html · Learning the dynamics from logs · 🟢
- p3-coverage-and-the-cell-nobody-visited.html · Coverage and the cell nobody visited · 🟡
- p4-latent-state.html · Latent state · 🟡
- p5-predict-pixels-or-predict-meaning.html · Predict pixels or predict meaning · 🟡
- p6-imagining-ahead-compounding-error.html · Imagining ahead: compounding error · 🟠
- p7-planning-inside-the-model.html · Planning inside the model · 🟠
- p8-when-the-planner-exploits-the-model.html · When the planner exploits the model · 🟠
- p9-evaluating-and-monitoring-a-world-model.html · Evaluating and monitoring a world model · 🟠
- p10-the-gullhaven-bench.html · The Gullhaven bench · 🔴

## Before you return

Self-check your file: no em/en dash (grep for U+2014 and U+2013), every `<details>`/`<section>`/
`<figure>`/`<svg>`/`<text>` balanced, every hex in figures is from the palette list, no non-ink text
on coral, every figure prefix unique and used only in its figure, no product/company/system name,
quiz has exactly 3 questions and one quiz-score, every number in prose either in the map or printed
by your node run. Then return the path and one line of coverage, plus any source you read that the
map lacks and any contradiction you saw with another page.
