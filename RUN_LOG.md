# RUN_LOG — GlucoTrace

Entries are appended automatically by scripts/lib/runlog.ts.

## 2026-12-18T03:32:39Z — smoke (ok)
- Command: `tsx scripts/smoke.ts`
- Commit: 32ae92d
- Duration: 0.0 s
- Inputs: docs/AGENTS.md (sha256 964c77844a4316a693add2d5ea48b83e1e0cc26e582e399f0bdb2b0241e45fd3); CLAUDE.md (sha256 6ea17b37a2b4fe77ca4fb2998946b9d1bf0a46df3be4ee0316a5867f1966f485); FRICTIONAL.md (sha256 052de012849e9def20066b7689b09bc8e98ade82ac0522278a31e7ae49f4a3c5); RUN_LOG.md (sha256 33a155aa159d369e278c4182d32cb8e2b0132fd2016f70884c198a8b57ab4a6a)
- Counts: required_files=4, missing=0
- Gates: PASS required-files-present
- Outputs: none
- Report: reports/smoke-2026-12-18T03-32-39.092Z.md

## 2026-12-18T21:24:20Z — check (failed)
- Command: `tsx scripts/check.ts`
- Commit: b017960
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=74, text_files_scanned=70, json_files_checked=0, findings=1
- Gates: FAIL privacy — 1 finding(s); PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-18T21-24-20.573Z.md
- Note: privacy: .DS_Store — tracked but matches .gitignore

## 2026-12-18T21:25:55Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 150dee2
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=73, text_files_scanned=70, json_files_checked=0, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-18T21-25-55.629Z.md

## 2026-12-18T21:26:53Z — check (failed)
- Command: `tsx scripts/check.ts`
- Commit: 150dee2
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=74, text_files_scanned=71, json_files_checked=1, findings=3
- Gates: FAIL privacy — 1 finding(s); FAIL no-key — 1 finding(s); FAIL honesty — 1 finding(s)
- Outputs: none
- Report: reports/check-2026-12-18T21-26-53.416Z.md
- Note: privacy: scripts/planted.ts — Anthropic key pattern (line 1)
- Note: no-key: scripts/planted.ts — code references the API key variable (line 1)
- Note: honesty: output/planted.json — (top level): number field(s) rise without "source"

## 2026-12-18T21:27:02Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 150dee2
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=73, text_files_scanned=70, json_files_checked=0, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-18T21-27-02.979Z.md

## 2026-12-18T21:27:09Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 150dee2
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=73, text_files_scanned=70, json_files_checked=0, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-18T21-27-09.204Z.md

## 2026-12-18T22:45:22Z — ingest (failed)
- Command: `tsx scripts/ingest.ts`
- Commit: dddbc8f
- Duration: 1.6 s
- Inputs: data/raw/CGMacros_dateshifted365.zip (sha256 05c8b0e6f1a2757050aced55ce4bf6ab2ac9b30f2fd8ca193056812d9c621d4d); data/raw/CGMacros/bio.csv (sha256 801abf305ebfa6e52cf0da8fc1c52f7689b8cb05f973888fb8bc4ba362802bab)
- Counts: participant_folders=45, bio_rows=45, ok=43, empty=0, error=2, no_bio_row=0, selected=10, dexcom_real_readings_stored=28550, dexcom_interpolated_minutes_dropped=114200, meals_stored=406, rejects_stored=0, rejects_all_participants=0
- Gates: PASS zip-matches-published-sha256; FAIL no-participant-errors — 2 participant(s) with errors; PASS subset-complete — 10 of 10
- Outputs: data/work/glucotrace.sqlite, output/ingest-subset.json
- Report: reports/ingest-2026-12-18T22-45-22.977Z.md
- Note: subset: CGMacros-004, CGMacros-006, CGMacros-021, CGMacros-010, CGMacros-011, CGMacros-013, CGMacros-016, CGMacros-005, CGMacros-014, CGMacros-036
- Note: ERROR CGMacros-018: no clear 5-minute Dexcom grid (share 0.93)
- Note: ERROR CGMacros-026: no clear 5-minute Dexcom grid (share 0.53)

## 2026-12-18T22:54:27Z — ingest (ok)
- Command: `tsx scripts/ingest.ts`
- Commit: 767b25b
- Duration: 1.6 s
- Inputs: data/raw/CGMacros_dateshifted365.zip (sha256 05c8b0e6f1a2757050aced55ce4bf6ab2ac9b30f2fd8ca193056812d9c621d4d); data/raw/CGMacros/bio.csv (sha256 801abf305ebfa6e52cf0da8fc1c52f7689b8cb05f973888fb8bc4ba362802bab)
- Counts: participant_folders=45, bio_rows=45, ok=45, empty=0, error=0, no_bio_row=0, selected=10, dexcom_real_readings_stored=28396, dexcom_interpolated_minutes_dropped=113583, meals_stored=494, rejects_stored=0, rejects_all_participants=1, days_rejected_no_grid=1
- Gates: PASS zip-matches-published-sha256; PASS no-participant-errors; PASS subset-complete — 10 of 10
- Outputs: data/work/glucotrace.sqlite, output/ingest-subset.json
- Report: reports/ingest-2026-12-18T22-54-27.918Z.md
- Note: subset: CGMacros-004, CGMacros-031, CGMacros-015, CGMacros-043, CGMacros-041, CGMacros-010, CGMacros-044, CGMacros-005, CGMacros-014, CGMacros-038

