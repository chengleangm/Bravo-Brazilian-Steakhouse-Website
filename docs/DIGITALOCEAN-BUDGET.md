# Bravo: maximum $10 monthly budget

**Superseded:** The user clarified they want the same services as Blue House Gym in a different account, not this Droplet proposal. See [the current direction](BRAVO-MATCH-GYM.md).

This supersedes the App Platform / managed database / Spaces proposals. The user approved revising the plan, not purchasing resources. No resources have been created.

## Candidate architecture

One Singapore Basic Droplet, `s-1vcpu-1gb`: 1 shared CPU, 1 GiB RAM, 25 GiB persistent SSD, $6/month. Price and size were verified through the authenticated DigitalOcean size API on 26 November 2026. Daily percentage-based Droplet backups add 30%, or $1.80/month. Base total is $7.80/month, leaving $2.20 below the requested $10 ceiling before taxes or overages. Confirm the account's actual tax treatment before approval; this is not a guaranteed hard billing cap.

There is no separate paid database, Spaces subscription, load balancer, managed volume or permanent staging server in this candidate. Existing gym resources remain separate and unchanged. DNS registration/renewal and existing third-party services are not new hosting resources.

Run the existing Next.js app and PostgreSQL on the Droplet, with Caddy providing HTTPS. Keep database files and media under dedicated host directories such as `/srv/bravo/postgres` and `/srv/bravo/media`, mounted into containers. These are persistent host disk directories, never the application container's writable layer or `/tmp`. Code deployments replace only the app container. No startup seed/import/reset commands. Database and media directories must never be removed by deploy scripts or `docker compose down -v`.

The app currently supports R2/Spaces uploads. A persistent-filesystem backend, its safe media-serving implementation, and the corresponding migration/backup adapters still need implementation and verification before this candidate is deployable. Do not point the current Spaces configuration at an arbitrary filesystem path.

## Protection and operations required

- PostgreSQL accessible only locally or on the private container network; no public database port. Use separate application and migration roles, strong generated credentials, and protected environment files.
- SSH keys only, firewall permitting necessary SSH/HTTPS traffic, automatic security updates, and documented periodic patch/reboot checks. A self-managed server requires ongoing maintenance; it is not equivalent to a managed database service.
- Serialize logical database exports and media backups while edits are frozen. Store completed timestamped backups separately from live data. Keep incomplete exports marked incomplete and verify checksums before marking success.
- Daily provider disk backups supply an off-server recovery copy. They do not replace application-aware logical exports or a verified restore. Schedule logical exports before the provider backup window and confirm the actual included retention and recovery behavior. A local-only backup does not protect against disk loss.
- Add an independent encrypted downloaded backup after major changes and on a documented schedule. Verify that the chosen external copy location introduces no unapproved subscription cost. Do not claim it exists until tested.
- Monitor free disk, memory, failed backups, HTTPS expiry and application errors. Set billing alerts, but do not treat alerts as spending caps. Enforce upload limits and review video/storage growth well before the 25 GiB disk fills. Existing live R2 data is about 65.6 MB; disk space also holds the OS, images, database, logs and backup retention.

## Tests before payment approval or cutover

Prepare a local Linux deployment with persistent mounts and a memory budget representative of the 1 GiB server, including the OS reserve. Build images off-server to avoid build-time memory pressure. Verify all public/admin features, upload ranges, traversal protection, edits and uploads across replacement containers, and complete database/media restore into separate directories. Test concurrent requests and large allowed uploads; a successful image build alone is insufficient.

If memory, throughput, backup reliability or maintenance requirements cannot be met, report that the $10 candidate is unsuitable. Do not silently buy a larger server, remove backups, share the gym's database, or claim the original managed-service protections remain unchanged.

After local verification, request approval for exactly one $6 Droplet with $1.80 daily backups. Use a temporary test hostname without modifying the live domain. Keep Vercel/R2 live until final-source backup, write freeze, final import, restore test and separate DNS approval. Do not create a second billable staging server unless separately approved. Before cutover, rollback means continuing to serve the original site; retain the new server/data pending explicit deletion approval. After cutover, reconcile any new edits before reverting to the original system.

Sources: [Droplet pricing](https://www.digitalocean.com/pricing/droplets), [daily backup pricing](https://docs.digitalocean.com/products/backups/details/pricing/), [backup availability](https://docs.digitalocean.com/products/backups/details/availability/).
