# MASTER TASK — COMPLETE WEBSITE MIGRATION TO DIGITALOCEAN

## Latest acceptance checkpoint — 2 December 2026

The user authorized the $10/month App Platform + Spaces base target and infrastructure testing. The App is restored to imported bucket `bravo-website-prod-c0df1489`, with writes disabled and indexing disabled. Restoration deployment `c4410a69-0281-4a38-8110-1a014238d262` and the auto-deployment following commit `813c3c3` (`6660c9b0-e680-468e-a83c-fdd489fb3364`) reached ACTIVE. Branch is `migration/digitalocean-spaces`, and DigitalOcean auto-deploy is enabled only for that branch. Post-deploy health, public routes, footer GET, admin login and read-only admin status passed. Do not write to the imported bucket or switch the App to legacy `main`; query `doctl` for the current deployment ID after future pushes.

The actual isolated Spaces acceptance test passed: admin content create/edit, image upload and checksum readback; persistence across a GitHub-triggered deploy, restart and DigitalOcean rollback; and preservation of the prior active deployment after a controlled build failure. Test data was removed and the isolated bucket verified empty. GitHub run `46738601687` passed for `c241213`; follow-up commit `813c3c3` passed `46744372647`; both triggered successful DigitalOcean deployments. No imported-bucket content was modified.

The migration is not production-ready. Before enabling writes/cutover, complete concurrent/stale edit protection, isolated remote backup/restore, 512 MiB memory validation, billing recheck and isolated Telegram testing. Same-bucket app rollback passed using the isolated test bucket; the imported bucket was not modified. Remote automatic backups are not enabled. Production-branch promotion, Vercel retirement and DNS are separate gates; domain/DNS is deferred. Branch protection on `main` requires the strict `Tests, lint and build` check and prevents force-push/deletion, but reviewer-count and PR-only requirements are not configured. Preserve unrelated worktree changes and do not repeat already-passed tests without relevant changes.

## Prior execution checkpoint — 2 December 2026 (read-only App deployed)

The owner authorized the $10/month base target and App Platform/Spaces provisioning, migration and testing. Domain/DNS remains deferred; Vercel Production changes, old-infrastructure retirement and production writes require separate approval.

The published migration branch remains `migration/digitalocean-spaces` at `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; Actions run `46670548896` passed. Existing 11 tests, TypeScript, build and lint results remain the latest. `.do/app.yaml` and migration docs now have local uncommitted changes; preserve unrelated worktree changes.

App `8122a19a-5ea5-42b7-9200-3dc9c8582256` is active in Singapore on `apps-s-1vcpu-0.5gb`, from the migration branch, at `https://bravo-website-jp66o.ondigitalocean.app`. GitHub access exposes only the Bravo repository. Both initial deployment `526d5121-cf03-4162-86c8-b0964b8692de` and config deployment `3effc305-32e5-4078-ae93-511891dad064` are active. `.do/app.yaml` records actual origin; `deploy_on_push=false`, `CONTENT_READ_ONLY=true`, and `SITE_INDEXABLE=false`.

Read-only health, admin authentication/status, footer GET, public routes, canonical/noindex, sitemap and robots checks passed. Storage is ready; admin content save and media upload are disabled. The imported private bucket remains untouched.

Security incident: a secret-bearing validation unexpectedly echoed temporary values. The exposed bucket-scoped Spaces key was revoked and replaced; DO-only admin/session values were regenerated before deployment. Do not reuse prior values or validate secret-bearing specs. No R2 source or Vercel Production credentials were involved.

Next: verify billing; test cloud writes/uploads/persistence/restore/rollback only with isolated storage; validate 512 MiB memory behavior; use an isolated Telegram test chat. Keep content read-only and do not change DNS, Vercel Production, GitHub Pages or old infrastructure.

## Historical pre-deployment checkpoint — 2 December 2026

The owner authorized the $10/month base target (one $5/month App Platform service plus the $5/month Spaces subscription) and authorized provisioning, migration, and testing. Domain/DNS work is deferred; deletion or retirement of existing infrastructure still requires approval. A dedicated Singapore Spaces bucket was created and the verified source snapshot was imported; no App Platform service or live-site cutover exists.

