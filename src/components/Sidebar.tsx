import { BarChart3, Database, Upload, TrendingUp } from 'lucide-react';
import type { Page } from '../lib/types';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  datasetCount: number;
}

export default function Sidebar({ currentPage, onNavigate, datasetCount }: SidebarProps) {
  const navItems: { page: Page; icon: React.ReactNode; label: string; badge?: string }[] = [
    { page: 'dashboard', icon: <BarChart3 size={20} />, label: 'Dashboard' },
    { page: 'upload', icon: <Upload size={20} />, label: 'Upload Data' },
  ];

  return (
    <aside className="w-64 bg-surface-900 text-white flex flex-col min-h-screen shrink-0">
      <div className="px-6 py-5 flex items-center gap-3 border-b border-surface-700/50">
        <div className="w-9 h-9 bg-primary-500 rounded-lg flex items-center justify-center">
          <TrendingUp size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-base font-semibold tracking-tight">DataLens</h1>
          <p className="text-[11px] text-surface-400 font-medium">AI Data Analyst</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ page, icon, label }) => (
          <button
            key={page}
            onClick={() => onNavigate(page)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
              currentPage === page
                ? 'bg-primary-500/15 text-primary-300'
                : 'text-surface-300 hover:bg-surface-800 hover:text-white'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-surface-700/50">
        <div className="flex items-center gap-2 text-xs text-surface-400">
          <Database size={14} />
          <span>{datasetCount} dataset{datasetCount !== 1 ? 's' : ''} loaded</span>
        </div>
      </div>
    </aside>
  );
}
