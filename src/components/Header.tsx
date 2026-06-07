import { BarChart3 } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function Header({ title, subtitle, actions }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-8 py-5 border-b border-surface-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center">
          <BarChart3 size={18} className="text-primary-500" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-surface-900">{title}</h2>
          {subtitle && <p className="text-sm text-surface-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </header>
  );
}
