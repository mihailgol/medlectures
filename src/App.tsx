import React, { useState } from 'react';
import { useApp } from './context/AppContext';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { DisciplineScreen } from './components/DisciplineScreen';
import { LectureScreen } from './components/LectureScreen';
import { AdminScreen } from './components/AdminScreen';
import { MaterialsScreen } from './components/MaterialsScreen';
import { ProfileModal } from './components/ProfileModal';
import { PaymentModal } from './components/PaymentModal';
import { LegalModal } from './components/LegalModal';
import { DownloadWarningModal } from './components/DownloadWarningModal';
import { Footer } from './components/Footer';
import { DevInspector } from './components/inspector/DevInspector';

export const AppContent: React.FC = () => {
  const { currentView } = useApp();
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'terms' | 'privacy' | 'refund'>('terms');

  const handleOpenLegal = (tab: 'terms' | 'privacy' | 'refund') => {
    setLegalTab(tab);
    setLegalModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-between selection:bg-orange selection:text-white">
      <div>
        <Header />

        <main className="pt-2">
          {currentView === 'home' && <HomeScreen />}
          {currentView === 'discipline' && <DisciplineScreen />}
          {currentView === 'lecture' && <LectureScreen />}
          {currentView === 'admin' && <AdminScreen />}
          {currentView === 'materials' && <MaterialsScreen />}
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

      {/* Localhost UI Inspector (MedSim style) */}
      <DevInspector />
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
