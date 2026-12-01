# Migration audit — 1 December 2026

## Live update — 2 December 2026

The owner approved provisioning and testing one $5/month App Platform service plus the $5/month Spaces subscription. Domain/DNS work is deferred; retirement of old infrastructure still needs approval. No App or new Spaces bucket was created in this checkpoint.

The published migration head is `e0dafedf090eb7ed3b974b84b9d8f4dc9f2d85de`; CI run `46670548896` passed. Owner completed OAuth for active Bravo `bravo-migration`. A free `Bravo Brazilian Steakhouse` project was created (ID `0ab6306c-baf9-476f-9014-36ddfe70fa30`); `apps list` is empty and `.do/app.yaml` validates. The new project has no resources assigned. A read-only project-resource listing shows `bravo-backup-c0df1489`, `bravo-content-c0df1489`, and `bravo-staging-c0df1489` assigned to `first-project`, with `sgp1` endpoints and API status `ok`. Their contents, privacy/ACL, purpose, and billing remain unknown. Two existing keys (one staging-scoped read/write, one account-wide full-access) have unknown creator/purpose. Do not use, reveal, modify, or revoke existing keys or reassign/create buckets before review.

DO billing shows $0.00 estimated December balance, $0.01 total usage offset by credits, $4.99 remaining signup credit, and a primary payment method; no backup method is configured. The page does not clarify future Spaces subscription charges; actual incremental cost is not established.

Authenticated Cloudflare confirms account `c0ca9a7ccf6b8acc9cba9f055f6d2257`, R2 bucket `bravo-admin-storage` (81 objects / 65.64 MB; Public Access enabled), and its matching endpoint. User token `bravo-r2-migration-readonly-20261201` is Object Read only, bucket-scoped, expires 31 December 2026, and the current S3 pair is saved only in ignored `.env.local`; `R2_SESSION_TOKEN` is absent. Verified backup `.migration-tests/r2-source-20261202-000148` contains 81 remote objects (65,638,096 bytes), 64 local files, 8 JSON documents, and 145 entries total; all checksums passed and source inventory remained stable. The initial local credentials failed. The first token roll's one-time values appeared in a browser-tool snapshot; the same scoped token was immediately rolled again, invalidating those values, and the fresh pair was transferred directly into `.env.local` without returning it in tool output. The new credentials passed the full read-only snapshot. The account-wide Admin Read & Write token was not used or changed; no R2 object was modified.

Vercel names-only scope check: Preview has `CONTENT_READ_ONLY` (value not verified), no R2/admin variable names, and shared unused Blob identifiers; Telegram variable names are Production-only. Production currently lacks R2/admin variable names. Public homepage, menu, and contact pages returned HTTP 200; do not modify or redeploy Vercel Production. Preserve existing worktree files and all credential/customer data.

## Historical audit snapshot — 1 December 2026 (superseded by this live update)

## Confirmed decisions

- Primary: https://bravobraziliansteakhouse.com
- Secondary: https://www.bravobraziliansteakhouse.com, permanent redirect to root preserving paths and query strings. Both require valid HTTPS.
- GoDaddy remains registrar and DNS provider. Preserve email records. No DNS change until testing and explicit migration approval.
- User has GoDaddy access. Billing/cost approval is still pending, explicitly confirmed today. No resource purchase is authorized.

## Evidence checked today

- Local and remote migration HEAD: 49c51b5; remote main: a1e3429. Latest three branch validation runs succeeded, including 45883173310. Existing worktree changes are documentation and generated tsconfig cache plus pre-existing untracked drafts.
- Explicit DigitalOcean bravo-migration context: account status active; apps list empty; `.do/app.yaml` validation succeeded. This supersedes the historical billing-required 403, but does not establish spending approval or verify the card.
- `.do/app.yaml` and compatibility `deploy/app.yaml` have identical hashes. One Singapore 512 MiB instance, Docker port 8080, /api/health, read-only content, auto-deploy off. No seed/import hook.
- Current Vercel Preview name/scope listing no longer contains R2 variables or ADMIN_PASSWORD. CONTENT_READ_ONLY is present, but its encrypted value was not inspected. TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID remain shared across Preview/Production/Development. No settings were changed.
- No current app hostname or app-specific DNS targets exist in the app listing. Spaces key listing returned no names; this is not proof that no buckets exist. Bucket inventory/ownership must be checked before provisioning.

## Completed work retained

