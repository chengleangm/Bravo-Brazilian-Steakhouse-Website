# Bravo: App Platform and Spaces

Current target confirmed by the user: separate Bravo DigitalOcean account (`bravo-migration` CLI context), $5 App Platform service plus $5 Spaces base subscription. No MongoDB, PostgreSQL service or Droplet. Taxes, storage/transfer overages and any external automation charges are not included in the $10 base. No paid resources or domain changes have been approved or performed.

## How updates preserve content

The Docker image contains application code. The private Spaces bucket contains `config/<section>.json`, media files, and `revisions/<section>/<timestamp>-<uuid>.json`. The app reads saved JSON before using read-time defaults. A save replaces only that section and first archives its previous saved value. Uploads have unique names. Deployments run neither imports nor seeds and do not upload repository sample content. Keep the bucket and runtime environment unchanged when replacing code.

This is persistent object storage, not a relational database. It follows the original R2 content model. Two editors saving the same section can overwrite one another's changes; use one editor per section at a time. Previous saved values are retained for recovery, but revision history is not a substitute for separate verified backups. Do not edit a default shown during a storage failure and assume it represents the latest live content.

## Owner flow

For menu, prices, photos or text: open `/admin`, sign in, edit the relevant section, click Save, and check the live page. No code deployment is needed. Existing screens are reused. Footer settings control footer restaurant details; independent header/contact-page copy and reservation choices remain code-defined as recorded in the older runbook.

For code changes: back up first, change only the relevant code, run tests/lint/build, test using separate staging content, then deploy the reviewed code. Never run an import or a seed during a regular deployment. Verify existing admin content and media after deploy. Rolling back a compatible app image leaves Spaces content intact. Never restore an older whole bucket merely to undo a styling change.

## Configuration and provisioning boundary

`deploy/app.yaml` uses `apps-s-1vcpu-0.5gb`, one instance in Singapore, `CONTENT_STORE=spaces`, `STORAGE_PROVIDER=spaces`, and initially `CONTENT_READ_ONLY=true`. Supply a private `SPACES_BUCKET`, endpoint `https://sgp1.digitaloceanspaces.com`, region `sgp1`, scoped key pair, secure `ADMIN_PASSWORD` (16+ characters), independent `ADMIN_SESSION_SECRET` (32+ characters), and exact HTTPS `APP_ORIGIN`. Leave `SPACES_PUBLIC_URL` empty so media uses the restricted `/media/` proxy; keep configuration, revisions and backups private. Preserve live Telegram settings only after testing; disable them in staging. Do not reuse gym credentials.

The account is authenticated. On 26 November 2026, `doctl --context bravo-migration apps spec validate deploy/app.yaml` was rejected with HTTP 403: a payment method must be provided before creating resources. This is a billing prerequisite, not an expired token. The user must complete billing in Bravo's own account. No Droplets are proposed. Before any creation, present exact resource names and costs for approval. Check existing resources again. Proposed separate private content/media and backup buckets share one $5 subscription. Do not provision the old database or backup-job templates.

Admin sessions are signed, expire after eight hours, and use secure HttpOnly cookies. The current Spaces mode login limiter is in-memory for the single instance and resets on restart; it is not distributed durable throttling. Protect the account with MFA, use a strong unique shared admin password, and do not expose secrets in git or logs. This dashboard does not provide individual staff accounts/MFA.

## Initial migration and restore

The source R2 snapshot `backups/source-20261126-verified` was verified/restored locally: 81 remote objects plus 64 repository files, eight live documents. Refresh it before final cutover; temporary R2 credentials expire. Keep the source system available.

Prepare an environment file with destination Spaces credentials, `CONTENT_STORE=spaces`, and `SOURCE_MEDIA_ORIGINS=https://pub-11575509112d4c2c97301ca8c6c4f447.r2.dev`. Initial import requires an empty, quiet destination and writes media before JSON. It reads back and verifies every object. For an interrupted import, use the same verified snapshot with `--apply --resume`: all existing keys and content must match the planned import, otherwise it refuses. Identical objects are skipped; media MIME and metadata are verified. Keep the destination offline/read-only throughout. Never use resume to merge newer client edits or force an overwrite.

```powershell
node --env-file=.env.migration --import tsx scripts/migrate.ts import-spaces backups/source-20261126-verified
node --env-file=.env.migration --import tsx scripts/migrate.ts import-spaces backups/source-20261126-verified --apply
```

Optional `--include-local-defaults` fills only missing section documents; review the local files before using it. It is never a deploy command. Source content wins. Original media keys are retained; repository media goes under `legacy-static/`. Only approved source URLs are rewritten; external links remain external.

