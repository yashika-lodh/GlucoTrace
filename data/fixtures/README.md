# Test fixtures

`cgmacros-fixture.json` is a small subset of **CGMacros 1.0.0** (PhysioNet): 2 participants (CGMacros-004 and
CGMacros-005) x 2 days, real 5-minute Dexcom readings and logged meals only. It was exported from the ingest
database by `scripts/make-fixtures.ts`, so tests can run on a clean machine without downloading the dataset.

- **Source:** https://physionet.org/content/cgmacros/1.0.0/ (cite as given on that page).
- **Licence:** CC BY-NC-SA 4.0, the same as CGMacros. Non-commercial use only; adaptations must use the same licence.
- **Changes from the original:** interpolated per-minute glucose removed (real readings only); columns renamed
  with units (e.g. `glucose_mg_dl`); each row keeps its original file and line number (`source_file`, `source_line`).
- **Dates are shifted** by the dataset publishers; they are not real calendar dates.
