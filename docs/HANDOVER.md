# Handover: resume here

Read master prompt, status, AGENTS and CLAUDE first. Current architecture is only App Platform + Spaces in Bravo's separate account, not the gym account. Use `doctl --context bravo-migration`. Last 403 explicitly requires a payment method; client owns that action. No paid resources or DNS changes have occurred.

Local files are the checkpoint; no commit/push has been made because user work was already mixed into this checkout. Branch `migration/digitalocean-spaces` preserves all changes. Do not reset/clean/stash away client work. Secrets, backup data and test outputs are ignored.

## Newest checkpoint — public-history security review and restore fix, 26 November 2026

- **Cookie/history:** `cookies_admin.txt` was reachable in three commits. All three versions contain only a Netscape HttpOnly `_vercel_sso_nonce` record with expiry 12 July 2026; none contains the site's `admin_session` cookie. Treat the nonce as compromised, but it was expired before this checkpoint. The local copy has been removed; only its deletion is staged, and `cookies*.txt` remains ignored. Public history is unchanged.
- **Credential invalidation:** `origin/main`'s legacy site auth sets `admin_session` equal to `ADMIN_PASSWORD`. Changing that Vercel production variable and deploying the verified live `main` revision would invalidate all active site-admin sessions and force admins to log in again. No admin-password rotation is warranted solely by the expired SSO nonce. The new DO deployment must use a fresh `ADMIN_PASSWORD` and independent `ADMIN_SESSION_SECRET`.
- **History coverage:** complete non-shallow local history has 166 reachable commits; remote heads/tags enumerate only `main` and no tags. GitHub secret-scanning returned no alerts. Local scans covered 550 historical text blobs and 145 current publishable files; the path audit found the cookie but no actual `.env`, backup archive, database dump, or customer export files. `data/*.json` are website defaults/content. Binary blobs were not text-scanned, and the scan cannot prove absence of all private information.
- **Review finding fixed:** the full working diff review found database import duplicated content revisions by firing the insert trigger and then restoring snapshot history. `restoreDatabaseSnapshot` now removes only generated revisions for PostgreSQL history restores into the already-verified-empty destination before restoring saved revisions. Added a PGlite regression test in `tests/migration.test.ts`.
- **Validation:** `npm test` 8/8 passed; `npx tsc --noEmit --incremental false` passed; `npm run lint` passed with 28 warnings and zero errors. No production build repeated because the Next app/runtime was unchanged. No deployment-specific test repeated.
- **Git/status:** branch `migration/digitalocean-spaces`; 90 reviewed paths are committed locally as `f2a792b`, not pushed. A documentation-only follow-up captures this checkpoint. The remaining worktree contains modified `tsconfig.tsbuildinfo` and preserved untracked historical/out-of-scope drafts and backup templates. No history rewrite, production auth change, paid resource, DNS change, or GitHub setting change.
- **Security follow-up:** the expired nonce does not require production authentication changes. If separate evidence later shows an actual admin credential exposure, update Vercel `ADMIN_PASSWORD` and deploy the verified current production `main` revision; all legacy sessions will end. Never deploy the unfinished migration branch to Vercel.
- **Changed files:** `scripts/migration-lib.ts`, `scripts/migrate.ts`, `tests/migration.test.ts`, `AGENTS.md`, `.github/copilot-instructions.md`, `docs/MIGRATION_MASTER_PROMPT.md`, `docs/MIGRATION_STATUS.md`, `docs/HANDOVER.md`, `docs/SPACES-RUNBOOK.md`, `docs/ENVIRONMENT_INVENTORY.md`, and `docs/DIGITALOCEAN.md`; local `cookies_admin.txt` was removed and its staged deletion retained.

## Newest checkpoint — 26 November 2026, deployment prep

