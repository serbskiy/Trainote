# ADR 0001 — Offline synchronization (2026-11-25)
Status: PowerSync Open Edition preferred, conditional on proof of compatibility. Do not replace the current database until the acceptance gates below pass.
 
## Options
- PowerSync: Postgres replication to a local SQLite SDK on React Native and web; a durable write queue, self-hosted Open Edition. Current service and SDK licenses Apache-2.0; older service builds FSL, so pin and inspect exact artifact license. The vendor announced the service license change in November 2026. Enterprise features are excluded. The developer must implement authenticated upload and domain conflicts. Default JSON-backed views lack ordinary FK/constraint semantics; evaluate stable raw-table support, preserve the existing transactional guarantees, and never substitute the experimental Expo Go adapter (durability risk).
- RxDB: works across web/RN, but document model implies more rewrite of current relational queries and SQLite storage licensing/limits must be checked. Not preferred.
- Electric: Postgres read replication; requires separate write path and durable offline storage strategy. Not preferred.
- Custom Supabase sync: fewer infrastructure components, but difficult to correctly implement durable delivery, checkpoints, recovery, conflict handling and change feeds. Fallback only after documented blocker.
 
## Evidence
- https://powersync.com/legal/licensing-terms
- https://powersync.com/blog/moving-the-powersync-service-to-apache
- https://powersync.com/sync-postgres
- https://powersync.com/blog/checkpoint-requests-client-synced-now
- https://releases.powersync.com/announcements/expo-go-support-via-powersync-adapter-sql-js-alpha
- https://releases.powersync.com/announcements/managed-tables-for-faster-local-queries-alpha
- https://releases.powersync.com/announcements/react-native-client-sdk
- https://releases.powersync.com/announcements/powersync-js-web-client-sdk
- https://docs.expo.dev/guides/local-first/
- https://rxdb.info/articles/sqlite-sync.html
- https://docs.expo.dev/get-started/set-up-your-environment/?device=physical&mode=development-build&platform=ios
- https://developer.apple.com/programs/
 
## Implementation sequence
1. Isolated SQLite workspace acceptance in PR 12. Preserve legacy database.
2. Independent server schema/RLS for clients: no direct client writes before authenticated transaction/write contract. Test anon and cross-account denial. Keep migration in repo, apply to development Supabase after review; never reset database.
3. Build separate integration spike with pinned supported PowerSync releases, native development build and web SDK, two synthetic trainer accounts. Verify Supabase ES256 JWKS/issuer and exact claims, sync streams filtered by authenticated UUID, and server write endpoint deriving owner from verified identity. No secret/signing key in app. Pin server container digest and license. Verify resource usage and reverse-proxy streaming/HTTPS.
4. One client CRUD flow end to end, offline restart, simultaneous edits, delete vs edit, retries, logout and account isolation; confirm expired-session offline policy and explicit old database migration. Backend writes must be idempotent and atomic; conflict policy cannot silently overwrite newer values. Test authorization both on API and streamed rows.
5. Preserve FK/unique constraints and block debit transaction semantics before adding related tables; PowerSync queue is not a substitute for domain rules. Check sync apply ordering, cascading delete and transaction failure behavior. Migrate only via validated snapshots, retain source.
6. Development build on iPhone via EAS from Windows requires an active Apple Developer membership for physical devices (official $99/year, local prices/availability may vary); local Xcode on Mac is alternative for limited testing. No purchase or cloud build triggered without approval. Separate development and release app identifiers/storage, account for Expo Go sandbox data export before migration.
 
Production requirements: no HTTP credentials, separate environments, RLS + sync stream authorization, test backups/restores, monitored server, account deletion and data retention, actual native+web tests, cost estimate. This ADR is not evidence of installed or tested PowerSync. No hosting commitment.
