# Trainote design system — iteration 1
Baseline 1be026c: 165/165 tests, 6/6 verify, all six jobs green, Expo Doctor 20/20. Functional scope frozen for UX work; bug fixes only unless agreed. Graphite/violet dark default, light and system modes retained. No new dependencies, system font.
 
## Decisions
- Neutral layered surfaces and thin borders, violet for primary actions; semantic green/amber/red for state, not decoration.
- Shared typography and 44-point minimum shared button height; selected input focus border, accessible button label/busy state, badge line-height fix, avatar foreground selected by luminance.
- Bottom navigation retains five routes; hides when keyboard opens, compact labels; desktop left navigation retained.
- Home prioritizes today's remaining events, recorded completion and quick workout entry; uses only existing schedule data, no fake data. Client list keeps existing actions, moves secondary controls below readable identity row; journal selection gets consistent avatars and borders.
- Calendar and detailed journal editor are next visual layouts. Preserve route names, test hooks and business logic; do not change SQLite or server in this design package.
 
## Verification
CI includes contrast pairs (4.5:1) and typography tests. This is source-level design, not a screenshot or visual acceptance. Confirm at small iPhone widths, enlarged text, light/dark, keyboard, web and screen reader; inspect navigation safe areas and touch targets. No native device, screenshot rendering or paid service used. No master merge. CI pending. Design choices provisional until owner review.

## Approved wordmark — concept 02
Owner selected TRAI in primary text color, NOTE. in existing violet accent, bold uppercase compact lettering. Shared BrandHeader sits above the five-tab navigator, retains notification/settings routes and tour anchor. No decorative or nonfunctional menu icon; existing tab navigation remains. Main tabs omit duplicate top safe area, modal/event and pushed-screen headers unchanged. System font, no new dependencies. Actual typography, safe areas and small-screen sizing need visual acceptance. Baseline 61c725a: 167/167 tests, all CI green. No database or logic changes.

## Calendar and workout entry — iteration 2
Approved TRAI NOTE. header remains unchanged. Calendar: segmented day/week/month control, collapsible jump-to-date, accessible 44-point period controls, separate time rail and status badge in list cards, bordered event save footer. Workout editor: compact header, avatar-based client selection with search for larger directories, grouped session information, numbered exercise cards and sticky save footer. Rest timer defaults to compact state, expands for preset selection, active countdown and adjustment remain visible. Existing units, catalog, grouped/individual sets, draft queue, template, save/delete logic and schedule/block semantics retained. No new packages. Device/keyboard/large-text acceptance pending, including sticky save + timer on compact screens; no actual screenshots rendered. Header CI was still running at patch preparation. No master merge.

## Journal, progress, analytics and settings — iteration 3
Baseline cb9d345: 167/167 tests, verify and both web-auth jobs and mobile/server checks passed. Web-preview failed because the calendar toggle label changed; restore the original label and preserve the same test. Editor back button now queried by accessible role instead of old visible label; client button explicitly named. Journal: compact navigation, client identity panel, segmented history/import and exercise rows. Progress: client identity, exercise search and latest recorded metric, without changing series calculation. Analytics: emphasis on completed sessions and actual recorded minutes, period switch and consistent metric cards. Settings: spacing, grouped cards, accessibility of theme radios, consistent branding. No new dependency or business logic. Browser smoke remains required; actual viewport screenshots and iPhone keyboard acceptance are pending. No master merge.
