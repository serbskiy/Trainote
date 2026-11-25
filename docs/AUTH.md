# Account authentication — development phase 1

Account screen in Settings uses real Supabase email/password Auth, email OTP signup and recovery, resend, session persistence, local logout. Native session data is stored in SecureStore chunks; web uses Supabase browser storage. No server secret is required in the app. Local HTTP is explicitly opt-in; HTTPS for production.

Copy .env.example to .env.local and replace the URL with your local server LAN address and paste only the publishable key. Restart Expo. Do not use real client data over HTTP. Server templates for confirmation and recovery must both contain {{ .Token }}. Verify the actual delivery in Mailpit.

Manual acceptance: register fake email, read OTP, confirm, restart app, login from browser and phone, test invalid code and resend, logout, recovery with test code. Browser storage is per origin; Expo SecureStore availability must be checked on device.

IMPORTANT: phase 1 does not bind the existing SQLite workspace to the authenticated user, does not gate planner routes, and does not upload any client data. The account screen explicitly explains this. Phase 2 must isolate DB files by validated account UUID, retain legacy data as a distinct workspace, and support explicit migration. Phase 3 must implement authenticated RLS and transactional offline sync with versions, tombstones and conflict tests. No production rollout before those steps and real security tests.

Device feedback: keyboard avoiding layout, keyboard dismissal on submit, editable address when entering an existing OTP, network requests bounded at 12 seconds, 25-second UI watchdog (does not claim a pending registration has been cancelled), independent in-app API health diagnostic. The root cause of the reported iOS hang is not established until device and server checks. If a request times out, check Mailpit/Users before retrying registration.
