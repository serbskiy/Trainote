# First physical iPhone feedback — 28.11.2026
Build 6578b80, unsigned IPA workflow 46058405083 succeeded, signed/installed by owner using Sideloadly on Intel iMac. Trainer screenshots show actual native app. Progress survives closing/reopening. No real-data/cloud release acceptance.
 
## Reported
1. Client create sheet dismisses unexpectedly, fields work but window does not; Cancel closes whole sheet. Other windows unexpectedly disappear. Forms including create block do not scroll. Top content overlaps Dynamic Island.
2. Block creation must require selected active client; show remaining sessions inside client list. Manual completed status did not debit.
3. Wellbeing reminder missing; permission prompt should disappear after grant; upcoming notification not delivered, configurable lead time; configurable auto completion and quick status action.
4. Date mini calendar and iPhone-like time/duration wheel. Midnight error should not require user to split an appointment; preserve one logical training/debit across midnight.
5. Templates need dedicated workspace, client-specific by default, explicit copy/share between clients; clarify create vs record workout.
6. Analytics configurable period, active/inactive clients, intro-to-paid conversion, remove misleading unspecified block status.
7. Typography consistent, date and calendar counts larger; duplicate plus removed; icon and minimal launch screen.
 
## Package 1 (pending CI and physical retest)
Full-screen bounded client modal instead of touchable overlay encompassing the form; safe area provider inside modal; flex-bounded FormScroll, initial root window metrics; interactive back gesture disabled only for editor/import/block/history screens so a swipe cannot unexpectedly pop a form. Explicit cancel remains. This is a targeted fix candidate, not proof that all native dismissals are fixed.
Block form cannot open until active client selected. Client chips locked during create/edit; per-client block shortcut and active block aggregate balance on directory cards, refreshed on focus and every minute; no fabricated balance while loading/error. Manual completed event on current/past date now counts immediately without waiting for its scheduled end; scheduled auto-completion still waits. Existing historical start/creation window, per-participant eligibility, cancellation reversal and future-date guard preserved. Test updates independent per-event reference intentionally for new behavior and adds explicit regression. If field report instead involved a noneligible kind, opt-out, block created after event, or exhausted block, exact cause not confirmed. Need UI explanation of no matching block and physical check.
Home date larger; numeric metric typography consistent, minutes separate; day-view extra plus removed (week day add retained). Other UX/analytics/reminders pending separate packages. No new dependency, schema change, Apple signing, paid cloud build, real client data, or master merge.