## 2026-12-18T23:01:44Z — ingest (ok)
- Command: `tsx scripts/ingest.ts`
- Commit: 8bf5bb1
- Duration: 1.7 s
- Inputs: data/raw/CGMacros_dateshifted365.zip (sha256 05c8b0e6f1a2757050aced55ce4bf6ab2ac9b30f2fd8ca193056812d9c621d4d); data/raw/CGMacros/bio.csv (sha256 801abf305ebfa6e52cf0da8fc1c52f7689b8cb05f973888fb8bc4ba362802bab)
- Counts: participant_folders=45, bio_rows=45, ok=45, empty=0, error=0, no_bio_row=0, selected=10, dexcom_real_readings_stored=28396, dexcom_interpolated_minutes_dropped=113583, meals_stored=494, rejects_stored=0, rejects_all_participants=1, days_rejected_no_grid=1
- Gates: PASS zip-matches-published-sha256; PASS no-participant-errors; PASS subset-complete — 10 of 10
- Outputs: data/work/glucotrace.sqlite, output/ingest-subset.json
- Report: reports/ingest-2026-12-18T23-01-44.548Z.md
- Note: subset: CGMacros-004, CGMacros-031, CGMacros-015, CGMacros-043, CGMacros-041, CGMacros-010, CGMacros-044, CGMacros-005, CGMacros-014, CGMacros-038
- Note: REJECT (not in subset) CGMacros-026 line 7083: day 2021-03-31: no clear 5-minute grid (share 0.00); 3 rows not used

## 2026-12-18T23:04:07Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 8bf5bb1
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=88, text_files_scanned=85, json_files_checked=1, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-18T23-04-07.848Z.md

## 2026-12-19T16:23:19Z — make-fixtures (ok)
- Command: `tsx scripts/make-fixtures.ts`
- Commit: ef7548b
- Duration: 0.0 s
- Inputs: data/work/glucotrace.sqlite (sha256 67992c45b44d5b52e41847915c3fa3b8a275486029f360b6a0207355a31ff350)
- Counts: participants=2, readings=1152, meals=19, bytes=211600
- Gates: PASS two-days-per-participant — CGMacros-004: 2 days, CGMacros-005: 2 days; PASS meals-present — CGMacros-004: 11 meals, CGMacros-005: 8 meals; PASS under-1-mb — 211600 bytes
- Outputs: data/fixtures/cgmacros-fixture.json
- Report: reports/make-fixtures-2026-12-19T16-23-19.636Z.md

## 2026-12-19T16:23:57Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: ef7548b
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=92, text_files_scanned=89, json_files_checked=1, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T16-23-57.051Z.md

## 2026-12-19T16:41:56Z — compute-metrics (ok)
- Command: `tsx scripts/compute-metrics.ts`
- Commit: f33d3a8
- Duration: 0.1 s
- Inputs: data/work/glucotrace.sqlite (sha256 67992c45b44d5b52e41847915c3fa3b8a275486029f360b6a0207355a31ff350)
- Counts: meals=494, computed=266, skipped_overlap=219, skipped_baseline=3, skipped_gap=6, settled=189, did_not_settle=77, no_rise=20, skipped=228
- Gates: PASS every-meal-has-metrics-or-reason — 494 of 494; PASS not-mostly-skipped — 228 of 494 skipped (METRICS.md: revisit the rule if most are skipped)
- Outputs: data/work/glucotrace.sqlite (metrics table)
- Report: reports/compute-metrics-2026-12-19T16-41-56.865Z.md

## 2026-12-19T16:43:49Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: f33d3a8
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=101, text_files_scanned=98, json_files_checked=1, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T16-43-49.314Z.md

## 2026-12-19T16:53:14Z — export-handcheck (ok)
- Command: `tsx scripts/export-handcheck.ts`
- Commit: a8dbb72
- Duration: 0.0 s
- Inputs: data/work/glucotrace.sqlite (sha256 f080187179259f9c7dc9a71fa9983b2b9863c63efa6b8b2f2a7ed1623f5ea36f)
- Counts: meals_exported=10, readings_exported=409
- Gates: PASS ten-meals — 10 meals
- Outputs: eval/handcheck, eval/hand_checks.json
- Report: reports/export-handcheck-2026-12-19T16-53-14.848Z.md
- Note: meals: 61, 411, 325, 453, 167, 112, 494, 278, 226, 365

## 2026-12-19T18:19:40Z — eval-handcheck (ok)
- Command: `tsx scripts/eval-handcheck.ts`
- Commit: 65ad40a
- Duration: 0.0 s
- Inputs: eval/hand_checks.json (sha256 d8f12a2f94613827b9cc144e8748d8c5c348dab7919c4051404359c0eeabcf5f); eval/handcheck/meals.json (sha256 f0a1ae862a8786504d843deafc842be31e95fafcb7b3c4034161be6cf630a10f)
- Counts: meals=10, passed=10, failed=0
- Gates: PASS all-ten-match — 10 of 10
- Outputs: output/handcheck-results.json
- Report: reports/eval-handcheck-2026-12-19T18-19-40.088Z.md

