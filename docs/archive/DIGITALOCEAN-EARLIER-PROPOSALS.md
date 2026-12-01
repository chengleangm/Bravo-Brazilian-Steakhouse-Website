# Bravo DigitalOcean migration runbook

**CURRENT PLAN:** [App Platform + Spaces only](SPACES-RUNBOOK.md), confirmed after the alternatives below. No MongoDB, paid PostgreSQL, or Droplet. The remainder records earlier preparation and is not the deployment specification.

Prepared 26 November 2026. This is a prepared migration, not a completed live deployment.

**Current direction:** Match Blue House Gym's App Platform / Spaces / MongoDB Atlas services in **Bravo's separate account**. See [the verified reference and remaining work](BRAVO-MATCH-GYM.md). This supersedes both earlier cost proposals below; PostgreSQL implementation and tests are retained as prior work, not the current deployment target.

**Budget update:** The user has set a maximum of $10/month for Bravo. The managed-service cost proposals below are superseded by [the budget candidate](DIGITALOCEAN-BUDGET.md). Existing migration and verification instructions remain useful, but the persistent-disk deployment requires additional implementation/testing and is not yet ready to provision.

## What exists today

- Next.js website and backend in one app. Vercel configuration and environment metadata are present; the live domain/active deployment still need account verification.
- No SQL database is used by the original code. Production content lives in R2 as `config/<section>.json`; local development uses `data/*.json`.
- Uploads live in R2. This checkout also contains 54 files in `public/` and 10 content JSON files. They are not proof of everything uploaded to production.
- Existing responsive admin screens cover menu/prices/team, hero text, home sections, page photos, featured dishes, promotions, catering, gallery, short videos, promo video, and footer settings. Footer settings include restaurant identity, contact details, address, opening hours, social links, and logo.
- Footer settings currently affect the footer. Independent header/contact-page text, reservation time choices, FAQs, and reservation WhatsApp destination remain defined in code. Do not assume a footer change changes those separate sections.
- Reservations/contact/catering submit to Telegram. WhatsApp links, social networks, Google Maps, Google Fonts, jsDelivr icons, Unsplash fallback images and optionally YouTube remain external services. Preserve the Telegram bot/chat configuration; Vercel Blob/KV variables found locally are not used by current app source.
- Uncommitted work was already present before this migration and has been preserved.

See [the account access and lower-cost review](DIGITALOCEAN-COST-ACCESS.md) for the 403 diagnosis, existing-resource inventory, and conditional $25/month option.

## Proposed infrastructure and approval boundary

Use one DigitalOcean App Platform web service in Singapore, one Managed PostgreSQL cluster in the same region, and private Spaces buckets for media and backups. This avoids maintaining a Linux server and keeps uploads and database content outside the app filesystem.

| Resource | Proposed size | Approximate monthly cost |
| --- | --- | --- |
| Web service | `apps-s-1vcpu-1gb-fixed`, 1 GiB, one instance | $10 |
| Managed PostgreSQL | Smallest suitable production plan, about 1 GiB | $15–$15.15 |
| Spaces Standard subscription | Media and separate backup bucket, shared base allowance | $5 |
| Nightly backup job | `apps-s-1vcpu-1gb-fixed`, only running during backup | Additional runtime usage |
| Total baseline | Before taxes/overages/old hosting | About $30–$30.15 |

Allow about $10/month extra while a second staging web service runs. Staging can have a separate database/user on the same cluster to limit cost, or a separate cluster (another approximately $15/month) for stronger isolation. Backup snapshots duplicate media, so 30 daily full snapshots can exceed the included storage quickly. Confirm live media size before committing to the estimate. Media proxied through the web app also consumes app outbound transfer.

