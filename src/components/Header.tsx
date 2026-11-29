import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  GraduationCap, 
  BookOpen, 
  Bell, 
  User, 
  LogIn, 
  Settings,
  FolderOpen,
  Sparkles,
  Crown,
  Eye
} from 'lucide-react';

export const Header: React.FC = () => {
  const { 
    currentView, 
    navigateTo, 
    profile, 
    setIsProfileOpen, 
    openPaymentModal,
    isAuthenticated,
    setProfileModalTab,
    activeDiscipline,
    isAdmin,
    isStudentPreviewMode,
    setIsStudentPreviewMode
  } = useApp();

  const unreadCount = profile.notifications?.filter(n => !n.isRead).length ?? 0;
  const isPremium = profile.subscriptionTier === 'premium';

  return (
    <header className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-2 space-y-2 sm:space-y-3 min-w-0">
      {/* 1. Top bar: Institution Branding & User Pill */}
      <div className="bg-dark text-white rounded-pill px-2.5 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-2 shadow-med-soft overflow-hidden min-w-0">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer hover:opacity-85 transition-opacity min-w-0 shrink min-h-[44px] px-1.5 sm:px-2 rounded-pill"
          title="На главную страницу"
        >
          <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-orange shrink-0" />
          <span className="font-mono-med text-[11px] sm:text-xs md:text-sm tracking-wider uppercase text-neutral-200 font-medium truncate">
            MedLectures
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink">
          {/* Subscription / Admin Status Pill */}
          {isAdmin ? (
            isStudentPreviewMode ? (
              <button
                type="button"
                onClick={() => setIsStudentPreviewMode(false)}
                className="inline-flex items-center gap-1 sm:gap-1.5 bg-amber-500/25 text-amber-200 border border-amber-500/50 hover:bg-amber-500/35 rounded-pill px-2.5 sm:px-3 py-1.5 min-h-[44px] text-[10px] sm:text-[11px] font-mono-med font-bold uppercase tracking-wider cursor-pointer transition-colors shadow-sm min-w-0 shrink"
                title="Нажмите, чтобы вернуться в режим преподавателя"
              >
                <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">Вид: Студент</span>
                <span className="hidden sm:inline text-[9px] text-amber-200 underline font-normal lowercase ml-0.5">(выход)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsStudentPreviewMode(true)}
                className="inline-flex items-center gap-1 sm:gap-1.5 bg-orange/20 text-orange-200 border border-orange/40 hover:bg-orange/30 rounded-pill px-2.5 sm:px-3 py-1.5 min-h-[44px] text-[10px] sm:text-[11px] font-mono-med font-bold uppercase tracking-wider cursor-pointer transition-colors shadow-sm min-w-0 shrink"
                title="Нажмите, чтобы включить предпросмотр глазами студента"
              >
                <Crown className="w-3 h-3 text-orange shrink-0" />
                <span className="truncate">Преподаватель</span>
                <span className="hidden sm:inline text-[9px] text-orange-200 font-normal lowercase ml-0.5">(вид студента)</span>
              </button>
            )
          ) : isPremium ? (
            <div className="inline-flex items-center gap-1 sm:gap-1.5 bg-yellow-500/20 text-yellow-200 border border-yellow-500/40 rounded-pill px-2.5 sm:px-3 py-1.5 min-h-[36px] text-[10px] sm:text-[11px] font-mono-med font-bold uppercase tracking-wider min-w-0 shrink">
              <Crown className="w-3 h-3 text-yellow-300 shrink-0" />
              <span className="truncate">PRO Студент</span>
            </div>
          ) : (
            <button
              onClick={() => openPaymentModal('year')}
              className="inline-flex items-center gap-1 sm:gap-1.5 bg-orange-cta hover:bg-orange-hover text-white rounded-pill px-2.5 sm:px-3.5 py-2 text-[11px] font-mono-med font-bold tracking-wide transition-all shadow-sm cursor-pointer active:scale-95 shrink-0 min-h-[44px]"
              title="Оформить подписку Pro"
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Тариф Pro</span>
            </button>
          )}

          {isAuthenticated ? (
            <button
              onClick={() => {
                setProfileModalTab('profile');
                setIsProfileOpen(true);
              }}
              className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-mono-med text-neutral-200 hover:text-white px-2.5 sm:px-3 py-2 rounded-pill bg-neutral-800 hover:bg-neutral-700 transition-colors min-h-[44px] min-w-[44px] shrink-0 cursor-pointer"
              title="Открыть профиль"
            >
              <User className="w-3.5 h-3.5 text-orange shrink-0" />
              <span className="max-w-[68px] sm:max-w-[100px] truncate">{profile.name.split(' ')[0]}</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setProfileModalTab('accounts');
                setIsProfileOpen(true);
              }}
              className="flex items-center gap-1.5 text-[11px] sm:text-xs font-mono-med text-white hover:text-orange px-3 py-2 rounded-pill bg-neutral-800 hover:bg-neutral-700 transition-colors min-h-[44px] min-w-[44px] border border-neutral-700 cursor-pointer shrink-0"
              title="Войти или создать аккаунт"
            >
              <LogIn className="w-3.5 h-3.5 text-orange shrink-0" />
              <span>Войти</span>
            </button>
          )}
        </div>
      </div>

      {/* Admin Student Preview Banner */}
      {isAdmin && isStudentPreviewMode && (
        <div className="bg-amber-50 border border-amber-200/90 text-amber-950 px-4 py-2.5 rounded-pill flex flex-col sm:flex-row items-center justify-between text-xs gap-2 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Режим предпросмотра:</strong> Вы смотрите портал глазами студента (базовый тариф).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsStudentPreviewMode(false)}
            className="text-xs font-semibold text-amber-900 hover:text-amber-950 underline cursor-pointer shrink-0 min-h-[44px] sm:min-h-0 inline-flex items-center"
          >
            Вернуться в режим преподавателя →
          </button>
        </div>
      )}

      {/* 2. Portal Brand Card with Serif Typography and Notification Badge */}
      <div className="bg-white rounded-[22px] sm:rounded-card p-3 sm:p-5 lg:p-6 flex items-center justify-between gap-2 shadow-med-soft min-w-0">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="flex items-center gap-2.5 sm:gap-4 text-left cursor-pointer group min-w-0 flex-1 min-h-[44px]"
          title="На главную страницу"
        >
          <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0 shadow-sm group-hover:scale-105 transition-transform">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-orange" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[17px] min-[380px]:text-xl sm:text-2xl md:text-3xl leading-tight flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-serif-med font-bold text-dark tracking-tight">Лекции</span>
              <span className="font-serif-med italic font-semibold text-orange-cta">материалы</span>
            </div>
            <div className="font-mono-med text-[10px] sm:text-[11px] md:text-xs tracking-widest uppercase text-neutral-600 mt-0.5 sm:mt-1 font-medium truncate">
              Образовательный портал
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Notifications Bell */}
          <button
            onClick={() => {
              setProfileModalTab('notifications');
              setIsProfileOpen(true);
            }}
            className="relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border border-neutral-300 hover:border-neutral-400 flex items-center justify-center text-dark hover:bg-neutral-50 transition-colors cursor-pointer shrink-0"
            title="Центр уведомлений"
            aria-label="Уведомления"
          >
            <Bell className="w-5 h-5 text-dark" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-orange-cta text-white text-[10px] font-mono-med font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Student Profile */}
          <button
            onClick={() => {
              setProfileModalTab(isAuthenticated ? 'profile' : 'accounts');
              setIsProfileOpen(true);
            }}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border border-neutral-300 hover:border-neutral-400 flex items-center justify-center text-dark hover:bg-neutral-50 transition-colors cursor-pointer shrink-0"
            title={isAuthenticated ? "Личный кабинет студента" : "Личный кабинет (войти или создать аккаунт)"}
            aria-label="Личный кабинет"
          >
            <User className="w-5 h-5 text-dark" />
          </button>
        </div>
      </div>

      {/* 3. Navigation Pills */}
      <nav className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 scrollbar-none min-w-0 max-w-full">
        <button
          onClick={() => navigateTo('home')}
          className={`btn-pill text-xs sm:text-sm font-medium transition-all px-4 sm:px-5 py-2.5 min-h-[44px] shrink-0 ${
            currentView === 'home'
              ? 'bg-orange-cta text-white shadow-sm'
              : 'bg-dark text-white hover:bg-neutral-800'
          }`}
        >
          Все предметы
        </button>

        {(currentView === 'discipline' || currentView === 'lecture') && (
          <button
            onClick={() => navigateTo('discipline')}
            className="btn-pill text-xs sm:text-sm font-medium transition-all px-4 sm:px-5 py-2.5 min-h-[44px] bg-orange-cta text-white shadow-sm shrink-0 truncate max-w-[200px]"
            title={activeDiscipline?.title}
          >
            {activeDiscipline ? activeDiscipline.title.split(' ')[0] : 'Предмет'}
          </button>
        )}

        <button
          onClick={() => navigateTo('materials')}
          className={`btn-pill text-xs sm:text-sm font-medium transition-all px-4 sm:px-5 py-2.5 min-h-[44px] shrink-0 ${
            currentView === 'materials'
              ? 'bg-orange-cta text-white shadow-sm'
              : 'bg-dark text-white hover:bg-neutral-800'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
          Материалы
        </button>

        {/* Админка: доступна в режиме админа или при активном экране админки */}
        {(currentView === 'admin' || isAdmin) && (
          <button
            onClick={() => navigateTo('admin')}
            className={`btn-pill text-xs sm:text-sm font-medium transition-all ml-auto px-4 sm:px-5 py-2.5 min-h-[44px] shrink-0 ${
              currentView === 'admin'
                ? 'bg-orange-cta text-white shadow-sm'
                : 'bg-neutral-800 text-neutral-200 hover:text-white hover:bg-neutral-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5 mr-1.5" />
            Админка
          </button>
        )}
      </nav>
    </header>
  );
};