The published migration branch is `migration/digitalocean-spaces` at `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; GitHub Actions run `46670548896` passed. The existing report records 11 tests, TypeScript, production build, and lint passing. Preserve unrelated worktree changes and do not repeat successful checks without a relevant code change.

DigitalOcean OAuth was completed in `bravo-migration`; the free Bravo project exists (ID `0ab6306c-baf9-476f-9014-36ddfe70fa30`). The dedicated bucket `bravo-website-prod-c0df1489` is in Singapore and contains the imported baseline: 127 media/other objects and 8 JSON documents. A scoped read/write key is stored only in ignored `.env.local`; fresh DO admin password/session values are locally staged under `DO_ADMIN_PASSWORD` and `DO_ADMIN_SESSION_SECRET`. An unusable first key created during transfer was removed. The three older `first-project` buckets and their two existing keys remain untouched; provenance, purpose, contents, privacy, and cost are not established. The new bucket's S3 ACL/policy queries returned AccessDenied, but an explicitly private test object received HTTP 403 from anonymous GET and was deleted. Do not claim ACL enumeration succeeded.

The imported destination was backed up and compared with the source import plan: 135 objects, 8 documents, zero missing or unexpected keys, and zero content/hash/type/metadata mismatches. R2 and Vercel Production were not modified. App Platform remains empty because `doctl apps create` returned HTTP 400 `GitHub user not authenticated`; GitHub sudo confirmation is still pending in the browser. The current billing amount after bucket creation has not been rechecked; the authorized base target remains $10/month.

Authenticated Cloudflare confirms account `c0ca9a7ccf6b8acc9cba9f055f6d2257`, R2 bucket `bravo-admin-storage` (81 objects / 65.64 MB; Public Access enabled). The active User API token `bravo-r2-migration-readonly-20261201` is Object Read only, scoped to this bucket, expiring 31 December 2026. Its current S3 access pair is stored only in ignored `.env.local`; `R2_SESSION_TOKEN` is removed. A complete read-only snapshot at `.migration-tests/r2-source-20261202-000148` verified 81 remote objects (65,638,096 bytes), 64 local files, 8 JSON documents, and 145 entries total; all checksums passed and available S3 metadata was captured (no optional metadata fields were returned). The source inventory was stable before/after backup. The first token roll's one-time values appeared in a browser-tool snapshot; the same scoped token was immediately rolled again, invalidating that pair, and the fresh pair was transferred directly into `.env.local` without being returned in tool output. The new pair successfully read and backed up all source objects. Do not use the invalidated pair or the existing account-wide Admin Read & Write token.

Vercel Preview currently lists `CONTENT_READ_ONLY` (value not verified), no R2/admin variable names, and shared unused Blob identifiers. Telegram variable names are Production-only. Production's current variable listing lacks R2/admin names; live public pages returned HTTP 200. Do not modify or redeploy Vercel Production; existing Preview snapshots may retain older values. No DNS, production-write, or old-infrastructure change has occurred.

Immediate next steps: finish GitHub sudo confirmation for the DigitalOcean GitHub integration, then retry App creation from the canonical `.do/app.yaml` plus an ephemeral secret-bearing spec generated from ignored `.env.local`. Configure the app read-only, set its generated `APP_ORIGIN`/`SITE_URL`, and validate the health endpoint and public pages. Keep the imported Spaces bucket authoritative and do not enable admin writes until isolated cloud persistence/restore and rollback tests pass. Recheck billing before further paid resources. Do not use the pre-existing `first-project` buckets or keys. Domain/DNS work remains deferred; do not modify Vercel Production, GitHub Pages, R2 source data, or old infrastructure.

## Historical execution checkpoint — 1 December 2026

Owner explicitly approved provisioning one $5/month App Platform service and the $5/month Spaces subscription, and authorized committing/pushing validated changes to the migration branch. DNS cutover and infrastructure removal remain unapproved. Domain is bravobraziliansteakhouse.com with HTTPS www-to-root redirect. Account identity is Bravo; never use another doctl context.

Local fixes now implement route-specific canonical/OG metadata, the corrected sitemap including /location, /events -> /promotions, a 308 www redirect preserving paths/query, JSON object metadata preservation and byte-exact Spaces document restores. Inventory now includes slash-ending objects and import retains non-document config objects. Eleven automated tests passed, TypeScript passed, production build passed, and lint passed with 28 existing warnings. No website design change. Cloud acceptance remains pending.

Vercel: CONTENT_READ_ONLY was explicitly set true for Preview and Telegram removed from Preview. Verification found this CLI's removal of a shared variable also removed the other scopes; restore the same Telegram values to Production and Development from the protected export, without a Production deploy. R2/admin names are also absent from current Production configuration, although this agent did not remove them. Existing deployment snapshots may keep the live site functional, but do not redeploy Production until its environment is recovered. Existing old Preview deployments remain; deletion is not authorized. Do not describe scope removal as revocation of captured credentials.

Provisioning attempt through supported API: POST /v2/spaces/keys returned 403 Forbidden (not authorized). No key or bucket was created. Existing token can read account/apps and validate the spec, but lacks Spaces credential-creation permission. Secure provisioning helper is ignored under .migration-tests; it verifies Bravo account UUID/email and uses Windows DPAPI outside the repository for any future secrets. Never print or commit credentials. Authentication/permission intervention may be required; do not bypass browser security controls.


## Historical audit checkpoint — 1 December 2026 (superseded by current execution checkpoint above)

See [MIGRATION_AUDIT_2026-12-01.md](MIGRATION_AUDIT_2026-12-01.md) for the current audit and manual setup sequence. This supersedes older pending-domain and billing-403 statements: user confirms GoDaddy access, primary https://bravobraziliansteakhouse.com and HTTPS www permanent redirect to root. Billing/cost approval is still pending. Explicit bravo-migration account check is active, app list empty, and canonical spec validation succeeds; no provisioning is authorized or performed. Current Preview listing has no R2/admin variables and includes CONTENT_READ_ONLY (value unverified), but Telegram credentials remain shared; old deployment snapshots are not revoked by scope changes. No Vercel mutation occurred. Branch remains 49c51b5 with passing remote CI. Canonical/OG metadata, sitemap route mismatch, JSON object metadata preservation and actual cloud/integration acceptance remain open. Prior passing local checks were not repeated. No code/design, DNS, production, unrelated project, commit or push changes occurred.


## Latest Preview-isolation checkpoint — 27 November 2026

The owner-approved documentation-only commit `49c51b5` is published on `migration/digitalocean-spaces`; the follow-up evidence update is local and uncommitted. The push created Ready Preview `bravo-brazilian-steakhouse-website-14nrywx73.vercel.app`, not Production; unauthenticated auth and menu-write probes returned 401 with source undetermined. GitHub Actions run `45883173310` passed. `docs/SPACES-RUNBOOK.md` remains identical to the published branch. Names-only Vercel Preview inspection found production R2 credential names and `ADMIN_PASSWORD` in Preview scope, while `ADMIN_SESSION_SECRET`, `CONTENT_READ_ONLY`, `STORAGE_PROVIDER`, and `CONTENT_STORE` were absent. No values were retrieved.

The current Preview app cannot create or validate an admin session without `ADMIN_SESSION_SECRET`; all admin writes are protected by middleware and route-level authorization. Unauthenticated requests to the three newest Preview URLs returned 401, but this could be Vercel deployment protection, so source and environment inspection—not those responses alone—supports the fail-closed finding. Production R2 credentials remain in Preview and can expose reads; do not use Preview for edits or add a session secret. Before future Preview deployments, remove production R2/admin credentials from Preview and set `CONTENT_READ_ONLY=true`, accounting for existing deployments that may retain prior environment snapshots.

Do not make these Vercel changes without owner approval. The handover lists the exact Preview-only scope changes, Preview read-only setting, existing deployment protection/deletion plan, isolated Spaces testing configuration, and separate production-preserving credential rotation procedures. Do not modify Production variables/deployments, delete Preview deployments, rotate credentials, or change live R2 content during preparation.

The branch remains deployment-prepared, not production-ready: client billing and cost approval, domain and GoDaddy access, DigitalOcean provisioning, actual Spaces import/persistence/rollback tests, and owner launch/DNS approval remain pending. The deployment checklist and exact commands are in `docs/SPACES-RUNBOOK.md`. Preserve the existing worktree residue and do not repeat already-passed tests for documentation-only changes.

## Latest publication and readiness checkpoint — 27 November 2026

The owner authorized publication after final review. `migration/digitalocean-spaces` is published on GitHub at `https://github.com/chengleangm/Bravo-Brazilian-Steakhouse-Website/tree/migration/digitalocean-spaces`; `main` was not changed, no PR was opened, and no force-push occurred. The push triggered Vercel **Preview** deployments, not Production. Initial validation run `45868148962` stalled in `npm test` and was cancelled before a final result/log was available. A likely clean-runner hazard was identified: the test relied on ignored `.migration-tests` existing and started its HTTP listener before fixture setup. The fixture now uses OS temporary storage and guaranteed cleanup. Local `npm test` passed 8/8, the focused resume test passed 1/1, focused ESLint passed, and TypeScript passed. Follow-up code/test commit `6a445cf` passed GitHub Actions run `45873902299` (tests, lint, production build). The Preview is not an approved production site.

