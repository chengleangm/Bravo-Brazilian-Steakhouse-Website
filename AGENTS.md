# Migration continuity

Before work, read `docs/MIGRATION_MASTER_PROMPT.md`, `docs/MIGRATION_STATUS.md`, `docs/HANDOVER.md`, and `CLAUDE.md`. Resume the latest checkpoint; do not redo completed investigations/tests without a relevant change.

Target: Bravo's separate DigitalOcean account, $5 App Platform + $5 Spaces. No paid database, MongoDB or Droplet. `.do/app.yaml` is the canonical deployment template. No paid resources, live DNS changes, destructive operations or retirement of Vercel/R2 without explicit approval. Billing and the new GoDaddy domain are pending.

Preserve all pre-existing uncommitted work. Work on the migration branch, never push unfinished work to production. Do not commit private environment files, cookies, backup archives or client data. Never print secrets. Do not seed/reset/overwrite production data during builds/startup/deployments. Local tests must use isolated storage.

After every significant task, update status and handover with exact results, remaining work, blockers and next commands. Record limitations honestly. The master prompt contains the full requirements and client instructions. Do not create conflicting architecture documents; the old proposals are historical.

## Vercel Preview isolation checkpoint — 27 November 2026

The latest Preview deployments have production R2 credential names and `ADMIN_PASSWORD` in scope, but no `ADMIN_SESSION_SECRET`; the current admin session validation and write routes therefore fail closed. Treat Preview as not fully isolated because production R2 reads remain possible. Do not use Preview for admin edits or configure its session secret. Before future Preview deployments, remove production R2/admin credentials from Preview and set `CONTENT_READ_ONLY=true`; existing deployments may retain old environment snapshots. Exact approval-gated steps and rotation guidance are in `docs/HANDOVER.md` and `docs/ENVIRONMENT_INVENTORY.md`. Do not modify Vercel settings or remove deployments without approval.

## Publication checkpoint — 27 November 2026

- The owner authorized and the migration branch was published to `origin/migration/digitalocean-spaces`; `main` was not changed. Review [docs/HANDOVER.md](docs/HANDOVER.md) for the latest GitHub Actions and Vercel Preview status before continuing.
- Published code/test commit `6a445cf` passed GitHub validation (tests, lint and production build). Publishing triggered Vercel Preview deployments, not Production. Do not deploy the migration branch to Vercel Production, merge it to `main`, or enable DigitalOcean auto-deploy without the required review and approvals.
- GitHub Pages remains enabled on `main:/` with no custom domain. Keep it operational until the replacement is verified and the owner approves retirement.
- PostgreSQL is optional legacy/runtime and migration support only; the inspected production Vercel environment had no `DATABASE_URL`. Do not provision a database or remove compatibility code without new evidence.
- The new branch commit removes the local cookie artifact, but the expired nonce remains in public history. Do not rewrite history or force-push without explicit approval.

## Security checkpoint — 26 November 2026

- The historical `cookies_admin.txt` contained one Netscape HttpOnly `_vercel_sso_nonce`, expired on 12 July 2026. It was not the Bravo site's `admin_session` cookie. The local copy was removed; its deletion is in published migration-branch commit `f2a792b`. `cookies*.txt` remains ignored.
- The expired nonce remains in public Git history. Do not print values or rewrite public history/force-push without explicit approval.
- GitHub secret-scanning returned no alerts. A local scan covered 166 reachable commits and 550 text blobs; a separate sensitive-path audit identified the cookie artifact but no private backups, environment files, database dumps, or customer exports. Keep ignored environment files and backups uninspected and out of Git.
- `origin/main`'s legacy admin implementation sets `admin_session` to `ADMIN_PASSWORD`. Do not rotate production credentials solely because of the expired nonce. If an actual admin credential is found exposed, changing the Vercel production `ADMIN_PASSWORD` and deploying the verified live `main` revision invalidates all existing admin sessions and requires re-login. The migration target requires a fresh `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET`.
