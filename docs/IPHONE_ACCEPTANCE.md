# iPhone acceptance — local trainer workspace
Candidate only; no native build installed or claimed passed. Use one clean synthetic workspace, same candidate commit that passes CI. Never restore a test backup over real trainer records. No production service, account deletion endpoint, paid plan or publication authorized.

| Gate | Physical acceptance evidence required |
| --- | --- |
| Install and launch | Record commit, iOS/device, build type, Expo SDK, launch mode; cold launch twice, no crash, offline workspace. |
| Safe areas and navigation | Compact portrait phone, notch/home indicator, TRAINOTE. header, all five tabs and settings, back gestures. Light/dark/system and large Dynamic Type; no clipped controls. |
| Keyboard and forms | Missing client scroll, invalid date, late exercise row; keyboard focus on weight, reps, notes and multiline import; keyboard dismiss, save footer reachable, no hidden field. |
| Directory and journal | Ten synthetic clients, online/offline, search, archive/restore, selected client preserved, no history leakage. Record grouped and separate sets, repeat workout, apply reusable template (no private weights/notes), background and relaunch unfinished drafts. |
| Calendar and blocks | Personal/split/group, repeat, overlap warning, reschedule, cancel/no-show and automatic completion; verify both participants' balances and reversal. |
| Native alerts | Request/deny/revoke permission, local reminder content contains no client names, countdown alert on locked device, adjust/cancel timer, no stale reminders after workspace exit. Apple Watch forwarding only if paired. |
| Import and export | TXT/MD/CSV/TSV/XLSX/ICS file chooser in disposable workspace; validate preview, duplicate/ambiguous rows, cancel, restore wrong key and correct key. Test encrypted share and cold restore only if development flag and supported native build are enabled; record unsupported items rather than claim success. |
| Offline reliability | Airplane mode, kill/restart, data and theme persistence, interruption mid-edit, controlled error states; no real auth until separate staging validation. |
| Account features | Real sign-in/recovery/owner separation and hard deletion require separate staging environment and explicit consent; staged native deletion is not a public production feature. |

## Decision
P0 data loss/leakage/crash or P1 unusable main workflow blocks acceptance. Capture screenshots, exact steps, expected/observed behavior, severity and build ID, without client personal data or keys. Re-test fixed issues in a new candidate. Browser screenshots and iOS JavaScript bundle are not a native build or physical acceptance. Commercial release remains separate, including sync, deployment, privacy, billing and store requirements.
