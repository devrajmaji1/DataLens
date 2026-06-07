import { useState, useCallback, useEffect } from 'react';
import { supabase } from './supabase';
import type { Dataset, Chart, Insight, Analysis } from './types';

export function useDatasets() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDatasets = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('datasets')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setDatasets(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchDatasets(); }, [fetchDatasets]);
  return { datasets, loading, error, refetch: fetchDatasets };
}

export function useDataset(id: string | null) {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) { setDataset(null); setLoading(false); return; }
    setLoading(true);
    supabase.from('datasets').select('*').eq('id', id).maybeSingle()
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setDataset(data);
        setLoading(false);
      });
  }, [id]);

  return { dataset, loading, error };
}

export function useCharts(datasetId: string | null) {
  const [charts, setCharts] = useState<Chart[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!datasetId) { setCharts([]); setLoading(false); return; }
    setLoading(true);
    supabase.from('charts').select('*').eq('dataset_id', datasetId).order('created_at', { ascending: true })
      .then(({ data }) => { setCharts(data || []); setLoading(false); });
  }, [datasetId]);

  return { charts, loading };
}

export function useInsights(datasetId: string | null) {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!datasetId) { setInsights([]); setLoading(false); return; }
    setLoading(true);
    supabase.from('insights').select('*').eq('dataset_id', datasetId).order('created_at', { ascending: false })
      .then(({ data }) => { setInsights(data || []); setLoading(false); });
  }, [datasetId]);

  return { insights, loading };
}

export function useAnalyses(datasetId: string | null) {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!datasetId) { setAnalyses([]); setLoading(false); return; }
    setLoading(true);
    supabase.from('analyses').select('*').eq('dataset_id', datasetId).order('created_at', { ascending: false })
      .then(({ data }) => { setAnalyses(data || []); setLoading(false); });
  }, [datasetId]);

  return { analyses, loading };
}

export async function uploadDataset(name: string, description: string, file: File): Promise<Dataset | null> {
  const raw_content = await file.text();
  const file_type = file.name.endsWith('.json') ? 'json' : 'csv';

  const { data, error } = await supabase
    .from('datasets')
    .insert({ name, description, file_type, raw_content, size_bytes: file.size })
    .select()
    .maybeSingle();

  if (error) {
    console.error('Upload error:', error.message);
    return null;
  }
  return data;
}

export async function processDataset(datasetId: string): Promise<boolean> {
  try {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-dataset`;
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ datasetId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unknown error' }));
      console.error('Process error:', err);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Process error:', err);
    return false;
  }
}

export async function generateInsights(datasetId: string): Promise<boolean> {
  try {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-insights`;
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ datasetId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unknown error' }));
      console.error('Insights error:', err);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Insights error:', err);
    return false;
  }
}

export async function deleteDataset(datasetId: string): Promise<boolean> {
  const { error } = await supabase.from('datasets').delete().eq('id', datasetId);
  if (error) { console.error('Delete error:', error); return false; }
  return true;
}

export function parseCSVRows(raw: string): { headers: string[]; rows: string[][] } {
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const parseLine = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < line.length && line[i + 1] === '"') { current += '"'; i++; }
          else inQuotes = false;
        } else current += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') { cells.push(current.trim()); current = ''; }
        else current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };
  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine);
  return { headers, rows };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}
