import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import Header from '../components/Header';
import { uploadDataset, processDataset, generateInsights } from '../lib/hooks';
import type { Page } from '../lib/types';

interface UploadPageProps {
  onNavigate: (page: Page, datasetId?: string) => void;
}

export default function UploadPage({ onNavigate }: UploadPageProps) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stage, setStage] = useState<'idle' | 'uploading' | 'processing' | 'insights' | 'done' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [datasetId, setDatasetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && (dropped.name.endsWith('.csv') || dropped.name.endsWith('.json'))) {
      setFile(dropped);
      if (!name) setName(dropped.name.replace(/\.(csv|json)$/i, ''));
      setError(null);
    } else {
      setError('Please upload a CSV or JSON file');
    }
  }, [name]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      if (!name) setName(selected.name.replace(/\.(csv|json)$/i, ''));
      setError(null);
    }
  }, [name]);

  const handleSubmit = async () => {
    if (!file || !name.trim()) return;
    setUploading(true);
    setError(null);
    setStage('uploading');

    try {
      const ds = await uploadDataset(name.trim(), description.trim(), file);
      if (!ds) {
        setError('Failed to upload dataset. Please try again.');
        setStage('error');
        setUploading(false);
        return;
      }
      setDatasetId(ds.id);

      // Process the dataset
      setStage('processing');
      const processed = await processDataset(ds.id);
      if (!processed) {
        setError('Dataset uploaded but analysis failed. You can retry from the dataset page.');
        setStage('error');
        setUploading(false);
        return;
      }

      // Generate deeper insights
      setStage('insights');
      await generateInsights(ds.id);

      setStage('done');
      setUploading(false);
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      setStage('error');
      setUploading(false);
    }
  };

  const stageLabels: Record<string, string> = {
    idle: 'Ready',
    uploading: 'Uploading dataset...',
    processing: 'Analyzing data and generating charts...',
    insights: 'Generating AI insights...',
    done: 'Analysis complete!',
    error: 'Something went wrong',
  };

  return (
    <div className="flex-1 overflow-auto">
      <Header title="Upload Dataset" subtitle="Import your data for AI-powered analysis" />

      <div className="p-8 max-w-2xl mx-auto animate-fade-in">
        {stage === 'done' && datasetId ? (
          <div className="card p-8 text-center animate-slide-up">
            <div className="w-16 h-16 bg-accent-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} className="text-accent-500" />
            </div>
            <h3 className="text-xl font-semibold text-surface-900 mb-2">Dataset Analyzed Successfully</h3>
            <p className="text-sm text-surface-500 mb-6">
              Your data has been processed, charts generated, and insights uncovered.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => onNavigate('dataset', datasetId)}
                className="btn-primary"
              >
                View Analysis
              </button>
              <button onClick={() => { setStage('idle'); setFile(null); setName(''); setDescription(''); setDatasetId(null); }} className="btn-secondary">
                Upload Another
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer ${
                dragOver
                  ? 'border-primary-400 bg-primary-50'
                  : file
                  ? 'border-accent-300 bg-accent-50'
                  : 'border-surface-300 bg-white hover:border-surface-400 hover:bg-surface-50'
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json"
                onChange={handleFileSelect}
                className="hidden"
              />

              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 bg-accent-100 rounded-xl flex items-center justify-center">
                    <FileText size={24} className="text-accent-600" />
                  </div>
                  <p className="text-sm font-semibold text-surface-900">{file.name}</p>
                  <p className="text-xs text-surface-500">{(file.size / 1024).toFixed(1)} KB</p>
                  <button
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="mt-2 btn-ghost text-xs text-error-500 hover:bg-error-50"
                  >
                    <X size={14} />
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 bg-surface-100 rounded-xl flex items-center justify-center">
                    <Upload size={24} className="text-surface-400" />
                  </div>
                  <p className="text-sm font-semibold text-surface-700">
                    Drop your file here, or <span className="text-primary-500">browse</span>
                  </p>
                  <p className="text-xs text-surface-400">Supports CSV and JSON files</p>
                </div>
              )}
            </div>

            {/* Form fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Dataset Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Sales Data Q4 2024"
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Description (optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of the dataset..."
                  rows={3}
                  className="input resize-none"
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-error-50 border border-error-200 rounded-lg animate-slide-up">
                <AlertCircle size={16} className="text-error-500 shrink-0" />
                <p className="text-sm text-error-700">{error}</p>
              </div>
            )}

            {/* Progress */}
            {uploading && (
              <div className="card p-5 animate-slide-up">
                <div className="flex items-center gap-3">
                  <Loader2 size={20} className="text-primary-500 animate-spin" />
                  <div>
                    <p className="text-sm font-semibold text-surface-900">{stageLabels[stage]}</p>
                    <div className="mt-2 w-64 h-1.5 bg-surface-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all duration-500"
                        style={{ width: stage === 'uploading' ? '33%' : stage === 'processing' ? '66%' : '90%' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={!file || !name.trim() || uploading}
              className="btn-primary w-full py-3"
            >
              {uploading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Upload & Analyze
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
