/*
# Create Data Analyst AI Agents Schema

1. New Tables
- `datasets`: Stores uploaded dataset metadata and raw content
  - id (uuid, primary key)
  - name (text, not null) - Display name of the dataset
  - description (text) - Optional description
  - file_type (text, not null) - 'csv' or 'json'
  - raw_content (text, not null) - Original file content
  - columns (jsonb) - Array of column definitions [{name, type}]
  - row_count (integer) - Number of data rows
  - size_bytes (integer) - File size in bytes
  - created_at (timestamptz)

- `analyses`: Stores analysis runs performed on datasets
  - id (uuid, primary key)
  - dataset_id (uuid, foreign key to datasets)
  - type (text, not null) - 'descriptive', 'correlation', 'distribution', 'trend'
  - status (text, not null) - 'pending', 'running', 'completed', 'failed'
  - parameters (jsonb) - Analysis parameters
  - results (jsonb) - Analysis results
  - created_at (timestamptz)

- `charts`: Stores generated chart configurations
  - id (uuid, primary key)
  - dataset_id (uuid, foreign key to datasets)
  - analysis_id (uuid, foreign key to analyses, nullable)
  - title (text, not null)
  - chart_type (text, not null) - 'bar', 'line', 'pie', 'scatter', 'area', 'histogram'
  - config (jsonb, not null) - Chart configuration (axes, colors, data mapping)
  - created_at (timestamptz)

- `insights`: Stores AI-generated insights
  - id (uuid, primary key)
  - dataset_id (uuid, foreign key to datasets)
  - analysis_id (uuid, foreign key to analyses, nullable)
  - title (text, not null)
  - description (text, not null)
  - severity (text, not null) - 'info', 'warning', 'success', 'critical'
  - category (text, not null) - 'pattern', 'anomaly', 'trend', 'recommendation', 'statistic'
  - confidence (numeric, range 0-1)
  - data_refs (jsonb) - References to specific data points
  - created_at (timestamptz)

2. Security
- Enable RLS on all tables.
- Single-tenant app (no auth): allow anon + authenticated CRUD on all tables.
- Using USING (true) is acceptable since data is intentionally shared/public.

3. Indexes
- Index on datasets.created_at for dashboard sorting
- Index on analyses.dataset_id and analyses.status for filtering
- Index on charts.dataset_id for dataset detail page
- Index on insights.dataset_id for dataset detail page
*/

CREATE TABLE IF NOT EXISTS datasets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  file_type text NOT NULL,
  raw_content text NOT NULL,
  columns jsonb DEFAULT '[]'::jsonb,
  row_count integer DEFAULT 0,
  size_bytes integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE datasets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_datasets" ON datasets;
CREATE POLICY "anon_select_datasets" ON datasets FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_datasets" ON datasets;
CREATE POLICY "anon_insert_datasets" ON datasets FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_datasets" ON datasets;
CREATE POLICY "anon_update_datasets" ON datasets FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_datasets" ON datasets;
CREATE POLICY "anon_delete_datasets" ON datasets FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_id uuid NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  type text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  parameters jsonb DEFAULT '{}'::jsonb,
  results jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_analyses" ON analyses;
CREATE POLICY "anon_select_analyses" ON analyses FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_analyses" ON analyses;
CREATE POLICY "anon_insert_analyses" ON analyses FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_analyses" ON analyses;
CREATE POLICY "anon_update_analyses" ON analyses FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_analyses" ON analyses;
CREATE POLICY "anon_delete_analyses" ON analyses FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS charts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_id uuid NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  analysis_id uuid REFERENCES analyses(id) ON DELETE SET NULL,
  title text NOT NULL,
  chart_type text NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE charts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_charts" ON charts;
CREATE POLICY "anon_select_charts" ON charts FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_charts" ON charts;
CREATE POLICY "anon_insert_charts" ON charts FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_charts" ON charts;
CREATE POLICY "anon_update_charts" ON charts FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_charts" ON charts;
CREATE POLICY "anon_delete_charts" ON charts FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_id uuid NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  analysis_id uuid REFERENCES analyses(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL DEFAULT 'info',
  category text NOT NULL DEFAULT 'statistic',
  confidence numeric DEFAULT 0.8,
  data_refs jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE insights ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_insights" ON insights;
CREATE POLICY "anon_select_insights" ON insights FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_insights" ON insights;
CREATE POLICY "anon_insert_insights" ON insights FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_insights" ON insights;
CREATE POLICY "anon_update_insights" ON insights FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_insights" ON insights;
CREATE POLICY "anon_delete_insights" ON insights FOR DELETE
  TO anon, authenticated USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_datasets_created_at ON datasets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analyses_dataset_id ON analyses(dataset_id);
CREATE INDEX IF NOT EXISTS idx_analyses_status ON analyses(status);
CREATE INDEX IF NOT EXISTS idx_charts_dataset_id ON charts(dataset_id);
CREATE INDEX IF NOT EXISTS idx_insights_dataset_id ON insights(dataset_id);