- DigitalOcean API authentication is valid: `doctl --context bravo-migration account get` succeeds (account status `warning`), `apps list` is empty, and app-spec validation is blocked by the explicit missing-payment-method 403. Do not rotate the token; the client must add billing before provisioning. No resources created.
- `.do/app.yaml` and `deploy/app.yaml` parse and match. Cost/size remain $5 App Platform + $5 Spaces, Singapore, 512 MiB/1 vCPU, private storage, initial read-only, auto-deploy disabled. The migration branch in the spec is not on GitHub yet. See the approval-gated commands in `SPACES-RUNBOOK.md`.
- Vercel production variable names are inventoried in `ENVIRONMENT_INVENTORY.md`; protected ADMIN/R2 values were unavailable, Telegram values were not exposed in chat/docs, and unused `BLOB_*` variables are excluded. No DB URL was listed. New admin session secret must be generated securely.
- Existing migration code/tests demonstrate dry-run safety, metadata preservation, identical resume without writes, and refusal to overwrite newer content. Do not repeat the 7-test suite, Linux build, 512 MiB smoke, source restore, or native persistence checks absent relevant code changes. Real Spaces signing/ACL and cloud persistence remain pending.
- Local `.github/workflows/validate.yml` now runs CI only (tests/lint/build); no deployment action or GitHub settings change was made. Remote Pages is still `built` from legacy `main:/`, and `main` is unprotected. Owner approval is needed before disabling/reconfiguring Pages or enabling required checks. DO auto-deploy stays off until reviewed code is merged and launch approved.
- Git security: the latest checkpoint above corrects the cookie classification. The local expired Vercel nonce is removed; its staged deletion remains. GitHub scanning and local pattern checks found no other recognized credentials; no private backup/customer exports are staged. Public history is unchanged.
- Branch `migration/digitalocean-spaces` equals the current `origin/main` base commit; it is local-only. Only staged item is `D cookies_admin.txt`; all other pre-existing changes remain unstaged. No commit/push. Exclude `tsconfig.tsbuildinfo` from a future commit. The repo still needs owner review of its broad existing migration diff.
- Docker contexts `default` and `desktop-linux` both point at the local daemon and show only `bravo-migration-linux-check` (old `:local` image). No Blue House containers are present; its images/volumes remain unchanged. Do not recreate/restart them. Docker and WSL2 are healthy; latest test/space-build evidence is in the prior checkpoint.
- No Docker build is running. Existing isolated fixture/app listeners remain at `127.0.0.1:59000`, `:55432`, `:3100`, and `:3102`; they were left running. No app/runtime secrets were printed or read from the protected export in this continuation.
- A safe, verified rollback within App Platform keeps the same Spaces bucket. Spaces-to-R2 reverse sync and a Vercel/Spaces bridge are not tested; do not revert to old R2 after client writes until one of these paths is rehearsed.

## Evidence and reusable work

- `backups/source-20261126-verified/manifest.json` + checksum/content-addressed objects: verified real source backup. `.migration-tests/source-restored-20261126`: verified local restoration.
- `.migration-tests/spaces-redeploy-build.log`: successful Spaces production rebuild. `.migration-tests/docker-build.log`: earlier Linux image build success. Do not cite the old Linux build as verification of later code.
- `tests/spaces-restore-smoke.ts`: source import -> backup -> isolated restore -> identical documents/files and overwrite refusal.
- `tests/spaces-http-smoke.ts`: admin save/upload plus unchanged menu and previous-content revision.
- `tests/http-smoke.ts --after-restart`: persistence check against `.migration-tests/expected.json`.
- `tests/browser-smoke.ts`: phone/desktop admin checks. Screenshots in `.migration-tests/admin-390.png` and `admin-1440.png`.
- `scripts/migrate.ts`: explicit backup-source/backup-spaces/import-spaces/verify/restore-local/backup-scheduled. Never run import from a normal deploy hook.
- `deploy/spaces-backup-workflow.yaml`: disabled GitHub schedule template. Check included minutes/billing and configure private secrets before enabling; no schedule is installed.

## Local test processes

