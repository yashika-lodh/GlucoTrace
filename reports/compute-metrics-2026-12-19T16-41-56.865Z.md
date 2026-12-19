# Run report — compute-metrics

## 2026-12-19T16:41:56Z — compute-metrics (ok)
- Command: `tsx scripts/compute-metrics.ts`
- Commit: f33d3a8
- Duration: 0.1 s
- Inputs: data/work/glucotrace.sqlite (sha256 67992c45b44d5b52e41847915c3fa3b8a275486029f360b6a0207355a31ff350)
- Counts: meals=494, computed=266, skipped_overlap=219, skipped_baseline=3, skipped_gap=6, settled=189, did_not_settle=77, no_rise=20, skipped=228
- Gates: PASS every-meal-has-metrics-or-reason — 494 of 494; PASS not-mostly-skipped — 228 of 494 skipped (METRICS.md: revisit the rule if most are skipped)
- Outputs: data/work/glucotrace.sqlite (metrics table)
- Report: reports/compute-metrics-2026-12-19T16-41-56.865Z.md
