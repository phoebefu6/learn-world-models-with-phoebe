# learn-world-models-with-phoebe - official course map (source map)

Internal build document, by Phoebe Fu. Never linked from an audience page.
Built 2026-12-19. **Fast-moving field: re-verify every paper claim and the "not covered" list
before delivery.** Methods only: no product, vendor, company or lab-system names on any page,
including figures and quizzes. Papers are cited by author and year only.

## Angle

A world model predicts the next state of a world given an action. It is only as good as the parts
of the world its data visited, and a planner will find every place it is wrong. Running case:
**Gullhaven Freight Yard (CONSTRUCTED)**, a container yard whose autonomous yard tractors route
between container stacks; wet patches make tractors slide, crosswind gusts push them sideways; the
yard has months of movement logs. Question: can a model learned from those logs plan routes
safely, and when should the yard trust it over a hand-built simulator?

## Evidence tiers

- **Read at source (S):** I read the primary record (arXiv abstract page) on 2026-12-19.
- **Reported (R):** known from secondary description or bibliographic record only; say "reported"
  or describe as the idea, never quote a number from it.

## Verified facts (cite exactly in this form)

| Id | Fact (paraphrase; quote nothing longer than a few words) | Cite as | Tier |
|---|---|---|---|
| F1 | Mental models: the idea that a mind carries a small-scale model of external reality and uses it to try out alternatives. | Craik (1943) | R |
| F2 | Dyna integrates learning, planning and reacting: the learned model of the effects of actions is used to plan, and real experience updates the model. | Sutton (1991) | R (bibliographic record; venue listed as AAAI-91 in one record and ACM SIGART Bulletin in common citation; cite year only) |
| F3 | A generative model of an environment learns a compressed spatial and temporal representation, unsupervised; a very small policy on its features can solve the task, and an agent can be trained entirely inside the model's own generated "dream" and transferred back to the real environment. | Ha and Schmidhuber (2018) | S |
| F4 | Learning latent dynamics from pixels and planning online in latent space; the latent model has deterministic and stochastic parts; trained with a multi-step objective; far fewer episodes than model-free methods. | Hafner et al. (2019) | S |
| F5 | Learning behaviours by imagining trajectories in the compact latent state space of a learned world model; reported on 20 visual control tasks. | Hafner et al. (2020) | S (arXiv Dec 2019, published 2020) |
| F6 | One configuration of a world-model agent across more than 150 tasks; reported as the first algorithm to collect diamonds in a block-building game from scratch without human data. Say "a block-building game", never the game's name. | Hafner et al. (2023) | S |
| F7 | Probabilistic ensembles of dynamics models with sampling-based uncertainty propagation; matched model-free asymptotic performance on several benchmarks with far fewer samples; on one benchmark 8 and 125 times fewer samples than two named model-free methods (say "two model-free baselines"). | Chua et al. (2018) | S |
| F8 | Model-generated data is cheap but biased; short model rollouts branched from real data; more sample efficient than prior model-based methods and scales to long horizons where they fail. | Janner et al. (2019) | S |
| F9 | Offline model-based RL: penalise reward by an estimate of the model's uncertainty, so the policy avoids regions where the model is unreliable, often far from the logged data; maximises a lower bound on true return; characterises the trade-off of leaving the data's support. | Yu et al. (2020) | S |
| F10 | Offline model-based RL via a pessimistic model: learn a pessimistic version of the world from the logs, plan inside it; performance in the real world is approximately lower bounded by performance in the pessimistic model, avoiding model exploitation. | Kidambi et al. (2020) | S |
| F11 | Joint-embedding predictive architecture: predict the representations of target blocks from a context block in the same image, not the pixels; no hand-crafted augmentations; target blocks large enough to be semantic. | Assran et al. (2023) | S |
| F12 | A position paper proposing an architecture for autonomous machine intelligence built around a configurable predictive world model; joint-embedding predictive architectures trained with energy-based, non-contrastive objectives that predict in representation space and can leave out unpredictable detail; collapse must be prevented. Version 0.9.2, June 2022. | LeCun (2022) | R (the hosting site blocked automated reading; content corroborated by Assran et al. 2023, which builds on it) |
| F13 | Generative interactive environments trained from unlabelled video, with no action labels: a video tokenizer, an autoregressive dynamics model and a latent action model; controllable frame by frame. | Bruce et al. (2024) | S (never name the system) |
| F14 | Video generation models trained on a 2D physics simulator generalise well in distribution, improve with scale on combinations, but fail out of distribution; they mostly imitate the closest training example (case-based) rather than learning rules; when matching, they weigh colour, then size, velocity, shape; scaling alone appears insufficient to discover physical laws. | Kang et al. (2024) | S |
| F15 | Compounding error: one-step predictions become less accurate when chained over many steps; the system's underlying dynamics matter most for how large and what shape the error grows. | Lambert et al. (2022) | S |

