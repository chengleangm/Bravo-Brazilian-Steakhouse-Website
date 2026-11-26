# Persistent data contract

Git contains reviewed application code/templates. Private Spaces contains `config/*.json`, uploaded media, private revisions, and separately scoped backups. No permanent uploads use the application filesystem. Runtime code never imports bundled sample data into remote storage. Read-time defaults are permitted only for absent objects, never credential/network errors.

Normal workflow: edit code locally with isolated test storage -> test -> push approved code -> App Platform rebuilds the image -> new process reads the same Spaces bucket. Do not run `import-spaces`, a seed or a reset in build/start/deploy hooks. Domain changes retain the same storage settings.

Client edits: admin saves one section, archives the previous JSON, then writes its new value. Upload keys are unique. Other sections are not modified. This object-store model is not a multi-document transactional database; avoid simultaneous edits to the same section. Revision copies and independent backups provide recovery, not automatic conflict resolution.

Verified local evidence: real R2 source snapshot -> isolated storage import/backup/restore preserved eight documents and 135 objects; repeated import refused overwrite. An admin hero edit and uploaded photo survived a full build/restart, while menu JSON stayed identical. Earlier test did not introduce a distinct source-code marker; the master prompt's exact code-change/redeploy variant and real DigitalOcean equivalent remain to be recorded. Actual cloud signing/ACLs and runtime memory must be tested before launch.

Backups: see `SPACES-RUNBOOK.md`. Automated backup template is not enabled. Preserve source R2 and Vercel until migration, final synchronization, recovery and rollback are verified. Restore to an isolated empty bucket; never restore an old snapshot over newer live edits. Any resumable import must verify every existing target object against the same reviewed snapshot and refuse differences.
