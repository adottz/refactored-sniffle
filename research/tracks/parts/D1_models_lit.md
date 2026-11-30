# D1: How props are projected (Track D, part 1 of 2: MODELS AND LITERATURE)

Run date 2026-11-29 (NFL 2026, week 12). DRAFT, written as the run goes; the final version replaces this.

## Own tests so far (scripts in research/backtests/, outputs next to them)
- D1_counts.py: count families. Targets: a power-variance / NB1 form beats the engine's tiered NB2 in both directions
  (log-lik +118/+67 x1e4, RPS +22/+15); carries: engine form best; attempts: NB2 badly misfit when injury exits are
  included (discretised normal + exits). Catches: beta-binomial rho 0.01-0.02, negligible. Receptions pmf: engine's own
  simulation as good as any family at the lines. Means not compressed (slopes ~1.0).
- D1_pit.py: receptions and receiving yards PIT-uniform; QB rushing too narrow (recalibration passes, +26/+46 x1e4);
  passing and attempts too wide in the middle.
- D1_td.py: TD engine calibrated; Platt/power no help; Poisson P(2+) calibrated.
- D1_reconcile.py: receivers scaled to a reconciled team total +17/+6 at the stand-in line; QB side fails.