## Contested (teach the disagreement, never resolve)

- **World models as the path to general intelligence.** LeCun (2022) argues predictive world
  models are central to autonomous machine intelligence; others argue scaled sequence models may
  learn enough implicitly. Pages present both as positions, never a verdict.
- **Do video generators learn physics?** Bruce et al. (2024) present controllable generated worlds
  as a step towards generalist agents; Kang et al. (2024) find case-based imitation and
  out-of-distribution failure in a controlled test. Both are true about their own tests.
- **Timelines.** No page gives a date or forecast for anything.
- **Pixel versus embedding objectives.** Reconstruction keeps detail the task may not need;
  embedding prediction risks collapse and needs extra machinery. Neither is settled as better
  in general.

## Bench canon (computed; node run of assets/wmx-live.js == materials/wmx_reference.py)

Synthetic and constructed, declared on the widget. Yard: 10 x 6 grid; gate S at the west end of the
crosswind lane (rows 2 and 3, columns 1 to 8, gust pushes south with probability 0.20); stacks above
and below the lane; wet patches on the south row (slide one extra cell with probability 0.50);
quay crane G top right; shortest route 11 moves. A route succeeds if the tractor reaches G within
40 moves with no collision. 60 routes per setting. Planner: random shooting, 64 sequences, horizon
8, 3 imagined rollouts per member, each move repeats the previous with probability 0.5 in the
proposal. Learned model: per state-action counts of the next cell and crash flag; unseen pairs fall
back to the nominal move (no slide, no gust). Ensemble: 5 bootstrap models; for unseen pairs each
member makes its own guess; plan score = mean minus half the spread. 156 state-action pairs
(39 free cells other than G, 4 moves each). Held-out one-step accuracy on 600 fresh true moves.

**Seed 1219 (canon):**

| Rung | One-step acc. | Unseen pairs | Imagined success | Real success | Gap (pts) | Crashes | Slides/route | Gusts/route |
|---|---|---|---|---|---|---|---|---|
| 1 Small random log (300), plan 8 then execute 8 | 90.7% | 28.2% | 16.7% | 10.0% | +6.7 | 90.0% | 0.28 | 1.02 |
| 2 Bigger random log (3,000), no replanning | 92.8% | 0.0% | 21.7% | 23.3% | -1.7 | 76.7% | 0.27 | 1.03 |
| 3 + replanning every move | 92.8% | 0.0% | 68.3% | 58.3% | +10.0 | 41.7% | 0.02 | 1.60 |
| 4 + ensemble of 5 | 92.8% | 0.0% | 86.7% | 86.7% | 0.0 | 13.3% | 0.10 | 1.12 |
| Anti (a) habitual logging, 3,000, replan | 92.8% | 51.9% | 100.0% | 41.7% | +58.3 | 58.3% | 0.00 | 1.63 |
| Anti (b) horizon 24, no replanning | 92.8% | 0.0% | 0.0% | 1.7% | -1.7 | 98.3% | 0.00 | 1.02 |
| Break: crosswind flips north (rung 4 settings) | 92.8% | 0.0% | 86.7% | 45.0% | +41.7 | 55.0% | 0.15 | 0.72 |

