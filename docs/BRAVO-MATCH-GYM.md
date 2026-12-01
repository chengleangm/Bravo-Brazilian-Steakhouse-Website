# Current target: gym service setup, separate Bravo accounts

**Superseded:** The user clarified $5 App Platform + $5 Spaces only, without MongoDB. See [the current runbook](SPACES-RUNBOOK.md). The separate Bravo account remains correct.

This is the current user-approved direction, replacing the managed-PostgreSQL and single-Droplet proposals. It is not approval to purchase resources or switch DNS.

## Verified reference and destination

On 26 November 2026, the Blue House Gym app spec showed one Docker-based App Platform service in Singapore, size `apps-s-1vcpu-0.5gb` (512 MiB, $5/month), and Spaces environment variables. Its database connection hostname identifies MongoDB Atlas (`mongodb.net`). No database component or scheduled backup job is declared in that app spec. The Atlas cluster tier and any backup process outside that spec have not been verified; do not assume they are free or absent.

Bravo's separate DigitalOcean OAuth context is `bravo-migration`, authenticated as `bravobraziliansteakhouse@gmail.com`, team `My Team`. Always pass that context explicitly for Bravo operations. App, managed-database and Droplet listings were empty, and its default project contained no resources. Its email is verified. The account API reports status `warning` with a Droplet quota message despite the empty Droplet list. App Platform provisioning eligibility remains unverified. Do not attempt a paid creation merely to test eligibility.

Never reuse the gym's database, media bucket, credentials, or app deployment. Its configuration was inspected only as a reference. Keep gym's CLI credentials intact.

## Intended cost and outstanding work

- Bravo App Platform service: $5/month, matching the gym's tier.
- Bravo Spaces subscription: $5/month, with separate private media and backup buckets sharing that subscription's allowance.
- Bravo MongoDB Atlas database: select a separate free M0 cluster only if available and suitable. This is not yet provisioned, and the gym's actual tier remains unverified.

The DigitalOcean base would be $10/month before taxes and overages. This is not a guaranteed all-in cap. Atlas paid backup subscriptions and paid scheduled backup runners would exceed that base and must not be enabled without approval. A reliable automated backup mechanism within the budget is still required, tested, and documented before migration can be considered ready. Atlas free-cluster backup features must not be assumed to be included: current documentation describes an optional paid backup preview.

Existing local migration code uses PostgreSQL. Matching the gym's database service requires a MongoDB content persistence adapter, durable login throttling, non-destructive migration/import, revision preservation, database/media backup and restore verification, and rerunning persistence/security tests. Do not deploy the PostgreSQL template while claiming it matches the gym. Preserve the verified R2 backup and source system throughout.

The 512 MiB runtime must be tested with actual database/storage connections, concurrent requests and uploads. Docker images can be built separately from runtime memory. If performance or backup requirements cannot fit the budget, report the constraint before provisioning; do not silently resize or omit backups.

A separate Atlas CLI profile `bravo-migration` was initiated for Bravo authentication. User authorization is required; do not copy the gym's database secrets. No paid infrastructure, DNS changes, or remote data deletions have occurred.

Sources: [App Platform pricing](https://docs.digitalocean.com/products/app-platform/details/pricing/), [Spaces pricing](https://docs.digitalocean.com/products/spaces/details/pricing/), [Atlas tiers](https://www.mongodb.com/docs/atlas/manage-clusters/), [Atlas free-cluster backup pricing](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/).