Remote checks confirmed GitHub Pages still serves legacy `main:/` over HTTPS with no custom domain. Its existing deployment workflow only triggers on pushes to `main`; keep Pages enabled until the DigitalOcean replacement is verified and retirement is separately approved. `main` currently has no branch protection.

The runtime contains optional PostgreSQL compatibility (`CONTENT_STORE=postgres`), database schema and backup/restore support, and PGlite-based tests. The inspected Vercel production variable-name listing contained no `DATABASE_URL`; current production persistence is R2. PostgreSQL is neither mandatory for the existing R2 production site nor part of the target architecture. Do not add a paid database or remove the optional compatibility path without evidence of production use.

The safe rollback path is application-code rollback while retaining the same Spaces bucket. Existing isolated rebuild/restart persistence tests passed, but no real DigitalOcean rollback, Vercel-to-Spaces bridge, or Spaces-to-R2 reverse sync has been verified. After Spaces writes begin, do not roll hosting back to the old Vercel/R2 implementation; freeze edits and use a tested bridge/sync first. Keep production writes disabled until actual Spaces checks and cutover approvals are complete.

Required target environment settings remain fresh `ADMIN_PASSWORD`, independent `ADMIN_SESSION_SECRET`, bucket-scoped Spaces credentials, exact `APP_ORIGIN`/public `SITE_URL`, and authorized Telegram values. Obtain and enter secrets directly through a password manager and DigitalOcean's encrypted runtime settings; never put them in Git, build arguments, chat, logs, or this document. Do not generate or configure production secrets before the account, bucket, and approved deployment are ready.

