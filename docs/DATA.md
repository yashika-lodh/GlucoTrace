# CGMacros — data notes

Dataset: CGMacros 1.0.0, PhysioNet. Licence: CC BY-NC-SA 4.0 (non-commercial only).
Downloaded 2026-12-18 into data/raw/ (gitignored). All 5 downloaded files match SHA256SUMS.txt.

## How to get the data
Open access, no account needed: https://physionet.org/content/cgmacros/1.0.0/. Only `pnpm ingest`,
`pnpm metrics` and `pnpm plausibility` need it; tests and the replay gates run on committed fixtures.
From the repository root:

```bash
mkdir -p data/raw && cd data/raw
curl -LO https://physionet.org/files/cgmacros/1.0.0/SHA256SUMS.txt
curl -LO https://physionet.org/files/cgmacros/1.0.0/CGMacros_dateshifted365.zip   # 627 MB
unzip -q CGMacros_dateshifted365.zip          # creates data/raw/CGMacros/ (45 participant folders, bio.csv)
cd ../..
pnpm ingest && pnpm metrics && pnpm plausibility
```

`pnpm ingest` compares the zip with PhysioNet's published hash in `SHA256SUMS.txt` and fails if it differs
or the file is missing. Both files must stay in `data/raw/`, next to the unzipped `CGMacros/` folder. To check
by hand, compare `shasum -a 256 CGMacros_dateshifted365.zip` (Linux: `sha256sum`) with the zip's line in
`SHA256SUMS.txt`; `shasum -c` rejects that file because PhysioNet separates hash and name with one space.
The data dictionaries (`DataDictionary*.csv`, `.pdf`) are optional; they are quoted below.

Quotes are from `DataDictionary_CGMacros-00X.csv` and `DataDictionary_Bio.csv`. "Not documented" means
the dictionaries don't say. Observations marked (001) were checked on participant 001 only, with a
read-only Python check; ingest (commit 8) re-checks them for every participant.

## What each source measures

