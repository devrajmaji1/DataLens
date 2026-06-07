import { AlertTriangle, CheckCircle2, Info, AlertCircle, TrendingUp, BarChart3, Lightbulb, Search } from 'lucide-react';
import type { Insight } from '../lib/types';

const severityConfig = {
  info: { icon: Info, bg: 'bg-primary-50', border: 'border-primary-200', text: 'text-primary-700', badge: 'badge-info' },
  success: { icon: CheckCircle2, bg: 'bg-accent-50', border: 'border-accent-200', text: 'text-accent-700', badge: 'badge-success' },
  warning: { icon: AlertTriangle, bg: 'bg-warning-50', border: 'border-warning-200', text: 'text-warning-700', badge: 'badge-warning' },
  critical: { icon: AlertCircle, bg: 'bg-error-50', border: 'border-error-200', text: 'text-error-700', badge: 'badge-error' },
};

const categoryIcons = {
  pattern: TrendingUp,
  anomaly: AlertTriangle,
  trend: TrendingUp,
  recommendation: Lightbulb,
  statistic: BarChart3,
};

interface InsightCardProps {
  insight: Insight;
}

export default function InsightCard({ insight }: InsightCardProps) {
  const sev = severityConfig[insight.severity];
  const SevIcon = sev.icon;
  const CatIcon = categoryIcons[insight.category] || Search;

  return (
    <div className={`${sev.bg} border ${sev.border} rounded-xl p-4 transition-all duration-200 hover:shadow-sm animate-slide-up`}>
      <div className="flex items-start gap-3">
        <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${sev.bg} ${sev.text}`}>
          <CatIcon size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-semibold text-surface-900 truncate">{insight.title}</h4>
            <span className={sev.badge}>{insight.severity}</span>
          </div>
          <p className="text-sm text-surface-600 leading-relaxed">{insight.description}</p>
          <div className="flex items-center gap-3 mt-2">
            <span className="badge-neutral">{insight.category}</span>
            <span className="text-xs text-surface-400">
              Confidence: {Math.round(insight.confidence * 100)}%
            </span>
          </div>
        </div>
        <SevIcon size={18} className={`shrink-0 ${sev.text}`} />
      </div>
    </div>
  );
}