Manual production backup:

```powershell
node --env-file=.env.production --import tsx scripts/migrate.ts backup-spaces backups/production-YYYYMMDD-HHMM
node --import tsx scripts/migrate.ts verify backups/production-YYYYMMDD-HHMM
```

The backup inventories before and after downloading and fails if the source changes. For a guaranteed coherent backup, freeze admin editing during its run. To restore, use the same `import-spaces` commands with the backup path and a new empty destination bucket. Review the backup, verify restored pages/media, then change app storage configuration only after approval. Never restore over live edits.

## Automated backups within the budget

`deploy/spaces-backup-workflow.yaml` is a disabled template for daily GitHub Actions backups at 03:00 Asia/Phnom_Penh. It requires a read-only source key and separate private backup-bucket credentials; the web app must not receive backup credentials. It verifies both local checksums and downloaded copies of the uploaded backup files. No backup artifacts are published publicly.

Before enabling: verify the repository's included Actions minutes and billing limits; no additional subscription or spend is authorized. Copy the reviewed template into `.github/workflows/`, set repository secrets, enable `BRAVO_BACKUPS_ENABLED`, manually run it, restore its output, and enable failure notifications. Scheduled workflows can be delayed or disabled; inspect the last successful run and snapshot daily. This automation is not yet installed or verified on GitHub.

Proposed retention is 30 daily copies plus 12 monthly offline copies. Automatic deletion is not configured and needs separate approval. Until then retain backups and monitor shared storage growth. A lifecycle rule must never cover the live media/config prefixes. Download and verify an encrypted independent copy regularly; backups in the same account do not protect against losing access to that account.

## Staging, cutover and rollback

Test login, saved menu/prices, all admin sections, photos/video playback, customer-facing pages/forms and mobile layout with separate test content. Rebuild/redeploy after saving a distinctive edit and uploading a file; compare content and file hashes afterward. Test storage failures and a complete backup restore. Validate actual 512 MiB cloud memory and Spaces signing/permissions; local fixtures cannot establish these.

At cutover, pause old admin editing, take a fresh verified source backup including changes made during preparation, and import into a fresh production destination. Keep both editors frozen while verifying. Switch DNS only after separate approval. Enable only the new editor, retain the old system through the rollback window, and reconcile any new edits before reverting to an older datastore. Deleting old infrastructure/data requires separate approval.

## Verification status

Verified locally on 26 November 2026:

- Actual R2 snapshot imported into an isolated S3 fixture: eight content documents and 135 objects, read-back verified. Backup and restoration into another empty fixture produced identical content and object hashes. Reimport into a populated bucket was refused.
- Production-mode Spaces flow: login, authorization, content edit, upload/download and video byte-range response checks passed. Editing hero content left menu JSON unchanged and archived the previous hero document.
- A full code rebuild followed by app restart preserved the saved hero content, uploaded photo bytes and untouched menu JSON exactly.
- Scheduled-backup command copied 137 objects (including the test edit revision/upload) to a separate local backup fixture and verified downloaded copies. This does not mean a remote schedule has been enabled.
- Production build, automated tests and lint checks passed. S3 fixtures are unsigned and local; they do not verify actual Spaces signing/permissions or 512 MiB cloud performance.
- Headless Chrome at 390px and 1440px passed login, admin screen navigation, content saving and horizontal-overflow checks in Spaces mode.
- GitHub access is available with admin permission on the public source repository. Never commit environment files, cookies, credentials or backups. Use fresh DigitalOcean admin credentials before launch; the Vercel password is protected and unavailable to this migration workspace.

Reproduce with `node --import tsx tests/local-stack.ts`, import the source backup into the test bucket using fixture-only credentials, build, then `node tests/start-app.mjs --spaces`. Run `tests/spaces-http-smoke.ts`, rebuild/restart, and run `tests/http-smoke.ts --after-restart`. `tests/spaces-restore-smoke.ts` independently exercises import, backup and restore using unique local buckets. Never substitute production credentials into fixture tests.

Live DigitalOcean deployment, automatic remote backup scheduling, and DNS cutover remain unverified. The reviewed migration branch has been published, but no DigitalOcean app or production deployment exists. Its push also created a Vercel Preview deployment, not Production. Review all existing user edits before any future commit/push; do not silently include unrelated work.

## Approval-gated deployment command card

Current account checks (26 November 2026): the `bravo-migration` API context works (`account get` succeeds; status is `warning`), and the App Platform app list is empty. Spec validation returns 403 until the client adds a payment method. No token replacement is indicated. The reviewed migration branch is published. Do not execute creation/update commands below until the user separately approves the $10/month services.