Source implements Spaces-backed JSON and media, private media proxy, unique uploads, signed admin sessions, origin checks, read-only guard and pre-save revisions. Builds/startup do not seed storage. Missing keys are distinguished from storage failures. Optional PostgreSQL compatibility is not a target dependency.

Prior evidence (not rerun for this audit): eight automated tests, lint, TypeScript, production build and CI passed. Source backup captured 81 R2 objects plus 64 project files and eight documents. Local restore/import verified 135 resulting objects. Admin edit/upload, unchanged unrelated menu, revision archival, restart/code-rebuild persistence and browser checks at 390/1440 pixels passed. Constrained Linux smoke passed at 512 MiB. These are local results, not real Spaces acceptance.

## Remaining implementation and verification gaps

1. Actual Spaces signing, bucket ACLs, import, restore, runtime resource usage, admin saves/uploads and App Platform redeploy/rollback persistence remain unverified.
2. `metadataBase` exists but no explicit canonical/OG declarations were found. Add route-specific canonical/OG URLs; do not assign the homepage canonical to every page. Existing sitemap lists /events although no app/events/page.tsx exists, and omits /location. Resolve intended routes before launch. Domain redirects are not implemented yet.
3. Import preserves media MIME and supported metadata but reconstructs config JSON as application/json without carrying source object metadata. R2 URL rewriting intentionally changes document bytes. Review/fix JSON metadata handling before claiming all metadata preserved; raw originals remain in the source backup. Inventory excludes slash-ending keys and does not capture versions, tags or ACL history: do not claim a byte-for-byte archival migration of every bucket feature. Check actual source usage first.
4. Reservation success and real Telegram delivery/WhatsApp handoff are not proven by the existing smoke test: it only checks Telegram-disabled failure. Test with a dedicated approved test chat; never send customer-facing test notifications silently.
5. Automated remote backups and restore monitoring are prepared templates, not installed services. No current production data freshness check was performed today.

## Preview remediation plan

Before any push that creates Preview: confirm CONTENT_READ_ONLY=true in Vercel UI without exporting its value; retain no production storage/admin credentials in Preview. Remove production Telegram variables from Preview scope, preserving Production (and review Development separately). Use no messaging credentials or a dedicated test bot/chat. The public BLOB configuration is unused by source and not a migration requirement.

Inventory old Preview deployments and their commit/environment snapshots. Scope removal does not revoke credentials already captured. Restrict Preview access; retire only identified obsolete Preview deployments after explicit approval. If retained snapshots or suspected access warrant rotation, stage replacement bucket-scoped R2 credentials in Production, deploy the verified live main revision, verify public/admin behavior, then revoke the old key. Rotate exposed admin or Telegram credentials separately with continuity checks. Do not deploy migration code to Vercel Production for remediation. The historical expired Vercel nonce is not a Bravo admin password. No evidence reviewed today proves credential exfiltration.

Vercel settings/deployment changes remain approval-gated by AGENTS.md: “Do not modify Vercel settings or remove deployments without approval.” This audit prepares the changes only.

## Manual DigitalOcean sequence — execute only after provisioning approval

