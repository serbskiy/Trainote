# Functional audit checkpoint — 27.11.2026
Baseline fb4a6fa: 155/155 Node tests, 6/6 verify, all six CI jobs green, Doctor 20/20. Source: docs/SPECIFICATION.md and inspected code (not device acceptance).

## Reviewed and corrected
- Journal write boundary: import/update now validate session dates, nonempty content, numeric/ambiguous representation, units/catalog IDs and individual set consistency before touching SQLite. Existing ambiguous source lines remain supported.
- Journal editor: deletion waits behind serialized draft writes and suppresses further autosave after successful delete.
- Journal list and progress: unavailable or loading counts no longer represented as zeros; retry exposed. Import commit success is separated from history reload so a failed read does not masquerade as failed write.
- Client provider: serialize reads and mutations to prevent late refresh overwriting an acknowledged provider mutation.
- Checked presence of scoped client entry, exercise suggestions/catalog, separate client history, form keyboard handling and error anchors. Their device behavior still requires acceptance, not inferred from code.

## Remaining audit and acceptance
Inspect calendar event edit/recurrence/block consistency, imports (CSV/XLSX/ICS/Google link), reminder privacy/delivery, analytics, navigation, legacy backup replacement vs pending drafts. Explicitly test keyboard, route changes, hardware back and long lists. Native archive and deletion remain feature-gated and unaccepted on physical devices. Existing moderate dependency advisory not ignored, but no incompatible force update. Cloud sync, actual payments, production deployment and incoming share extension remain open. No real data or master changes. This is a partial source audit, not a complete release audit.
