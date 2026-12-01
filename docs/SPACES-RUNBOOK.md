# Bravo: App Platform and Spaces

## Latest acceptance checkpoint — 2 December 2026

The App is on imported bucket `bravo-website-prod-c0df1489` in read-only mode, with noindex enabled. Restoration deployment `c4410a69-0281-4a38-8110-1a014238d262` and the auto-deployment following commit `813c3c3` (`6660c9b0-e680-468e-a83c-fdd489fb3364`) reached ACTIVE on `migration/digitalocean-spaces`; `deploy_on_push=true` is active only for this branch. Health, admin login/status, footer GET and public route checks passed after restoration; `canSaveContent=false` and `canUploadMedia=false`. Query `doctl` for the current deployment ID after future pushes.

Actual isolated Spaces acceptance passed for admin content create/edit, image upload/readback/checksum, persistence across auto-deploy, restart and DO rollback, and preservation of the previous active deployment when a controlled deployment failed. The isolated test bucket was emptied and verified after cleanup. GitHub run `46738601687` passed for `c241213`; follow-up commit `813c3c3` passed run `46744372647`; both commits triggered successful DO deployments. No write was made to the imported bucket.

Do not switch the App to `main`: it remains the legacy code branch. Before enabling writes or cutover, implement and verify concurrent/stale edit protection, complete remote backup/restore, validate 512 MiB memory, recheck billing, and test Telegram in an isolated chat. Same-bucket app rollback passed using the isolated test bucket; the imported bucket was not modified. Automatic remote backups are not enabled. Production promotion and launch approval remain pending; DNS work is deferred.

## Prior execution checkpoint — 2 December 2026 (read-only App deployed)

App `8122a19a-5ea5-42b7-9200-3dc9c8582256` is active in Singapore at `https://bravo-website-jp66o.ondigitalocean.app`, from `migration/digitalocean-spaces`, on `apps-s-1vcpu-0.5gb`. The DigitalOcean GitHub integration exposes only the Bravo repository. Initial deployment `526d5121-cf03-4162-86c8-b0964b8692de` and config deployment `3effc305-32e5-4078-ae93-511891dad064` are ACTIVE. `.do/app.yaml` sets the actual origin while `deploy_on_push=false`, `CONTENT_READ_ONLY=true`, and `SITE_INDEXABLE=false`.

Health and read-only admin/footer checks passed; storage is ready and save/upload remain disabled. Public routes, canonical/noindex, sitemap and robots checks passed. Do not attempt writes to the imported destination bucket. Isolated cloud write/persistence/restore/rollback, 512 MiB memory, billing, and isolated Telegram checks remain.

Security incident: secret-bearing spec validation unexpectedly echoed temporary environment values. The affected bucket-scoped key was revoked/replaced and DO-only admin/session values regenerated before deployment. No R2 or Vercel Production credentials were included or changed. Never validate secret-bearing specs; validate only `.do/app.yaml`.

Branch remains at `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; Actions run `46670548896` passed. `.do/app.yaml` and migration docs have local uncommitted changes. Preserve unrelated worktree changes. Actual billing after App creation has not been checked.

## Historical pre-deployment checkpoint — 2 December 2026

The owner approved the $10/month base target (one $5 App Platform service plus the $5 Spaces subscription) and authorized provisioning, migration, and testing. Domain/DNS work is deferred. Deletion/retirement of old infrastructure still requires final approval.

Owner completed OAuth for the active Bravo account in `bravo-migration`; the free Bravo project exists. A dedicated Singapore bucket, `bravo-website-prod-c0df1489`, was created with a bucket-scoped read/write key. The key and freshly generated DO admin secrets are stored only in ignored `.env.local`; the unusable first key created during transfer was removed. The three older `first-project` buckets and two existing keys remain untouched; their purposes, contents, provenance, ACL/privacy, and billing are unknown. A private temporary object returned HTTP 403 to anonymous GET and was deleted. `GetBucketAcl`/`GetBucketPolicy` returned AccessDenied, so ACL enumeration is not verified.

The verified R2 snapshot was imported into the new bucket: 127 media/other objects and 8 JSON documents (135 total). A fresh Spaces snapshot verified the 135 objects and 8 documents; source-plan comparison found zero missing/unexpected keys or content/hash/content-type/metadata mismatches. R2 was not modified. App Platform remains empty because `doctl apps create` returned HTTP 400 `GitHub user not authenticated`; the browser is waiting for GitHub sudo confirmation for `@chengleangm`. The authorized base target remains $10/month, but billing after bucket creation has not been rechecked. The published branch is `migration/digitalocean-spaces` at `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; CI run `46670548896` passed. Preserve unrelated worktree residue and do not repeat successful tests/builds without relevant code changes.