## 2026-12-19T18:21:26Z — check (failed)
- Command: `tsx scripts/check.ts`
- Commit: f6a14b7
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=121, text_files_scanned=118, json_files_checked=2, findings=5
- Gates: PASS privacy; PASS no-key; FAIL honesty — 5 finding(s)
- Outputs: none
- Report: reports/check-2026-12-19T18-21-26.306Z.md
- Note: honesty: output/handcheck-results.json — results[0].code.settle: number field(s) minutes, readingId without "source"
- Note: honesty: output/handcheck-results.json — results[2].code.settle: number field(s) minutes, readingId without "source"
- Note: honesty: output/handcheck-results.json — results[3].code.settle: number field(s) minutes, readingId without "source"
- Note: honesty: output/handcheck-results.json — results[5].code.settle: number field(s) minutes, readingId without "source"
- Note: honesty: output/handcheck-results.json — results[8].code.settle: number field(s) minutes, readingId without "source"

## 2026-12-19T18:23:45Z — eval-handcheck (ok)
- Command: `tsx scripts/eval-handcheck.ts`
- Commit: 760f82d
- Duration: 0.0 s
- Inputs: eval/hand_checks.json (sha256 d8f12a2f94613827b9cc144e8748d8c5c348dab7919c4051404359c0eeabcf5f); eval/handcheck/meals.json (sha256 f0a1ae862a8786504d843deafc842be31e95fafcb7b3c4034161be6cf630a10f)
- Counts: meals=10, passed=10, failed=0
- Gates: PASS all-ten-match — 10 of 10
- Outputs: output/handcheck-results.json
- Report: reports/eval-handcheck-2026-12-19T18-23-45.681Z.md

## 2026-12-19T18:23:46Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 760f82d
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=124, text_files_scanned=121, json_files_checked=2, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T18-23-46.216Z.md

## 2026-12-19T20:14:57Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: a329cf5
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=126, text_files_scanned=123, json_files_checked=2, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-14-57.931Z.md

## 2026-12-19T20:16:27Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: cc61327
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=129, text_files_scanned=126, json_files_checked=2, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-16-27.668Z.md

## 2026-12-19T20:19:29Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode live --limit 3`
- Commit: cc6dc72
- Duration: 12.6 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 missing)
- Counts: computed_meals=11, called=3, parse_errors=0, recorded_total=3
- Gates: PASS every-reply-parsed — 0 of 3 failed to parse
- Outputs: data/fixtures/explanations.json
- Report: reports/explain-2026-12-19T20-19-29.713Z.md

## 2026-12-19T20:19:30Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode replay`
- Commit: cc6dc72
- Duration: 0.0 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 e44d9c8c39b59092295260cc1ad756aff8014e4cb695faab65f88f1ed58c1c56)
- Counts: recordings=3, drift=0, old_prompt=0, unparsed=0
- Gates: PASS has-recordings — 3 recordings; PASS facts-unchanged — none; PASS prompt-unchanged — 0 recorded with an older prompt; PASS all-parsed — 0 unparsed
- Outputs: none
- Report: reports/explain-2026-12-19T20-19-30.264Z.md

## 2026-12-19T20:21:27Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: cc6dc72
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=130, text_files_scanned=127, json_files_checked=2, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-21-27.566Z.md

## 2026-12-19T20:21:57Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode live --limit 3`
- Commit: 951eaa9
- Duration: 11.6 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 e44d9c8c39b59092295260cc1ad756aff8014e4cb695faab65f88f1ed58c1c56)
- Counts: computed_meals=11, called=3, parse_errors=0, recorded_total=3
- Gates: PASS every-reply-parsed — 0 of 3 failed to parse
- Outputs: data/fixtures/explanations.json
- Report: reports/explain-2026-12-19T20-21-57.837Z.md

## 2026-12-19T20:21:58Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode replay`
- Commit: 951eaa9
- Duration: 0.0 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 25fed4dcd75d2f78af56e4ef968e66cd5fe3b97c03bd53bd1be332d20ea85c89)
- Counts: recordings=3, drift=0, old_prompt=0, unparsed=0
- Gates: PASS has-recordings — 3 recordings; PASS facts-unchanged — none; PASS prompt-unchanged — 0 recorded with an older prompt; PASS all-parsed — 0 unparsed
- Outputs: none
- Report: reports/explain-2026-12-19T20-21-58.361Z.md

## 2026-12-19T20:23:19Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 951eaa9
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=139, text_files_scanned=136, json_files_checked=2, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-23-19.300Z.md

## 2026-12-19T20:32:33Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: a21e571
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 25fed4dcd75d2f78af56e4ef968e66cd5fe3b97c03bd53bd1be332d20ea85c89)
- Counts: checked=3, passed=3, failed=0, warnings=2
- Gates: PASS has-recordings — 3 recordings; PASS all-recordings-pass — 3 of 3 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-19T20-32-33.665Z.md

