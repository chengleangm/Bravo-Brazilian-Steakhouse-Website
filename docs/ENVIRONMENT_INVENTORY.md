# Environment inventory

## Current execution checkpoint — 2 December 2026 (read-only App deployed)

App `8122a19a-5ea5-42b7-9200-3dc9c8582256` is active in Singapore at `https://bravo-website-jp66o.ondigitalocean.app`, from `migration/digitalocean-spaces`. GitHub integration is scoped to the Bravo repository. The app uses `bravo-website-prod-c0df1489`; `deploy_on_push=false`, `CONTENT_READ_ONLY=true`, and `SITE_INDEXABLE=false`. Actual billing after App creation has not been rechecked.

Current Spaces and DO-only admin credentials are stored only in ignored `.env.local` under the existing variable names; values are never documented. A secret-bearing validation unexpectedly echoed prior temporary values. The exposed bucket-scoped key was revoked/replaced and admin/session values were rotated before deployment. Do not use prior values or validate a secret-bearing spec. No R2 source or Vercel Production credentials were included or changed.

Read-only health/admin/footer checks passed; the app reports storage ready and both save/upload disabled. `.do/app.yaml` now records the actual ingress as `SITE_URL` and `APP_ORIGIN`. Remaining checks: billing, isolated cloud writes/persistence/restore/rollback, 512 MiB memory, and isolated Telegram.

## Historical pre-deployment checkpoint — 2 December 2026

The owner approved provisioning and testing one $5/month App Platform service plus the $5/month Spaces subscription. Domain/DNS work is deferred; infrastructure deletion/retirement still requires approval. Dedicated bucket `bravo-website-prod-c0df1489` now contains the verified 135-object migration baseline; no App has been created.

The new Spaces key and fresh DO-only admin secrets are in ignored `.env.local`; the admin values use `DO_ADMIN_PASSWORD` and `DO_ADMIN_SESSION_SECRET` so the existing local `ADMIN_PASSWORD` is not reused or overwritten. These runtime secrets have not been sent to DigitalOcean because App creation is blocked on GitHub authentication.

