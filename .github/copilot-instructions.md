# Continue the existing migration

Read `AGENTS.md`, `CLAUDE.md`, `docs/MIGRATION_MASTER_PROMPT.md`, `docs/MIGRATION_STATUS.md`, and `docs/HANDOVER.md` before editing. Resume the latest checkpoint; preserve prior work and do not repeat successful tests unless relevant code changes.

Use the migration branch and `.do/app.yaml`. Bravo uses its own DigitalOcean account with $5 App Platform + $5 Spaces, no separately paid database. Secrets/backups/cookies must not enter Git or logs. Client content stays in private Spaces, never application files. No deploy/startup seed or reset. Local test storage must be isolated. Paid provisioning, DNS cutover and deletion require approval. Update handover/status after each significant task and before stopping.

Latest Preview check (27 November 2026): Preview has production R2 credential names and `ADMIN_PASSWORD`, but no `ADMIN_SESSION_SECRET`, so current admin writes fail closed. Preview is not fully isolated because production-backed reads remain possible. Never use Preview for admin edits or add its session secret; before future Preview deploys, remove production R2/admin credentials from Preview scope and set `CONTENT_READ_ONLY=true`. See `docs/HANDOVER.md` for the owner-approval gate, existing deployment handling, and rotation plan. Do not change Vercel settings or remove deployments without approval.

## Publication checkpoint — 27 November 2026

- The owner authorized and the migration branch was published to `origin/migration/digitalocean-spaces`; `main` was not changed. Review [docs/HANDOVER.md](../docs/HANDOVER.md) for the latest GitHub Actions and Vercel Preview status before continuing.
- Published code/test commit `6a445cf` passed GitHub validation (tests, lint and production build). Publishing triggered Vercel Preview deployments, not Production. Do not deploy the migration branch to Vercel Production, merge it to `main`, or enable DigitalOcean auto-deploy without the required review and approvals.
- GitHub Pages remains enabled on `main:/` with no custom domain. Keep it operational until the replacement is verified and the owner approves retirement.
- PostgreSQL is optional legacy/runtime and migration support only; the inspected production Vercel environment had no `DATABASE_URL`. Do not provision a database or remove compatibility code without new evidence.
- The new branch commit removes the local cookie artifact, but the expired nonce remains in public history. Do not rewrite history or force-push without explicit approval.

## Security checkpoint — 26 November 2026

- The historical `cookies_admin.txt` contained one Netscape HttpOnly `_vercel_sso_nonce`, expired on 12 July 2026. It was not the Bravo site's `admin_session` cookie. The local copy was removed; its deletion is in published migration-branch commit `f2a792b`. `cookies*.txt` remains ignored.
- The expired nonce remains in public Git history. Do not print values or rewrite public history/force-push without explicit approval.
- GitHub secret-scanning returned no alerts. A local scan covered 166 reachable commits and 550 text blobs; a separate sensitive-path audit identified the cookie artifact but no private backups, environment files, database dumps, or customer exports. Keep ignored environment files and backups uninspected and out of Git.
- `origin/main`'s legacy admin implementation sets `admin_session` to `ADMIN_PASSWORD`. Do not rotate production credentials solely because of the expired nonce. If an actual admin credential is found exposed, changing the Vercel production `ADMIN_PASSWORD` and deploying the verified live `main` revision invalidates all existing admin sessions and requires re-login. The migration target requires a fresh `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET`.
