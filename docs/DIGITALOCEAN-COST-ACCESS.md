# Account access and cost review

**Latest correction:** Bravo uses a different account, now authenticated as `bravobraziliansteakhouse@gmail.com` in context `bravo-migration`. The earlier shared-account conclusion below is superseded. See [the current direction](BRAVO-MATCH-GYM.md).

Reviewed 26 November 2026. No resources were provisioned or modified.

**Superseded cost proposal:** The user subsequently set a maximum of $10/month for Bravo. See [the budget candidate](DIGITALOCEAN-BUDGET.md). Account-access findings below remain valid; the $25 managed-service proposal is no longer selected.

## Authentication findings

The selected CLI context was `gym-deploy`. Its token successfully lists apps but receives HTTP 403 for account details. This demonstrates a permission limitation for that endpoint, rather than a universally expired or invalid credential. The `default` context has no usable token. The saved `blue-house-gym` context successfully reads an active account belonging to `bluehousegymmerchant@gmail.com`.

A separate browser OAuth authorization was initiated, then cancelled when the user confirmed Bravo uses the same account as Blue House Gym. Use the existing working credential with an explicit `--context blue-house-gym` for this migration. No new login is required for the verified read operations. The default selected context is left unchanged to avoid disrupting gym tooling. Existing credentials are retained; no tokens were exposed or revoked. Never print `doctl auth token`, dump CLI configuration, or place tokens on command lines.

## Inventory verified using the existing gym account

- One App Platform app: `lionfish-app`, ID `5906fb3b-c7b9-4b7d-b41d-b024de3a8626`, region `sgp`.
- Its service is `blue-house-gym`, using `apps-s-1vcpu-0.5gb`.
- No managed database clusters or Droplets returned by their list endpoints.
- Two Spaces keys grant access to `blue-house-gym-media`. Project inventory independently lists `do:space:blue-house-gym-media`, status `ok`, in `sgp1`. Thus the account already has a Spaces bucket/subscription. Its usage and contents were not inspected. Check shared storage/transfer headroom before final pricing approval.
- Project `first-project` lists only that Spaces bucket and the gym app. No Bravo app or managed database was found.
- The user confirmed this is the intended shared account. Do not add Bravo to the gym service or assume spare compute capacity. Use separate Bravo buckets and scoped credentials within the existing Spaces subscription.

## Lower-cost options

| Option | Approximate baseline per month | Conditions |
| --- | --- | --- |
| 1 GiB App Platform + managed PostgreSQL + Spaces | $30–30.15 | Original managed-service recommendation |
| 512 MiB App Platform + managed PostgreSQL + Spaces | $25–25.15 | Candidate only; must pass staging memory, latency, concurrency and upload tests |
| Same 512 MiB option using an existing Spaces subscription | $20–20.15 incremental | Only if the chosen team already pays for Spaces and has sufficient shared storage/transfer allowance; the team's existing $5 charge remains |
| Recommended: 1 GiB app + managed PostgreSQL using existing Spaces subscription | $25–25.15 incremental | Keeps the originally proposed app memory and database protection; separate Bravo buckets share the existing base subscription |

These exclude taxes, traffic/storage overages, backup-job execution and temporary staging. Separate media/backup buckets share the Spaces base subscription; they do not each add another $5 base fee. The verified source snapshot is small: about 65.6 MB of R2 data plus 79.6 MB of repository files before deduplication. Thirty full daily copies of that present dataset are roughly 4.4 GB, well below Spaces' 250 GiB allowance in an otherwise unused subscription. Future videos and unrelated bucket use must be included in monitoring.

Use the current 1 GiB fixed slug `apps-s-1vcpu-1gb-fixed` in the normal template. For an approved 512 MiB staging experiment, change only `instance_size_slug` to `apps-s-1vcpu-0.5gb` in a separate reviewed spec. Build memory is separate from runtime memory; a successful build does not prove the smaller runtime is suitable. Measure public pages, authenticated edits, concurrent visitors, and near-limit uploads (the app accepts up to 100 MiB) with real database/storage connections. Require no OOM restarts and acceptable latency/headroom before selecting the lower tier for production. Resize back to 1 GiB if it fails; persistent data settings stay unchanged. Resizing increases cost and requires approval if not included in the approved testing budget.

The $7 development database is not the proposed production replacement: DigitalOcean recommends managed databases for production. A single self-managed Droplet can reduce the bill but adds OS patching, database maintenance, backup monitoring and recovery duties; equivalent operational protection and availability have not been demonstrated. Keeping R2 could reduce the DigitalOcean bill but would leave permanent storage outside DigitalOcean and change the requested scope. None of these alternatives is silently selected.

Avoid a permanent second staging app: provision staging only after approving its budget, then request separate approval to retire it after verification. No automated deletion is configured. Reusing an existing managed PostgreSQL cluster could save money if one is later found with sufficient capacity and isolated roles/databases; none was listed in the verified gym account.

## Approval and rollback

Before provisioning, refresh the app/database/bucket inventory. Proposed names are `bravo-staging` (web app), `bravo-postgres` (managed PostgreSQL), and `bravo-media-c0ca9a7c` / `bravo-backups-c0ca9a7c` (private Spaces buckets; availability not yet checked). Use Singapore and the 1 GiB fixed app tier; staging and production database names/roles remain isolated. Present final database SKU, shared storage headroom and backup-job estimate for payment approval. Do not alter production domains. Before cutover, rollback means keeping Vercel/R2 serving traffic and retaining the new resources/data for review; deleting them requires separate approval. The main runbook covers final write freeze, fresh backups and post-cutover reconciliation.

Sources: [CLI OAuth](https://docs.digitalocean.com/reference/doctl/reference/auth/), [API scopes and 403 responses](https://docs.digitalocean.com/reference/api/create-personal-access-token/), [App Platform pricing](https://docs.digitalocean.com/products/app-platform/details/pricing/), [managed database pricing](https://www.digitalocean.com/pricing/managed-databases), [Spaces pricing](https://docs.digitalocean.com/products/spaces/details/pricing/), [development versus managed databases](https://docs.digitalocean.com/products/app-platform/how-to/manage-databases/).
