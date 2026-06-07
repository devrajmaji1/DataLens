import { useState } from 'react';
import { ArrowLeft, FileText, Rows3, Columns3, HardDrive, Lightbulb, BarChart3, Table2, Loader2, Sparkles, Trash2 } from 'lucide-react';
import Header from '../components/Header';
import ChartRenderer from '../components/ChartRenderer';
import InsightCard from '../components/InsightCard';
import { useDataset, useCharts, useInsights, useAnalyses, deleteDataset, generateInsights, parseCSVRows, formatBytes, formatDate } from '../lib/hooks';
import type { Page } from '../lib/types';

interface DatasetDetailProps {
  datasetId: string;
  onNavigate: (page: Page) => void;
}

type Tab = 'overview' | 'data' | 'charts' | 'insights';

export default function DatasetDetail({ datasetId, onNavigate }: DatasetDetailProps) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [analyzing, setAnalyzing] = useState(false);
  const { dataset, loading: dsLoading } = useDataset(datasetId);
  const { charts, loading: chartsLoading } = useCharts(datasetId);
  const { insights, loading: insightsLoading } = useInsights(datasetId);
  const { analyses } = useAnalyses(datasetId);

  const handleDeepAnalysis = async () => {
    setAnalyzing(true);
    await generateInsights(datasetId);
    setAnalyzing(false);
  };

  const handleDelete = async () => {
    if (!confirm('Delete this dataset and all its analyses?')) return;
    await deleteDataset(datasetId);
    onNavigate('dashboard');
  };

  if (dsLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 size={24} className="text-primary-500 animate-spin" />
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-surface-400">
        <FileText size={40} className="mb-3 opacity-50" />
        <p className="text-sm">Dataset not found</p>
        <button onClick={() => onNavigate('dashboard')} className="btn-secondary mt-3">Back to Dashboard</button>
      </div>
    );
  }

  const { headers, rows } = parseCSVRows(dataset.raw_content);
  const previewRows = rows.slice(0, 10);
  const numericCols = (dataset.columns || []).filter((c: { type: string }) => c.type === 'number');
  const stringCols = (dataset.columns || []).filter((c: { type: string }) => c.type === 'string');
  const dateCols = (dataset.columns || []).filter((c: { type: string }) => c.type === 'date');

  const tabs: { id: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <Table2 size={15} /> },
    { id: 'data', label: 'Data Preview', icon: <Rows3 size={15} /> },
    { id: 'charts', label: 'Charts', icon: <BarChart3 size={15} />, count: charts.length },
    { id: 'insights', label: 'Insights', icon: <Lightbulb size={15} />, count: insights.length },
  ];

  return (
    <div className="flex-1 overflow-auto">
      <Header
        title={dataset.name}
        subtitle={dataset.description || 'No description'}
        actions={
          <div className="flex items-center gap-2">
            <button onClick={handleDeepAnalysis} disabled={analyzing} className="btn-primary">
              {analyzing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {analyzing ? 'Analyzing...' : 'Deep Analysis'}
            </button>
            <button onClick={handleDelete} className="btn-ghost text-error-500 hover:bg-error-50">
              <Trash2 size={16} />
            </button>
            <button onClick={() => onNavigate('dashboard')} className="btn-ghost">
              <ArrowLeft size={16} />
            </button>
          </div>
        }
      />

      <div className="p-8 space-y-6 animate-fade-in">
        {/* Dataset stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: Rows3, label: 'Rows', value: dataset.row_count.toLocaleString(), color: 'text-primary-500', bg: 'bg-primary-50' },
            { icon: Columns3, label: 'Columns', value: dataset.columns?.length || 0, color: 'text-secondary-500', bg: 'bg-secondary-50' },
            { icon: HardDrive, label: 'Size', value: formatBytes(dataset.size_bytes), color: 'text-accent-500', bg: 'bg-accent-50' },
            { icon: FileText, label: 'Type', value: dataset.file_type.toUpperCase(), color: 'text-warning-600', bg: 'bg-warning-50' },
          ].map(({ icon: Icon, label, value, color, bg }) => (
            <div key={label} className="card p-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon size={16} className={color} />
                </div>
                <div>
                  <p className="text-lg font-bold text-surface-900">{value}</p>
                  <p className="text-[11px] text-surface-500">{label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Column type breakdown */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-surface-900 mb-3">Column Types</h3>
          <div className="flex items-center gap-4 flex-wrap">
            {numericCols.length > 0 && <span className="badge-info">Numeric: {numericCols.length}</span>}
            {stringCols.length > 0 && <span className="badge-warning">Text: {stringCols.length}</span>}
            {dateCols.length > 0 && <span className="badge-success">Date: {dateCols.length}</span>}
            <span className="badge-neutral">Created: {formatDate(dataset.created_at)}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-surface-200">
          <div className="flex items-center gap-1 -mb-px">
            {tabs.map(({ id, label, icon, count }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all duration-150 ${
                  activeTab === id
                    ? 'text-primary-600 border-primary-500'
                    : 'text-surface-500 border-transparent hover:text-surface-700 hover:border-surface-300'
                }`}
              >
                {icon}
                {label}
                {count !== undefined && count > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-surface-100 text-[10px] text-surface-600">{count}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div className="animate-fade-in">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Quick stats grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {charts.slice(0, 4).map((chart) => (
                  <div key={chart.id} className="card p-5">
                    <ChartRenderer chart={chart} height={250} />
                  </div>
                ))}
              </div>

              {/* Recent insights */}
              {insights.length > 0 && (
                <div className="card p-5">
                  <h3 className="text-sm font-semibold text-surface-900 mb-4 flex items-center gap-2">
                    <Lightbulb size={16} className="text-warning-500" />
                    Key Insights
                  </h3>
                  <div className="space-y-3">
                    {insights.slice(0, 3).map((insight) => (
                      <InsightCard key={insight.id} insight={insight} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'data' && (
            <div className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-surface-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-surface-900">
                  Preview ({previewRows.length} of {rows.length} rows)
                </h3>
                <span className="text-xs text-surface-400">{headers.length} columns</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-surface-50">
                      {headers.map((h, i) => {
                        const colDef = dataset.columns?.[i];
                        return (
                          <th key={i} className="px-4 py-2.5 text-left font-semibold text-surface-600 whitespace-nowrap border-b border-surface-200">
                            <div>{h}</div>
                            {colDef && (
                              <span className="text-[10px] font-normal text-surface-400 uppercase">{colDef.type}</span>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, ri) => (
                      <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-surface-50/50'}>
                        {row.map((cell, ci) => (
                          <td key={ci} className="px-4 py-2 text-surface-700 whitespace-nowrap max-w-[200px] truncate border-b border-surface-100">
                            {cell || <span className="text-surface-300 italic">null</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > 10 && (
                <div className="px-5 py-3 border-t border-surface-200 text-xs text-surface-400 text-center">
                  Showing 10 of {rows.length} rows
                </div>
              )}
            </div>
          )}

          {activeTab === 'charts' && (
            <div className="space-y-4">
              {chartsLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 size={20} className="text-primary-500 animate-spin" />
                </div>
              ) : charts.length === 0 ? (
                <div className="card p-8 text-center text-surface-400">
                  <BarChart3 size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No charts generated yet</p>
                  <p className="text-xs mt-1">Run "Deep Analysis" to generate more visualizations</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {charts.map((chart) => (
                    <div key={chart.id} className="card p-5">
                      <ChartRenderer chart={chart} height={280} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'insights' && (
            <div className="space-y-3">
              {insightsLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 size={20} className="text-primary-500 animate-spin" />
                </div>
              ) : insights.length === 0 ? (
                <div className="card p-8 text-center text-surface-400">
                  <Lightbulb size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No insights yet</p>
                  <p className="text-xs mt-1">Run "Deep Analysis" to uncover patterns and anomalies</p>
                  <button onClick={handleDeepAnalysis} disabled={analyzing} className="btn-primary mt-4">
                    {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    {analyzing ? 'Analyzing...' : 'Generate Insights'}
                  </button>
                </div>
              ) : (
                <>
                  {/* Filter by severity */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {(['all', 'critical', 'warning', 'info', 'success'] as const).map((sev) => (
                      <button
                        key={sev}
                        className="badge-neutral hover:bg-surface-200 transition-colors capitalize"
                      >
                        {sev}
                      </button>
                    ))}
                  </div>
                  {insights.map((insight) => (
                    <InsightCard key={insight.id} insight={insight} />
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* Analysis history */}
        {analyses.length > 0 && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-surface-900 mb-3">Analysis History</h3>
            <div className="space-y-2">
              {analyses.map((a) => (
                <div key={a.id} className="flex items-center gap-3 py-2">
                  <div className={`w-2 h-2 rounded-full ${
                    a.status === 'completed' ? 'bg-accent-500' : a.status === 'failed' ? 'bg-error-500' : 'bg-warning-500'
                  }`} />
                  <span className="text-sm text-surface-700 capitalize">{a.type} analysis</span>
                  <span className="badge-neutral">{a.status}</span>
                  <span className="text-xs text-surface-400 ml-auto">{formatDate(a.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
