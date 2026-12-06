/*
# Create comparisons table (single-tenant, no auth)

1. New Tables
- `comparisons`
  - `id` (uuid, primary key, auto-generated)
  - `resume_text` (text, not null) — the pasted resume content
  - `resume_name` (text, not null) — label for the resume
  - `job_title` (text, not null) — label for the role/requirements
  - `requirements_text` (text, not null) — pasted job requirements, one per line or comma separated
  - `match_score` (integer, not null) — overall percentage match 0–100
  - `results` (jsonb, not null) — per-requirement match results: { requirement, status, evidence }
  - `created_at` (timestamp, default now)

2. Security
- Enable RLS on `comparisons`.
- Grant SELECT, INSERT, DELETE to `anon` + `authenticated` so the Data API can reach the table.
- Allow anon + authenticated CRUD because the app is single-tenant with no sign-in; data is intentionally shared.
*/

CREATE TABLE IF NOT EXISTS comparisons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_name text NOT NULL,
  job_title text NOT NULL,
  resume_text text NOT NULL,
  requirements_text text NOT NULL,
  match_score integer NOT NULL,
  results jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE comparisons ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON comparisons TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_comparisons" ON comparisons;
CREATE POLICY "anon_select_comparisons" ON comparisons
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_comparisons" ON comparisons;
CREATE POLICY "anon_insert_comparisons" ON comparisons
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_comparisons" ON comparisons;
CREATE POLICY "anon_delete_comparisons" ON comparisons
FOR DELETE TO anon, authenticated USING (true);