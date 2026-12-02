# Bravo DigitalOcean migration

The only approved architecture target is Bravo's separate account with a $5 App Platform web service and a $5 Spaces subscription. Provisioning and launch are not yet approved. No MongoDB, managed database, Droplet or paid backup job is required. Taxes, overages and external automation charges are outside the $10 base target.

Use [the current runbook](SPACES-RUNBOOK.md), [status](MIGRATION_STATUS.md) and [handover](HANDOVER.md). The canonical deployment template is `.do/app.yaml`. Earlier cost and architecture alternatives are superseded; do not use them as deployment instructions.

The source website runs on Vercel at https://www.bravobraziliansteakouse.com. R2 holds persistent JSON documents and uploads; no additional database is required by the current content model. Existing admin screens manage menu/prices, photos, hero/home content, events, gallery, catering, videos and footer details. Independent header/contact/reservation settings remain separate as documented in CLAUDE.md.

Telegram, WhatsApp, GoDaddy domain registration, Google Maps, fonts/icons and external media links remain external services. Existing source Vercel/R2 stays available through verification and rollback. Credentials and client data never belong in Git.

For operations see [data persistence](DATA_PERSISTENCE.md), [domain setup](DOMAIN_SETUP.md), [client instructions in English and Portuguese](CLIENT_SETUP.md) and [environment inventory](ENVIRONMENT_INVENTORY.md).

## Current account and GitHub checks

Read-only checks on 26 November 2026 confirmed the `bravo-migration` doctl context is authorized: `doctl --context bravo-migration account get` succeeds, while the account reports `warning`; `doctl --context bravo-migration apps list` returns no apps. Validating `.do/app.yaml` returns HTTP 403 with DigitalOcean's explicit requirement to add a payment method before creating resources. This is a billing gate, not a bad token; do not rotate/recreate credentials to work around it. No paid resources were created.

The owner authorized publication after review. `migration/digitalocean-spaces` is now on GitHub at https://github.com/chengleangm/Bravo-Brazilian-Steakhouse-Website/tree/migration/digitalocean-spaces; `main` remains unchanged. The push ran validation CI and created a Vercel Preview deployment, not Production. The App Platform spec deliberately points at the migration branch and has `deploy_on_push: false`. Keep that setting and do not create an app until payment and separate cost approval.

Read-only GitHub checks report Pages enabled from legacy `main:/`, HTTPS enforced, and no custom domain (`cname` is null); its URL is the repository's `github.io` URL. The active Pages Actions workflow on `main` triggers only on pushes to `main`, so the migration-branch push did not publish Pages. Main has no branch protection. The local migration branch replaces its old Pages workflow with CI-only validation; this does not change remote Pages settings. Keep the existing Pages site operational until DigitalOcean is verified and the owner approves retirement. Before any future merge, propose requiring the validation status check and preventing force-push/deletion on `main`; avoid mandatory review counts that could block a single-maintainer deployment. No protection or Pages settings have been changed.

The branch push created a Vercel Preview deployment while the latest Production deployment remained the prior release. Vercel project inspection did not expose a branch setting; do not claim that preview deployment is production or use its URL for launch. Keep Vercel Production and DNS unchanged.

PostgreSQL is optional in the application (`CONTENT_STORE=postgres`), migration utilities and tests only based on current evidence. The inspected production Vercel variable listing had no `DATABASE_URL`, and the live content model uses R2. Do not provision a paid database or remove the optional compatibility code without new evidence. Target production remains Spaces-only.

DigitalOcean's current `doctl spaces` CLI exposes Spaces key management but not bucket creation. Create the private Singapore bucket in the DigitalOcean control panel after approval. Keep the bucket private, create a bucket-scoped runtime key, and enter its credentials directly in the App Platform's encrypted runtime environment; never put the one-time key output in a transcript or repository.