The remote migration branch is `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; CI run `46670548896` passed. Owner completed DO OAuth in `bravo-migration`; project `Bravo Brazilian Steakhouse` exists. The new bucket `bravo-website-prod-c0df1489` is in Singapore and holds 127 media/other objects plus 8 JSON content documents. Its scoped read/write key and fresh DO admin secrets are in ignored `.env.local`; values must never be printed or committed. A private test object returned anonymous HTTP 403 and was deleted, while S3 ACL/policy reads returned AccessDenied. Existing `first-project` buckets/keys are untouched and remain of unknown purpose/provenance. App creation is blocked by GitHub sudo confirmation (`GitHub user not authenticated`); no app is deployed. Billing after bucket creation has not been rechecked.

Authenticated Cloudflare confirms R2 account `c0ca9a7ccf6b8acc9cba9f055f6d2257`, bucket `bravo-admin-storage` (81 objects / 65.64 MB; Public Access enabled), and the matching endpoint. The active User API token `bravo-r2-migration-readonly-20261201` is Object Read only, scoped to this bucket, expiring 31 December 2026. Its current S3 pair is saved only in ignored `.env.local`; `R2_SESSION_TOKEN` is absent. A verified read-only snapshot at `.migration-tests/r2-source-20261202-000148` contains 81 remote objects, 64 local files, 8 JSON documents, and 145 entries total; all object and manifest checksums passed, and the source inventory was stable during capture. The first token roll's one-time values appeared in a browser-tool snapshot; the token was immediately rolled again, invalidating that pair, and the fresh pair was transferred directly into `.env.local`. The new credentials passed the full backup. The active account-wide Admin Read & Write token remains unused and unchanged; no R2 object was modified.

Vercel names-only listing: Preview has `CONTENT_READ_ONLY` (value not verified), no R2/admin variable names, and shared unused Blob identifiers; Telegram names are Production-only. Production currently lacks R2/admin variable names. Do not modify or redeploy Vercel Production. Public homepage, menu, and contact pages returned HTTP 200; this does not verify future rebuild configuration. The ignored `.env.local` remains out of Git; never print its values.

## Historical execution checkpoint — 1 December 2026

Owner explicitly approved provisioning one $5/month App Platform service and the $5/month Spaces subscription, and authorized committing/pushing validated changes to the migration branch. DNS cutover and infrastructure removal remain unapproved. Domain is bravobraziliansteakhouse.com with HTTPS www-to-root redirect. Account identity is Bravo; never use another doctl context.

Local fixes now implement route-specific canonical/OG metadata, the corrected sitemap including /location, /events -> /promotions, a 308 www redirect preserving paths/query, JSON object metadata preservation and byte-exact Spaces document restores. Inventory now includes slash-ending objects and import retains non-document config objects. Eleven automated tests passed, TypeScript passed, production build passed, and lint passed with 28 existing warnings. No website design change. Cloud acceptance remains pending.

Vercel: CONTENT_READ_ONLY was explicitly set true for Preview and Telegram removed from Preview. Verification found this CLI's removal of a shared variable also removed the other scopes; restore the same Telegram values to Production and Development from the protected export, without a Production deploy. R2/admin names are also absent from current Production configuration, although this agent did not remove them. Existing deployment snapshots may keep the live site functional, but do not redeploy Production until its environment is recovered. Existing old Preview deployments remain; deletion is not authorized. Do not describe scope removal as revocation of captured credentials.

Provisioning attempt through supported API: POST /v2/spaces/keys returned 403 Forbidden (not authorized). No key or bucket was created. Existing token can read account/apps and validate the spec, but lacks Spaces credential-creation permission. Secure provisioning helper is ignored under .migration-tests; it verifies Bravo account UUID/email and uses Windows DPAPI outside the repository for any future secrets. Never print or commit credentials. Authentication/permission intervention may be required; do not bypass browser security controls.


## Historical audit checkpoint — 1 December 2026 (superseded by current execution checkpoint above)

See [MIGRATION_AUDIT_2026-12-01.md](MIGRATION_AUDIT_2026-12-01.md) for the current audit and manual setup sequence. This supersedes older pending-domain and billing-403 statements: user confirms GoDaddy access, primary https://bravobraziliansteakhouse.com and HTTPS www permanent redirect to root. Billing/cost approval is still pending. Explicit bravo-migration account check is active, app list empty, and canonical spec validation succeeds; no provisioning is authorized or performed. Current Preview listing has no R2/admin variables and includes CONTENT_READ_ONLY (value unverified), but Telegram credentials remain shared; old deployment snapshots are not revoked by scope changes. No Vercel mutation occurred. Branch remains 49c51b5 with passing remote CI. Canonical/OG metadata, sitemap route mismatch, JSON object metadata preservation and actual cloud/integration acceptance remain open. Prior passing local checks were not repeated. No code/design, DNS, production, unrelated project, commit or push changes occurred.


## Vercel Preview isolation check — 27 November 2026

Names-only `vercel env ls preview` confirmed that `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`, and `ADMIN_PASSWORD` are assigned to Preview. `ADMIN_SESSION_SECRET`, `CONTENT_READ_ONLY`, `STORAGE_PROVIDER`, and `CONTENT_STORE` were not listed. No values were read.

The current Preview application cannot create a signed admin session without `ADMIN_SESSION_SECRET`; `validAdminSession()` fails closed when it is absent. Middleware and route-level checks protect admin writes, including the direct upload route. Unauthenticated probes to the three newest Preview URLs returned HTTP 401, but the response could not be attributed conclusively to Vercel deployment protection versus application middleware. Do not use those probes alone as proof of the application-layer guard.

This is not full storage isolation: Preview still has production R2 credentials and can potentially read production-backed content. Do not use Preview for admin editing or add `ADMIN_SESSION_SECRET` there. Before future Preview deployments, remove production R2/admin credentials from Preview scope and set `CONTENT_READ_ONLY=true`; existing deployments may retain their environment snapshot, so changing project variables alone may not revoke their credentials. No Vercel setting or Production deployment was changed.

### Approval-gated containment procedure

In Vercel project `bravo-brazilian-steakhouse-website` → **Settings → Environment Variables**, remove the **Preview** target only from `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`, and `ADMIN_PASSWORD`; preserve their existing Production targets. Add `CONTENT_READ_ONLY=true` to Preview only and keep `ADMIN_SESSION_SECRET` absent until Preview is connected exclusively to isolated storage. Verify names and targets using `vercel env ls preview` and a names-only Production listing; do not read values. Then create a fresh safe Preview deployment and verify it has no production storage variables.

The three Preview deployments initially checked were `bravo-brazilian-steakhouse-website-jatn6tksf.vercel.app`, `bravo-brazilian-steakhouse-website-aam5wm6b1.vercel.app`, and `bravo-brazilian-steakhouse-website-f4gubbh8w.vercel.app`. The approved documentation push to commit `49c51b5` then created the Ready Preview `bravo-brazilian-steakhouse-website-14nrywx73.vercel.app`; unauthenticated auth and menu-write probes returned 401, with the response source undetermined. Production deployments remained unchanged, and GitHub Actions run `45883173310` passed for this commit. Re-list before acting. Existing deployments may retain their environment snapshots. Check project Preview Deployment Protection and restrict access to team members if available, but recognize that protection does not revoke embedded credentials. Deletion of old Preview deployments requires explicit owner approval.

For Preview write testing, use a separate private Spaces bucket with a bucket-scoped key, `STORAGE_PROVIDER=spaces`, `CONTENT_READ_ONLY=true` by default, and distinct Preview admin credentials. Never point Preview at production R2 or the production Spaces bucket.

If old deployments cannot be retired or there is evidence of credential exfiltration, ask for separate approval to rotate. For R2, create a replacement least-privilege key for the production bucket, update Production-only R2 key variables, redeploy the verified live `main` revision, verify normal pages/admin without changing content, then revoke the old key. If `ADMIN_PASSWORD` itself is confirmed exposed, replace the Production value and deploy the verified live `main` revision; administrators must reauthenticate, but public pages remain available. Do not rotate or modify Production settings as part of this Preview-only preparation.

## 27 November 2026 deployment checkpoint

The migration branch is published. Its push produced a Vercel Preview deployment; the latest Production deployment remained the prior production release. The migration branch must not be treated as a production deployment.

The inspected production Vercel variable-name list did not contain `DATABASE_URL`; R2 is the existing production persistence service. The repository has an optional `CONTENT_STORE=postgres` code path, PostgreSQL schema and migration/backup support, plus PGlite test fixtures. PostgreSQL is not a required existing production dependency based on available evidence and is not included in the DigitalOcean target. Retain the optional compatibility code unless new production evidence justifies a change.

Before provisioning, acquire a fresh unique admin password and session secret, a bucket-scoped Spaces key, and the exact application origin. Enter them only through an approved password manager and DigitalOcean's encrypted runtime settings. Do not create or copy secrets into a workspace file now. Preserve Telegram integration by transferring its approved values through the same secure channel; no values belong in this inventory. The exact domain and corresponding `APP_ORIGIN`/`SITE_URL` remain pending client confirmation. Keep `CONTENT_READ_ONLY=true` until the isolated import, storage permissions, persistence and rollback checks pass.

Values are never recorded here. The Vercel CLI login was renewed and the Bravo production environment inspected on 26 November 2026. A second names-only listing confirmed these production names: `ADMIN_PASSWORD`, `R2_ACCESS_KEY_ID`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_PUBLIC_URL`, `R2_SECRET_ACCESS_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `BLOB_STORE_ID`, and `BLOB_WEBHOOK_PUBLIC_KEY`. The ignored `.migration-tests/vercel-production.env` export returned Telegram values matching local configuration. ADMIN_PASSWORD and R2 values were unavailable because Vercel returned them as encrypted/protected; do not bypass protection or paste secrets into chat.

The application source was searched for the BLOB variables and Vercel Blob SDK usage; neither variable nor SDK is used. Do not migrate them. No production `DATABASE_URL` or `ADMIN_SESSION_SECRET` appeared in the Vercel names-only listing. The target needs a new, independent `ADMIN_SESSION_SECRET`; generate it securely at deployment time. No variable values have been copied to DigitalOcean.

| Variables | Scope | Source / action |
| --- | --- | --- |
| SITE_URL, SITE_INDEXABLE | Build and runtime | Actual target HTTPS origin; false during staging; rebuild at launch |
| APP_ORIGIN | Runtime | Exact target origin for admin request checks |
| ADMIN_PASSWORD, ADMIN_SESSION_SECRET | Runtime secret | ADMIN_PASSWORD value is unavailable from Vercel; set a fresh password and session secret securely before launch. The historical cookie file contained only an expired Vercel `_vercel_sso_nonce`, not the site's `admin_session`; no production password rotation is indicated solely by that file. Its deletion is committed locally in `f2a792b`, not pushed; do not rewrite public history without separate approval. |
| CONTENT_STORE, STORAGE_PROVIDER | Runtime | spaces |
| SPACES_BUCKET, SPACES_ENDPOINT, SPACES_REGION | Runtime | Bravo-owned private bucket, actual region/endpoint |
| SPACES_ACCESS_KEY_ID, SPACES_SECRET_ACCESS_KEY | Runtime secret | Scoped Bravo key, never gym credentials |
| SPACES_PUBLIC_URL | Runtime | Empty: restricted private media proxy |
| CONTENT_READ_ONLY | Runtime | true through import/verification; deliberately enable editing later |
| TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID | Runtime secret | Preserve securely from available configuration; disable in isolated tests |
| NODE_OPTIONS | Runtime | --max-old-space-size=256; actual 512 MiB validation still required |
| R2_ACCESS_KEY_ID, R2_BUCKET_NAME, R2_ENDPOINT, R2_PUBLIC_URL, R2_SECRET_ACCESS_KEY | Vercel legacy runtime and migration source | Names confirmed in Vercel. Secret values were not retrievable; obtain fresh, scoped, read-only source credentials securely for final sync. `R2_PUBLIC_URL` also identifies legacy public-media references. Do not copy R2 credentials into the DigitalOcean app. |
| SOURCE_MEDIA_ORIGINS | Migration only | Exact reviewed source media origin; use the known R2 media origin in the protected migration environment, not as a credential. |
| BACKUP_* | Backup automation secrets only | Separate private backup bucket and key; not web-app environment |
| ALLOW_REMOTE_STORAGE_IN_DEVELOPMENT | Local development | false by default; opt-in only for isolated fixtures |

DATABASE_URL/DATABASE_CA_CERT belong only to historical optional PostgreSQL support; no production DB variable was listed and no paid database is part of this target. `BLOB_STORE_ID` and `BLOB_WEBHOOK_PUBLIC_KEY` are unused provider metadata, not app dependencies. Do not copy provider/system variables blindly. Docker build must receive public SITE_URL/SITE_INDEXABLE explicitly; private runtime secrets are not build arguments.