| Signal | Source (as documented) | Unit | Measured / logged / estimated | Dictionary wording |
|---|---|---|---|---|
| Dexcom GL | Dexcom G6 Pro sensor | mg/dL (40–400) | MEASURED every 5 min; per-minute values between readings are interpolated (001) | "The blood glucose reading provided by the Dexcom G6 Pro sensor" |
| Libre GL | Libre Pro sensor | mg/dL (40–400) | MEASURED every 15 min; per-minute values between readings are interpolated (001) | "The blood glucose reading provided by the Libre Pro sensor" |
| HR | Fitbit Sense smartwatch | beats per minute | MEASURED by sensor | "average heart rate over the last minute provided by the FitBit Sense" |
| Calories (Activity) | Fitbit Sense | calories per minute | ESTIMATED by device | "Fitbit estimate of calories burned in the past minute" |
| METs | Fitbit Sense | METs × 10 | ESTIMATED by device | "The Metabolic Equivalent of Task estimate … multiplied by 10" |
| Meal Type | not documented | Breakfast / Lunch / Dinner / Snacks (001) | not documented (who recorded it) | "The indication of a meal start and which meal" |
| Calories (meal) | not documented | kcal | ESTIMATED (by whom: not documented) | "Calories (estimated) in the consumed meal" |
| Carbs, Protein, Fat, Fiber | not documented | grams | ESTIMATED (by whom: not documented) | "Estimate of … quantity (grams) in the consumed meal" |
| Amount Consumed | not documented | % of meal | ESTIMATED (by whom: not documented) | "Estimate of % of meal consumed" |
| Image path | meal photos | file path | not a measurement | "the photo associated with the start or end of this meal" |
| Fasting GLU, A1c, insulin, lipids | lab, start of study | as listed | MEASURED by lab (once) | "taken at start of study" |
| Contour Fingerstick GLU (#1–#3) | Contour meter | mg/dL | MEASURED by fingerstick | "Fingerstick glucose measurement reading" |
| Age, Gender, BMI, weight, height | participant record | as listed | not documented (how recorded) | "at start of study" |

## Files, sampling and missing values
- `data/raw/CGMacros/` holds 45 participant folders (`CGMacros-001` …) plus `bio.csv`, `gut_health_test.csv`
  and `microbes.csv`. Each participant folder has one CSV and a `photos/` folder.
- Rows are one per minute. Participant 001: 14,730 rows, 2020-05-01 10:30 to 2020-05-11 15:59. Dates are
  shifted (file name `dateshifted365`); they are not real calendar dates.
- Missing values are empty cells. (001): Libre 14,730 non-empty; Dexcom 14,265 (empty at the start);
  HR 14,618; 43 meal rows, one with no Fiber value.
- **Interpolation (001).** Libre's slope changes only at minutes :00/:15/:30/:45 (892 of 892), and Dexcom's
  only at minutes ending in 4 or 9 (2,490 of 2,490). Everything between is a straight line, so most per-minute
  glucose values are computed, not measured. Method: find rows where the change from the previous minute
  differs from the change to the next minute.
- **Real CSV vs dictionary:** timestamps are `YYYY-MM-DD HH:MM:SS` (dictionary says `Month/Day/Year HH:MM`);
  columns are `METs`, `Amount Consumed ` (trailing space) and `Image path`; there is an extra `Unnamed: 0`
  index column; "Snacks" is a meal type the dictionary doesn't list.
- Dexcom minimum in 001 is exactly 40, the documented floor, so a 40 may mean "40 or lower".

## Notes on the documentation
- **"Blood glucose" wording.** The dictionary calls both CGM columns blood glucose readings. CGM sensors
  measure glucose in interstitial fluid, which lags blood glucose (external source: device background, not
  CGMacros docs). GlucoTrace says "sensor glucose", never "blood glucose".
- **Glucose only comes from the CGM columns.** The Fitbit measures heart rate and estimates activity; it is
  never described as measuring glucose.
- **Repeated "176" maxima.** The dictionary lists 176 as the maximum for six fields. In 001: Dexcom 176,
  HR 176, METs 129, Carbs 94, Protein 88, Fat 54.2, Fiber 12. Ranges are computed from data, not the dictionary.
- **A1c unit.** Listed as mmol/mol, but all 45 values are 4.6–8.5, which matches percent (mmol/mol would be
  roughly 27–69). Treated as percent.
- **Health status is not in the data.** bio.csv has no healthy/prediabetes/type 2 column. If shown, it is
  derived from A1c with the common cutoffs (<5.7, 5.7–6.4, ≥6.5%), an external standard, and labeled as
  derived: 15 / 16 / 14 participants.
- **Excluded column.** "Self-identify" (race/ethnicity) is not used by GlucoTrace.
- **Lab error codes.** LDL 800 and VLDL 400 are documented as erroneous values.

## Decisions (Yashika, 2026-12-18)
- **Primary glucose source: Dexcom GL**, real 5-minute readings only. Interpolated minutes are not used for
  metrics. Libre kept for a possible two-sensor comparison later.
- **Demo subset: about 10 participants** mixing the three A1c groups, chosen by Dexcom coverage in commit 8.
  The ingest script reports the IDs and why each was picked.
- Meals: Breakfast, Lunch, Dinner and Snacks all kept as meal events.

## Ingest findings (2026-12-18, scripts/ingest.ts)
- **The Dexcom grid shifts between days.** A new sensor starts its own 5-minute clock. CGMacros-026 uses
  minutes ending in 1/6 until 2021-03-30, then 2/7 from 2021-04-01; CGMacros-018 uses 4/9 on 2024-01-28, then
  1/6 from 2024-02-07, after a 10-day gap. A single grid per participant failed for both (shares 0.93 and 0.53),
  so the grid is detected per day. Days without a clear grid (share below 0.95) are rejected with a reason.
- **Many participants have the same reading count.** 2,855 real readings is a full ~10-day wear with no gaps,
  so readings alone can't rank participants.
- **Subset rule (decision, replaces "chosen by Dexcom coverage" above).** In each A1c band (3 / 4 / 3), keep
  participants with at least 2,592 real readings (90% of a 10-day wear), then rank by meals with a carbs value.
  Chosen IDs and counts are in output/ingest-subset.json; the run is logged in RUN_LOG.md.
- **About 80% of per-minute glucose values are interpolated.** In the subset, 28,396 real readings were kept
  and 113,583 interpolated minutes were dropped.
- **9 different header layouts across the 45 files** (checked with `head -1` on every file):
  - Column order varies: CGMacros-004 has `Dexcom GL` before `Libre GL`; the others have Libre first.
  - Activity columns vary: most files have `METs`, 11 have `Intensity` instead, and 1 has `Steps` instead of
    `Calories (Activity)` (plus an extra `RecordIndex`). GlucoTrace must not assume METs exists.
  - 2 files have no `Amount Consumed` column; 1 has an extra `Sugar` column; only 10 have the `Unnamed: 0`
    index column; `Amount Consumed` has a trailing space in one file.
  - Ingest finds columns by name (trimmed), never by position, and only needs Timestamp, Dexcom GL, Meal Type
    and the macro columns, which every layout has.
- **Provenance spot-check.** Database row CGMacros-004 line 7 (2023-09-11 09:59, 111.0 mg/dL) matches the
  `Dexcom GL` column of that line in the raw file.
- **Rejected day.** 1 day rejected across all 45 participants: CGMacros-026, 2021-03-31: only 3 rows that day, no clear 5-minute grid (share 0.00); this is the gap between its two sensors. Not in the demo
  subset; listed in the ingest report.
