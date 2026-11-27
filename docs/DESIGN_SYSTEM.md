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
