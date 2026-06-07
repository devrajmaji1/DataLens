import { Database, FileText, BarChart3, Lightbulb, Upload, Trash2, Eye, TrendingUp } from 'lucide-react';
import Header from '../components/Header';
import { useDatasets, deleteDataset, formatBytes, formatDate } from '../lib/hooks';
import type { Page } from '../lib/types';

interface DashboardProps {
  onNavigate: (page: Page, datasetId?: string) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { datasets, loading, refetch } = useDatasets();

  const totalRows = datasets.reduce((sum, d) => sum + d.row_count, 0);
  const totalSize = datasets.reduce((sum, d) => sum + d.size_bytes, 0);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this dataset and all its analyses?')) return;
    await deleteDataset(id);
    refetch();
  };

  return (
    <div className="flex-1 overflow-auto">
      <Header
        title="Dashboard"
        subtitle="Overview of your datasets and analyses"
        actions={
          <button onClick={() => onNavigate('upload')} className="btn-primary">
            <Upload size={16} />
            Upload Dataset
          </button>
        }
      />

      <div className="p-8 space-y-6 animate-fade-in">
        {/* Stats cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Database, label: 'Datasets', value: datasets.length, color: 'text-primary-500', bg: 'bg-primary-50' },
            { icon: FileText, label: 'Total Rows', value: totalRows.toLocaleString(), color: 'text-secondary-500', bg: 'bg-secondary-50' },
            { icon: BarChart3, label: 'Data Size', value: formatBytes(totalSize), color: 'text-accent-500', bg: 'bg-accent-50' },
            { icon: TrendingUp, label: 'Avg Rows', value: datasets.length > 0 ? Math.round(totalRows / datasets.length).toLocaleString() : '0', color: 'text-warning-600', bg: 'bg-warning-50' },
          ].map(({ icon: Icon, label, value, color, bg }) => (
            <div key={label} className="card p-5">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon size={20} className={color} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-surface-900">{value}</p>
                  <p className="text-xs text-surface-500 font-medium">{label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Dataset list */}
        <div className="card">
          <div className="px-5 py-4 border-b border-surface-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-surface-900">Your Datasets</h3>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : datasets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-surface-400">
              <Database size={40} className="mb-3 opacity-50" />
              <p className="text-sm font-medium">No datasets yet</p>
              <p className="text-xs mt-1">Upload a CSV file to get started</p>
              <button onClick={() => onNavigate('upload')} className="btn-primary mt-4">
                <Upload size={16} />
                Upload Dataset
              </button>
            </div>
          ) : (
            <div className="divide-y divide-surface-100">
              {datasets.map((ds) => (
                <div
                  key={ds.id}
                  className="px-5 py-4 flex items-center gap-4 hover:bg-surface-50 transition-colors duration-150 group"
                >
                  <div className="w-10 h-10 rounded-lg bg-surface-100 flex items-center justify-center shrink-0">
                    <FileText size={18} className="text-surface-500" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-surface-900 truncate">{ds.name}</h4>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-surface-500">{ds.row_count} rows</span>
                      <span className="text-xs text-surface-300">|</span>
                      <span className="text-xs text-surface-500">{formatBytes(ds.size_bytes)}</span>
                      <span className="text-xs text-surface-300">|</span>
                      <span className="text-xs text-surface-500">{ds.columns?.length || 0} columns</span>
                      <span className="text-xs text-surface-300">|</span>
                      <span className="text-xs text-surface-400">{formatDate(ds.created_at)}</span>
                    </div>
                  </div>

                  <span className="badge-info uppercase text-[10px]">{ds.file_type}</span>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    <button
                      onClick={() => onNavigate('dataset', ds.id)}
                      className="btn-ghost px-2 py-1.5"
                      title="View details"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(ds.id)}
                      className="btn-ghost px-2 py-1.5 text-error-500 hover:bg-error-50"
                      title="Delete dataset"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Getting started guide */}
        {datasets.length === 0 && (
          <div className="card p-6">
            <h3 className="text-base font-semibold text-surface-900 mb-4">Getting Started</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { step: '1', title: 'Upload Data', desc: 'Drag and drop a CSV file. Your data stays private and secure.', icon: Upload },
                { step: '2', title: 'Auto Analysis', desc: 'Our AI agent detects column types, computes statistics, and generates charts.', icon: BarChart3 },
                { step: '3', title: 'Explore Insights', desc: 'Review patterns, anomalies, trends, and actionable recommendations.', icon: Lightbulb },
              ].map(({ step, title, desc, icon: Icon }) => (
                <div key={step} className="flex gap-3">
                  <div className="shrink-0 w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-bold">
                    {step}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Icon size={14} className="text-primary-500" />
                      <h4 className="text-sm font-semibold text-surface-800">{title}</h4>
                    </div>
                    <p className="text-xs text-surface-500 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
