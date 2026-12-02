# Migration continuity

## Latest checkpoint — deployment persistence acceptance, 2 December 2026

DigitalOcean App `8122a19a-5ea5-42b7-9200-3dc9c8582256` is active on the imported bucket in read-only mode, with auto-deploy enabled only for `migration/digitalocean-spaces`. The isolated content/image acceptance passed across push-triggered deploy, restart, rollback, and a failed deployment; the test bucket was emptied. Restoration deployment `c4410a69-0281-4a38-8110-1a014238d262` and follow-up auto-deployment `6660c9b0-e680-468e-a83c-fdd489fb3364` reached ACTIVE. Query `doctl` for the current deployment ID after future pushes. Do not switch to legacy `main`, enable imported-bucket writes, or claim production readiness.

Outstanding pre-write/cutover gates are concurrent/stale edit protection, isolated remote backup/restore, 512 MiB memory, billing recheck, isolated Telegram testing, and owner launch approval. Same-bucket app rollback passed using the isolated test bucket; remote scheduled backups are not enabled. See `docs/HANDOVER.md` for evidence and exact next commands. Preserve all unrelated worktree files; stage reviewed paths only.

## Prior checkpoint — 2 December 2026 (read-only App deployed)

The owner approved one $5/month App Platform service plus the $5/month Spaces subscription, and authorized provisioning, migration, and testing. Domain and DNS work are explicitly deferred by the owner; do not do GoDaddy/DNS work until asked. Deletion/retirement of existing infrastructure still requires approval.

The published branch is `migration/digitalocean-spaces` at `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; GitHub Actions run `46670548896` succeeded. `.do/app.yaml` and migration docs now have local changes for the new App deployment; they are not yet committed or pushed. Preserve unrelated modified `tsconfig.tsbuildinfo`, the migration audit, and untracked drafts listed in `docs/HANDOVER.md`.

DigitalOcean OAuth succeeds in `bravo-migration`. The free Bravo project exists (ID `0ab6306c-baf9-476f-9014-36ddfe70fa30`). A dedicated Singapore bucket, `bravo-website-prod-c0df1489`, was created there. A bucket-scoped read/write key was created for it; the new key and fresh `DO_ADMIN_PASSWORD`/`DO_ADMIN_SESSION_SECRET` values are stored only in ignored `.env.local`. An unusable first key created during transfer was removed. Existing keys and the three pre-existing buckets in `first-project` remain untouched; their provenance, contents, privacy, and cost are unknown.

The private bucket was empty before import. A temporary object written with `ACL=private` returned HTTP 403 to an anonymous GET and was deleted. S3 ACL/policy inspection returned AccessDenied, so do not claim ACL enumeration succeeded. The verified R2 snapshot was imported: 127 media/other objects and 8 JSON documents (135 total). A fresh Spaces snapshot and source-plan comparison verified 135 objects, with zero missing/unexpected objects or content, type, or metadata mismatches. R2 was not modified. Keep the imported destination private and the app read-only.

DigitalOcean's GitHub integration is connected and the repository picker exposed only `chengleangm/Bravo-Brazilian-Steakhouse-Website`. App `8122a19a-5ea5-42b7-9200-3dc9c8582256` is deployed from `migration/digitalocean-spaces` at `https://bravo-website-jp66o.ondigitalocean.app`; the default `apps-s-1vcpu-0.5gb` instance is in `sgp`. Initial deployment `526d5121-cf03-4162-86c8-b0964b8692de` and config deployment `3effc305-32e5-4078-ae93-511891dad064` are active. `.do/app.yaml` keeps `deploy_on_push: false`, `CONTENT_READ_ONLY=true`, and `SITE_INDEXABLE=false`. The actual App origin is configured for runtime/build metadata.

Read-only checks passed: `/api/health` returned 200 and performs a Spaces `ListObjectsV2`; authenticated `/api/admin/status` reported content/media storage ready, no missing settings, and both save/upload disabled; admin login returned 200; footer-settings GET returned 200. The home, menu, about, location, promotions, gallery, contact, catering, sitemap and robots routes returned 200; `/events` returned 308. Canonical metadata uses the App hostname, while noindex and robots disallow-all remain enabled. The sitemap contains no App-origin URLs while indexing is disabled. No write, upload, deletion, DNS change, Vercel Production change, or old-resource deletion occurred.

Credential handling incident: `doctl apps spec validate` unexpectedly echoed values from a temporary secret-bearing spec. Deployment stopped; the exposed bucket-scoped Spaces key was revoked and replaced, and the DO-only admin password/session secret were regenerated locally before being sent to the App. The new key remains scoped only to the Bravo bucket. No R2 source or Vercel Production credentials were included or changed. Never validate or print a secret-bearing spec; validate only the canonical secret-free `.do/app.yaml`, and capture/filter any command response that may contain environment values.

The $10/month base target is authorized, but actual billing after App creation has not been rechecked. Use only `doctl --context bravo-migration`; never use Blue House Gym contexts. Keep the imported bucket read-only until isolated cloud write, persistence, restore, memory and same-bucket rollback tests pass. Domain/DNS work remains deferred.

Cloudflare dashboard access is authenticated. R2 bucket `bravo-admin-storage` has 81 objects / 65.64 MB and Public Access enabled. User token `bravo-r2-migration-readonly-20261201` is Object Read only, bucket-scoped, expires 31 December 2026, and its current S3 pair is stored only in ignored `.env.local`; `R2_SESSION_TOKEN` is absent. Verified backup `.migration-tests/r2-source-20261202-000148` contains 81 remote objects, 64 local files, 8 JSON documents, and 145 entries; all checksums passed. A first token roll's one-time values appeared in a browser-tool snapshot; the same token was rolled again immediately to invalidate that pair, and a fresh pair was transferred locally without returning it in tool output. Do not use the invalidated pair or the existing account-wide Admin Read & Write token; do not expose credentials or bypass account controls.

Current Vercel CLI scope metadata: Preview has `CONTENT_READ_ONLY` (its value was not verified), no R2/admin names, and shared unused Blob identifiers; Telegram names are Production-only. Production's current variable listing lacks the R2 and administrator names, although the live homepage, menu, and contact page returned HTTP 200. Do not change or redeploy Vercel Production, and do not claim existing deployments' environment snapshots were revoked.

Before work, read `docs/MIGRATION_MASTER_PROMPT.md`, `docs/MIGRATION_STATUS.md`, `docs/HANDOVER.md`, and `CLAUDE.md`. Resume the latest checkpoint; do not redo completed investigations/tests without a relevant change.

Target: Bravo's separate DigitalOcean account, $5 App Platform + $5 Spaces. No paid database, MongoDB or Droplet. `.do/app.yaml` is the canonical deployment template. The owner has approved the $10/month base resources; domain/DNS work is deferred and old-infrastructure retirement still needs approval.

Preserve all pre-existing uncommitted work. Work on the migration branch, never push unfinished work to production. Do not commit private environment files, cookies, backup archives or client data. Never print secrets. Do not seed/reset/overwrite production data during builds/startup/deployments. Local tests must use isolated storage.

After every significant task, update status and handover with exact results, remaining work, blockers and next commands. Record limitations honestly. The master prompt contains the full requirements and client instructions. Do not create conflicting architecture documents; the old proposals are historical.

## Historical Vercel Preview checkpoint — 27 November 2026 (superseded by live checkpoint above)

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