1. Open the client's Bravo account, confirm team identity and billing, and review the current checkout estimate. Proposed base remains one $5 app plus $5 Spaces; taxes/overages excluded. Do not create a database, Droplet or backup worker.
2. Inspect existing Spaces first. In Spaces Object Storage, create an approved private sgp1 staging bucket; leave CDN/public file listing disabled. Create a limited access key scoped to that bucket with object permissions needed for list/read/write and private uploads. Save credentials directly in a password manager. Use separate production and backup buckets/keys later; confirm subscription pricing before creation.
3. Connect GitHub only to the Bravo repository. Use `.do/app.yaml`, branch migration/digitalocean-spaces, Dockerfile, one apps-s-1vcpu-0.5gb instance, Singapore, port 8080 and /api/health. Keep automatic deployment disabled. Dockerfile runs npm ci/build and starts node server.js; do not add migration/seed commands.
4. Configure runtime values: CONTENT_STORE=spaces, STORAGE_PROVIDER=spaces, SPACES_REGION=sgp1, SPACES_ENDPOINT=https://sgp1.digitaloceanspaces.com, actual SPACES_BUCKET, CONTENT_READ_ONLY=true, NODE_OPTIONS=--max-old-space-size=256. Leave SPACES_PUBLIC_URL unset/empty. No R2 or database credentials in this app.
5. Enter SPACES_ACCESS_KEY_ID, SPACES_SECRET_ACCESS_KEY, fresh ADMIN_PASSWORD (16+ characters) and independent ADMIN_SESSION_SECRET (32+ characters) as encrypted runtime secrets. Keep Telegram absent until approved test-chat testing. Never use build arguments for private secrets.
6. Once the actual starter hostname is assigned, set APP_ORIGIN to its exact HTTPS origin at runtime and SITE_URL to that origin at build and runtime. Keep SITE_INDEXABLE=false at both scopes. Rebuild if public build values change. An incomplete first deployment is not acceptance; finish runtime configuration/import before evaluating health.
7. Use the existing explicit migration tooling with securely injected process credentials (do not create new workspace secret files). Fresh source credentials must be read-only. Freeze source editing for a consistent snapshot, use a unique backup directory, run backup-source then verify, review dry-run import, and import only into an empty quiet staging bucket. Resume only the same snapshot; never force differences. See SPACES-RUNBOOK.md for command syntax; its env-file examples are historical, not permission to store new secrets in this workspace.
8. Verify all expected keys/documents, rewritten media references and relevant metadata. After confirming staging isolation, temporarily allow writes only there. Test admin login/logout, incorrect login, unauthorized/origin failures, every content section, image upload/download and unrelated section preservation. Record JSON and image hashes; restart, redeploy changed code and roll back app revision using the same bucket, then compare. Restore a backup into another empty isolated bucket. Check private config/revisions cannot be publicly fetched.
9. Test homepage and all routes at mobile/desktop widths with unchanged design. Test reservation/contact/catering validation, Telegram rejection and approved test-chat success, then WhatsApp destination/prefilled text without sending a message. Do not treat a 200 page response as full form acceptance.
10. Restore read-only mode. Before launch, take a fresh final source snapshot during an old-admin editing freeze and import into a new empty production bucket. Do not reuse a staging bucket containing test edits. Configure production secrets and integrations securely, and verify imported data read-only before separate launch approval.

## GoDaddy, HTTPS and rollback procedure

Record the current authoritative nameservers and export all existing DNS records privately first. GoDaddy access alone does not prove current authoritative DNS is GoDaddy. Preserve MX, SPF, DKIM, DMARC, verification records and unrelated hosts.

After staging acceptance, add root and www to App Platform Networking > Domains using “You manage your domain”. Capture the exact displayed type/host/value/TTL/verification records into the reviewed change plan. There are deliberately no guessed A/CNAME values here. For apex DNS use only the App Platform-supported actual ingress records supplied for this app; do not place a conventional CNAME at @ alongside mail records. Do not change nameservers. Check CAA/DNSSEC compatibility before requesting certificates; do not change these settings without review.

Only after DNS approval, apply the reviewed web records in GoDaddy. Verify authoritative and public DNS, valid certificate hostname/chain/expiry for both root and www, HTTP-to-HTTPS behavior, www-to-root permanent redirect preserving path/query, no loops, admin origin/session behavior, media, forms, canonical/OG URLs and sitemap. Set SITE_URL and APP_ORIGIN to https://bravobraziliansteakhouse.com, SITE_INDEXABLE=true only at approved launch and rebuild. Keep staging unindexed. The old recorded production hostname is www.bravobraziliansteakouse.com (missing h): confirm ownership/access before any old-domain redirect and keep its HTTPS valid too.

Rollback before new writes: restore recorded DNS values/TTLs if needed; Vercel/R2 stays online. After Spaces writes: freeze editors and roll back compatible App Platform code against the SAME Spaces bucket. A DNS rollback to old R2 is not data-safe; no reverse sync or Vercel/Spaces bridge is yet verified. Reconcile new data through a rehearsed process before such a rollback. Never restore an old whole bucket over newer customer content.

Official references checked for this audit:
- https://docs.digitalocean.com/products/app-platform/how-to/manage-domains/
- https://docs.digitalocean.com/products/spaces/how-to/manage-access/

## Immediate next actions

Owner: complete billing/cost review and provide explicit paid-resource approval when ready. Domain/access is now confirmed; do not ask for it again. Separately approve the concrete Preview remediation if it should be executed. Agent: address the metadata/canonical/sitemap gaps before deployment, then provision and run cloud acceptance only after approval. No final DNS targets can be supplied until the actual app/domain records exist.
