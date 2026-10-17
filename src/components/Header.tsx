import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  GraduationCap, 
  BookOpen, 
  Bell, 
  User, 
  LogIn, 
  Settings,
  FolderOpen
} from 'lucide-react';

export const Header: React.FC = () => {
  const { currentView, navigateTo, profile, setIsProfileOpen } = useApp();

  const unreadCount = profile.notifications?.filter(n => !n.isRead).length ?? 3;

  return (
    <header className="w-full max-w-xl mx-auto px-3 pt-3 pb-2 space-y-2">
      {/* 1. Top bar: Institution Branding & User Pill */}
      <div className="bg-dark text-white rounded-pill px-4 py-2 flex items-center justify-between shadow-med-soft">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-orange" />
          <span className="font-mono-med text-[11px] sm:text-xs tracking-wider uppercase text-neutral-300 font-medium">
            СЗГМУ им. И. И. Мечникова
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setIsProfileOpen(true)}
            className="flex items-center gap-1.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-pill px-3 py-1 text-xs font-medium transition-colors min-h-[32px]"
            title="Открыть профиль студента"
          >
            <div className="w-3.5 h-3.5 rounded-full border border-neutral-400 flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-orange"></span>
            </div>
            <span className="font-mono-med text-[11px] truncate max-w-[100px] sm:max-w-none">
              {profile.name}
            </span>
          </button>

          <button
            onClick={() => setIsProfileOpen(true)}
            className="flex items-center gap-1 text-[11px] font-mono-med text-neutral-300 hover:text-white px-2 py-1 rounded-pill hover:bg-neutral-800 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-neutral-400" />
            <span className="hidden sm:inline">Войти</span>
          </button>
        </div>
      </div>

      {/* 2. Portal Brand Card with Serif Typography and Notification Badge */}
      <div className="bg-white rounded-[22px] p-3.5 sm:p-4 flex items-center justify-between shadow-med-soft">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0 shadow-sm">
            <BookOpen className="w-5 h-5 text-orange" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl leading-none">
              <span className="font-serif-med font-bold text-dark tracking-tight">Лекции</span>
              <span className="font-serif-med italic font-semibold text-orange ml-1.5">материалы</span>
            </div>
            <div className="font-mono-med text-[10px] sm:text-[11px] tracking-widest uppercase text-neutral-400 mt-1 font-medium">
              Образовательный портал
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsProfileOpen(true)}
            className="relative w-10 h-10 rounded-full border border-neutral-200 hover:border-neutral-400 flex items-center justify-center text-dark hover:bg-neutral-50 transition-colors"
            title="Уведомления и профиль"
          >
            <User className="w-4 h-4 text-dark" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-orange text-white text-[11px] font-mono-med font-bold rounded-badge flex items-center justify-center shadow-sm">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 3. Navigation Pills (999px) */}
      <nav className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => navigateTo('home')}
          className={`btn-pill text-xs sm:text-sm font-medium transition-all ${
            currentView === 'home'
              ? 'bg-orange text-white shadow-sm'
              : 'bg-dark text-white hover:bg-neutral-800'
          }`}
        >
          Главная
        </button>

        <button
          onClick={() => navigateTo('discipline')}
          className={`btn-pill text-xs sm:text-sm font-medium transition-all ${
            currentView === 'discipline' || currentView === 'lecture'
              ? 'bg-orange text-white shadow-sm'
              : 'bg-dark text-white hover:bg-neutral-800'
          }`}
        >
          Дисциплины
        </button>

        <button
          onClick={() => navigateTo('materials')}
          className={`btn-pill text-xs sm:text-sm font-medium transition-all ${
            currentView === 'materials'
              ? 'bg-orange text-white shadow-sm'
              : 'bg-dark text-white hover:bg-neutral-800'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
          Материалы
        </button>

        <button
          onClick={() => navigateTo('admin')}
          className={`btn-pill text-xs sm:text-sm font-medium transition-all ml-auto ${
            currentView === 'admin'
              ? 'bg-orange text-white shadow-sm'
              : 'bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700'
          }`}
        >
          <Settings className="w-3.5 h-3.5 mr-1.5" />
          Админка
        </button>
      </nav>
    </header>
  );
};