## 2026-12-19T20:32:54Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: a21e571
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=142, text_files_scanned=139, json_files_checked=3, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-32-54.330Z.md

## 2026-12-19T20:34:43Z — eval-planted (ok)
- Command: `tsx scripts/eval-planted.ts`
- Commit: d1ed3b9
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 25fed4dcd75d2f78af56e4ef968e66cd5fe3b97c03bd53bd1be332d20ea85c89)
- Counts: planted=27, caught=27, missed=0, known_miss_plants=3
- Gates: PASS every-planted-error-caught — 27 of 27 caught
- Outputs: output/planted-results.json
- Report: reports/eval-planted-2026-12-19T20-34-43.393Z.md
- Note: 3 cause-in-other-words plants: the word list is not expected to catch these (docs/EXPLAINER.md, Limit)

## 2026-12-19T20:35:27Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: d1ed3b9
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=148, text_files_scanned=145, json_files_checked=4, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-35-27.427Z.md

## 2026-12-19T20:36:55Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode live`
- Commit: 3cfc987
- Duration: 43.3 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 25fed4dcd75d2f78af56e4ef968e66cd5fe3b97c03bd53bd1be332d20ea85c89)
- Counts: computed_meals=11, called=11, parse_errors=0, recorded_total=11
- Gates: PASS every-reply-parsed — 0 of 11 failed to parse
- Outputs: data/fixtures/explanations.json
- Report: reports/explain-2026-12-19T20-36-55.012Z.md

## 2026-12-19T20:36:55Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode replay`
- Commit: 3cfc987
- Duration: 0.0 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: recordings=11, drift=0, old_prompt=0, unparsed=0
- Gates: PASS has-recordings — 11 recordings; PASS facts-unchanged — none; PASS prompt-unchanged — 0 recorded with an older prompt; PASS all-parsed — 0 unparsed
- Outputs: none
- Report: reports/explain-2026-12-19T20-36-55.537Z.md

## 2026-12-19T20:36:56Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 3cfc987
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: checked=11, passed=11, failed=0, warnings=5
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-19T20-36-56.058Z.md

## 2026-12-19T20:37:48Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 3cfc987
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=154, text_files_scanned=151, json_files_checked=4, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-37-48.535Z.md

## 2026-12-19T20:38:01Z — export-review (ok)
- Command: `tsx scripts/export-review.ts`
- Commit: 40c83f9
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: recordings=11, sentences=33
- Gates: PASS at-least-30-sentences — 33 sentences
- Outputs: eval/review/review.json
- Report: reports/export-review-2026-12-19T20-38-01.109Z.md

## 2026-12-19T20:38:01Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 40c83f9
- Duration: 0.0 s
- Inputs: none
- Counts: tracked_files=158, text_files_scanned=155, json_files_checked=4, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-19T20-38-01.660Z.md

## 2026-12-20T01:36:23Z — eval-review (ok)
- Command: `tsx scripts/eval-review.ts`
- Commit: a3f95c1
- Duration: 0.0 s
- Inputs: eval/review/review.json (sha256 5cd200e65d629c449533d6f1d51ae0efe390b18ffcf7b5203074fd876c9e3c44); data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); output/verify-results.json (sha256 b1fb54b2125b6a94e81cfc92f14120ea5765a9bbab9a697cf23b00300344dea9)
- Counts: reviewed=33, accurate=33, misleading=0, wrong=0, verifier_passed_sentences=33, flagged_after_verifier_pass=0
- Gates: PASS every-sentence-has-verdict — 0 missing or invalid; PASS at-least-30-reviewed — 33 reviewed; PASS flagged-have-notes — 0 flagged without a note; PASS review-matches-recordings — 0 stale, 0 unreviewed
- Outputs: output/review-results.json
- Report: reports/eval-review-2026-12-20T01-36-23.763Z.md

## 2026-12-20T01:36:43Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: a3f95c1
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=164, text_files_scanned=161, json_files_checked=5, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T01-36-43.529Z.md

## 2026-12-20T01:43:36Z — plausibility (ok)
- Command: `tsx scripts/plausibility.ts`
- Commit: f76d89b
- Duration: 0.0 s
- Inputs: data/work/glucotrace.sqlite (sha256 f080187179259f9c7dc9a71fa9983b2b9863c63efa6b8b2f2a7ed1623f5ea36f)
- Counts: audited=266, flagged=0
- Gates: PASS has-computed-meals — 266 computed meals; PASS no-implausible-values — 0 flagged
- Outputs: output/plausibility-results.json
- Report: reports/plausibility-2026-12-20T01-43-36.905Z.md

## 2026-12-20T01:44:16Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: f76d89b
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=168, text_files_scanned=165, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T01-44-16.514Z.md

## 2026-12-20T01:47:05Z — verify-explanations (failed)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 405a72eae55856c4460530c9b6dd7f19a4c31c8387909980f551c375623d8b67)
- Counts: checked=11, passed=10, failed=1, warnings=6
- Gates: PASS has-recordings — 11 recordings; FAIL all-recordings-pass — 10 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T01-47-05.933Z.md

