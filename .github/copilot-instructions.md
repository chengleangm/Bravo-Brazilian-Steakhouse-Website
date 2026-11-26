# Continue the existing migration

Read `AGENTS.md`, `CLAUDE.md`, `docs/MIGRATION_MASTER_PROMPT.md`, `docs/MIGRATION_STATUS.md`, and `docs/HANDOVER.md` before editing. Resume the latest checkpoint; preserve prior work and do not repeat successful tests unless relevant code changes.

Use the migration branch and `.do/app.yaml`. Bravo uses its own DigitalOcean account with $5 App Platform + $5 Spaces, no separately paid database. Secrets/backups/cookies must not enter Git or logs. Client content stays in private Spaces, never application files. No deploy/startup seed or reset. Local test storage must be isolated. Paid provisioning, DNS cutover and deletion require approval. Update handover/status after each significant task and before stopping.

## Security checkpoint — 26 November 2026

- The historical `cookies_admin.txt` contained one Netscape HttpOnly `_vercel_sso_nonce`, expired on 12 July 2026. It was not the Bravo site's `admin_session` cookie. The local copy was removed; its deletion is in local commit `f2a792b` and was not pushed. `cookies*.txt` remains ignored.
- The expired nonce remains in public Git history. Do not print values or rewrite public history/force-push without explicit approval.
- GitHub secret-scanning returned no alerts. A local scan covered 166 reachable commits and 550 text blobs; a separate sensitive-path audit identified the cookie artifact but no private backups, environment files, database dumps, or customer exports. Keep ignored environment files and backups uninspected and out of Git.
- `origin/main`'s legacy admin implementation sets `admin_session` to `ADMIN_PASSWORD`. Do not rotate production credentials solely because of the expired nonce. If an actual admin credential is found exposed, changing the Vercel production `ADMIN_PASSWORD` and deploying the verified live `main` revision invalidates all existing admin sessions and requires re-login. The migration target requires a fresh `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET`.