Published code/test history includes `f2a792b`, `7980467`, and `6a445cf`; this current checkpoint update is documentation-only. Check `git log` and the remote branch head for any later docs commit. The unrelated modified `tsconfig.tsbuildinfo` and untracked legacy drafts/backup templates remain untouched and must stay out of any commit. Billing and cost approval, GoDaddy access/domain, real Spaces validation, final launch and DNS approval remain blockers. No paid resources or DNS changes have occurred; base target remains $10/month before tax/overages.

## Latest security checkpoint — 26 November 2026

The public history contains `cookies_admin.txt` in three commits. Metadata-only inspection of all three versions found one Netscape HttpOnly `_vercel_sso_nonce`, with expiry 12 July 2026; there was no Bravo `admin_session` cookie in that file. Treat the exposed nonce as compromised, but it was already expired. The local copy has been removed; its deletion is in published migration-branch commit `f2a792b`. No production password/session rotation is indicated solely by this artifact.

The legacy `origin/main` auth code uses `ADMIN_PASSWORD` as the `admin_session` cookie value. If an actual admin credential is ever confirmed exposed, rotate Vercel's production `ADMIN_PASSWORD` and deploy the verified current production `main` revision; all admin sessions will be invalidated and administrators must sign in again. Do not deploy the migration branch to Vercel for this purpose. The DigitalOcean target must use a fresh `ADMIN_PASSWORD` and independent `ADMIN_SESSION_SECRET`.