Before any resource creation, run these read-only checks from the repository root:

```powershell
doctl auth list
doctl --context bravo-migration account get
doctl --context bravo-migration apps list
doctl --context bravo-migration apps spec validate .do/app.yaml
```

The reviewed branch is already published at `origin/migration/digitalocean-spaces`. Do not push to `main` or create an App Platform resource until separately approved. If the branch needs later updates, review and push only that branch:

```powershell
git push --set-upstream origin migration/digitalocean-spaces
```

The remote branch must exist before App Platform can use the current spec. Create the private `sgp1` Spaces bucket in the DigitalOcean control panel; doctl 2.1.0 does not provide bucket creation. Create a key scoped only to that bucket. Create the App Platform resource only after confirming the account, GitHub integration, price, region, branch and approval:

```powershell
doctl --context bravo-migration apps create --spec .do/app.yaml --format ID,DefaultIngress,Created
doctl --context bravo-migration apps list
doctl --context bravo-migration apps get APP_ID
```

The first command provisions the paid $5/month app and must not be run before approval. In the App Platform console, set runtime-only secrets directly (never in the spec): `SPACES_BUCKET`, `SPACES_ENDPOINT`, `SPACES_ACCESS_KEY_ID`, `SPACES_SECRET_ACCESS_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `APP_ORIGIN`, and the approved `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID`. Keep `CONTENT_READ_ONLY=true` during import and checks. `SITE_INDEXABLE=false` and `deploy_on_push=false` remain until launch approval. No app is currently created.

The DigitalOcean control panel supplies the actual app hostname and domain DNS records. Do not add a custom domain or guess DNS values. Use the existing `DOMAIN_SETUP.md` checklist and preserve all mail records.

## Legacy cookie finding and safe authentication response

The public history contains `cookies_admin.txt` in three commits. Metadata-only inspection found one Netscape HttpOnly `_vercel_sso_nonce`, expiring 12 July 2026; it is not the site's `admin_session` and no admin password was found in the file. Treat the nonce as compromised, but it was already expired. The local copy is removed; its deletion is in published migration-branch commit `f2a792b`. No production password rotation is indicated solely by this artifact.

The legacy auth code in `origin/main` sets `admin_session` equal to `ADMIN_PASSWORD`. If a real site-admin cookie/password is separately confirmed exposed:

1. In Vercel, verify the live production deployment's commit and confirm it is the intended `main` revision.
2. In the Bravo project, open **Settings → Environment Variables** and replace the Production `ADMIN_PASSWORD` with a fresh, unique value. Enter it only in Vercel; do not export, log, or send it in chat.
3. deploy the verified production `main` revision (never this unfinished migration branch) so the new environment value is active.
4. Confirm a fresh admin login works with the new value. The old password-backed cookies will fail, and all administrators must sign in again.

This affects admin access only during the deployment and forces all admins to reauthenticate; public pages and Telegram/WhatsApp configuration are not changed. Do not perform this rotation solely because of the expired nonce above. For DigitalOcean, use a fresh unique `ADMIN_PASSWORD` and new independent `ADMIN_SESSION_SECRET`.

GitHub secret-scanning returned no alerts. Local scans covered all 166 reachable commits (550 historical text blobs) and 145 current publishable files; sensitive-path review found no private backup archives, actual `.env` files, database dumps, or customer exports. Binary blobs were not text-scanned, and automated scanning is not proof of absence. Do not print secrets. Removing the current file does not erase the old object from public history. History rewriting is not required to invalidate the expired nonce; if the owner later requires purge, first coordinate a repository freeze and backup, then use an approved `git-filter-repo` mirror rewrite and force-push only with explicit approval.

For an approved history purge, first freeze repository writes and create a private verified mirror backup. Remove `cookies_admin.txt` from every reachable ref with `git-filter-repo`, scan the rewritten mirror and confirm the path is absent, coordinate replacement of all local clones and automation references, then force-push rewritten refs only after explicit owner approval. This changes commit IDs and may affect forks, open reviews, caches, and automation. None of these steps has been performed.

## Secure Git preparation and GitHub deployment policy

The local `.gitignore` excludes `.env*`, `backups/`, `.migration-tests/`, logs and `cookies*.txt`. The expired nonce file is removed locally, and its deletion is committed locally in `f2a792b`. Its previous public history has not been rewritten. Do not rotate Vercel's admin password solely because of that expired nonce.

Before a future commit, review without printing secret contents:

```powershell
git status --short --branch
git diff --check
git diff --cached --check
git diff --cached --name-status
git add -A -- . ':(exclude)tsconfig.tsbuildinfo'
git diff --cached --check
git diff --cached --name-status
```

Do not commit `.env*` (except `.env.example`), `cookies*.txt`, `backups/`, `.migration-tests/`, customer content, or generated `tsconfig.tsbuildinfo`. Review every staged path before committing; the commands above do not create a commit or push.

The local `.github/workflows/validate.yml` runs tests, lint and build on the migration branch, pull requests to `main`, and pushes to `main`. It does not deploy. The DigitalOcean GitHub integration is the deployment mechanism: only after successful validation, branch protection, cloud persistence tests and launch approval should the App spec be changed to `branch: main` and `deploy_on_push: true`. Require the `Validate migration / Tests, lint and build` check on `main` before enabling that setting.

GitHub Pages remains enabled from legacy `main:/` with HTTPS and no custom domain; keep it operational until the DigitalOcean replacement is verified and retirement is explicitly approved. The active Pages workflow on `main` is main-only, and the migration-branch push did not publish Pages. Main currently has no branch protection. Before any later merge, propose requiring the validation check and blocking force-push/deletion, but do not require a reviewer count that could prevent the single maintainer from deploying. No GitHub settings were changed. The migration-branch push created a Vercel Preview deployment, not Production; do not use that preview for launch.

## Final synchronization, acceptance and rollback

First deploy/import only to a private staging bucket under the existing $5 Spaces subscription. Keep the app read-only during initial import. After verifying the staging snapshot and confirming `SPACES_BUCKET` points only to the isolated test bucket, temporarily set `CONTENT_READ_ONLY=false` for admin testing. Test login, each admin section, save one distinctive edit, upload a fixture image, record its SHA-256, restart/redeploy, and verify both the JSON and bytes persist. Before switching to the final production bucket, restore read-only mode. Never run write tests against the final imported bucket before the owner authorizes cutover. Confirm media/config/revisions are private, storage failures return unavailable responses rather than defaults, and no deployment invokes a migration/seed. Test at the actual 512 MiB limit. Do not send live Telegram notifications without approval; use a test chat or validate only failure/disabled paths.

At the final cutover, after separate launch approval:

1. Pause admin edits on Vercel/R2 and the staging app. Verify the source R2 snapshot is stable.
2. Create a fresh, unique final snapshot and verify it locally. A new snapshot is required because the original reviewed snapshot predates any later client edits:

   ```powershell
   $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
   $source = "backups/source-final-$stamp"
   node --env-file=.env.migration --import tsx scripts/migrate.ts backup-source $source
   node --import tsx scripts/migrate.ts verify $source
   ```

3. Import into a new empty private production bucket. The first invocation is dry-run; review its object/document counts and rewritten references before applying:

   ```powershell
   node --env-file=.env.migration --import tsx scripts/migrate.ts import-spaces $source
   node --env-file=.env.migration --import tsx scripts/migrate.ts import-spaces $source --apply
   ```

   For an interrupted import only, resume the *same* snapshot with `--apply --resume`. The command verifies all existing objects and refuses differences; never use it to merge later client edits. If the source changed after a partial import, stop and use a new empty destination rather than overwrite/merge.

4. Verify the imported keys/checksums and app pages while still read-only. Set the approved production bucket and exact origins; confirm login, private media and independent content sections. Change `CONTENT_READ_ONLY=false`, `SITE_INDEXABLE=true`, `SITE_URL` and `APP_ORIGIN` only after the owner authorizes launch. The actual HTTPS domain remains pending.
5. Add only the domain and DNS records DigitalOcean provides. Verify HTTPS, canonical URL, sitemap/robots, forms and media. Keep Vercel and R2 available. Do not retire anything.

Preferred rollback is to roll back App Platform application code while keeping the same Spaces bucket, so new uploads and edits remain intact. The equivalent isolated rebuild/restart persistence check has passed; an actual DO revision rollback remains untested until provisioning is approved. If hosting rollback to Vercel is required after Spaces writes begin, freeze both editors and use a separately tested migration-compatible Vercel deployment pointed at the same Spaces bucket. The old Vercel/R2 code path is not a safe automatic rollback: there is no verified Spaces-to-R2 reverse-sync command, and migrated media URLs may require the migration-compatible `/media/` route. Do not switch production writes to Spaces until cloud persistence and same-bucket application rollback have been tested. After Spaces writes, never point the old app at an older R2 snapshot; test the bridge or reverse sync first. DNS rollback and data rollback are separate operations.
