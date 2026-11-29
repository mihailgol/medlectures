import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useApp } from './context/AppContext';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { DisciplineScreen } from './components/DisciplineScreen';
import { LectureScreen } from './components/LectureScreen';
import { ProfileModal } from './components/ProfileModal';
import { PaymentModal } from './components/PaymentModal';
import { LegalModal } from './components/LegalModal';
import { DownloadWarningModal } from './components/DownloadWarningModal';
import { ContentProtection } from './components/ContentProtection';
import { Footer } from './components/Footer';
import { NotFoundScreen } from './components/NotFoundScreen';
import { DevInspector } from './components/inspector/DevInspector';

// Lazy-loaded code-split components
const AdminScreen = lazy(() => import('./components/AdminScreen').then(m => ({ default: m.AdminScreen })));
const MaterialsScreen = lazy(() => import('./components/MaterialsScreen').then(m => ({ default: m.MaterialsScreen })));
const PdfViewerModal = lazy(() => import('./components/PdfViewerModal').then(m => ({ default: m.PdfViewerModal })));

export const AppContent: React.FC = () => {
  const { currentView, activePdf, closePdfViewer, profile } = useApp();
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'terms' | 'privacy' | 'refund'>('terms');

  useEffect(() => {
    try {
      let visitorId = localStorage.getItem('medlectures_visitor_id');
      if (!visitorId) {
        visitorId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('medlectures_visitor_id', visitorId);
      }
      fetch('/api/analytics/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: window.location.pathname || `/${currentView}`,
          userId: profile?.id,
          visitorId
        })
      }).catch(() => {});
    } catch {
      // Ignore background analytics ping errors
    }
  }, [currentView, profile?.id]);

  const handleOpenLegal = (tab: 'terms' | 'privacy' | 'refund') => {
    setLegalTab(tab);
    setLegalModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-between selection:bg-orange-cta selection:text-white overflow-x-hidden">
      <div className="min-w-0 w-full">
        <Header />

        <main className="pt-2 min-w-0">
          {currentView === 'home' && <HomeScreen />}
          {currentView === 'discipline' && <DisciplineScreen />}
          {currentView === 'lecture' && <LectureScreen />}
          <Suspense fallback={<div className="p-8 text-center text-neutral-600 font-mono-med text-sm">Загрузка...</div>}>
            {currentView === 'admin' && <AdminScreen />}
            {currentView === 'materials' && <MaterialsScreen />}
          </Suspense>
          {currentView === 'notFound' && <NotFoundScreen />}
        </main>
      </div>

      {/* Compliant Footer with 152-FZ, Terms and Payment badges */}
      <Footer onOpenLegal={handleOpenLegal} />

      {/* Profile / Student Details Modal */}
      <ProfileModal />

      {/* Subscription & Payment Checkout Modal */}
      <PaymentModal />

      {/* Legal & Compliance Modal */}
      <LegalModal
        isOpen={legalModalOpen}
        initialTab={legalTab}
        onClose={() => setLegalModalOpen(false)}
      />

      {/* Material Download Copyright Warning Modal */}
      <DownloadWarningModal />

      {/* PDF.js Online Reader Modal */}
      {activePdf && (
        <Suspense fallback={null}>
          <PdfViewerModal
            isOpen={Boolean(activePdf)}
            onClose={closePdfViewer}
            url={activePdf.url}
            title={activePdf.title}
            fileName={activePdf.fileName}
            fileSize={activePdf.fileSize}
            isProLocked={activePdf.isProLocked}
          />
        </Suspense>
      )}

      {/* Content Protection: Hotkeys, Blur on Blur, Watermark, PrintScreen interception */}
      <ContentProtection />

      {/* Localhost UI Inspector (MedSim style) */}
      <DevInspector />
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