## 2026-12-20T01:47:25Z — explain (failed)
- Command: `tsx scripts/explain.ts --mode replay`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 1e7bd186c8d7697422c0c9996c179a4e5c9902c9c152c7185fb407b5d9e30f0a)
- Counts: recordings=11, drift=1, old_prompt=0, unparsed=0
- Gates: PASS has-recordings — 11 recordings; FAIL facts-unchanged — CGMacros-004 2023-09-12T13:29; PASS prompt-unchanged — 0 recorded with an older prompt; PASS all-parsed — 0 unparsed
- Outputs: none
- Report: reports/explain-2026-12-20T01-47-25.380Z.md

## 2026-12-20T01:47:40Z — plausibility (failed)
- Command: `tsx scripts/plausibility.ts`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/work/glucotrace.sqlite (sha256 missing)
- Counts: none
- Gates: none
- Outputs: none
- Report: reports/plausibility-2026-12-20T01-47-40.852Z.md
- Note: crashed: data/work/glucotrace.sqlite not found: run pnpm ingest and pnpm metrics first

## 2026-12-20T01:48:11Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: checked=11, passed=11, failed=0, warnings=5
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T01-48-11.977Z.md

## 2026-12-20T01:49:44Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 7483eaf
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=174, text_files_scanned=171, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T01-49-44.802Z.md

## 2026-12-20T01:49:49Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode replay`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: recordings=11, drift=0, old_prompt=0, unparsed=0
- Gates: PASS has-recordings — 11 recordings; PASS facts-unchanged — none; PASS prompt-unchanged — 0 recorded with an older prompt; PASS all-parsed — 0 unparsed
- Outputs: none
- Report: reports/explain-2026-12-20T01-49-49.260Z.md

## 2026-12-20T01:49:49Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: checked=11, passed=11, failed=0, warnings=5
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T01-49-49.756Z.md

## 2026-12-20T01:49:50Z — eval-planted (ok)
- Command: `tsx scripts/eval-planted.ts`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: planted=99, caught=99, missed=0, known_miss_plants=11
- Gates: PASS every-planted-error-caught — 99 of 99 caught
- Outputs: output/planted-results.json
- Report: reports/eval-planted-2026-12-20T01-49-50.292Z.md
- Note: 11 cause-in-other-words plants: the word list is not expected to catch these (docs/EXPLAINER.md, Limit)

## 2026-12-20T01:49:50Z — eval-review (ok)
- Command: `tsx scripts/eval-review.ts`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: eval/review/review.json (sha256 5cd200e65d629c449533d6f1d51ae0efe390b18ffcf7b5203074fd876c9e3c44); data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); output/verify-results.json (sha256 b1fb54b2125b6a94e81cfc92f14120ea5765a9bbab9a697cf23b00300344dea9)
- Counts: reviewed=33, accurate=33, misleading=0, wrong=0, verifier_passed_sentences=33, flagged_after_verifier_pass=0
- Gates: PASS every-sentence-has-verdict — 0 missing or invalid; PASS at-least-30-reviewed — 33 reviewed; PASS flagged-have-notes — 0 flagged without a note; PASS review-matches-recordings — 0 stale, 0 unreviewed
- Outputs: output/review-results.json
- Report: reports/eval-review-2026-12-20T01-49-50.797Z.md

## 2026-12-20T01:49:51Z — plausibility (ok)
- Command: `tsx scripts/plausibility.ts`
- Commit: 7483eaf
- Duration: 0.0 s
- Inputs: data/work/glucotrace.sqlite (sha256 f080187179259f9c7dc9a71fa9983b2b9863c63efa6b8b2f2a7ed1623f5ea36f)
- Counts: audited=266, flagged=0
- Gates: PASS has-computed-meals — 266 computed meals; PASS no-implausible-values — 0 flagged
- Outputs: output/plausibility-results.json
- Report: reports/plausibility-2026-12-20T01-49-51.313Z.md

## 2026-12-20T01:52:19Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 2ca1604
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=185, text_files_scanned=182, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T01-52-19.450Z.md

## 2026-12-20T02:03:22Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: e041104
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=187, text_files_scanned=184, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-03-22.486Z.md

## 2026-12-20T02:04:00Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 9135a58
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=187, text_files_scanned=184, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-04-00.117Z.md

## 2026-12-20T02:06:59Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 7bd5299
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=188, text_files_scanned=185, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-06-59.909Z.md

## 2026-12-20T02:07:16Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 7bd5299
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=188, text_files_scanned=185, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-07-16.640Z.md

## 2026-12-20T02:10:05Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: aa25e14
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=192, text_files_scanned=189, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-10-05.204Z.md

## 2026-12-20T02:11:16Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 5e68c32
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=193, text_files_scanned=190, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-11-16.565Z.md

## 2026-12-20T02:14:13Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 6632bce
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=195, text_files_scanned=192, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-14-13.283Z.md

## 2026-12-20T02:24:20Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 1f1a365
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=195, text_files_scanned=192, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-24-20.411Z.md

## 2026-12-20T02:27:52Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 738b184
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=195, text_files_scanned=192, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-27-52.602Z.md

