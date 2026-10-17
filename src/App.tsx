import React from 'react';
import { useApp } from './context/AppContext';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { DisciplineScreen } from './components/DisciplineScreen';
import { LectureScreen } from './components/LectureScreen';
import { AdminScreen } from './components/AdminScreen';
import { MaterialsScreen } from './components/MaterialsScreen';
import { ProfileModal } from './components/ProfileModal';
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

      {/* University Footer */}
      <footer className="w-full max-w-xl mx-auto px-4 py-8 text-center text-xs text-neutral-500 space-y-2 border-t border-neutral-300/60 mt-12">
        <div className="flex items-center justify-center gap-2">
          <GraduationCap className="w-4 h-4 text-orange" />
          <span className="font-mono-med font-semibold uppercase tracking-wider text-dark">
            СЗГМУ им. И. И. Мечникова
          </span>
        </div>
        <p className="text-[11px] text-neutral-500">
          ФГБОУ ВО «Северо-Западный государственный медицинский университет имени И. И. Мечникова» Минздрава России
        </p>
        <p className="font-mono-med text-[10px] text-neutral-400">
          Соответствие ФГОС ВО 31.05.01 «Лечебное дело» · 2026
        </p>
      </footer>

      {/* Profile / Student Details Modal */}
      <ProfileModal />
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
