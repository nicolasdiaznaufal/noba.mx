-- Retention policy: personal data is kept for 12 months (365 days) after capture,
-- then deleted. Run on a schedule (GitHub Action):
--   npx wrangler d1 execute noba-leads --remote --file=scripts/retention.sql
DELETE FROM leads WHERE created_at < unixepoch('now', '-365 days');
