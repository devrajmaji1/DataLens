import { useState, useCallback, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import UploadPage from './pages/Upload';
import { useDatasets } from './lib/hooks';
import type { Page } from './lib/types';

const DatasetDetail = lazy(() => import('./pages/DatasetDetail'));

function LoadingScreen() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-surface-600">Loading analysis...</p>
      </div>
    </div>
  );
}

interface NavigationState {
  page: Page;
  datasetId?: string;
}

export default function App() {
  const [nav, setNav] = useState<NavigationState>({ page: 'dashboard' });
  const { datasets, refetch } = useDatasets();

  const navigate = useCallback((page: Page, datasetId?: string) => {
    setNav({ page, datasetId });
    if (page === 'dashboard') refetch();
  }, [refetch]);

  const renderPage = () => {
    switch (nav.page) {
      case 'dashboard':
        return <Dashboard onNavigate={navigate} />;
      case 'upload':
        return <UploadPage onNavigate={navigate} />;
      case 'dataset':
        return nav.datasetId ? (
          <Suspense fallback={<LoadingScreen />}>
            <DatasetDetail datasetId={nav.datasetId} onNavigate={navigate} />
          </Suspense>
        ) : (
          <Dashboard onNavigate={navigate} />
        );
      default:
        return <Dashboard onNavigate={navigate} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50">
      <Sidebar
        currentPage={nav.page}
        onNavigate={(page) => navigate(page)}
        datasetCount={datasets.length}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        {renderPage()}
      </div>
    </div>
  );
}
