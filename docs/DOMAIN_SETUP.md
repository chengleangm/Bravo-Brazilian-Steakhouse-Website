# New domain preparation

Vercel lists the production URL as `https://www.bravobraziliansteakouse.com`. The new domain and GoDaddy delegation are pending. `bravorestaurant.com` in legacy static files is not authoritative; runtime robots/sitemap rewrites replace those files. Never invent the new domain or DNS record targets.

1. Confirm the new root/www names, current authoritative nameservers and access. Registration remains at GoDaddy; authoritative DNS might be elsewhere.
2. Record existing A/AAAA/CNAME and mail MX/SPF/DKIM/DMARC records privately. Preserve email records and verify whether an existing A/AAAA record serves another site.
3. Test the actual temporary DigitalOcean hostname first. Keep search indexing disabled during testing. Set exact `APP_ORIGIN` for admin origin checks and `SITE_URL`/`SITE_INDEXABLE` for metadata. Change these together at launch, with a reviewed rebuild when needed.
4. After approval, add only the approved domain(s) to the actual app. Copy the records DigitalOcean supplies; do not use guessed destinations. Use the authoritative DNS provider, preserve unrelated records and verify root/www behavior and managed HTTPS issuance.
5. Verify canonical/OG metadata, sitemap, robots, HTTPS, host-only admin cookie, login, uploads and Telegram/WhatsApp links. No OAuth callback depends on the old domain in current app code. External image/service URLs are not website-domain aliases and must not be blindly replaced.
6. Redirect the old domain only with ownership/access and explicit approval. Preserve paths/query strings where appropriate. Do not redirect Telegram, WhatsApp or storage origins.

Rollback: record exact old DNS values/TTL before changes. Keep Vercel/R2 live. Before reverting storage, freeze editing and export/reconcile all new content and uploads. DNS rollback alone must not discard content saved on the new system. Domain/launch approval is separate from hosting payment approval.