## 2026-12-20T02:35:24Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 5aa1b3b
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=198, text_files_scanned=195, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-35-24.735Z.md

## 2026-12-20T02:37:37Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: e768b22
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=198, text_files_scanned=195, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-37-37.083Z.md

## 2026-12-20T02:39:19Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: b264df1
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=198, text_files_scanned=195, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-39-19.779Z.md

## 2026-12-20T02:49:39Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 9d3d920
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=201, text_files_scanned=198, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-49-39.449Z.md

## 2026-12-20T02:53:16Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 92a3b77
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=201, text_files_scanned=198, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-53-16.593Z.md

## 2026-12-20T02:55:05Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 92a3b77
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=201, text_files_scanned=198, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T02-55-05.176Z.md

## 2026-12-20T03:06:29Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: a7f75cc
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=204, text_files_scanned=201, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T03-06-29.848Z.md

## 2026-12-20T03:10:01Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 2271c09
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=204, text_files_scanned=201, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T03-10-01.843Z.md

## 2026-12-20T03:53:39Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 5a11153
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=207, text_files_scanned=203, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T03-53-39.627Z.md

## 2026-12-20T03:53:52Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: c2ed39d
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=208, text_files_scanned=204, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T03-53-52.704Z.md

## 2026-12-20T04:52:46Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 3eb6772
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=210, text_files_scanned=206, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T04-52-46.422Z.md

## 2026-12-20T04:53:23Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode live --limit 1`
- Commit: 3eb6772
- Duration: 4.9 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: computed_meals=11, called=1, parse_errors=0, recorded_total=11
- Gates: PASS every-reply-parsed — 0 of 1 failed to parse
- Outputs: data/fixtures/explanations.json
- Report: reports/explain-2026-12-20T04-53-23.589Z.md

## 2026-12-20T04:53:37Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 3eb6772
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 2190757d48cf9cd23bd287c0ca3ef6c3c0dc085df8e529235b302c6924d18de0)
- Counts: checked=11, passed=11, failed=0, warnings=4
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T04-53-37.614Z.md

## 2026-12-20T04:54:05Z — verify-explanations (failed)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 3eb6772
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 61ac28841ea1bd4318bcb9de4d2d1b0cac55e40c85cb9de9065783f3da8d2a62)
- Counts: checked=11, passed=10, failed=1, warnings=5
- Gates: PASS has-recordings — 11 recordings; FAIL all-recordings-pass — 10 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T04-54-05.834Z.md

## 2026-12-20T04:54:26Z — eval-planted (failed)
- Command: `tsx scripts/eval-planted.ts`
- Commit: 3eb6772
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 61ac28841ea1bd4318bcb9de4d2d1b0cac55e40c85cb9de9065783f3da8d2a62)
- Counts: planted=99, caught=98, missed=1, known_miss_plants=11
- Gates: FAIL every-planted-error-caught — 98 of 99 caught; missed: CGMacros-004 2023-09-12T09:52 too-long
- Outputs: output/planted-results.json
- Report: reports/eval-planted-2026-12-20T04-54-26.377Z.md
- Note: 11 cause-in-other-words plants: the word list is not expected to catch these (docs/EXPLAINER.md, Limit)

## 2026-12-20T04:56:46Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 3eb6772
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: checked=11, passed=11, failed=0, warnings=5
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T04-56-46.528Z.md

## 2026-12-20T04:56:47Z — eval-planted (ok)
- Command: `tsx scripts/eval-planted.ts`
- Commit: 3eb6772
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: planted=99, caught=99, missed=0, known_miss_plants=11
- Gates: PASS every-planted-error-caught — 99 of 99 caught
- Outputs: output/planted-results.json
- Report: reports/eval-planted-2026-12-20T04-56-47.052Z.md
- Note: 11 cause-in-other-words plants: the word list is not expected to catch these (docs/EXPLAINER.md, Limit)

## 2026-12-20T05:00:22Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 4823354
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=217, text_files_scanned=213, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T05-00-22.150Z.md

## 2026-12-20T05:00:56Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode live --limit 1`
- Commit: 4823354
- Duration: 4.1 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: computed_meals=11, called=1, parse_errors=0, recorded_total=11
- Gates: PASS every-reply-parsed — 0 of 1 failed to parse
- Outputs: data/fixtures/explanations.json
- Report: reports/explain-2026-12-20T05-00-56.026Z.md

## 2026-12-20T05:01:13Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 4823354
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 f96691edbf76dbce130461e98b5401334fb3877a8f59c07a84f3ccabd2c6a0bf)
- Counts: checked=11, passed=11, failed=0, warnings=4
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T05-01-13.000Z.md

## 2026-12-20T05:01:41Z — verify-explanations (failed)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 4823354
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 33a95659180e6148862f07f6699647da510b3c95a883d4c46e14efbdee398796)
- Counts: checked=11, passed=10, failed=1, warnings=5
- Gates: PASS has-recordings — 11 recordings; FAIL all-recordings-pass — 10 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T05-01-41.037Z.md

## 2026-12-20T05:02:03Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 4823354
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: checked=11, passed=11, failed=0, warnings=5
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T05-02-03.041Z.md

