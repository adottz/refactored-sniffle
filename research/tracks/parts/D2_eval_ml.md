# D2: Probabilistic ML, calibration, honest evaluation, multiple testing, sample sizes (Track D, part 2 of 2)

Run date 2026-11-30 (NFL 2026, week 13). DRAFT in progress (written early in case of cut-off; the final version
replaces this). Own tests: research/backtests/D_*.py and D2_shrink_weight.py, outputs next to each script.

## Own tests (all outputs present)
- D_calibration_check.py (.json/.md): stand-in-line reliability, PIT, lines away from the stand-in, recalibration.
- D_scale_check.py: GAMLSS-style scale fix per group.
- D_hit_rate_check.py: do last-5/10/season hit rates add anything beyond the engine or the market.
- D_multiple_testing.py + D_multiple_testing_bh.py: false-pass rate of the house rule; BH on 163 historical tests.
- D_real_lines_recal.py: do stand-in-fit calibrations help at real lines; engine weight next to the market; power.
- D2_shrink_weight.py (new this run): weight the LIVE model earns next to the market (P3_realline_rows.csv), the
  60%+ zone after shrinking, week-2 mid-week-to-close moves, sample sizes for ROI vs CLV.

Headline (Q9): at real 2026 lines the live model earns a weight of about 0.14 at closes (95% CI -0.11 to 0.41) and 0.33
mid-week (-0.07 to 0.78); out of sample no blend beats the market alone. Provisional production weight: 0.15 on the
model, 0.85 on the no-vig market (log-odds), capped at 0.25 until line-move logs fit it.