Sources checked: [App pricing](https://www.digitalocean.com/pricing/app-platform), [database pricing](https://www.digitalocean.com/pricing/managed-databases), [Spaces pricing](https://docs.digitalocean.com/products/spaces/details/pricing/), [scheduled jobs](https://docs.digitalocean.com/products/app-platform/how-to/manage-jobs/).

Before provisioning, approve these exact actions: create the web service, managed PostgreSQL cluster, separate staging/production database users and databases, private media/backup buckets, and scheduled backup job. Names must be globally available. No live domain is included in `deploy/app.yaml`. No resources have been purchased or created.

Rollback before domain cutover: leave Vercel/R2 serving traffic. Disable the new app if required; retain new data/resources pending explicit deletion approval. After cutover, use the rollback process below. Domain changes and deletion each require separate approval.

## Implementation

- `CONTENT_STORE=postgres` selects PostgreSQL. Leaving it unset retains legacy R2 storage. Database failures never write to local files or R2 as a fallback.
- `migrations/001_content.sql` explicitly creates additive tables and an automatic content revision trigger. Builds, starts and deployments never seed, import or reset content.
- `STORAGE_PROVIDER=spaces` selects Spaces with its own credentials. New uploads use unique object names. The app never deletes stored upload objects.
- Private media is served through `/media/...`; configuration/backups and non-media files are blocked. Video range requests are supported. Leave `SPACES_PUBLIC_URL` empty unless a separately reviewed public media delivery setup is configured.
- Admin sessions are HMAC signed, expire after eight hours, and use HttpOnly/Secure/SameSite cookies in production. Password changes invalidate sessions. Production login attempts use a database-backed global limit of 20 per ten minutes. This deliberately avoids trusting arbitrary forwarded IP headers; a burst of attempts can temporarily prevent all admin logins.
- Content writes and uploads also check the session at the storage/route layer. `CONTENT_READ_ONLY=true` pauses editing and uploads during cutover.
- Next.js/React were upgraded for currently reported security fixes. Existing UI lint patterns are retained as visible warnings; no broad UI redesign was performed.

## Secrets and access

Use `.env.example` as a checklist. Store actual values in ignored environment files locally and encrypted runtime variables in DigitalOcean. Never paste keys into chat or commit them.

Web service needs `CONTENT_STORE`, `DATABASE_URL`, `DATABASE_CA_CERT`, `STORAGE_PROVIDER`, `SPACES_*`, `ADMIN_PASSWORD` (at least 16 characters), `ADMIN_SESSION_SECRET` (at least 32 random characters), `APP_ORIGIN`, `CONTENT_READ_ONLY`, and Telegram variables. Set `APP_ORIGIN` to the exact HTTPS origin serving the dashboard. Configure each staging and production app separately.

Download PostgreSQL's CA certificate. TLS verification is enabled; do not disable it. Add only the app and approved migration machine to database trusted sources. Use an application role with SELECT/INSERT/UPDATE on content tables and the permissions needed for revisions and login attempts; reserve schema ownership for migration credentials. Enable DigitalOcean account MFA and protect the shared admin password in a password manager. The existing dashboard uses one shared admin account, not individual staff accounts or app-level MFA.

The repository already tracks `cookies_admin.txt`. The former application stored the admin password in its cookie. Treat old cookies/passwords as exposed: choose a new admin password before release, exclude that file from deployments (Docker exclusion is included), and review repository history/access. No existing file was deleted here.

Backup credentials must be job-only, scoped to a separate private bucket. The web service should not have backup-bucket credentials. Keep an additional encrypted offline copy outside the DigitalOcean account.

## Source backup and restore verification

Cloudflare OAuth was reauthorized successfully on 26 November 2026. The configured bucket `bravo-r2-bucket` does not exist; the account's bucket is `bravo-admin-storage`. The old S3 credentials also failed with `SignatureDoesNotMatch` against the correct bucket. The endpoint account was correct. Temporary, read-only R2 credentials were obtained through authenticated Cloudflare access and verified by listing and reading objects. `.env.local` now contains the corrected bucket and these temporary credentials; the original environment file is preserved under the ignored `.migration-tests/` directory. These credentials expire 24 hours after issuance on 26 November 2026: do not deploy them or expect uploads to work with read-only permissions. Obtain fresh credentials for the final backup if needed; use separate permanent Spaces credentials for DigitalOcean. No remote object has been written, deleted or replaced.

`backups/source-20261126-verified` contains 81 R2 objects (65,638,096 bytes), eight live content documents, and 64 repository files. All 145 files passed checksum verification and local restore into `.migration-tests/source-restored-20261126`. The actual migration CLI also restored all eight live documents and media into isolated local PostgreSQL/S3 fixtures and refused a repeat overwrite. The reviewed source media origin is `https://pub-11575509112d4c2c97301ca8c6c4f447.r2.dev`; `https://t.me` links remain external. A fresh snapshot is still required at cutover to include later edits.

Commands run from the repository root with Node 22+. Each snapshot uses a NEW directory:

```powershell
node --env-file=.env.local --import tsx scripts/migrate.ts backup-source backups/source-YYYYMMDD-HHMM
node --import tsx scripts/migrate.ts verify backups/source-YYYYMMDD-HHMM
```

This reads every R2 object, hashes the bytes, preserves content type, exports config JSON, and includes local `data/` and `public/`. It checks the bucket inventory before/after and fails if objects change. A failed/partial run has no valid complete manifest; never import it. Inventory equality is not a substitute for a final editing freeze.

Local-only backup (already completed) is useful but is not an authoritative production backup:

```powershell
node --import tsx scripts/migrate.ts backup-local backups/local-YYYYMMDD-HHMM
```

Restore files into a new, isolated local directory; never over the source:

```powershell
$env:RESTORE_DIRECTORY = '.migration-tests/restore-YYYYMMDD-HHMM'
node --import tsx scripts/migrate.ts restore-local backups/source-YYYYMMDD-HHMM
```

The restore verifies each file's checksum after writing. Keep the manifest and checksum together. Backups may contain private restaurant content: `backups/` is ignored by Git and Docker, but this checkout is inside OneDrive. Move an encrypted archival copy to an approved location before relying on it for disaster recovery.

## Staging migration

1. Obtain resource approval, then create the isolated resources. Connect the repository to App Platform and fill in `deploy/app.yaml`; set all runtime secrets in the dashboard. No secrets are needed during Docker build.
2. Create `.env.migration` with the EMPTY destination database, Spaces destination credentials and the original R2 bucket name. Set `SOURCE_MEDIA_ORIGINS` to a reviewed comma-separated list of exact origins used for source media (R2 public/custom domain and account/bucket endpoint where applicable). Do not include third-party stock-photo/social origins.
3. Apply the schema explicitly, review the import plan, then import:

```powershell
node --env-file=.env.migration --import tsx scripts/migrate.ts schema --apply
node --env-file=.env.migration --import tsx scripts/migrate.ts import backups/source-YYYYMMDD-HHMM --include-local-defaults
node --env-file=.env.migration --import tsx scripts/migrate.ts import backups/source-YYYYMMDD-HHMM --include-local-defaults --apply
```

`--include-local-defaults` fills ONLY documents absent from the source with the reviewed local JSON. It never replaces source documents. Without that option, missing sections retain existing read-time defaults until saved. Review every section before launch.

The importer requires empty content/revision tables and a quiet destination bucket. Do not run competing imports or enable target editing during transfer. Existing identical media is verified and reused; different destination bytes cause failure. Remote media keys are preserved; repository assets are copied under `legacy-static/`. Content URLs matching approved source origins and local files are changed to `/media/` URLs. Unmatched third-party URLs remain external. Review all stored URL hosts to ensure no old R2 references remain before retiring R2. The import copies all source media, including unreferenced files, rather than deleting them.

4. Deploy initially with `CONTENT_READ_ONLY=true`; confirm `/api/health`. Then enable editing on staging only. Keep staging Telegram disabled to avoid test submissions to staff. Test production delivery with an explicitly approved test reservation later.
5. At desktop and phone widths: sign in, open every admin section, edit a test item and price, upload a photo/video, save and confirm the public page. Check menu, gallery, promotions, catering, footer and all customer buttons/forms. Check failed login, signed-out saves and expired sessions.
6. Record test content and media hashes, redeploy the same app with unchanged database/bucket settings, then confirm edits and files are still identical. Repeat after a code change. Check video playback and seeking.
7. Export staging, restore to a fresh isolated database/bucket using the commands below, and repeat the customer/admin checks. DigitalOcean TLS/ACLs, real-device rendering and real Telegram delivery still require validation on the provisioned environment.

## Ongoing backups and recovery

Use Managed PostgreSQL automatic backups/PITR according to the selected plan and confirm its actual retention in the account. In addition, install `deploy/backup-job.yaml` after approval. It runs at **03:00 Asia/Phnom_Penh daily** and copies a consistent content/revision snapshot plus all media into a separate private backup bucket. Each uploaded backup file is downloaded and checksum-verified. Add a failed-job alert in DigitalOcean and check the job daily. A snapshot missing its objects or checksums is invalid even if a manifest exists.

Proposed retention: 30 daily snapshots and a monthly offline archive retained 12 months. No automatic deletion is configured. After approving that retention/deletion policy, configure a 30-day bucket lifecycle for `snapshots/`; this is a separate destructive-policy action. Until then, monitor storage growth and keep all backups. Revision history is retained indefinitely until a reviewed retention process is added.

Manual export:

```powershell
node --env-file=.env.production --import tsx scripts/migrate.ts backup-target backups/production-YYYYMMDD-HHMM
node --import tsx scripts/migrate.ts verify backups/production-YYYYMMDD-HHMM
```

For a remote snapshot, download the entire `snapshots/<timestamp>/` directory preserving its `objects/`, `manifest.json`, and `manifest.sha256` layout with a trusted S3 client, then verify it locally. Restore into a NEW database and a separate private media bucket:

```powershell
node --env-file=.env.restore --import tsx scripts/migrate.ts schema --apply
node --env-file=.env.restore --import tsx scripts/migrate.ts import backups/production-YYYYMMDD-HHMM
node --env-file=.env.restore --import tsx scripts/migrate.ts import backups/production-YYYYMMDD-HHMM --apply
```

The import verifies database JSON and media bytes, and refuses nonempty content/revision tables. Existing revisions are restored; restoration itself creates another current-state revision. Login throttling entries and credentials are not restored. Test the restored site before changing app connection settings. Record the timestamp and any updates made after it. Never roll a live database back blindly or drop tables to make an import run.

## Final cutover and rollback

1. Get approval for the precise DNS/domain change, identify the existing record values and TTL, and record them in a private operations note. Lower TTL in advance only with approval. Keep Vercel and R2 available.
2. Agree a short editing freeze. The old deployed version may not support `CONTENT_READ_ONLY`; either deploy this compatible freeze mechanism with configured auth secrets or explicitly pause all editors. Confirm no active saves/uploads before taking the final source snapshot. Customer messaging remains available.
3. Take and verify a NEW source backup. Import into an EMPTY production database/private bucket, not the staging database containing tests. This includes changes made during staging. Keep both dashboards frozen while verifying the final dataset.
4. Confirm live Telegram variables, exact `APP_ORIGIN`, HTTPS, all pages/media, matching content counts and hashes, and a verified production restore. Set the final domain and DNS only after the separate approval. Test both apex/www behavior as applicable.
5. Enable only the new admin dashboard. Keep the old dashboard frozen to avoid divergent edits. Monitor errors and reservations closely. Retain the old system for at least seven days and until an agreed rollback window expires.
6. If rollback is necessary before any new writes, restore the recorded DNS records and original app configuration. If any new edits/uploads exist, first freeze the new dashboard and take a verified snapshot; reconcile those changes into the old system or keep the new datastore while rolling back application code. Do not point to stale R2 content and silently discard new edits. DNS caches may serve both sites during propagation.
7. Retiring old infrastructure or deleting old objects requires separate approval after verification. Deploying a prior application version must remain compatible with the current database schema; the additive migration needs no destructive down migration.

## Owner instructions

Open `/admin`, sign in, choose the section, edit, click Save, wait for confirmation, and check View Live Page on your phone. Use Menu for items/prices; Photos/Gallery for pictures; Promotions and Catering for offers; Footer Management for footer identity, phones, address and hours. Uploaded files remain stored even when a card is removed. Contact the developer for independent contact/header text changes or layout changes.

For future code updates: run `npm ci`, `npm test`, `npm run lint`, and `npm run build`; deploy to staging, verify, then deploy the approved revision. Keep production database and Spaces environment values unchanged. Never run import/seed/reset during deployment. Reapply additive migrations only when an update needs them, with a verified backup first.

## Verification record

- Local backup: 64 files from `data/` and `public/`, restored into `.migration-tests/restored` and checksum-verified.
- Automated tests: session tampering/expiry/password rotation; additive schema/revision history; PostgreSQL-engine persistence across close/reopen; backup corruption detection; scoped URL rewriting.
- Isolated production-mode HTTP smoke: public routes, login, authorization, cross-origin write rejection, content edit, uploaded bytes, byte ranges, private-config blocking; content/media survived app restart and a full application rebuild/restart.
- Actual migration CLI exported local test database/media, restored into an empty isolated database/bucket fixture, refused overwrite on a second import, and preserved content after schema reapply.
- Headless Chrome at 390px and 1440px: signed in through the login form, opened hero/menu/gallery/settings screens, checked no horizontal page overflow, saved hero content through the UI and confirmed the stored value. Screenshots are in `.migration-tests/admin-390.png` and `admin-1440.png`.
- PGlite and an unsigned local S3 fixture are used for these tests. They do not verify DigitalOcean PostgreSQL networking/TLS, Spaces signing/ACL compatibility, or live R2 completeness.
- Production build passed. Dependency audit reported zero known vulnerabilities after the upgrade. Existing UI lint warnings remain documented in `eslint.config.mjs`.
- Verified the standalone output excludes `.env.local`, saved cookies, backups and `.migration-tests`.
- Live R2 backup and isolated local restore passed as recorded above. Linux Docker production build passed after repairing Linux-specific optional dependency lock entries. Cloud staging deployment/redeployment, cloud restore, real-device review, real messaging and DNS cutover are NOT complete.

To reproduce local integration checks, use separate terminals: `node --import tsx tests/local-stack.ts`, then `npm run build` followed by `node tests/start-app.mjs`, then `node --import tsx tests/http-smoke.ts` and `node --import tsx tests/browser-smoke.ts`. The browser check requires Google Chrome installed. Restart the test app and run `node --import tsx tests/http-smoke.ts --after-restart`. All fixtures bind to loopback and explicitly disable real Telegram delivery. Do not rebuild `.next` while browser checks are running.