## 2026-12-20T05:02:10Z — eval-planted (ok)
- Command: `tsx scripts/eval-planted.ts`
- Commit: 4823354
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: planted=99, caught=99, missed=0, known_miss_plants=11
- Gates: PASS every-planted-error-caught — 99 of 99 caught
- Outputs: output/planted-results.json
- Report: reports/eval-planted-2026-12-20T05-02-10.904Z.md
- Note: 11 cause-in-other-words plants: the word list is not expected to catch these (docs/EXPLAINER.md, Limit)

## 2026-12-20T17:42:09Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: dcd3d10
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=223, text_files_scanned=219, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T17-42-09.683Z.md

## 2026-12-20T17:42:33Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: dcd3d10
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=223, text_files_scanned=219, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T17-42-33.189Z.md

## 2026-12-20T18:01:21Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 0052ee9
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=225, text_files_scanned=221, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T18-01-21.739Z.md

## 2026-12-20T18:01:56Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode live --limit 1`
- Commit: 0052ee9
- Duration: 5.2 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: computed_meals=11, called=1, parse_errors=0, recorded_total=11
- Gates: PASS every-reply-parsed — 0 of 1 failed to parse
- Outputs: data/fixtures/explanations.json
- Report: reports/explain-2026-12-20T18-01-56.347Z.md

## 2026-12-20T18:02:01Z — explain (ok)
- Command: `tsx scripts/explain.ts --mode replay`
- Commit: 0052ee9
- Duration: 0.0 s
- Inputs: data/fixtures/cgmacros-fixture.json (sha256 0fc1df7a8bbcd7cce4d17d038cbb9c688d517f0657d29e702991f539fe3ca31e); data/fixtures/explanations.json (sha256 91d83da3924a65e7d8c297db9942fc18406ca1b9acd5140d53b790ccd47d46e9)
- Counts: recordings=11, drift=0, old_prompt=0, unparsed=0
- Gates: PASS has-recordings — 11 recordings; PASS facts-unchanged — none; PASS prompt-unchanged — 0 recorded with an older prompt; PASS all-parsed — 0 unparsed
- Outputs: none
- Report: reports/explain-2026-12-20T18-02-01.412Z.md

## 2026-12-20T18:02:11Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 0052ee9
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 91d83da3924a65e7d8c297db9942fc18406ca1b9acd5140d53b790ccd47d46e9)
- Counts: checked=11, passed=11, failed=0, warnings=4
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T18-02-11.804Z.md

## 2026-12-20T18:02:35Z — verify-explanations (failed)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 0052ee9
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 27847139a8f5389f148cc0c754a15aa229ceb36a8b4dd88a2a5cb419e6a41a0c)
- Counts: checked=11, passed=10, failed=1, warnings=5
- Gates: PASS has-recordings — 11 recordings; FAIL all-recordings-pass — 10 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T18-02-35.628Z.md

## 2026-12-20T18:02:58Z — verify-explanations (ok)
- Command: `tsx scripts/verify-explanations.ts`
- Commit: 0052ee9
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: checked=11, passed=11, failed=0, warnings=5
- Gates: PASS has-recordings — 11 recordings; PASS all-recordings-pass — 11 of 11 pass
- Outputs: output/verify-results.json
- Report: reports/verify-explanations-2026-12-20T18-02-58.957Z.md

## 2026-12-20T18:03:12Z — eval-planted (ok)
- Command: `tsx scripts/eval-planted.ts`
- Commit: 0052ee9
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103)
- Counts: planted=99, caught=99, missed=0, known_miss_plants=11
- Gates: PASS every-planted-error-caught — 99 of 99 caught
- Outputs: output/planted-results.json
- Report: reports/eval-planted-2026-12-20T18-03-12.062Z.md
- Note: 11 cause-in-other-words plants: the word list is not expected to catch these (docs/EXPLAINER.md, Limit)

## 2026-12-20T19:05:15Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 7cedcbe
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=232, text_files_scanned=228, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T19-05-15.026Z.md

## 2026-12-20T19:41:51Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 249f961
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=233, text_files_scanned=229, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T19-41-51.699Z.md

## 2026-12-20T19:42:38Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: ace2211
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=233, text_files_scanned=229, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T19-42-38.012Z.md

## 2026-12-20T19:45:24Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 1ac998f
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=235, text_files_scanned=231, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T19-45-24.781Z.md

## 2026-12-20T19:50:30Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 125336b
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=236, text_files_scanned=232, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T19-50-30.986Z.md

## 2026-12-20T19:51:27Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 55ad18f
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=237, text_files_scanned=233, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T19-51-27.843Z.md

## 2026-12-20T19:52:10Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 2c2a96b
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=237, text_files_scanned=233, json_files_checked=6, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-20T19-52-10.573Z.md
## 2026-12-21T03:14:23Z — judge-baseline (failed)
- Command: `tsx scripts/judge-baseline.ts`
- Commit: 86dd2b5
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); data/fixtures/judge-baseline.json (sha256 missing)
- Counts: items_total=121, items_judged=0, plants_judged=0, verifier_caught=0, judge_caught=0, originals_judged=0, judge_rejected_originals=0, disagreements=0
- Gates: FAIL has-recordings — 0 of 11 batches recorded; PASS recordings-unchanged — none; PASS all-parsed — 0 unparsed
- Outputs: output/judge-baseline-results.json
- Report: reports/judge-baseline-2026-12-21T03-14-23.512Z.md
- Note: 121 of 121 items not judged yet