Moves per route: 12.2, 10.6, 11.9, 13.1; habit 10.4; long 6.8; flip 8.4.
Note: the held-out one-step accuracy is the SAME 92.8% for the habitual log (51.9% of pairs
unseen) as for the random log: the nominal fallback is right about as often as the learned mode on
uniformly drawn moves. One-step accuracy cannot see coverage. Under the flip the one-step
accuracy is scored on 600 fresh moves from the FLIPPED yard and still reads 92.8%: the most likely
prediction in the lane is "no gust", right four times in five whichever way the wind blows. Mode
accuracy cannot see the drift; only the predicted probabilities (direction of the push) and the
imagined-vs-real gap on routes can.

**Compounding (patrol loop: east 9 along the lane, south 3, west 9 along the wet row, north 3;
500 rollouts in the true yard and 500 in the learned model; share with no crash yet after h
moves, real / imagined):**

| h | 1 | 2 | 4 | 8 | 12 | 16 | 24 |
|---|---|---|---|---|---|---|---|
| random 3,000 model | 1.000 / 1.000 | 0.960 / 0.948 | 0.816 / 0.832 | 0.510 / 0.476 | 0.174 / 0.076 | 0.174 / 0.076 | 0.046 / 0.034 |
| habitual model | 1.000 / 1.000 | 0.960 / 1.000 | 0.816 / 1.000 | 0.510 / 1.000 | 0.174 / 0.674 | 0.174 / 0.674 | 0.046 / 0.338 |
| random model, yard flipped | 0.772 / 1.000 | 0.610 / 0.948 | 0.464 / 0.832 | 0.174 / 0.476 | 0.174 / 0.076 | 0.174 / 0.076 | 0.046 / 0.034 |
| small 300 model | 1.000 / 1.000 | 0.960 / 1.000 | 0.816 / 1.000 | 0.510 / 0.000 | 0.174 / 0.000 | 0.174 / 0.000 | 0.046 / 0.000 |

**Other seeds (say "your numbers move with the seed"):** replanning real success 56.7 to 63.3%;
ensemble 86.7 to 91.7%; habitual imagined 93.3 to 100% vs real 41.7 to 46.7%; flip real 41.7 to
60.0% against imagined 81.7 to 88.3%; long horizon 0.0 to 1.7%.

Self-test: 8 checks pass; each of 6 planted faults (slideAlways, dropCounts, logIgnored, flipNoop,
testOnTrain, noPenalty) makes at least one check fail. Whole ladder ~0.2 s in node.

## Per-session coverage

Leader (no code):
- **a1 What a world model is** - F1, F2, F3; state-action-next-state; imagination; Gullhaven intro;
  imagined vs real success (ladder headline 86.7/86.7 and habit 100/41.7). Seam links.
- **a2 Three families of world model** - latent dynamics with imagination (F4, F5, F6), joint-embedding
  predictive (F11, F12), generative interactive video worlds (F13, F14). Disagreement on physics.
- **a3 Where the world comes from** - logs, video, simulation; coverage; habitual logging 51.9%
  unseen; F9, F10. The places nobody logged.
- **a4 Learned, hand-built or twin?** - decision between learned world model, hand-built simulator,
  calibrated twin (contrast only; link learn-digital-twins for Kalman and calibration). F14, F8.
- **a5 Why the traditional playbook breaks here** - source (logs written by a policy), identity
  (state is not a row), ground truth (counterfactual moves never observed), feedback loop (planner
  chooses the data it will be judged on), cost of being wrong (a crash). F9, F10, F15.
- **a6 From warehouse to world models: the transfer map** - carries over / must learn / must
  unlearn; 90-day ladder on free sources (arXiv papers above; open course materials are named by
  type only, e.g. "a university reinforcement learning course's public lecture notes").

Practitioner:
- **p1 State, action, next state** - transition table by hand; the yard map; F2.
- **p2 Learning the dynamics from logs** - count-based model, fallback; one-step accuracy 90.7 vs 92.8.
- **p3 Coverage and the cell nobody visited** - unseen share 28.2 / 0.0 / 51.9; F9, F10.
- **p4 Latent state** - compress observations into a state; F3, F4; recurrent deterministic plus
  stochastic parts.