The repository is a complete, non-shallow clone with 166 reachable commits; the only remote branch is `main` and no tags were returned. GitHub secret-scanning returned no alerts. A local pattern scan covered 550 historical text blobs and 145 current publishable files; the separate path audit identified the cookie artifact but no private backup archives, environment files, database dumps, or customer exports. These scans are evidence, not proof that arbitrary secrets or private information never existed. `data/*.json` in history are site-content/default files, not backup/export files.

No public history rewrite, force-push, production auth change, resource provisioning, DNS change, or remote GitHub settings change has been performed. Any public history rewrite requires explicit approval and coordination.

## 1. Working instructions and continuity

You are responsible for completing the migration of this existing production restaurant website from Vercel and Cloudflare R2 to DigitalOcean.

This project may be worked on by Codex, GitHub Copilot, Claude Code or another AI coding agent.

My Codex credits are limited, and I may switch to GitHub Copilot at any moment.

Every time you receive this prompt:

- Inspect the current repository and Git status.
- Read CLAUDE.md, AGENTS.md and existing migration documentation.
- Identify previously completed work.
- Resume from the latest checkpoint.
- Do not restart the migration.
- Do not unnecessarily repeat successful investigations or tests.
- Execute the actual technical work instead of only explaining what to do.

Save your progress continuously so another coding agent can immediately continue.

## 2. Current confirmed situation

- The existing website is hosted on Vercel.
- The application uses Next.js 14 App Router and TypeScript.
- Cloudflare R2 is used for persistent storage.
- Production environment variables are configured in Vercel.
- The website includes an admin dashboard, image uploads, content management, Telegram notifications and WhatsApp integration.
- The client has already created a Google account for the project.
- I have already registered the DigitalOcean account.
- Do not create another Google or DigitalOcean account.
- The client still needs to add his payment card to DigitalOcean.
- The client uses GoDaddy for domain registration.
- The client will share GoDaddy domain access with chengleangm@gmail.com.
- The website will use a new domain name.
- The exact new domain name and DNS access are pending confirmation.
- DigitalOcean API authentication previously returned 403 Forbidden.

Previously reported migration progress includes:

- Backup of 81 Cloudflare R2 objects.
- Backup of 64 project files.
- Restoration of eight content documents into isolated test storage.
- Successful Docker build.
- Successful migration tests and lint checks.
- Temporary Cloudflare R2 credentials.

Verify these against the actual repository and existing documentation. Reuse all valid completed work.

## 3. Target infrastructure

I want the same infrastructure model as my Blue House Gym website, kohronggym.com.

The target is:

- DigitalOcean App Platform: $5/month.
- One shared vCPU and 512 MiB RAM.
- DigitalOcean Spaces Standard Storage: $5/month.
- Total infrastructure target: $10/month.
- Singapore region where supported.
- GitHub repository connected to DigitalOcean.
- Automatic deployment when approved code is pushed to the production branch.
- Free HTTPS certificate.
- Existing domain registration remains with GoDaddy.

Do not provision the previously proposed $30/month infrastructure.

Do not create unnecessary databases, workers, additional servers, registries or other paid services.

Inspect the Blue House Gym configuration if it is already available locally or through authorized access. Otherwise, follow the architecture described above.

Check for existing DigitalOcean resources before creating anything.

If the $5 server cannot reliably support this application, provide technical evidence and request my approval before selecting a more expensive plan.

## 4. Client responsibilities

The client's remaining responsibilities are:

1. Add his payment card to DigitalOcean.
2. Approve the expected $10/month infrastructure cost.
3. Confirm the new GoDaddy domain name.
4. Share appropriate GoDaddy domain management access with chengleangm@gmail.com.
5. Approve the final website launch.

DigitalOcean billing:
https://cloud.digitalocean.com/account/billing

GoDaddy delegate access:
https://account.godaddy.com/access

The client does not need to create a DigitalOcean project, server or storage bucket himself.

I will handle the technical setup.

Prepare simple client instructions in both English and Brazilian Portuguese where necessary.

Never request the client's payment card details, passwords or verification codes through chat.

## 5. Continue working before billing is available

Do not stop working simply because the client has not added his payment card or provided domain access.

Complete all possible local technical work, including:

- Repository inspection.
- Storage dependency analysis.
- Environment variable inventory.
- Storage provider compatibility.
- Backup verification.
- Migration scripts.
- Docker configuration.
- DigitalOcean application specification.
- Automated tests.
- Data persistence tests.
- Security checks.
- Domain configuration preparation.
- Deployment documentation.
- Rollback procedures.
- Cross-agent handover.

Separate tasks that can be completed locally from tasks requiring external account access.

When an external task is blocked, continue working on other available tasks.

Only stop when no further safe and useful work can be completed.

## 6. Mandatory permanent data separation

THIS IS THE MOST IMPORTANT REQUIREMENT.

The application source code must be completely separated from client-generated production data.

GitHub must contain:

- Application source code.
- Components.
- Styles.
- Application logic.
- API routes.
- Configuration templates.
- Deployment configuration.
- Migration scripts.
- Documentation.

DigitalOcean Spaces must contain persistent client data, including:

- Uploaded images.
- Menu information.
- Gallery images.
- Administrator-managed website content.
- Footer settings.
- JSON content documents.
- Uploaded files.
- Other persistent business information.

Identify any additional databases or storage services actually used by the application and preserve them appropriately.

Do not store permanent client data in the temporary DigitalOcean application filesystem.

Every future code update must preserve existing production data.

Example:

If the client uploads 50 images through the administrator dashboard today and I push a website design update to GitHub tomorrow, all 50 images must remain available after deployment.

The following operations must never reset client data:

- GitHub pushes.
- Automatic deployments.
- Application rebuilds.
- Server restarts.
- Website design updates.
- New feature releases.
- Domain changes.

Never automatically seed, reset or overwrite production storage during application startup, builds or deployments.

Default content may only be used when stored content is genuinely absent and according to existing application behavior.

Never treat authentication errors, network failures or storage permission errors as missing content.

Never automatically overwrite existing client content with bundled default JSON files.

Future data migrations must be deliberate, versioned, backed up and compatible wherever possible.

## 7. Cloudflare R2 migration

Inspect all existing Cloudflare R2 configuration, storage dependencies and S3-compatible storage code.

Confirm whether any additional Google Cloud, database or third-party storage services are used.

Reuse the existing verified backups and migration scripts.

Transfer all required production data to DigitalOcean Spaces.

Preserve:

- Object keys.
- Folder structure.
- File contents.
- MIME types.
- Relevant metadata.
- Existing content relationships.
- Image references.
- Access permissions.

Verify whether production data has changed since the previous backup.

Preserve config/footer-settings.json and all other existing administrator-managed content.

Update Cloudflare-specific storage configuration to use DigitalOcean Spaces.

Ensure image URLs and references remain functional.

Protect private JSON documents and sensitive information from public access.

Use scoped server-side storage credentials.

Create or reuse an idempotent, resumable migration script with dry-run support and integrity verification.

Never overwrite newer client content unintentionally.

Do not delete the original Cloudflare R2 bucket.

Perform a controlled final synchronization before production cutover, accounting for client uploads and content changes made during the migration.

Plan a brief admin-editing freeze if necessary to avoid data loss during the final synchronization.

## 8. Vercel environment variable migration

Inspect the existing Vercel project, environment files and application configuration.

Identify all environment variables actually required by the website.

Securely transfer necessary values to DigitalOcean.

Preserve:

- Administrator authentication credentials.
- Telegram bot configuration.
- Telegram chat identifiers.
- Third-party API credentials.
- Existing application secrets.
- Other required integration settings.

Replace Cloudflare-specific credentials with DigitalOcean Spaces credentials.

Check whether each environment variable is required at build time or runtime.

Never expose secrets in terminal logs, chat messages, Git commits or documentation.

If protected Vercel environment variables cannot be retrieved, request the minimum necessary secure configuration action.

Create or update .env.example using placeholders only.

Ensure private environment files and customer backups are excluded from Git.

## 9. Resolve DigitalOcean authentication

Investigate the previously reported 403 Forbidden error.

Inspect:

- Existing doctl authentication.
- API token configuration.
- Account and team permissions.
- Token scopes.
- Account verification status.
- Billing activation status.

Initiate the appropriate authentication process where possible.

Only ask me to intervene when authorization, secure token entry, account verification or billing setup is required.

