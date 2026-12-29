# Built-in content as data: plan

Spec: ../specs/2026-12-29-content-as-data-design.md

1. Export today's content to `Backend/content/`, keeping a snapshot to compare against.
2. Test first: seeding and loading (`tests/content.test.ts`); then the table, seeder, loader and startup.
3. Compare loaded content with the snapshot; full tests, build, Hina tests; one review; PR.
