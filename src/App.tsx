import { useState, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import UploadPage from './pages/Upload';
import DatasetDetail from './pages/DatasetDetail';
import { useDatasets } from './lib/hooks';
import type { Page } from './lib/types';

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
          <DatasetDetail datasetId={nav.datasetId} onNavigate={navigate} />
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
