# D1: How props are projected (Track D, part 1 of 2: MODELS AND LITERATURE)

Run date 2026-11-29/30 (NFL 2026, week 12). WORK IN PROGRESS: being rewritten from the D1 test outputs; sections below
are filled as they are checked. Sources: `D1_sources.csv`. Tests: `research/backtests/D1_*.py` with `.json`/`.log`.

## Summary (provisional)
- Count families: targets fit better with a power-variance / NB1 variance than the engine's tiered NB2
  (D1_counts.json); carries: engine form best; QB attempts: NB2 misfits (zero-inflated or discretised normal better).
- Shape: receptions and receiving yards are PIT-uniform (D1_pit.json); QB rushing too narrow; passing and attempts too
  wide in the middle.
- TD engine calibrated; Platt/power no help; Poisson P(2+) calibrated (D1_td.json). xTD form passes one at a time
  (D1_xtd.json, re-run 2026-11-30 after a dtype fix).
- Reconciliation (QB = sum of receivers): receivers pass alone, fail joint drop-one (D1_recon_joint.json).
- At real lines: the engine's disagreement with the market median carries no information (D1_reallines.json).
