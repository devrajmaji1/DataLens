export interface Dataset {
  id: string;
  name: string;
  description: string | null;
  file_type: string;
  raw_content: string;
  columns: ColumnDef[];
  row_count: number;
  size_bytes: number;
  created_at: string;
}

export interface ColumnDef {
  name: string;
  type: 'number' | 'string' | 'date' | 'boolean';
}

export interface Analysis {
  id: string;
  dataset_id: string;
  type: 'descriptive' | 'correlation' | 'distribution' | 'trend';
  status: 'pending' | 'running' | 'completed' | 'failed';
  parameters: Record<string, unknown>;
  results: Record<string, unknown>;
  created_at: string;
}

export interface Chart {
  id: string;
  dataset_id: string;
  analysis_id: string | null;
  title: string;
  chart_type: 'bar' | 'line' | 'pie' | 'scatter' | 'area' | 'histogram';
  config: ChartConfig;
  created_at: string;
}

export interface ChartConfig {
  xKey: string;
  yKey?: string;
  yKeys?: string[];
  nameKey?: string;
  valueKey?: string;
  colorKey?: string;
  colors?: string[];
  aggregation?: 'sum' | 'avg' | 'count' | 'min' | 'max';
  groupBy?: string;
  limit?: number;
  data?: ChartDataPoint[];
}

export interface ChartDataPoint {
  [key: string]: string | number;
}

export interface Insight {
  id: string;
  dataset_id: string;
  analysis_id: string | null;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'success' | 'critical';
  category: 'pattern' | 'anomaly' | 'trend' | 'recommendation' | 'statistic';
  confidence: number;
  data_refs: unknown[];
  created_at: string;
}

export interface DatasetStats {
  column: string;
  type: string;
  count: number;
  missing: number;
  unique: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  min?: number;
  max?: number;
  topValues?: { value: string; count: number }[];
}

export type Page = 'dashboard' | 'upload' | 'dataset';