Authenticated Cloudflare confirms R2 bucket `bravo-admin-storage` in account `c0ca9a7ccf6b8acc9cba9f055f6d2257`, with 81 objects / 65.64 MB and Public Access enabled. The active User API token `bravo-r2-migration-readonly-20261201` is Object Read only, bucket-scoped, and expires 31 December 2026; its fresh S3 pair is saved only in ignored `.env.local`. `R2_SESSION_TOKEN` is absent. The verified read-only backup `.migration-tests/r2-source-20261202-000148` contains 81 remote objects (65,638,096 bytes), 64 local files, 8 JSON documents, and 145 entries total; all object and manifest checksums passed, and available object metadata was recorded. The source inventory stayed stable during backup. A first token roll's values appeared in a browser-tool snapshot; the same scoped token was rolled again immediately to invalidate that pair, and the fresh pair was transferred locally without returning it in tool output. No R2 object was modified; no Spaces import or production write occurred. The account-wide Admin Read & Write token remains untouched.

The published branch is `migration/digitalocean-spaces` at `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; CI run `46670548896` passed. Existing local test/build/typecheck/lint results remain the latest; do not repeat them without relevant changes. Preserve unrelated worktree residue. No DNS or Vercel Production change is authorized by this checkpoint.

## Target architecture

The target is Bravo's separate DigitalOcean account (`bravo-migration` CLI context), $5 App Platform service plus $5 Spaces base subscription. No MongoDB, PostgreSQL service or Droplet. Taxes, storage/transfer overages and any external automation charges are not included in the $10 base.

## How updates preserve content

The Docker image contains application code. The private Spaces bucket contains `config/<section>.json`, media files, and `revisions/<section>/<timestamp>-<uuid>.json`. The app reads saved JSON before using read-time defaults. A save replaces only that section and first archives its previous saved value. Uploads have unique names. Deployments run neither imports nor seeds and do not upload repository sample content. Keep the bucket and runtime environment unchanged when replacing code.

This is persistent object storage, not a relational database. It follows the original R2 content model. Two editors saving the same section can overwrite one another's changes; use one editor per section at a time. Previous saved values are retained for recovery, but revision history is not a substitute for separate verified backups. Do not edit a default shown during a storage failure and assume it represents the latest live content.

## Owner flow

For menu, prices, photos or text: open `/admin`, sign in, edit the relevant section, click Save, and check the live page. No code deployment is needed. Existing screens are reused. Footer settings control footer restaurant details; independent header/contact-page copy and reservation choices remain code-defined as recorded in the older runbook.

For code changes: back up first, change only the relevant code, run tests/lint/build, test using separate staging content, then deploy the reviewed code. Never run an import or a seed during a regular deployment. Verify existing admin content and media after deploy. Rolling back a compatible app image leaves Spaces content intact. Never restore an older whole bucket merely to undo a styling change.

## Configuration and provisioning boundary

`deploy/app.yaml` uses `apps-s-1vcpu-0.5gb`, one instance in Singapore, `CONTENT_STORE=spaces`, `STORAGE_PROVIDER=spaces`, and initially `CONTENT_READ_ONLY=true`. Supply a private `SPACES_BUCKET`, endpoint `https://sgp1.digitaloceanspaces.com`, region `sgp1`, scoped key pair, secure `ADMIN_PASSWORD` (16+ characters), independent `ADMIN_SESSION_SECRET` (32+ characters), and exact HTTPS `APP_ORIGIN`. Leave `SPACES_PUBLIC_URL` empty so media uses the restricted `/media/` proxy; keep configuration, revisions and backups private. Preserve live Telegram settings only after testing; disable them in staging. Do not reuse gym credentials.

