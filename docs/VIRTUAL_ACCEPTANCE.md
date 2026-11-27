# Virtual acceptance — Trainote
Baseline: 8f46e2e, 167/167 tests, 6/6 verification checks, all six CI jobs green, Expo Doctor 20/20. Desktop Chromium browser smoke passed after design iteration 3. Moderate dependency advisory remains.
 
## New browser scenario (pending execution)
Runs after the original desktop scenario in the same isolated synthetic Chromium profile. Two client histories must remain separate; block with eight sessions created; tomorrow split requires two participants, validates missing participant, cancellation must preserve balance. Actual theme persistence, mobile navigation and header touch bounds, sticky save on compact viewport checked. Captures actual rendered web screenshots at 390×844 and 320×568, dark/light, for home, clients, journal, calendar, blocks, editor, settings and analytics. CI artifact retains screenshots for seven days. No real data, auth, key screen or production access; do not publish screenshots of recovery credentials.
 
## Limits and next steps
Browser emulation is not native iOS: keyboard, swipe, status/navigation safe areas, notifications, sharing and cold restore/deletion require real-device acceptance. Current browser scenario checks future/cancelled event balance; elapsed completed debit/reversal are still covered by the existing SQLite tests, not this browser path. Visual snapshots are review evidence, not pixel-level golden comparisons. Run and review results before marking virtual acceptance complete. No dependencies or database changes; no master merge.