Previous test stack listens on 127.0.0.1:59000 (unsigned S3 fixture) and :55432 (historical PGlite). App uses :3100. Check listeners before starting duplicates. Only stop processes whose command line confirms they belong to these tests. Test command: `node tests/start-app.mjs --spaces`; credentials in this test file are intentionally fake. Never substitute production credentials into tests.

## Latest verified checkpoint — 26 November 2026

- The interrupted latest Docker build completed successfully. `.migration-tests/recovered-docker-build.log` ends with `DONE`; image `bravo-migration-check:current` is `422871bb26da`. No build is still running.
- `npm test`: 7/7 passed, including resumable import/metadata protection and the recent storage/domain safety tests.
- Latest Linux image smoke-tested with 1 CPU, a hard 512 MiB memory/no-swap limit, 256 MiB Node heap, and the isolated S3 fixture with fake credentials. Health plus homepage, menu, about, promotions, catering, gallery, contact, robots and sitemap returned 200. Observed memory was 53.34 MiB and it was not OOM-killed. This does not certify sustained traffic or real Spaces performance.
- Source snapshot restore (8 content documents, 135 objects), admin edit/upload/revision and native code-change rebuild/restart persistence had already passed. No relevant code changed, so these checks were not repeated. Real DigitalOcean import, admin write, restore and deployment persistence are still pending.
- C: free space was 14.51 GiB; Docker Desktop and docker-desktop WSL2 are running. No Docker prune/deletion occurred. The temporary 512 MiB container created for the smoke test was stopped/removed; the pre-existing `bravo-migration-linux-check` container remains running unchanged.
- **Blue House discrepancy:** `docker ps -a` on current `desktop-linux` shows no Blue House containers, despite an older note saying both restarted. Its three images and four named volumes are still present. Container health is therefore unverified; do not start/recreate them speculatively.
- The pre-existing migration container uses old `bravo-migration-check:local`, exposes port 3102, has no configured Docker healthcheck, and returned HTTP 503 at `/api/health`. Do not mistake it for the freshly built image.
- Local fixture stack remains on `127.0.0.1:59000` and `:55432`; test app remains on `:3100`. No credentials or production content were used in the constrained Docker test.
- This checkpoint changed only `docs/MIGRATION_STATUS.md` and `docs/HANDOVER.md`; prior uncommitted work remains untouched on `migration/digitalocean-spaces`. No commit/push, paid provisioning, or DNS update occurred.

## Next actions

There are no required local build/safety-test tasks left from the previous checkpoint. Do not repeat successful tests without relevant code changes.

1. Wait for the client to add payment details and approve $10/month. Then verify the Bravo account and existing resources before provisioning only the approved App Platform + Spaces services.
2. Obtain fresh admin/Spaces credentials securely for DigitalOcean. Rotate Vercel's admin password only if separately confirmed necessary; if needed, deploy the verified live `main` revision so all legacy sessions are invalidated. Never put secrets in Git or logs.
3. Set up an isolated target bucket, import the reviewed R2 snapshot resumably, and verify checksums/metadata. Test real Spaces login, uploads, edits, private media, restart persistence and restore before enabling writes.
4. Get the exact new domain and GoDaddy delegation. Record existing DNS and preserve mail records. Do not cut over until separately approved.
5. Keep `.do/app.yaml` read-only and `deploy_on_push: false` until cloud checks pass; then validate the approved production branch/auto-deploy workflow. Freeze old admin edits for final sync and retain Vercel/R2 for rollback.
6. Clarify why Blue House containers are absent from this Docker context if they are expected; do not restart/recreate unrelated containers.

The client also needs to approve final launch/DNS cutover. See `MIGRATION_STATUS.md`, `SPACES-RUNBOOK.md`, `CLIENT_SETUP.md`, and `DOMAIN_SETUP.md` for exact requirements. Do not claim migration complete.

