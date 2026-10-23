import React from 'react';
import { useApp } from './context/AppContext';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { DisciplineScreen } from './components/DisciplineScreen';
import { LectureScreen } from './components/LectureScreen';
import { AdminScreen } from './components/AdminScreen';
import { MaterialsScreen } from './components/MaterialsScreen';
import { ProfileModal } from './components/ProfileModal';
import { PaymentModal } from './components/PaymentModal';
import { DevInspector } from './components/inspector/DevInspector';
import { GraduationCap, Heart } from 'lucide-react';

export const AppContent: React.FC = () => {
  const { currentView } = useApp();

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

      {/* Footer */}
      <footer className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 text-center text-xs text-neutral-500 space-y-2 border-t border-neutral-300/60 mt-12 sm:mt-16">
        <div className="flex items-center justify-center gap-2">
          <GraduationCap className="w-4 h-4 text-orange" />
          <span className="font-mono-med font-semibold uppercase tracking-wider text-dark">
            MedLectures
          </span>
        </div>
        <p className="text-[11px] text-neutral-400">
          Образовательная платформа · 2026
        </p>
      </footer>

      {/* Profile / Student Details Modal */}
      <ProfileModal />

      {/* Subscription & Payment Checkout Modal */}
      <PaymentModal />

      {/* Localhost UI Inspector (MedSim style) */}
      <DevInspector />
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
