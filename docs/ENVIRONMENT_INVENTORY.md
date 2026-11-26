# Environment inventory

## 27 November 2026 deployment checkpoint

The migration branch is published. Its push produced a Vercel Preview deployment; the latest Production deployment remained the prior production release. The migration branch must not be treated as a production deployment.

The inspected production Vercel variable-name list did not contain `DATABASE_URL`; R2 is the existing production persistence service. The repository has an optional `CONTENT_STORE=postgres` code path, PostgreSQL schema and migration/backup support, plus PGlite test fixtures. PostgreSQL is not a required existing production dependency based on available evidence and is not included in the DigitalOcean target. Retain the optional compatibility code unless new production evidence justifies a change.

Before provisioning, acquire a fresh unique admin password and session secret, a bucket-scoped Spaces key, and the exact application origin. Enter them only through an approved password manager and DigitalOcean's encrypted runtime settings. Do not create or copy secrets into a workspace file now. Preserve Telegram integration by transferring its approved values through the same secure channel; no values belong in this inventory. The exact domain and corresponding `APP_ORIGIN`/`SITE_URL` remain pending client confirmation. Keep `CONTENT_READ_ONLY=true` until the isolated import, storage permissions, persistence and rollback checks pass.

Values are never recorded here. The Vercel CLI login was renewed and the Bravo production environment inspected on 26 November 2026. A second names-only listing confirmed these production names: `ADMIN_PASSWORD`, `R2_ACCESS_KEY_ID`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_PUBLIC_URL`, `R2_SECRET_ACCESS_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `BLOB_STORE_ID`, and `BLOB_WEBHOOK_PUBLIC_KEY`. The ignored `.migration-tests/vercel-production.env` export returned Telegram values matching local configuration. ADMIN_PASSWORD and R2 values were unavailable because Vercel returned them as encrypted/protected; do not bypass protection or paste secrets into chat.

The application source was searched for the BLOB variables and Vercel Blob SDK usage; neither variable nor SDK is used. Do not migrate them. No production `DATABASE_URL` or `ADMIN_SESSION_SECRET` appeared in the Vercel names-only listing. The target needs a new, independent `ADMIN_SESSION_SECRET`; generate it securely at deployment time. No variable values have been copied to DigitalOcean.

| Variables | Scope | Source / action |
| --- | --- | --- |
| SITE_URL, SITE_INDEXABLE | Build and runtime | Actual target HTTPS origin; false during staging; rebuild at launch |
| APP_ORIGIN | Runtime | Exact target origin for admin request checks |
| ADMIN_PASSWORD, ADMIN_SESSION_SECRET | Runtime secret | ADMIN_PASSWORD value is unavailable from Vercel; set a fresh password and session secret securely before launch. The historical cookie file contained only an expired Vercel `_vercel_sso_nonce`, not the site's `admin_session`; no production password rotation is indicated solely by that file. Its deletion is committed locally in `f2a792b`, not pushed; do not rewrite public history without separate approval. |
| CONTENT_STORE, STORAGE_PROVIDER | Runtime | spaces |
| SPACES_BUCKET, SPACES_ENDPOINT, SPACES_REGION | Runtime | Bravo-owned private bucket, actual region/endpoint |
| SPACES_ACCESS_KEY_ID, SPACES_SECRET_ACCESS_KEY | Runtime secret | Scoped Bravo key, never gym credentials |
| SPACES_PUBLIC_URL | Runtime | Empty: restricted private media proxy |
| CONTENT_READ_ONLY | Runtime | true through import/verification; deliberately enable editing later |
| TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID | Runtime secret | Preserve securely from available configuration; disable in isolated tests |
| NODE_OPTIONS | Runtime | --max-old-space-size=256; actual 512 MiB validation still required |
| R2_ACCESS_KEY_ID, R2_BUCKET_NAME, R2_ENDPOINT, R2_PUBLIC_URL, R2_SECRET_ACCESS_KEY | Vercel legacy runtime and migration source | Names confirmed in Vercel. Secret values were not retrievable; obtain fresh, scoped, read-only source credentials securely for final sync. `R2_PUBLIC_URL` also identifies legacy public-media references. Do not copy R2 credentials into the DigitalOcean app. |
| SOURCE_MEDIA_ORIGINS | Migration only | Exact reviewed source media origin; use the known R2 media origin in the protected migration environment, not as a credential. |
| BACKUP_* | Backup automation secrets only | Separate private backup bucket and key; not web-app environment |
| ALLOW_REMOTE_STORAGE_IN_DEVELOPMENT | Local development | false by default; opt-in only for isolated fixtures |

DATABASE_URL/DATABASE_CA_CERT belong only to historical optional PostgreSQL support; no production DB variable was listed and no paid database is part of this target. `BLOB_STORE_ID` and `BLOB_WEBHOOK_PUBLIC_KEY` are unused provider metadata, not app dependencies. Do not copy provider/system variables blindly. Docker build must receive public SITE_URL/SITE_INDEXABLE explicitly; private runtime secrets are not build arguments.