## Latest checkpoint: local disk full
Vercel authorization succeeded. Production environment listing confirms ADMIN_PASSWORD and R2 settings exist but their values were unavailable in the secure export; Telegram values were available and matched local configuration. No remote configuration changed.
Latest Linux build FAILED with EIO writing Docker buildkit metadata and Next build output. C: reports 0 free bytes. The serial migration test rerun passed session and backup-integrity tests, but PGlite failed with ErrnoError 51 writing its local database. Lint completed successfully. Do not classify these as passing build/restore checks or as evidence against the 512 MiB hosting plan.
No cleanup was performed: user approval is required before deletion. Next: free local disk space with user approval, verify Docker storage health, then resume focused metadata/resume tests, latest build, and 512 MiB runtime/code-change persistence tests. Do not rerun source authentication or already verified source backups. Production remains unchanged.

## Storage recovery, 26 November 2026
User authorized regenerable cache cleanup. npm cache measured 16.86 GiB before cleanup; npm cache clean --force completed successfully. C: subsequently had 13,603,893,248 bytes free (about 13.6 GB). No other usable data drive exists. No project source, backups, .migration-tests, credentials, Git data, documentation or Docker volumes were deleted. Direct PowerShell cache deletion was blocked by automatic policy; npm's scoped cleanup succeeded.
Docker still reports internal blob input/output errors after Windows space recovery. Do not reset/prune volumes or remove its VHDX. Native Windows tests resumed; Docker recovery and Linux memory verification remain pending.

## Recovery verification checkpoint
npm cache cleanup freed sufficient space: C: later measured 18.16 GB free after build/test activity. Only npm-managed regenerable cache was cleaned. No other data drive is available; no Docker cache/volume deletion was attempted. User approved Docker Desktop restart; it remains starting and recovery is not yet verified.
All six original automated tests passed after freeing space. New spaces-resume test passed: dry run writes nothing, metadata preserved, identical resume writes nothing, newer content refused. Latest native production build passed (`.migration-tests/space-recovery-build.log`). Real source snapshot restore rerun passed: eight documents and 135 objects identical, overwrite refused. Admin HTTP edit/upload/revision and unrelated-menu checks passed. A subsequent harmless health response header change is rebuilding for the mandatory code-change persistence test; do not mark that test complete yet.
Current authoritative runbook is docs/DIGITALOCEAN.md -> SPACES-RUNBOOK.md; earlier proposals preserved under docs/archive. Environment inventory records scopes and unavailable protected Vercel values. Dockerfile now accepts public SITE_URL/SITE_INDEXABLE build args.

## Code-change persistence verified
Native production rebuild after changing health-response cache/security headers passed (`.migration-tests/code-change-persistence-build.log`). The isolated app returned HTTP 200 and the newly added X-Content-Type-Options: nosniff header, proving the changed code ran. `tests/http-smoke.ts --after-restart` verified saved hero content and uploaded image bytes persisted; a separate deep equality check confirmed untouched menu JSON was unchanged. Subsequent browser checks passed at 390px and 1440px. Browser checks intentionally saved new fixture hero text after the persistence assertion, so regenerate expected fixture state before repeating that assertion. Lint passed.
The required local code-change persistence sequence is complete. Actual DigitalOcean redeploy/restore and 512 MiB Linux checks remain pending. Docker's normal restart stalled; after authorized restart, its hung Desktop/backend processes and docker-desktop WSL VM were restarted without deleting any data. Recovery still being checked. Blue House Gym local containers need status verification when Docker returns.

## Docker recovered without deleting data
After the full WSL backend restart, docker ps and docker system df succeeded. Both existing Blue House Gym containers restarted (health initially starting). Disk inventory: images 12.67 GB, build cache 8.955 GB with 6.589 GB reclaimable, volumes 1.803 GB. No Docker pruning was needed because Windows already has over 18 GB free. All Docker volumes preserved. Latest Linux build resumed with log `.migration-tests/recovered-docker-build.log`.
