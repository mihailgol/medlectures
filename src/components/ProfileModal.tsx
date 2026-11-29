import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { NotificationItem, NotificationType } from '../types';
import { 
  X, 
  User, 
  Award, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Sliders,
  Sparkles,
  Crown,
  CreditCard,
  UserCheck,
  UserPlus,
  Receipt,
  Check,
  CheckCheck,
  ArrowRight,
  Lock,
  Key,
  Mail,
  LogOut,
  LogIn,
  Globe,
  Eye,
  EyeOff,
  KeyRound,
  ArrowLeft,
  RefreshCw,
  Bell,
  BellOff,
  Trash2,
  AlertCircle,
  AlertTriangle,
  ChevronRight
} from 'lucide-react';

export const ProfileModal: React.FC = () => {
  const { 
    profile, 
    accounts, 
    activeUserId, 
    switchAccount, 
    createAccount, 
    isProfileOpen, 
    setIsProfileOpen, 
    toggleStrictLocking, 
    openPaymentModal,
    authToken,
    isAuthenticated,
    profileModalTab,
    setProfileModalTab,
    oauthConfig,
    loginUser,
    loginWithTelegram,
    loginWithVk,
    requestPasswordReset,
    resetPassword,
    registerUser,
    updateUserProfile,
    logoutUser,
    markNotificationAsRead,
    markNotificationAsUnread,
    markAllNotificationsAsRead,
    deleteNotification,
    clearAllNotifications,
    selectLecture,
    selectExamSection,
    selectDiscipline
  } = useApp();

  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'subscription' | 'accounts'>(profileModalTab);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (isProfileOpen) {
      setActiveTab(profileModalTab);
      setIsEditingProfile(false);
      setEditName(profile.name || '');
      setEditUniversity(profile.university || '');
      setEditFaculty(profile.faculty || '');
      setEditCourse(profile.course || 2);
      setEditGroup(profile.group || '');
      setEditError(null);
      setEditSuccess(null);
    }
  }, [isProfileOpen, profileModalTab]);

  // Inline Edit Profile State (collapsed by default)
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(profile.name || '');
  const [editUniversity, setEditUniversity] = useState(profile.university || '');
  const [editFaculty, setEditFaculty] = useState(profile.faculty || '');
  const [editCourse, setEditCourse] = useState<number>(profile.course || 2);
  const [editGroup, setEditGroup] = useState(profile.group || '');
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);

  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUniversity, setNewUniversity] = useState('СЗГМУ им. И.И. Мечникова');
  const [newFaculty, setNewFaculty] = useState('Лечебное дело');
  const [newCourse, setNewCourse] = useState(2);
  const [newGroup, setNewGroup] = useState('Группа 201');

  // Server Auth State
  const [authSubMode, setAuthSubMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regName, setRegName] = useState('');
  const [regUniversity, setRegUniversity] = useState('СЗГМУ им. И.И. Мечникова');
  const [regFaculty, setRegFaculty] = useState('Лечебное дело');
  const [regCourse, setRegCourse] = useState(2);
  const [regGroup, setRegGroup] = useState('Группа 201');

  // Password Recovery State
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);
  const [demoRecoveryCode, setDemoRecoveryCode] = useState<string | null>(null);
  const [recoveryTelegramUrl, setRecoveryTelegramUrl] = useState<string | null>(null);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [oauthHelpModal, setOauthHelpModal] = useState<'telegram' | 'vk' | null>(null);

  useEffect(() => {
    (window as any).onTelegramAuth = async (user: any) => {
      setAuthLoading(true);
      setAuthError(null);
      const res = await loginWithTelegram(user);
      setAuthLoading(false);
      if (res.success) {
        setAuthSuccess('Успешный вход через Telegram! Профиль синхронизирован.');
        setTimeout(() => {
          setAuthSuccess(null);
          setActiveTab('profile');
          setProfileModalTab('profile');
        }, 1500);
      } else {
        setAuthError(res.error || 'Ошибка входа через Telegram.');
      }
    };
  }, [loginWithTelegram, setProfileModalTab]);

  const handleTelegramClick = () => {
    setAuthError(null);
    if (!oauthConfig.telegram.configured) {
      setOauthHelpModal('telegram');
      return;
    }

    const botId = oauthConfig.telegram.botId || (oauthConfig.telegram.botUsername === 'medlectures_auth_bot' ? '8334688414' : '');
    const isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const authUrl = `https://oauth.telegram.org/auth?bot_id=${botId || oauthConfig.telegram.botUsername}&origin=${encodeURIComponent(window.location.origin)}&request_access=write`;

    if (isMobile) {
      window.location.href = authUrl;
    } else {
      window.open(authUrl, 'telegram_oauth', 'width=550,height=470');
    }
  };

  const handleVkClick = () => {
    setAuthError(null);
    if (!oauthConfig.vk.configured) {
      setOauthHelpModal('vk');
      return;
    }

    const redirectUri = window.location.origin + window.location.pathname;
    const vkAuthUrl = `https://oauth.vk.com/authorize?client_id=${oauthConfig.vk.appId}&display=page&redirect_uri=${encodeURIComponent(redirectUri)}&scope=email&response_type=code&v=5.131`;
    window.location.href = vkAuthUrl;
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = recoveryEmail.trim();
    if (!clean) return;

    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);

    const res = await requestPasswordReset(clean);
    setAuthLoading(false);

    if (res.success) {
      setForgotStep(2);
      if (res.demoCode) {
        setDemoRecoveryCode(res.demoCode);
      }
      if (res.telegramUrl) {
        setRecoveryTelegramUrl(res.telegramUrl);
      } else {
        const botName = res.botUsername || oauthConfig.telegram.botUsername || 'medlectures_auth_bot';
        setRecoveryTelegramUrl(`https://t.me/${botName}?start=reset`);
      }
      setAuthSuccess(
        res.emailSent
          ? 'Проверочный код отправлен на ваш email (также его можно забрать в Telegram-боте).'
          : 'Код подтверждения сформирован. Нажмите кнопку «Открыть Telegram», чтобы получить код.'
      );
    } else {
      setAuthError(res.error || 'Ошибка при формировании проверочного кода.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = recoveryEmail.trim();
    const code = recoveryCode.trim();
    if (!clean || !code || !recoveryPassword) return;

    if (recoveryPassword.length < 6) {
      setAuthError('Пароль должен содержать не менее 6 символов.');
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);

    const res = await resetPassword(clean, code, recoveryPassword);
    setAuthLoading(false);

    if (res.success) {
      setAuthSuccess('Пароль успешно обновлен! Вы вошли в аккаунт.');
      setRecoveryPassword('');
      setRecoveryCode('');
      setDemoRecoveryCode(null);
      setTimeout(() => {
        setAuthSuccess(null);
        setAuthSubMode('login');
        setActiveTab('profile');
        setProfileModalTab('profile');
      }, 1500);
    } else {
      setAuthError(res.error || 'Ошибка сброса пароля. Проверьте правильность кода.');
    }
  };

  const handleServerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim() || !authPassword) return;

    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);

    const res = await loginUser(authEmail.trim(), authPassword);
    setAuthLoading(false);

    if (res.success) {
      setAuthSuccess('Успешный вход! Профиль синхронизирован с сервером.');
      setAuthPassword('');
      setTimeout(() => {
        setAuthSuccess(null);
        setActiveTab('profile');
        setProfileModalTab('profile');
      }, 1500);
    } else {
      setAuthError(res.error || 'Неверный логин или пароль.');
    }
  };

  const handleServerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim() || !authPassword || !regName.trim()) return;

    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);

    const res = await registerUser({
      email: authEmail.trim(),
      password: authPassword,
      name: regName.trim(),
      university: regUniversity,
      faculty: regFaculty,
      course: regCourse,
      group: regGroup
    });
    setAuthLoading(false);

    if (res.success) {
      setAuthSuccess('Аккаунт успешно создан на сервере!');
      setAuthPassword('');
      setTimeout(() => {
        setAuthSuccess(null);
        setActiveTab('profile');
        setProfileModalTab('profile');
      }, 1500);
    } else {
      setAuthError(res.error || 'Ошибка при регистрации.');
    }
  };

  useEffect(() => {
    if (!isProfileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (oauthHelpModal) {
          setOauthHelpModal(null);
        } else {
          setIsProfileOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProfileOpen, oauthHelpModal, setIsProfileOpen]);

  const handleSaveProfileEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = editName.trim();
    if (!cleanName) {
      setEditError('Имя не может быть пустым.');
      return;
    }
    setEditLoading(true);
    setEditError(null);
    setEditSuccess(null);
    const res = await updateUserProfile({
      name: cleanName,
      university: editUniversity.trim() || 'СЗГМУ им. И.И. Мечникова',
      faculty: editFaculty.trim() || 'Лечебное дело',
      course: Math.min(6, Math.max(1, Number(editCourse) || 1)),
      group: editGroup.trim() || 'Группа 101'
    });
    setEditLoading(false);
    if (res.success) {
      setEditSuccess('Профиль успешно обновлён.');
      setIsEditingProfile(false);
      setTimeout(() => setEditSuccess(null), 3000);
    } else {
      setEditError(res.error || 'Не удалось сохранить изменения.');
    }
  };

  if (!isProfileOpen) return null;

  const isPremium = profile.subscriptionTier === 'premium';
  const completedCount = Object.keys(profile.completedQuizzes).length;
  const passedCount = Object.values(profile.completedQuizzes).filter(r => r.passed).length;
  const averageScore = completedCount > 0
    ? Math.round(
        Object.values(profile.completedQuizzes).reduce((acc, r) => acc + r.percentage, 0) / completedCount
      )
    : 0;

  const allNotifications = profile.notifications || [];
  const unreadNotifications = allNotifications.filter(n => !n.isRead);
  const unreadCount = unreadNotifications.length;

  const filteredNotifications = notifFilter === 'unread'
    ? unreadNotifications
    : allNotifications;

  const pluralizeNotifications = (count: number): string => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod100 >= 11 && mod100 <= 19) return `${count} уведомлений`;
    if (mod10 === 1) return `${count} уведомление`;
    if (mod10 >= 2 && mod10 <= 4) return `${count} уведомления`;
    return `${count} уведомлений`;
  };

  const handleNotificationClick = (item: NotificationItem) => {
    markNotificationAsRead(item.id);
    if (item.disciplineId) {
      if (item.lectureId) {
        selectLecture(item.disciplineId, item.lectureId, item.step || 1);
        setIsProfileOpen(false);
      } else if (item.examSectionId) {
        selectExamSection(item.disciplineId, item.examSectionId, item.step || 1);
        setIsProfileOpen(false);
      } else {
        selectDiscipline(item.disciplineId);
        setIsProfileOpen(false);
      }
    } else if (item.type === 'pro') {
      setActiveTab('subscription');
      setProfileModalTab('subscription');
    }
  };

  const renderNotificationIcon = (type?: NotificationType) => {
    switch (type) {
      case 'quiz_pass':
        return (
          <div className="w-8 h-8 rounded-btn bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-500/20">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        );
      case 'quiz_fail':
        return (
          <div className="w-8 h-8 rounded-btn bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 border border-amber-500/20">
            <AlertTriangle className="w-4 h-4" />
          </div>
        );
      case 'note':
        return (
          <div className="w-8 h-8 rounded-btn bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0 border border-blue-500/20">
            <BookOpen className="w-4 h-4" />
          </div>
        );
      case 'pro':
        return (
          <div className="w-8 h-8 rounded-btn bg-yellow-500/20 text-yellow-600 flex items-center justify-center shrink-0 border border-yellow-500/30">
            <Crown className="w-4 h-4" />
          </div>
        );
      case 'welcome':
        return (
          <div className="w-8 h-8 rounded-btn bg-orange/10 text-orange flex items-center justify-center shrink-0 border border-orange/20">
            <Sparkles className="w-4 h-4" />
          </div>
        );
      case 'system':
      default:
        return (
          <div className="w-8 h-8 rounded-btn bg-neutral-100 text-neutral-600 flex items-center justify-center shrink-0 border border-neutral-200">
            <Bell className="w-4 h-4" />
          </div>
        );
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createAccount({
      name: newName.trim(),
      university: newUniversity,
      faculty: newFaculty,
      course: Number(newCourse) || 1,
      group: newGroup.trim() || 'Группа 101'
    });
    setNewName('');
    setShowNewUserForm(false);
    setActiveTab('profile');
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Профиль студента"
        onClick={(e) => {
          if (e.target === e.currentTarget) setIsProfileOpen(false);
        }}
      >
        <div className="bg-white rounded-card w-full max-w-lg sm:max-w-2xl md:max-w-2xl lg:max-w-3xl shadow-float max-h-[90vh] flex flex-col overflow-hidden border border-neutral-200 min-w-0">
        
        {/* Header */}
        <div className="p-4 sm:p-6 lg:p-7 border-b border-neutral-100 flex items-center justify-between gap-2 shrink-0 min-w-0">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-btn bg-dark flex items-center justify-center text-orange font-mono-med font-bold text-lg sm:text-xl shrink-0 relative">
              {isAuthenticated ? (
                <>
                  {profile.name.charAt(0)}
                  {isPremium && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center text-dark shadow-sm">
                      <Crown className="w-3 h-3 text-dark" />
                    </div>
                  )}
                </>
              ) : (
                <User className="w-6 h-6 text-orange" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-serif-med text-lg sm:text-2xl font-bold text-dark leading-tight truncate max-w-[190px] sm:max-w-none">
                  {isAuthenticated ? profile.name : 'Вход без аккаунта'}
                </h2>
                {isAuthenticated ? (
                  isPremium ? (
                    <span className="bg-yellow-500/20 text-yellow-900 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill border border-yellow-500/40 shrink-0">
                      PRO
                    </span>
                  ) : (
                    <span className="bg-neutral-100 text-neutral-700 text-[10px] font-mono-med font-medium px-2 py-0.5 rounded-pill shrink-0">
                      FREE
                    </span>
                  )
                ) : (
                  <span className="bg-neutral-100 text-neutral-700 text-[10px] font-mono-med font-medium px-2 py-0.5 rounded-pill shrink-0">
                    ГОСТЬ
                  </span>
                )}
              </div>
              <p className="font-mono-med text-[11px] sm:text-xs text-neutral-600 uppercase tracking-wider mt-0.5 truncate">
                {isAuthenticated ? `${profile.university} · ${profile.faculty}` : 'Материалы и тесты доступны на этом устройстве'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsProfileOpen(false)}
            aria-label="Закрыть профиль"
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher - 4-column grid, zero horizontal overflow on 360px/390px */}
        <div className="px-2.5 sm:px-6 pt-3 pb-2.5 shrink-0 border-b border-neutral-100 bg-neutral-50/50 min-w-0">
          <div className="p-1 bg-neutral-200/70 rounded-xl grid grid-cols-4 gap-1 border border-neutral-200/60 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('profile');
                setProfileModalTab('profile');
              }}
              className={`py-1.5 sm:py-2 px-1 sm:px-3 text-[10px] sm:text-[13px] font-semibold transition-all rounded-lg flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] min-w-0 ${
                activeTab === 'profile'
                  ? 'bg-white text-dark shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-dark hover:bg-white/40'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-full">Профиль</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('notifications');
                setProfileModalTab('notifications');
              }}
              className={`py-1.5 sm:py-2 px-1 sm:px-3 text-[10px] sm:text-[13px] font-semibold transition-all rounded-lg flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] min-w-0 ${
                activeTab === 'notifications'
                  ? 'bg-white text-dark shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-dark hover:bg-white/40'
              }`}
            >
              <span className="inline-flex items-center gap-1 shrink-0">
                <Bell className="w-3.5 h-3.5 shrink-0" />
                {unreadCount > 0 && (
                  <span className={`px-1.5 py-0.2 text-[9px] sm:text-[10px] font-mono-med font-bold rounded-full ${
                    activeTab === 'notifications' ? 'bg-orange-cta text-white' : 'bg-neutral-300 text-neutral-800'
                  } shrink-0`}>
                    {unreadCount}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full">Уведомления</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('subscription');
                setProfileModalTab('subscription');
              }}
              className={`py-1.5 sm:py-2 px-1 sm:px-3 text-[10px] sm:text-[13px] font-semibold transition-all rounded-lg flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] min-w-0 ${
                activeTab === 'subscription'
                  ? 'bg-white text-dark shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-dark hover:bg-white/40'
              }`}
            >
              <span className="inline-flex items-center gap-1 shrink-0">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-orange-dark" />
                {isPremium && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />}
              </span>
              <span className="truncate max-w-full">Подписка</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('accounts');
                setProfileModalTab('accounts');
              }}
              className={`py-1.5 sm:py-2 px-1 sm:px-3 text-[10px] sm:text-[13px] font-semibold transition-all rounded-lg flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] min-w-0 ${
                activeTab === 'accounts'
                  ? 'bg-white text-dark shadow-xs font-bold'
                  : 'text-neutral-600 hover:text-dark hover:bg-white/40'
              }`}
            >
              <span className="inline-flex items-center gap-1 shrink-0">
                <Globe className="w-3.5 h-3.5 shrink-0" />
                {isAuthenticated && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />}
              </span>
              <span className="truncate max-w-full">{isAuthenticated ? 'Аккаунт' : 'Вход'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Tab Content Container (Scrollbar never cuts rounded corners) */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* TAB 1: Profile & Stats */}
        {activeTab === 'profile' && (
          <div className="p-4 sm:p-6 lg:p-7 pb-24 sm:pb-8 space-y-5 sm:space-y-6">
            {isAuthenticated ? (
              <div className="bg-neutral-50 rounded-card p-4 border border-neutral-200/80 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="font-mono-med text-[10px] uppercase tracking-wider text-neutral-600 font-semibold">
                      Данные студента
                    </div>
                    <p className="text-sm font-bold text-dark truncate">{profile.name}</p>
                    <p className="text-xs text-neutral-600">
                      {profile.university} · {profile.faculty} · {profile.course} курс ({profile.group})
                    </p>
                    {profile.email && (
                      <p className="text-[11px] font-mono-med text-neutral-600 truncate">{profile.email}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingProfile(!isEditingProfile);
                      setEditError(null);
                      setEditSuccess(null);
                    }}
                    className="btn-pill bg-white hover:bg-neutral-100 text-dark border border-neutral-300 text-xs font-semibold px-3.5 py-2 min-h-[44px] shrink-0 cursor-pointer"
                  >
                    {isEditingProfile ? 'Скрыть' : 'Редактировать'}
                  </button>
                </div>

                {editSuccess && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-btn text-xs text-emerald-800 font-medium">
                    ✓ {editSuccess}
                  </div>
                )}

                <div
                  className="grid transition-[grid-template-rows] duration-300 ease-out"
                  style={{ gridTemplateRows: isEditingProfile ? '1fr' : '0fr' }}
                >
                  <div className="overflow-hidden">
                    <form onSubmit={handleSaveProfileEdit} className="pt-3 border-t border-neutral-200 space-y-3">
                      {editError && (
                        <div className="p-2.5 bg-red-50 border border-red-200 rounded-btn text-xs text-red-700 font-medium">
                          {editError}
                        </div>
                      )}
                      <div>
                        <label className="text-[11px] font-mono-med font-semibold text-neutral-600 uppercase block mb-1">
                          ФИО / Имя:
                        </label>
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={e => setEditName(e.target.value)}
                          className="w-full bg-white rounded-pill px-3.5 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange-cta focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-mono-med font-semibold text-neutral-600 uppercase block mb-1">
                            Университет:
                          </label>
                          <input
                            type="text"
                            value={editUniversity}
                            onChange={e => setEditUniversity(e.target.value)}
                            className="w-full bg-white rounded-pill px-3.5 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange-cta focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-mono-med font-semibold text-neutral-600 uppercase block mb-1">
                            Факультет:
                          </label>
                          <input
                            type="text"
                            value={editFaculty}
                            onChange={e => setEditFaculty(e.target.value)}
                            className="w-full bg-white rounded-pill px-3.5 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange-cta focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-mono-med font-semibold text-neutral-600 uppercase block mb-1">
                            Курс (1–6):
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={editCourse}
                            onChange={e => setEditCourse(Number(e.target.value))}
                            className="w-full bg-white rounded-pill px-3.5 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange-cta focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-mono-med font-semibold text-neutral-600 uppercase block mb-1">
                            Группа:
                          </label>
                          <input
                            type="text"
                            value={editGroup}
                            onChange={e => setEditGroup(e.target.value)}
                            className="w-full bg-white rounded-pill px-3.5 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange-cta focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px]"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={editLoading}
                          className="flex-1 btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold py-2.5 min-h-[44px] cursor-pointer"
                        >
                          {editLoading ? 'Сохранение...' : 'Сохранить изменения'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingProfile(false)}
                          className="btn-pill bg-neutral-200 hover:bg-neutral-300 text-dark text-xs font-medium py-2.5 px-4 min-h-[44px] cursor-pointer"
                        >
                          Отмена
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-orange/10 border border-orange/25 rounded-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-cta text-white flex items-center justify-center shrink-0">
                    <LogIn className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-semibold text-dark">
                      Вход без аккаунта
                    </h4>
                    <p className="text-[11px] text-neutral-700 leading-snug">
                      Вы можете свободно читать лекции и проходить тесты на этом устройстве. Войдите или создайте аккаунт, чтобы сохранять подписку и синхронизировать результат между телефоном и компьютером.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('accounts');
                    setProfileModalTab('accounts');
                  }}
                  className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold py-2.5 px-4 min-h-[44px] shrink-0 shadow-xs cursor-pointer"
                >
                  Войти / Создать акк
                </button>
              </div>
            )}
            {/* Metrics Tiles */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
                <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-orange-dark block">
                  {passedCount}
                </span>
                <span className="font-mono-med text-[10px] sm:text-xs text-neutral-600 uppercase tracking-wider mt-1 block">
                  Сдано тестов
                </span>
              </div>

              <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
                <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-dark block">
                  {averageScore}%
                </span>
                <span className="font-mono-med text-[10px] sm:text-xs text-neutral-600 uppercase tracking-wider mt-1 block">
                  Средний балл
                </span>
              </div>

              <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
                <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-dark block">
                  {profile.viewedNotes.length}
                </span>
                <span className="font-mono-med text-[10px] sm:text-xs text-neutral-600 uppercase tracking-wider mt-1 block">
                  Конспектов
                </span>
              </div>
            </div>

            {/* Strict Locking Toggle */}
            <div className="bg-neutral-50 rounded-item p-4 border border-neutral-100 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-semibold text-xs sm:text-sm text-dark block">
                    Последовательная блокировка лекций
                  </span>
                  <span className="text-[11px] text-neutral-600 block leading-snug mt-0.5">
                    Тест лекции открывается после чтения конспекта; следующая лекция — после сдачи теста.
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.strictLocking}
                  aria-label="Последовательная блокировка лекций"
                  onClick={toggleStrictLocking}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-orange/40 ${
                    profile.strictLocking ? 'bg-orange-cta' : 'bg-neutral-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      profile.strictLocking ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Notifications Preview */}
            <div className="space-y-3 pt-1 border-t border-neutral-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-orange-dark" />
                  <h4 className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark">
                    Уведомления портала
                  </h4>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-pill bg-orange-cta text-white text-[10px] font-mono-med font-bold">
                      {pluralizeNotifications(unreadCount)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('notifications');
                    setProfileModalTab('notifications');
                  }}
                  className="text-xs font-mono-med text-orange-dark hover:text-orange-hover font-semibold flex items-center gap-1 cursor-pointer transition-colors min-h-[44px] sm:min-h-0"
                >
                  <span>Все ({allNotifications.length})</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {allNotifications.length === 0 ? (
                <div className="p-3.5 rounded-card bg-neutral-50 border border-neutral-100 text-center">
                  <p className="text-xs text-neutral-400 font-mono-med">У вас пока нет уведомлений</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {allNotifications.slice(0, 3).map(n => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-card border transition-all flex items-start gap-2.5 relative ${
                        !n.isRead
                          ? 'bg-orange/[0.04] border-orange/30'
                          : 'bg-neutral-50/70 border-neutral-100'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {renderNotificationIcon(n.type)}
                      </div>
                      <div className="flex-1 min-w-0 pr-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-medium text-xs text-dark leading-snug line-clamp-1">{n.title}</p>
                          <span className="font-mono-med text-[10px] text-neutral-400 shrink-0">{n.date}</span>
                        </div>
                        {n.message && (
                          <p className="text-[11px] text-neutral-600 mt-0.5 line-clamp-2 leading-relaxed">{n.message}</p>
                        )}
                        {(n.disciplineId || n.actionLabel || n.type === 'pro') && (
                          <button
                            type="button"
                            onClick={() => handleNotificationClick(n)}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-mono-med font-semibold text-orange hover:text-orange-hover cursor-pointer"
                          >
                            <span>{n.actionLabel || 'Перейти к материалу'}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => n.isRead ? markNotificationAsUnread(n.id) : markNotificationAsRead(n.id)}
                          className="w-6 h-6 rounded-full text-neutral-400 hover:text-dark hover:bg-neutral-200/60 flex items-center justify-center transition-colors cursor-pointer"
                          title={n.isRead ? 'Сделать непрочитанным' : 'Отметить прочитанным'}
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNotification(n.id)}
                          className="w-6 h-6 rounded-full text-neutral-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                          title="Удалить"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: Notifications Center */}
        {activeTab === 'notifications' && (
          <div className="p-4 sm:p-6 lg:p-7 pb-24 sm:pb-8 space-y-4">
            {/* Header Toolbar - 2-tier clean layout (no squeezing, single-line text, crisp alignment) */}
            <div className="space-y-3 pb-3 border-b border-neutral-100">
              {/* Row 1: Title & Quick Actions */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark flex items-center gap-2 whitespace-nowrap">
                    <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-orange shrink-0" />
                    <span>Центр уведомлений</span>
                  </h3>
                  <p className="text-xs text-neutral-500 font-mono-med mt-0.5 whitespace-nowrap">
                    {unreadCount > 0 
                      ? `${pluralizeNotifications(unreadCount)} требуют внимания`
                      : 'Все уведомления прочитаны'}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsAsRead()}
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-neutral-200 hover:border-neutral-300 text-neutral-700 hover:text-dark bg-white text-xs font-mono-med transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                      title="Отметить все как прочитанные"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="hidden sm:inline">Прочитать все</span>
                    </button>
                  )}

                  {allNotifications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Очистить все уведомления?')) {
                          clearAllNotifications();
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-neutral-200 hover:border-red-200 text-neutral-500 hover:text-red-600 bg-white hover:bg-red-50/50 text-xs font-mono-med transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                      title="Очистить все уведомления"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Очистить</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: Filter Tabs */}
              <div className="flex items-center justify-between pt-0.5">
                <div className="inline-flex rounded-xl bg-neutral-100 p-1 text-xs font-mono-med border border-neutral-200/50">
                  <button
                    type="button"
                    onClick={() => setNotifFilter('all')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      notifFilter === 'all'
                        ? 'bg-white text-dark shadow-xs font-bold'
                        : 'text-neutral-500 hover:text-dark hover:bg-white/40'
                    }`}
                  >
                    Все ({allNotifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('unread')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      notifFilter === 'unread'
                        ? 'bg-white text-dark shadow-xs font-bold'
                        : 'text-neutral-500 hover:text-dark hover:bg-white/40'
                    }`}
                  >
                    <span>Непрочитанные</span>
                    <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                      notifFilter === 'unread'
                        ? 'bg-orange text-white'
                        : 'bg-neutral-200 text-neutral-700'
                    }`}>
                      {unreadCount}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Notifications List */}
            {filteredNotifications.length === 0 ? (
              <div className="py-12 sm:py-16 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400">
                  {notifFilter === 'unread' ? (
                    <CheckCheck className="w-7 h-7 text-emerald-500" />
                  ) : (
                    <BellOff className="w-7 h-7 text-neutral-400" />
                  )}
                </div>
                <div>
                  <h4 className="font-serif-med text-base sm:text-lg font-bold text-dark">
                    {notifFilter === 'unread' ? 'Все уведомления прочитаны' : 'У вас пока нет уведомлений'}
                  </h4>
                  <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-1 leading-relaxed">
                    {notifFilter === 'unread'
                      ? 'Новых непрочитанных уведомлений нет. Переключитесь на вкладку «Все», чтобы увидеть архив.'
                      : 'Здесь будут появляться результаты тестов, напоминания об изученных темах и важные обновления.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredNotifications.map(n => {
                  return (
                    <div
                      key={n.id}
                      className={`group p-3.5 sm:p-4 rounded-card border transition-all flex items-start gap-3 relative ${
                        !n.isRead
                          ? 'bg-orange/[0.04] border-orange/30 shadow-xs'
                          : 'bg-white border-neutral-100 hover:border-neutral-200'
                      }`}
                    >
                      {/* Left icon badge */}
                      <div className="mt-0.5 shrink-0">
                        {renderNotificationIcon(n.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 pr-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h5 className="text-xs sm:text-sm font-semibold text-dark leading-snug break-words">
                            {n.title}
                          </h5>
                          <span className="text-[10px] sm:text-[11px] font-mono-med text-neutral-400 shrink-0 whitespace-nowrap">
                            {n.date}
                          </span>
                        </div>

                        {n.message && (
                          <p className="text-xs text-neutral-600 mt-1 leading-relaxed break-words">
                            {n.message}
                          </p>
                        )}

                        {/* Interactive Deep-Link Button */}
                        {(n.disciplineId || n.actionLabel || n.type === 'pro') && (
                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleNotificationClick(n)}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-dark hover:bg-neutral-800 text-white text-[11px] font-mono-med font-medium transition-transform active:scale-95 cursor-pointer shadow-xs"
                            >
                              <span>{n.actionLabel || 'Перейти к материалу'}</span>
                              <ArrowRight className="w-3 h-3 text-orange" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Quick action buttons on card */}
                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => n.isRead ? markNotificationAsUnread(n.id) : markNotificationAsRead(n.id)}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                            n.isRead
                              ? 'text-neutral-400 hover:text-dark hover:bg-neutral-100'
                              : 'text-orange bg-orange/10 hover:bg-orange/20'
                          }`}
                          title={n.isRead ? 'Сделать непрочитанным' : 'Отметить прочитанным'}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteNotification(n.id)}
                          className="w-7 h-7 rounded-full text-neutral-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                          title="Удалить уведомление"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Unread indicator dot */}
                      {!n.isRead && (
                        <span className="absolute top-3 left-1.5 w-1.5 h-1.5 rounded-full bg-orange animate-pulse" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Subscription & Payment */}
        {activeTab === 'subscription' && (
          <div className="p-5 sm:p-6 lg:p-7 pb-24 sm:pb-8 space-y-5">
            {isPremium ? (
              <div className="bg-gradient-to-br from-neutral-900 to-[#1f1f1f] text-white p-5 rounded-card space-y-4 border border-yellow-500/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-yellow-400" />
                    <span className="font-serif-med text-lg font-bold">Подписка Pro активна</span>
                  </div>
                  <span className="bg-yellow-400/20 text-yellow-300 text-[11px] font-mono-med font-bold px-2.5 py-0.5 rounded-pill border border-yellow-400/40">
                    АКТИВЕН
                  </span>
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed">
                  Вам открыт неограниченный доступ ко всем 11 предметам (Химия, Английский, Биология, Анатомия, Гистология, БЖД, Физиология, Биохимия, Микробиология, ОПХ, Гигиена), а также ко всем экзаменационным тестам.
                </p>

                {profile.subscriptionExpiresAt && (
                  <div className="font-mono-med text-xs text-neutral-400">
                    Действует до:{' '}
                    <span className="text-white font-semibold">
                      {new Date(profile.subscriptionExpiresAt).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                )}

                <button
                  onClick={() => openPaymentModal('lifetime')}
                  className="btn-pill bg-yellow-500 hover:bg-yellow-400 text-dark font-bold text-xs py-2 px-4 shadow-sm"
                >
                  Продлить / Улучшить тариф
                </button>
              </div>
            ) : (
              <div className="bg-neutral-50 rounded-card p-5 border border-neutral-200 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-serif-med text-lg font-bold text-dark">
                      Базовый тариф (Студент)
                    </h3>
                    <p className="text-xs text-neutral-500 mt-1">
                      Вам открыты лекции и ознакомительные конспекты. Интерактивная база аккредитационных тестов и экзаменационные билеты доступны в тарифе MedLectures Pro.
                    </p>
                  </div>
                  <span className="bg-neutral-200 text-neutral-700 text-[10px] font-mono-med font-bold px-2.5 py-0.5 rounded-pill uppercase">
                    Базовый
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-neutral-600">
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span>Доступ ко всем 11 медицинским предметам</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span>Неограниченный доступ к полным онлайн-конспектам</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span>Экзаменационные билеты и тренировка госов</span>
                  </div>
                </div>

                <button
                  onClick={() => openPaymentModal('year')}
                  className="w-full btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold py-3 min-h-[44px] flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Оформить подписку Pro от 179 ₽/мес</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Payment History */}
            <div className="space-y-2.5">
              <h4 className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark flex items-center gap-2">
                <Receipt className="w-3.5 h-3.5 text-neutral-500" />
                <span>История платежей и квитанции:</span>
              </h4>

              {profile.paymentHistory && profile.paymentHistory.length > 0 ? (
                <div className="space-y-2">
                  {profile.paymentHistory.map(pay => (
                    <div
                      key={pay.id}
                      className="p-3 rounded-btn bg-neutral-50 border border-neutral-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-dark block">{pay.planTitle}</span>
                        <span className="text-[10px] text-neutral-400 font-mono-med">
                          {new Date(pay.timestamp).toLocaleDateString('ru-RU')} · {pay.id} · {pay.method.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono-med font-bold text-dark block">{pay.amount} ₽</span>
                        <span className="text-[10px] text-green-600 font-semibold">Оплачено ✓</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-400 italic bg-neutral-50 p-3 rounded-item">
                  Платежей в этом аккаунте пока нет.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Accounts Switcher & Server Auth */}
        {activeTab === 'accounts' && (
          <div className="p-5 sm:p-6 lg:p-7 pb-28 sm:pb-10 space-y-5">
            {/* Server Cloud Sync Status / Form */}
            {authToken ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-card p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-semibold text-xs sm:text-sm text-emerald-950">
                          Облачная сессия активна
                        </h4>
                        {profile.authProvider === 'telegram' && (
                          <span className="bg-[#229ED9] text-white text-[9px] font-mono-med font-bold px-1.5 py-0.5 rounded-pill">
                            TG
                          </span>
                        )}
                        {profile.authProvider === 'vk' && (
                          <span className="bg-[#0077FF] text-white text-[9px] font-mono-med font-bold px-1.5 py-0.5 rounded-pill">
                            VK
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono-med text-emerald-700 block">
                        {profile.email || (profile.telegramUsername ? `@${profile.telegramUsername}` : profile.name)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={logoutUser}
                    className="btn-pill bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs py-1.5 px-3 flex items-center gap-1 font-mono-med"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Выйти</span>
                  </button>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Ваш прогресс тестов, изученные материалы и статус подписки <strong>{profile.subscriptionTier.toUpperCase()}</strong> привязаны к серверу и автоматически синхронизируются на смартфонах и ПК.
                </p>
              </div>
            ) : (
              <div className="bg-neutral-50 border border-neutral-200 rounded-card p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                  <div>
                    <h4 className="font-serif-med font-bold text-sm sm:text-base text-dark">
                      {authSubMode === 'forgot' ? 'Восстановление доступа через Telegram' : 'Облачный аккаунт студента'}
                    </h4>
                    <p className="text-xs text-neutral-500">
                      {authSubMode === 'forgot'
                        ? 'Мгновенный сброс пароля с помощью кода в официальном Telegram-боте.'
                        : 'Войдите или зарегистрируйтесь для синхронизации подписки между телефоном и ПК.'}
                    </p>
                  </div>
                  {authSubMode === 'forgot' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthSubMode('login');
                        setAuthError(null);
                        setAuthSuccess(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-white border border-neutral-200 hover:bg-neutral-100 text-xs font-mono-med text-neutral-700 transition-all cursor-pointer self-start sm:self-auto"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Назад ко входу</span>
                    </button>
                  ) : (
                    <div className="flex rounded-pill bg-neutral-200 p-0.5 text-xs font-mono-med self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthSubMode('login');
                          setAuthError(null);
                          setAuthSuccess(null);
                        }}
                        className={`px-3 py-1 rounded-pill transition-all cursor-pointer ${
                          authSubMode === 'login' ? 'bg-white text-dark shadow-sm font-bold' : 'text-neutral-600'
                        }`}
                      >
                        Вход
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthSubMode('register');
                          setAuthError(null);
                          setAuthSuccess(null);
                        }}
                        className={`px-3 py-1 rounded-pill transition-all cursor-pointer ${
                          authSubMode === 'register' ? 'bg-white text-dark shadow-sm font-bold' : 'text-neutral-600'
                        }`}
                      >
                        Регистрация
                      </button>
                    </div>
                  )}
                </div>

                {authSuccess && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-btn text-xs text-green-700 font-medium">
                    ✓ {authSuccess}
                  </div>
                )}
                {authError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-btn text-xs text-red-600 font-medium">
                    ⚠ {authError}
                  </div>
                )}

                {/* Social Login Buttons: Telegram & VK ID */}
                {authSubMode !== 'forgot' && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleTelegramClick}
                        disabled={authLoading}
                        className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-pill bg-[#229ED9] hover:bg-[#1E88C7] active:scale-98 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer min-h-[42px]"
                        title="Войти через Telegram"
                      >
                        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                        </svg>
                        <span>Войти через Telegram</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleVkClick}
                        disabled={authLoading}
                        className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-pill bg-[#0077FF] hover:bg-[#0066DD] active:scale-98 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer min-h-[42px]"
                        title="Войти через VK ID"
                      >
                        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                          <path d="M15.684 0H8.316C3.592 0 0 3.592 0 8.316v7.368C0 20.408 3.592 24 8.316 24h7.368C20.408 24 24 20.408 24 15.684V8.316C24 3.592 20.408 0 15.684 0zm4.566 17.388h-1.89c-.714 0-.934-.567-2.217-1.85-1.113-1.092-1.607-1.23-1.88-1.23-.388 0-.494.115-.494.661v1.739c0 .462-.147.68-1.365.68-2.016 0-4.263-1.218-5.848-3.497-2.384-3.37-3.045-5.912-3.045-6.437 0-.231.084-.441.525-.441h1.89c.451 0 .62.21.798.693 1.05 2.583 2.804 4.851 3.518 4.851.273 0 .4-.126.4-.819V9.522c-.084-1.281-.746-1.386-.746-1.838 0-.21.179-.42.462-.42h2.972c.4 0 .546.21.546.682v3.686c0 .4.179.546.294.546.231 0 .42-.147.85-.577 1.323-1.491 2.268-3.759 2.268-3.759.126-.273.336-.504.788-.504h1.89c.567 0 .693.284.567.682-.231.998-2.32 3.99-2.425 4.148-.21.315-.294.462 0 .861.21.294.903.882 1.365 1.417 1.701 1.943 2.069 2.762 2.069 2.762.063.137.094.273.094.389 0 .399-.336.536-.788.536z"/>
                        </svg>
                        <span>Войти через VK ID</span>
                      </button>
                    </div>

                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-neutral-200"></div>
                      <span className="flex-shrink mx-3 text-[10px] font-mono-med text-neutral-400 uppercase tracking-wider">
                        или с помощью email и пароля
                      </span>
                      <div className="flex-grow border-t border-neutral-200"></div>
                    </div>
                  </div>
                )}

                {authSubMode === 'login' && (
                  <form onSubmit={handleServerLogin} className="space-y-3">
                    <div>
                      <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                        Email адрес:
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={authEmail}
                        onChange={e => setAuthEmail(e.target.value)}
                        placeholder="student@med.ru"
                        className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase">
                          Пароль:
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthSubMode('forgot');
                            setRecoveryEmail(authEmail);
                            setForgotStep(1);
                            setAuthError(null);
                            setAuthSuccess(null);
                          }}
                          className="text-[11px] text-orange hover:text-orange-hover hover:underline font-medium cursor-pointer"
                        >
                          Забыли пароль?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={authPassword}
                          onChange={e => setAuthPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-white rounded-pill pl-3 pr-10 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          tabIndex={-1}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer"
                          title={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold py-2.5 min-h-[44px] flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{authLoading ? 'Авторизация...' : 'Войти в облачный аккаунт'}</span>
                    </button>
                    <p className="text-center text-[11px] text-neutral-600 pt-1">
                      Нет аккаунта?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthSubMode('register');
                          setAuthError(null);
                          setAuthSuccess(null);
                        }}
                        className="text-orange-dark font-semibold hover:underline cursor-pointer"
                      >
                        Зарегистрироваться
                      </button>
                    </p>
                  </form>
                )}

                {authSubMode === 'register' && (
                  <form onSubmit={handleServerRegister} className="space-y-3">
                    <div>
                      <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                        ФИО студента:
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={e => setRegName(e.target.value)}
                        placeholder="Например: Иван Петров"
                        className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                          Email:
                        </label>
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={authEmail}
                          onChange={e => setAuthEmail(e.target.value)}
                          placeholder="ivan@med.ru"
                          className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                          Пароль (от 6 символов):
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={authPassword}
                            onChange={e => setAuthPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-white rounded-pill pl-3 pr-10 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            tabIndex={-1}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer"
                            title={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                          Факультет:
                        </label>
                        <input
                          type="text"
                          value={regFaculty}
                          onChange={e => setRegFaculty(e.target.value)}
                          placeholder="Лечебное дело"
                          className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                          Курс (1-6):
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={regCourse}
                          onChange={e => setRegCourse(Number(e.target.value))}
                          className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-semibold py-2.5 min-h-[40px] flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-orange" />
                      <span>{authLoading ? 'Создание...' : 'Зарегистрировать аккаунт'}</span>
                    </button>
                    <p className="text-center text-[11px] text-neutral-500 pt-1">
                      Уже есть аккаунт?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthSubMode('login');
                          setAuthError(null);
                          setAuthSuccess(null);
                        }}
                        className="text-orange font-semibold hover:underline cursor-pointer"
                      >
                        Войти
                      </button>
                    </p>
                  </form>
                )}

                {authSubMode === 'forgot' && (
                  <div className="space-y-3.5 pt-1">
                    {forgotStep === 1 ? (
                      <form onSubmit={handleRequestResetCode} className="space-y-3">
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          Укажите email вашего профиля. Мы отправим 6-значный код восстановления на почту и продублируем его через официального Telegram-бота:
                        </p>
                        <div>
                          <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                            Email студента:
                          </label>
                          <input
                            type="email"
                            required
                            autoComplete="email"
                            value={recoveryEmail}
                            onChange={e => setRecoveryEmail(e.target.value)}
                            placeholder="student@med.ru"
                            className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={authLoading}
                          className="w-full btn-pill bg-[#229ED9] hover:bg-[#1E88C7] text-white text-xs font-semibold py-2.5 min-h-[42px] flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all active:scale-[0.99]"
                        >
                          <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                          </svg>
                          <span>{authLoading ? 'Формирование кода...' : 'Получить проверочный код в Telegram'}</span>
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
                        <div className="bg-sky-50 border border-sky-200/80 rounded-card p-3 space-y-2">
                          <p className="text-xs text-sky-950 leading-relaxed font-medium">
                            Код для <strong>{recoveryEmail}</strong> готов! Откройте бота, нажмите «Запустить» (Start) — бот сразу покажет код:
                          </p>
                          <a
                            href={recoveryTelegramUrl || `https://t.me/${oauthConfig.telegram.botUsername || 'medlectures_auth_bot'}?start=reset`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-pill bg-[#229ED9] hover:bg-[#1E88C7] text-white text-xs font-semibold shadow-xs transition-all active:scale-[0.99] min-h-[42px] cursor-pointer"
                          >
                            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                            </svg>
                            <span>Открыть Telegram-бота и забрать код</span>
                          </a>
                        </div>

                        {demoRecoveryCode && (
                          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-btn flex items-center justify-between text-xs text-amber-900">
                            <div className="flex items-center gap-1.5 font-mono-med">
                              <span>Код для теста:</span>
                              <strong className="tracking-widest bg-amber-200/80 px-2 py-0.5 rounded text-amber-950 font-bold">
                                {demoRecoveryCode}
                              </strong>
                            </div>
                            <button
                              type="button"
                              onClick={() => setRecoveryCode(demoRecoveryCode)}
                              className="text-[11px] text-amber-800 hover:text-amber-950 underline font-semibold cursor-pointer"
                            >
                              Вставить
                            </button>
                          </div>
                        )}

                        <div>
                          <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                            6-значный проверочный код из Telegram:
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={6}
                            value={recoveryCode}
                            onChange={e => setRecoveryCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="· · · · · ·"
                            className="w-full bg-white rounded-pill px-3 py-2 text-center text-sm font-mono-med font-bold tracking-widest text-dark placeholder:text-neutral-400 placeholder:tracking-widest border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                            Новый пароль (не менее 6 символов):
                          </label>
                          <div className="relative">
                            <input
                              type={showRecoveryPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              autoComplete="new-password"
                              value={recoveryPassword}
                              onChange={e => setRecoveryPassword(e.target.value)}
                              placeholder="Новый надёжный пароль"
                              className="w-full bg-white rounded-pill pl-3 pr-10 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowRecoveryPassword(!showRecoveryPassword)}
                              tabIndex={-1}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer"
                              title={showRecoveryPassword ? 'Скрыть пароль' : 'Показать пароль'}
                            >
                              {showRecoveryPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={authLoading}
                          className="w-full btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-semibold py-2.5 min-h-[42px] flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-[0.99]"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{authLoading ? 'Сохранение...' : 'Сохранить новый пароль и войти'}</span>
                        </button>

                        {recoveryCode.trim().length === 6 && recoveryPassword.length < 6 && (
                          <div className="p-2 bg-amber-50 border border-amber-200/80 rounded-btn text-[11px] text-amber-900 text-center font-medium">
                            Для сохранения задайте новый пароль выше (не менее 6 символов)
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1 text-[11px] text-neutral-500">
                          <button
                            type="button"
                            onClick={handleRequestResetCode}
                            disabled={authLoading}
                            className="hover:text-dark hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Запросить код повторно</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setForgotStep(1)}
                            className="hover:text-dark hover:underline cursor-pointer"
                          >
                            Изменить email
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}

            {accounts.filter(a => a.id !== 'guest_device' && !['user-alex', 'user-kate', 'user-dmitry'].includes(a.id)).length > 0 && (
              <div className="space-y-3 pt-2 border-t border-neutral-200">
                <div>
                  <h3 className="font-serif-med text-sm sm:text-base font-bold text-dark">
                    Сохраненные профили на устройстве
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Вы можете переключаться между студентами на этом браузере:
                  </p>
                </div>

                <div className="space-y-2.5">
                  {accounts
                    .filter(a => a.id !== 'guest_device' && !['user-alex', 'user-kate', 'user-dmitry'].includes(a.id))
                    .map(acc => {
                      const isActive = acc.id === activeUserId;
                      const accIsPro = acc.subscriptionTier === 'premium';
                      return (
                        <div
                          key={acc.id}
                          onClick={() => switchAccount(acc.id)}
                          className={`p-3.5 rounded-card border-2 flex items-center justify-between cursor-pointer transition-all ${
                            isActive
                              ? 'border-orange bg-orange/5 shadow-sm'
                              : 'border-neutral-200 hover:border-neutral-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-btn flex items-center justify-center font-bold text-sm shrink-0 ${
                              isActive ? 'bg-orange text-white' : 'bg-dark text-white'
                            }`}>
                              {acc.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-xs sm:text-sm text-dark truncate">
                                  {acc.name}
                                </h4>
                                {accIsPro ? (
                                  <span className="bg-yellow-500/20 text-yellow-800 text-[9px] font-mono-med font-bold px-1.5 py-0.5 rounded-pill border border-yellow-500/30">
                                    PRO
                                  </span>
                                ) : (
                                  <span className="bg-neutral-100 text-neutral-600 text-[9px] font-mono-med px-1.5 py-0.5 rounded-pill">
                                    FREE
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-neutral-400 font-mono-med truncate">
                                {acc.faculty} · {acc.course} курс ({acc.group})
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 pl-2">
                            {isActive ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange">
                                <CheckCircle2 className="w-4 h-4" />
                                <span className="hidden sm:inline">Активен</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  switchAccount(acc.id);
                                }}
                                className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs py-1 px-3 border border-neutral-200"
                              >
                                Выбрать
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Add Account Button / Form */}
            {!showNewUserForm ? (
              <button
                type="button"
                onClick={() => setShowNewUserForm(true)}
                className="w-full btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs sm:text-sm font-semibold py-2.5 border border-dashed border-neutral-300 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <UserPlus className="w-4 h-4 text-orange" />
                <span>+ Добавить новый аккаунт студента</span>
              </button>
            ) : (
              <form onSubmit={handleCreateUser} className="bg-neutral-50 rounded-card p-4 border border-neutral-200 space-y-3">
                <h4 className="font-serif-med font-bold text-sm text-dark">
                  Регистрация нового студента
                </h4>

                <div>
                  <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                    ФИО студента:
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="Например: Иван Петров"
                    className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                      Факультет:
                    </label>
                    <input
                      type="text"
                      value={newFaculty}
                      onChange={e => setNewFaculty(e.target.value)}
                      placeholder="Лечебное дело"
                      className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                      Курс (1-6):
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={newCourse}
                      onChange={e => setNewCourse(Number(e.target.value))}
                      className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold py-2 min-h-[38px]"
                  >
                    Сохранить и войти
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewUserForm(false)}
                    className="btn-pill bg-neutral-200 hover:bg-neutral-300 text-dark text-xs py-2 px-4 min-h-[38px]"
                  >
                    Отмена
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 border-t border-neutral-100 flex items-center justify-between gap-2 bg-neutral-50 shrink-0">
          <span className="text-[11px] text-neutral-600 font-mono-med truncate">
            {isAuthenticated ? `Активен: ${profile.name}` : 'Режим: Гость (без аккаунта)'}
          </span>
          <button
            type="button"
            onClick={() => setIsProfileOpen(false)}
            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium py-2 px-5 min-h-[44px] cursor-pointer shrink-0"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>

      {/* OAuth Setup Guidance Modal */}
      {oauthHelpModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-card max-w-md w-full p-5 sm:p-6 shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                {oauthHelpModal === 'telegram' ? (
                  <div className="w-8 h-8 rounded-full bg-[#229ED9] text-white flex items-center justify-center">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
                    </svg>
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#0077FF] text-white flex items-center justify-center">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M15.684 0H8.316C3.592 0 0 3.592 0 8.316v7.368C0 20.408 3.592 24 8.316 24h7.368C20.408 24 24 20.408 24 15.684V8.316C24 3.592 20.408 0 15.684 0zm4.566 17.388h-1.89c-.714 0-.934-.567-2.217-1.85-1.113-1.092-1.607-1.23-1.88-1.23-.388 0-.494.115-.494.661v1.739c0 .462-.147.68-1.365.68-2.016 0-4.263-1.218-5.848-3.497-2.384-3.37-3.045-5.912-3.045-6.437 0-.231.084-.441.525-.441h1.89c.451 0 .62.21.798.693 1.05 2.583 2.804 4.851 3.518 4.851.273 0 .4-.126.4-.819V9.522c-.084-1.281-.746-1.386-.746-1.838 0-.21.179-.42.462-.42h2.972c.4 0 .546.21.546.682v3.686c0 .4.179.546.294.546.231 0 .42-.147.85-.577 1.323-1.491 2.268-3.759 2.268-3.759.126-.273.336-.504.788-.504h1.89c.567 0 .693.284.567.682-.231.998-2.32 3.99-2.425 4.148-.21.315-.294.462 0 .861.21.294.903.882 1.365 1.417 1.701 1.943 2.069 2.762 2.069 2.762.063.137.094.273.094.389 0 .399-.336.536-.788.536z"/>
                    </svg>
                  </div>
                )}
                <h3 className="font-serif-med font-bold text-dark text-sm sm:text-base">
                  {oauthHelpModal === 'telegram' ? 'Подключение Telegram бота' : 'Подключение приложения VK ID'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOauthHelpModal(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {oauthHelpModal === 'telegram' ? (
              <div className="space-y-3 text-xs text-neutral-700">
                <p>
                  Для включения авторизации через Telegram на сервере нужны данные от бота:
                </p>
                <ol className="list-decimal list-inside space-y-2 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                  <li>Откройте бота <strong>@BotFather</strong> в Telegram и отправьте команду <code>/newbot</code>.</li>
                  <li>Задайте имя и username бота (например, <code>medlectures_bot</code>). Скопируйте полученный <strong>API Token</strong>.</li>
                  <li>В @BotFather отправьте команду <code>/setdomain</code>, выберите вашего бота и укажите домен: <code>medlectures.ru</code>.</li>
                  <li>Пришлите разработчику (или сохраните в <code>.env</code>):
                    <div className="font-mono-med bg-neutral-900 text-neutral-100 p-2 rounded mt-1 text-[11px] select-all">
                      TELEGRAM_BOT_TOKEN=...<br />
                      TELEGRAM_BOT_USERNAME=...
                    </div>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-neutral-700">
                <p>
                  Для подключения VK ID укажите параметры приложения из кабинета VK ID в серверном файле <code>.env</code>:
                </p>
                <div className="font-mono-med bg-neutral-900 text-neutral-100 p-2.5 rounded text-[11px] select-all">
                  VK_APP_ID=&lt;VK_APP_ID&gt;<br />
                  VK_APP_SECRET=&lt;VK_APP_SECRET&gt;
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setOauthHelpModal(null)}
              className="w-full btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-semibold py-2.5 min-h-[40px] cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
