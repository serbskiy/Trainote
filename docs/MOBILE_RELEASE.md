# Mobile-first release — 26.11.2026
Decision: finish the trainer's iPhone workflow first; one acceptance build, not per-commit device tests. PC, server sync and commercialization are later milestones, not mobile release requirements. Keep existing data and account boundaries intact.
## Gap audit
| Area | Current state | Required before mobile acceptance | Candidate |
| --- | --- | --- | --- |
| Journal | Grouped/individual sets, notes, copy workout in candidate | Reusable routines, real exercise units and rest timer, persistent draft and reliable keyboard navigation | Ischys MIT patterns; Expo Notifications |
| Templates | New candidate with SQLite, save/apply/delete and v3 backup | Test same-account reuse, no leakage of client weights/notes; editing via save-as | Ischys routines |
| Exercise catalogue | 85 localized entries, free text | Larger offline library, custom exercises and aliases, consistent IDs | Free Exercise DB pinned JSON; Ischys custom exercise workflow |
| Calendar and blocks | Calendar and reconciliation, close block | Safe block edit/renewal, no duplicate debits, upcoming/expiry on home | Existing Wix Calendar + SQLite rules |
| Trainer analytics | New candidate tab, 7/30 days | Validate real values, empty/error states, filters | Existing RN UI, charts candidate separately |
| Progress | Best load, volume and reps candidate | Distinguish equipment, kg/lb/bodyweight/assistance; only compatible numeric series | Victory Native XL candidate after SDK compatibility |
| Import | Notes, Google Sheets public CSV, copied cells | Preview editing, multi-format safe parsing, local XLSX/CSV/ICS, private Sheets later if OAuth available | Papa Parse already used; DocumentPicker, SheetJS CE, ical.js |
| System sharing | Not wired | Receive text/file and require explicit import preview | Expo Sharing SDK 58; iOS experimental receiving limitations, standalone build |
| Notifications | Preferences only | Upcoming events, tomorrow, block expiry, rest alert; cancel/recreate on edits; no PII on lock screen by default | Expo Notifications SDK 58; Ischys rest alert pattern |
| Backup | Local JSON and file/text path | v1/v2/v3 restore, account separation, on-device file picker/sharing | Expo FileSystem and DocumentPicker |
| Account | Local per-account workspaces | Recovery flow and explicit safe legacy transfer; no automatic merge or upload | Existing Supabase auth, separate future sync |
| Watch | Not wired | Verify iOS system forwarding; native Watch companion not required for this release | iOS notification mirroring |
## Sources checked
- Ischys, MIT, revision e7adf54337b90f4a1533bbc2edaf87fe12011acd: README, TESTING.md, frontend/src/components/workout/RestBar.tsx, frontend/src/lib/restAlert.ts. Routines and per-set workflow are references; no wholesale source reuse. Rest completion uses OS-scheduled alert rather than a timer that stops when app is suspended.
- Free Exercise DB (Unlicense): https://github.com/yuhonas/free-exercise-db ; existing pinned data revision and license in docs. Images are not automatically cleared for reuse.
- Expo SDK 58 notifications: https://docs.expo.dev/versions/v58.0.0/sdk/notifications/ ; local delivery available in Expo Go, remote push requires development build.
- Expo SDK 58 sharing: https://docs.expo.dev/versions/v58.0.0/sdk/sharing/ ; incoming iOS implementation has documented limitations and native configuration.
- Document picker: https://docs.expo.dev/versions/latest/sdk/document-picker/ ; install matching SDK rather than latest arbitrary version.
- Victory Native XL: https://github.com/FormidableLabs/victory-native-xl ; Skia/Reanimated dependencies must be checked before adoption.
- SheetJS CE official source https://git.sheetjs.com/SheetJS/sheetjs ; ical.js https://github.com/kewisch/ical.js ; both candidates, not installed.
## Acceptance gates
1. Audit licenses, pin SDK-compatible dependencies with reproducible lockfile; keep native/web separate where required. No third-party transmission of client data.
2. Pure business-logic tests + SQLite round trips (including backup migration, deletion, idempotency); TypeScript, lint, Expo dependency checks, iOS bundle. Native dev/release build where required.
3. One integrated iPhone acceptance session: create clients, calendar and block, record/duplicate/template workout, rest alert on locked screen, import and edit preview, stats, backup/restore in disposable test workspace, relaunch offline. Verify Watch routing separately. No real data in CI. Browser issues tracked separately and not a reason to delay native feature development.
4. Do not call mobile full-featured or release-ready while required native modules are not implemented/tested. No paid purchase or deployment authorized by this document.

## Local notification integration candidate
Expo Notifications 58.1.9 and Sharing 58.0.23 were resolved in successful CI 45794290556; committed package-lock matches generated diff. Native reminder runtime schedules upcoming trainer sessions 15 minutes before start, next-day reminder at 20:00, block expiry the previous day at 09:00. Defaults are implementation choices, user-configurable timing still outstanding. Limits: rolling 14 days, max 48 pending schedule reminders, refreshed on foreground and committed schedule/block/import/delete/restore changes; no server, no background replenishment beyond scheduled horizon. Generic content without client names. Permission requested explicitly in settings; disabled categories cancel managed reminders, workspace exit clears managed requests. Rest timer schedules OS alert when permission exists, otherwise foreground vibration; adjustment/stop/unmount cancel old request. Wellbeing, badge and in-app notification history integration remain outstanding. Sharing installed but receiving not integrated. Native delivery, locked-device behavior and Watch forwarding require device acceptance. Previous CI 45794290502: 40/40 logic tests, TypeScript, Expo checks, iOS JS bundle passed; lint failed on Date.now in state initializer, corrected. New candidate requires full CI and device test.

## Full catalogue and local file import candidate
All 876 source IDs and names from Free Exercise DB at pinned revision f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5, merged by ID with existing localized entries and Trainote additions. Russian names ranked first, remaining source names English, groups/equipment aliases localized; no images/instructions. Offline paged picker and account-local custom exercise create/edit/delete/aliases; existing journal names are not retroactively renamed or deleted. Backup v4 includes custom catalogue and accepts v1–v3. Local CSV/TSV/TXT and TXT/MD note import via existing Expo FileSystem picker, bounded size, existing preview/validation/explicit confirmation; no data sent to external services. XLSX/ICS and incoming Share extension remain outstanding. Previous notification CI: 42/42 business tests; lint reported enum namespace resolution errors, corrected via named imports. Latest candidate needs CI and iPhone acceptance. No native notification or file picker delivery claim before device testing.
