# Bravo DigitalOcean migration

The only approved architecture target is Bravo's separate account with a $5 App Platform web service and a $5 Spaces subscription. Provisioning and launch are not yet approved. No MongoDB, managed database, Droplet or paid backup job is required. Taxes, overages and external automation charges are outside the $10 base target.

Use [the current runbook](SPACES-RUNBOOK.md), [status](MIGRATION_STATUS.md) and [handover](HANDOVER.md). The canonical deployment template is `.do/app.yaml`. Earlier cost and architecture alternatives are superseded; do not use them as deployment instructions.

The source website runs on Vercel at https://www.bravobraziliansteakouse.com. R2 holds persistent JSON documents and uploads; no additional database is required by the current content model. Existing admin screens manage menu/prices, photos, hero/home content, events, gallery, catering, videos and footer details. Independent header/contact/reservation settings remain separate as documented in CLAUDE.md.

Telegram, WhatsApp, GoDaddy domain registration, Google Maps, fonts/icons and external media links remain external services. Existing source Vercel/R2 stays available through verification and rollback. Credentials and client data never belong in Git.

For operations see [data persistence](DATA_PERSISTENCE.md), [domain setup](DOMAIN_SETUP.md), [client instructions in English and Portuguese](CLIENT_SETUP.md) and [environment inventory](ENVIRONMENT_INVENTORY.md).

## Current account and GitHub checks

Read-only checks on 26 November 2026 confirmed the `bravo-migration` doctl context is authorized: `doctl --context bravo-migration account get` succeeds, while the account reports `warning`; `doctl --context bravo-migration apps list` returns no apps. Validating `.do/app.yaml` returns HTTP 403 with DigitalOcean's explicit requirement to add a payment method before creating resources. This is a billing gate, not a bad token; do not rotate/recreate credentials to work around it. No paid resources were created.

The local migration branch is not yet a GitHub branch; only `main` is present remotely. The App Platform spec deliberately points at `migration/digitalocean-spaces` and has `deploy_on_push: false`. Push that branch only after reviewing and committing the prepared migration, then create an app only after payment and separate cost approval.

The GitHub repository currently reports Pages `built`, using legacy source `main` at `/`, with HTTPS enforced. Main has no branch protection. The local Pages workflow was replaced by a CI-only validator; this does not change remote Pages settings or stop legacy branch-based publishing. Do not merge to main or change Pages/branch-protection settings until the owner approves a plan that preserves any intended site and requires CI before the App Platform's main-branch auto-deploy.

DigitalOcean's current `doctl spaces` CLI exposes Spaces key management but not bucket creation. Create the private Singapore bucket in the DigitalOcean control panel after approval. Keep the bucket private, create a bucket-scoped runtime key, and enter its credentials directly in the App Platform's encrypted runtime environment; never put the one-time key output in a transcript or repository.