Verify that the authenticated DigitalOcean team belongs to the intended client account before creating resources.

Do not expose API tokens or storage credentials.

## 10. Preserve the entire existing website

Read CLAUDE.md and inspect the actual application.

Preserve all existing functionality and design, including:

- Homepage.
- Menu page.
- About page.
- Events page.
- Gallery page.
- Contact page.
- Catering functionality.
- Navigation and footer.
- Responsive layouts.
- Fonts and animations.
- Administrator dashboard.
- Administrator authentication.
- Image uploads.
- Menu management.
- Content management.
- Gallery management.
- Footer management.
- Reservation forms.
- Telegram notifications.
- WhatsApp reservations.

Preserve the existing separation between footer contact settings and independently configured reservation destinations.

Do not unnecessarily redesign the website.

Do not make unrelated feature changes.

The migration must preserve the existing user experience.

## 11. DigitalOcean deployment configuration

Prepare the application as a Next.js web service, not a static website.

Reuse the existing Dockerfile and deployment scripts where appropriate.

Optimize the production runtime for the $5 App Platform instance with 512 MiB RAM.

Configure:

- Production build command.
- Start command.
- HTTP port.
- Health checks.
- Runtime environment.
- Secure environment variables.
- Storage connectivity.
- Appropriate application memory usage.

Create or update the DigitalOcean application specification under .do/.

Never embed secrets inside deployment specifications.

Connect the existing GitHub repository through authorized access.

Identify the correct production branch.

Enable automatic deployment after production migration is validated.

Normal deployments must never execute data migration or reset scripts automatically.

Avoid additional paid staging infrastructure unless approved.

Do not provision paid services before receiving approval.

## 12. GitHub workflow for future updates

Configure the following long-term workflow:

1. I update the application locally using VS Code, Codex or GitHub Copilot.
2. I test the changes locally.
3. I commit and push approved source code to GitHub.
4. DigitalOcean automatically builds and deploys the updated application.
5. The application continues using the same persistent Spaces storage.
6. All client-generated production content remains unchanged.

Keep local development and production storage isolated.

Local testing must never accidentally modify the client's production data.

Use a dedicated migration branch until the migration has been reviewed and verified.

Do not push unfinished changes directly to the live production branch.

Preserve existing uncommitted work.

## 13. GoDaddy domain change

The client owns the domain through GoDaddy.

He will share domain access with:

Name: Chengleang Mean
Email: chengleangm@gmail.com

Do not transfer the domain registration unnecessarily.

Determine the exact old and new domain names once available.

Prepare the application for the new domain.

Inspect and update:

- Hardcoded domain references.
- Canonical URLs.
- Sitemap.
- robots.txt.
- Open Graph metadata.
- Authentication callbacks.
- Cookie settings.
- CORS.
- Image URLs.
- Domain-dependent environment variables.
- Third-party integrations.

First test the application using the temporary DigitalOcean application URL.

Once the deployment is validated, add the new domain through DigitalOcean App Platform.

Obtain the exact required DNS records from the actual DigitalOcean application.

Do not invent DNS record destinations.

Configure the domain through the authoritative DNS provider.

Preserve email-related DNS records, including MX, SPF, DKIM and DMARC.

Verify root and www domain behavior and HTTPS.

Prepare redirects from the old domain where appropriate and authorized.

Do not change live DNS before production cutover approval.

## 14. Mandatory testing

Run all applicable build, lint, automated and migration tests.

Verify:

- Production build succeeds.
- All public pages work.
- Mobile and desktop layouts work.
- Existing photos are available.
- Existing content is preserved.
- Administrator login works.
- Image uploads work.
- Menu and content editing work.
- Footer settings work.
- Reservation and catering requests work.
- Telegram and WhatsApp integrations work.
- Private files are not publicly exposed.
- The website operates reliably within the selected server memory limit.

Do not send unnecessary live test notifications.

Use isolated test storage and test credentials whenever possible.

Record actual results rather than claiming tests passed without running them.

## 15. Mandatory persistence test

This test must pass before production approval.

Using isolated test storage:

1. Upload an image through the admin interface.
2. Modify an administrator-managed content document.
3. Record object keys and checksums.
4. Make a harmless application code change.
5. Rebuild the application.
6. Restart or redeploy the application.
7. Verify that the uploaded image still exists.
8. Verify that the modified document remains unchanged.
9. Verify that default content did not overwrite saved content.