The DO `bravo-migration` context is authenticated and can create free projects. Check the existing Spaces buckets and keys before creating any credentials or storage. Do not switch contexts or use gym credentials. The owner approved one $5/month app and the $5 Spaces base target; do not add a database, Droplet, backup worker, or duplicate Spaces bucket. Verify existing Spaces billing and payment status before further paid provisioning.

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

## Historical pre-creation command card — superseded 2 December 2026

The App now exists and is active; do not run the `apps create` command below. Use App ID `8122a19a-5ea5-42b7-9200-3dc9c8582256` and current handover steps. A secret-bearing spec validation previously echoed environment values; never validate secret-bearing specs or print App API responses. Validate only the secret-free canonical `.do/app.yaml`.

Current checks (2 December 2026): DO OAuth succeeds for `bravo-migration`, and `.do/app.yaml` validates. The dedicated bucket has been populated and verified; old `first-project` resources remain untouched. App creation is blocked on GitHub authorization: complete the open GitHub sudo-confirmation page, then retry. The current API error is HTTP 400 `GitHub user not authenticated`; do not bypass the account integration.

Before any resource creation, run these read-only checks from the repository root:

```powershell
doctl auth list
doctl --context bravo-migration account get
doctl --context bravo-migration apps list
doctl --context bravo-migration apps spec validate .do/app.yaml
```

The reviewed branch is already published at `origin/migration/digitalocean-spaces`. The owner approved the $10/month App + Spaces target and provisioning. Do not push to `main`, change DNS, or enable production writes. If the branch needs later updates, review and push only that branch:

```powershell
git push --set-upstream origin migration/digitalocean-spaces
```

The remote branch exists. The private destination bucket and scoped key are already provisioned; do not create duplicates. After completing GitHub sudo confirmation, create the App Platform resource using `.do/app.yaml` plus an ephemeral secret-bearing spec generated from ignored `.env.local` (the canonical template must remain free of secret values):

```powershell
doctl --context bravo-migration apps create --spec <ephemeral-secret-spec> --project-id 0ab6306c-baf9-476f-9014-36ddfe70fa30
doctl --context bravo-migration apps list
doctl --context bravo-migration apps get APP_ID
```

The first command provisions the approved $5/month app. The ephemeral spec must set the new bucket/endpoint, bucket-scoped credentials, fresh DO admin credentials, and keep `CONTENT_READ_ONLY=true` and `deploy_on_push=false`. After creation, use the actual default ingress for `APP_ORIGIN` and `SITE_URL`; never guess the hostname. Do not place secret values in `.do/app.yaml`, logs, Git, chat, or docs. Configure Telegram only after deciding on an isolated test chat; do not send test messages to production. Recheck billing after provisioning.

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

4. Verify the imported keys/checksums and app pages while still read-only. Set the approved production bucket and exact origins; confirm login, private media and independent content sections. Change `CONTENT_READ_ONLY=false`, `SITE_INDEXABLE=true`, `SITE_URL` and `APP_ORIGIN` only after the owner authorizes launch. Domain/DNS configuration is deferred until the owner resumes that phase.
5. Add only the domain and DNS records DigitalOcean provides. Verify HTTPS, canonical URL, sitemap/robots, forms and media. Keep Vercel and R2 available. Do not retire anything.

Preferred rollback is to roll back App Platform application code while keeping the same Spaces bucket, so new uploads and edits remain intact. The equivalent isolated rebuild/restart persistence check has passed; an actual DO revision rollback remains untested until provisioning is approved. If hosting rollback to Vercel is required after Spaces writes begin, freeze both editors and use a separately tested migration-compatible Vercel deployment pointed at the same Spaces bucket. The old Vercel/R2 code path is not a safe automatic rollback: there is no verified Spaces-to-R2 reverse-sync command, and migrated media URLs may require the migration-compatible `/media/` route. Do not switch production writes to Spaces until cloud persistence and same-bucket application rollback have been tested. After Spaces writes, never point the old app at an older R2 snapshot; test the bridge or reverse sync first. DNS rollback and data rollback are separate operations.
