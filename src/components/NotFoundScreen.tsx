import React from 'react';
import { Home, ArrowLeft, Search, HelpCircle, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const NotFoundScreen: React.FC = () => {
  const { setCurrentView } = useApp();

  const handleGoHome = () => {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/');
    }
    setCurrentView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="max-w-md w-full text-center space-y-6">
        {/* 404 Visual Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange/10 border border-orange/20 text-orange font-mono-med text-xs sm:text-sm font-bold tracking-wider animate-in fade-in">
          <HelpCircle className="w-4 h-4" />
          <span>ОШИБКА 404 · СТРАНИЦА НЕ НАЙДЕНА</span>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="font-serif-med text-2xl sm:text-3xl font-bold text-dark tracking-tight">
            Запрашиваемый адрес не существует
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-sm mx-auto">
            Возможно, ссылка устарела, конспект был перемещён или в адресе допущена опечатка.
          </p>
        </div>

        {/* Card with Quick Actions */}
        <div className="bg-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-100 space-y-3">
          <button
            type="button"
            onClick={handleGoHome}
            className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold py-3 flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Вернуться на главную</span>
          </button>

          <button
            type="button"
            onClick={handleGoHome}
            className="w-full btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs sm:text-sm font-medium py-2.5 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-orange" />
            <span>Каталог 11 медицинских предметов</span>
          </button>
        </div>

        <p className="font-mono-med text-[11px] text-neutral-400">
          MedLectures Portal · СЗГМУ им. И. И. Мечникова
        </p>
      </div>
    </div>
  );
};