## 2026-12-21T03:14:56Z — judge-baseline (ok)
- Command: `tsx scripts/judge-baseline.ts --mode live --limit 2`
- Commit: 86dd2b5
- Duration: 26.2 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); data/fixtures/judge-baseline.json (sha256 missing)
- Counts: called=2, parse_errors=0, recorded_batches=2, total_batches=11
- Gates: PASS every-reply-parsed — 0 of 2 failed to parse
- Outputs: data/fixtures/judge-baseline.json
- Report: reports/judge-baseline-2026-12-21T03-14-56.053Z.md

## 2026-12-21T03:14:56Z — judge-baseline (ok)
- Command: `tsx scripts/judge-baseline.ts`
- Commit: 86dd2b5
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); data/fixtures/judge-baseline.json (sha256 3e7928db479319fe23d3d9096e2358bdd167562f1c9598f9e6b3895e83136c9c)
- Counts: items_total=121, items_judged=22, plants_judged=20, verifier_caught=18, judge_caught=20, originals_judged=2, judge_rejected_originals=0, disagreements=2
- Gates: PASS has-recordings — 2 of 11 batches recorded; PASS recordings-unchanged — none; PASS all-parsed — 0 unparsed
- Outputs: output/judge-baseline-results.json
- Report: reports/judge-baseline-2026-12-21T03-14-56.628Z.md
- Note: 99 of 121 items not judged yet

## 2026-12-21T03:15:19Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 86dd2b5
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=237, text_files_scanned=233, json_files_checked=7, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-21T03-15-19.167Z.md

## 2026-12-21T03:40:19Z — judge-baseline (ok)
- Command: `tsx scripts/judge-baseline.ts --mode live --limit 9`
- Commit: 3091efc
- Duration: 114.1 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); data/fixtures/judge-baseline.json (sha256 3e7928db479319fe23d3d9096e2358bdd167562f1c9598f9e6b3895e83136c9c)
- Counts: called=9, parse_errors=0, recorded_batches=11, total_batches=11
- Gates: PASS every-reply-parsed — 0 of 9 failed to parse
- Outputs: data/fixtures/judge-baseline.json
- Report: reports/judge-baseline-2026-12-21T03-40-19.923Z.md

## 2026-12-21T03:40:20Z — judge-baseline (ok)
- Command: `tsx scripts/judge-baseline.ts`
- Commit: 3091efc
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); data/fixtures/judge-baseline.json (sha256 1b50af5726c18cb609a3b302a718308243ebc39c3e79627182b71487cf09232c)
- Counts: items_total=121, items_judged=121, plants_judged=110, verifier_caught=99, judge_caught=110, originals_judged=11, judge_rejected_originals=0, disagreements=11
- Gates: PASS has-recordings — 11 of 11 batches recorded; PASS recordings-unchanged — none; PASS all-parsed — 0 unparsed
- Outputs: output/judge-baseline-results.json
- Report: reports/judge-baseline-2026-12-21T03-40-20.430Z.md
- Note: all items judged

## 2026-12-21T03:41:18Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 3091efc
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=239, text_files_scanned=235, json_files_checked=7, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-21T03-41-18.879Z.md

## 2026-12-21T03:41:24Z — judge-baseline (ok)
- Command: `tsx scripts/judge-baseline.ts`
- Commit: 3091efc
- Duration: 0.0 s
- Inputs: data/fixtures/explanations.json (sha256 b067b2957c6a31a6893c2731eb703f4992f4cfb209fc056f6de1c43947a91103); data/fixtures/judge-baseline.json (sha256 1b50af5726c18cb609a3b302a718308243ebc39c3e79627182b71487cf09232c)
- Counts: items_total=121, items_judged=121, plants_judged=110, verifier_caught=99, judge_caught=110, originals_judged=11, judge_rejected_originals=0, disagreements=11
- Gates: PASS has-recordings — 11 of 11 batches recorded; PASS recordings-unchanged — none; PASS all-parsed — 0 unparsed
- Outputs: output/judge-baseline-results.json
- Report: reports/judge-baseline-2026-12-21T03-41-24.347Z.md
- Note: all items judged

## 2026-12-21T03:48:05Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 3091efc
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=239, text_files_scanned=235, json_files_checked=7, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-21T03-48-05.627Z.md

## 2026-12-21T03:48:31Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: e6d234f
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=239, text_files_scanned=235, json_files_checked=7, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-21T03-48-31.915Z.md

## 2026-12-21T03:55:26Z — check (ok)
- Command: `tsx scripts/check.ts`
- Commit: 74ca05a
- Duration: 0.1 s
- Inputs: none
- Counts: tracked_files=255, text_files_scanned=251, json_files_checked=7, findings=0
- Gates: PASS privacy; PASS no-key; PASS honesty
- Outputs: none
- Report: reports/check-2026-12-21T03-55-26.131Z.md