- **p5 Predict pixels or predict meaning** - reconstruction vs joint embedding; collapse; F11, F12.
- **p6 Imagining ahead: compounding error** - F15; patrol survival curves; long horizon 0.0 / 1.7.
- **p7 Planning inside the model** - random shooting, model-predictive control, replanning (23.3 to
  58.3); F4, F7.
- **p8 When the planner exploits the model** - habitual 100 vs 41.7; ensembles (86.7); F7, F8,
  F9, F10.
- **p9 Evaluating and monitoring a world model** - one-step vs task success; drift (flip: 86.7 vs
  45.0; one-step still 92.8); monitoring imagined-vs-real gap.
- **p10 The Gullhaven bench** - the whole ladder, anti-levers, break button.

## Seams (link, never reteach)

- https://phoebefu6.github.io/learn-physical-ai-robotics-with-phoebe/ - demonstrations, arm calibration, domain randomization, sim-to-real.
- https://phoebefu6.github.io/learn-digital-twins-with-phoebe/ - hand-built calibrated models, the Kalman filter (contrast in a4 only).
- https://phoebefu6.github.io/learn-deep-learning-with-phoebe/ - network training (networks are black boxes here).
- learn-reinforcement-learning (planned, not live): value learning and Q-learning. Mention in text, no link.
- https://phoebefu6.github.io/learn-autonomous-driving-with-phoebe/ - road scenario evaluation and crash-rate statistics.
- learn-how-llms-work (planned, not live): next-token prediction internals. Mention in text, no link.

## Not covered (honest list)

Value functions, Q-learning and policy-gradient training (planned sibling); network architecture and
training (deep learning sibling); sim-to-real and domain randomization (robotics sibling); road
scenario statistics (driving sibling); any named product, lab system, company, benchmark leaderboard,
compute cost or roadmap; any date or forecast; robotics hardware; safety certification.

## Citation appendix (author + year form used on pages)

- Craik (1943), The Nature of Explanation. R.
- Sutton (1991), "Dyna, an integrated architecture for learning, planning, and reacting". R.
- Ha and Schmidhuber (2018), "World Models", arXiv:1803.10122. S.
- Hafner et al. (2019), "Learning Latent Dynamics for Planning from Pixels", arXiv:1811.04551. S.
- Hafner et al. (2020), "Dream to Control: Learning Behaviors by Latent Imagination", arXiv:1912.01603. S.
- Hafner et al. (2023), "Mastering Diverse Domains through World Models", arXiv:2301.04104. S.
- Chua et al. (2018), "Deep Reinforcement Learning in a Handful of Trials using Probabilistic Dynamics Models", arXiv:1805.12114. S.
- Janner et al. (2019), "When to Trust Your Model: Model-Based Policy Optimization", arXiv:1906.08253. S.
- Yu et al. (2020), "MOPO: Model-based Offline Policy Optimization", arXiv:2005.13239. S. (Cite as Yu et al. 2020; avoid the acronym on pages.)
- Kidambi et al. (2020), "MOReL: Model-Based Offline Reinforcement Learning", arXiv:2005.05951. S. (Cite as Kidambi et al. 2020.)
- Assran et al. (2023), "Self-Supervised Learning from Images with a Joint-Embedding Predictive Architecture", arXiv:2301.08243. S.
- LeCun (2022), "A Path Towards Autonomous Machine Intelligence", version 0.9.2. R.
- Bruce et al. (2024), "Generative Interactive Environments", arXiv:2402.15391. S. (Never name the system.)
- Kang et al. (2024), "How Far is Video Generation from World Model: A Physical Law Perspective", arXiv:2411.02385. S.
- Lambert et al. (2022), "Investigating Compounding Prediction Errors in Learned Dynamics Models", arXiv:2203.09637. S.

Paper titles may appear in covered-row notes; titles that contain a system name are given by author
and year only (Hafner et al. 2020 and 2023, Yu et al. 2020, Kidambi et al. 2020, Bruce et al. 2024).