Repeat an equivalent test against the actual DigitalOcean deployment before production cutover.

Never use destructive tests against live customer data.

Document the persistence test results.

## 16. Production cutover and rollback

Keep the existing Vercel website and Cloudflare R2 storage operational during migration.

Maintain verified backups.

Before switching the domain:

- Verify the new DigitalOcean deployment.
- Complete final production data synchronization.
- Verify data integrity.
- Complete functional testing.
- Obtain approval.

Prepare rollback instructions covering:

- Application code.
- Hosting configuration.
- Storage configuration.
- DNS.
- Data created after the migration.

Rollback must not discard new client uploads or changes.

Do not delete Vercel resources, Cloudflare R2 storage or existing backups without explicit approval.

After successful migration and client approval, identify obsolete services that can safely be cancelled.

## 17. Mandatory Codex and GitHub Copilot handover

Create or update these files immediately, before performing substantial additional work:

- AGENTS.md
- .github/copilot-instructions.md
- docs/MIGRATION_MASTER_PROMPT.md
- docs/MIGRATION_STATUS.md
- docs/HANDOVER.md
- docs/DIGITALOCEAN.md
- docs/DATA_PERSISTENCE.md
- docs/CLIENT_SETUP.md
- docs/DOMAIN_SETUP.md

Preserve and update existing documentation instead of creating conflicting duplicate instructions.

Save this entire master prompt in docs/MIGRATION_MASTER_PROMPT.md.

AGENTS.md and .github/copilot-instructions.md must instruct future coding agents to read the migration status and handover documentation before continuing.

The migration status must include:

- Overall objective.
- Current migration phase.
- Completed tasks.
- Pending tasks.
- Blocked tasks.
- Client responsibilities.
- Required user approvals.
- Current Git branch.
- Working tree status.
- Changed files.
- Important technical decisions.
- Backup locations.
- Backup verification results.
- Test results.
- Environment variable names without secret values.
- Current infrastructure configuration.
- Estimated and actual monthly costs.
- Exact next commands and actions.

Update progress immediately after every significant completed task.

Do not wait until the end of the migration to update documentation.

Use safe local Git checkpoints when appropriate.

Never commit secrets, customer information or private backup archives.

If Codex stops because its credits expire, GitHub Copilot must be able to continue by inspecting these files and the existing project folder.

Do not depend exclusively on previous AI conversation history.

## 18. Credit-saving working rules

My AI coding credits are limited.

Prioritize actual implementation over long explanations.

Do not repeatedly inspect unchanged files.

Do not repeat completed tests unless relevant code has changed.

Do not restart completed migration work.

Batch related operations efficiently.

Always maintain a valid handover checkpoint.

Only ask for intervention when necessary for:

- Authentication.
- Account permissions.
- Billing activation.
- Paid resource approval.
- Missing secure credentials.
- Domain confirmation.
- Production DNS cutover approval.
- Destructive or irreversible operations.

If blocked, continue with other safe tasks.

Do not falsely report completed work.

## 19. Final acceptance criteria

The project is complete only when:

- The website is running successfully on DigitalOcean.
- The target $10/month cost is achieved or an alternative is approved.
- Existing client data is migrated and verified.
- All website functionality is preserved.
- Administrator functionality is verified.
- Client uploads remain persistent across deployments.
- GitHub automatic deployment works.
- Local testing is isolated from production data.
- The new GoDaddy domain works with HTTPS.
- Production credentials are securely configured.
- The client owns the hosting account and billing.
- Backups and rollback procedures are verified.
- All handover documentation is updated.
- Production cutover has been approved.

## 20. Start immediately

First, inspect the existing project and establish the persistent handover checkpoint.

Identify completed work and continue from the current migration state.

Complete all possible technical preparations while the client completes DigitalOcean billing and GoDaddy domain access.

Do not wait unnecessarily.

Do not start the project from scratch.

Do not interrupt the existing production website.

Work autonomously within the safety and approval boundaries above.

Keep the project ready for immediate continuation by GitHub Copilot if Codex credits expire.