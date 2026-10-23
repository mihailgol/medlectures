import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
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
  ArrowRight,
  Lock,
  Key,
  Mail,
  LogOut,
  LogIn,
  Globe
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
    loginUser,
    registerUser,
    logoutUser
  } = useApp();

  const [activeTab, setActiveTab] = useState<'profile' | 'subscription' | 'accounts'>(profileModalTab);

  useEffect(() => {
    if (isProfileOpen) {
      setActiveTab(profileModalTab);
    }
  }, [isProfileOpen, profileModalTab]);
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUniversity, setNewUniversity] = useState('СЗГМУ им. И.И. Мечникова');
  const [newFaculty, setNewFaculty] = useState('Лечебное дело');
  const [newCourse, setNewCourse] = useState(2);
  const [newGroup, setNewGroup] = useState('Группа 201');

  // Server Auth State
  const [authSubMode, setAuthSubMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regUniversity, setRegUniversity] = useState('СЗГМУ им. И.И. Мечникова');
  const [regFaculty, setRegFaculty] = useState('Лечебное дело');
  const [regCourse, setRegCourse] = useState(2);
  const [regGroup, setRegGroup] = useState('Группа 201');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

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

  if (!isProfileOpen) return null;

  const isPremium = profile.subscriptionTier === 'premium';
  const completedCount = Object.keys(profile.completedQuizzes).length;
  const passedCount = Object.values(profile.completedQuizzes).filter(r => r.passed).length;
  const averageScore = completedCount > 0
    ? Math.round(
        Object.values(profile.completedQuizzes).reduce((acc, r) => acc + r.percentage, 0) / completedCount
      )
    : 0;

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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-card w-full max-w-lg sm:max-w-xl md:max-w-2xl shadow-float max-h-[90vh] overflow-y-auto border border-neutral-200">
        
        {/* Header */}
        <div className="p-5 sm:p-6 lg:p-7 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-4">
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
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif-med text-xl sm:text-2xl font-bold text-dark leading-tight">
                  {isAuthenticated ? profile.name : 'Вход без аккаунта'}
                </h2>
                {isAuthenticated ? (
                  isPremium ? (
                    <span className="bg-yellow-500/20 text-yellow-800 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill border border-yellow-500/40">
                      PRO
                    </span>
                  ) : (
                    <span className="bg-neutral-100 text-neutral-600 text-[10px] font-mono-med font-medium px-2 py-0.5 rounded-pill">
                      FREE
                    </span>
                  )
                ) : (
                  <span className="bg-neutral-100 text-neutral-600 text-[10px] font-mono-med font-medium px-2 py-0.5 rounded-pill">
                    ГОСТЬ (УСТРОЙСТВО)
                  </span>
                )}
              </div>
              <p className="font-mono-med text-[11px] sm:text-xs text-neutral-400 uppercase tracking-wider mt-0.5">
                {isAuthenticated ? `${profile.university} · ${profile.faculty}` : 'Материалы и тесты доступны на этом устройстве'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsProfileOpen(false)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-5 sm:px-6 pt-3 flex items-center gap-2 border-b border-neutral-100">
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              setProfileModalTab('profile');
            }}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 ${
              activeTab === 'profile'
                ? 'border-orange text-orange'
                : 'border-transparent text-neutral-500 hover:text-dark'
            }`}
          >
            Профиль и статистика
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('subscription');
              setProfileModalTab('subscription');
            }}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'subscription'
                ? 'border-orange text-orange'
                : 'border-transparent text-neutral-500 hover:text-dark'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Подписка и оплата</span>
            {isPremium && <span className="w-2 h-2 rounded-full bg-green-500" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('accounts');
              setProfileModalTab('accounts');
            }}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-semibold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'accounts'
                ? 'border-orange text-orange'
                : 'border-transparent text-neutral-500 hover:text-dark'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isAuthenticated ? 'Облачный аккаунт' : 'Вход / Регистрация'}</span>
            {isAuthenticated && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
          </button>
        </div>

        {/* TAB 1: Profile & Stats */}
        {activeTab === 'profile' && (
          <div className="p-5 sm:p-6 lg:p-7 space-y-5 sm:space-y-6">
            {!isAuthenticated && (
              <div className="bg-orange/10 border border-orange/20 rounded-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange text-white flex items-center justify-center shrink-0">
                    <LogIn className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-semibold text-dark">
                      Вход без аккаунта
                    </h4>
                    <p className="text-[11px] text-neutral-600 leading-snug">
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
                  className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold py-2 px-4 shrink-0 shadow-xs cursor-pointer"
                >
                  Войти / Создать акк
                </button>
              </div>
            )}
            {/* Metrics Tiles */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
                <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-orange block">
                  {passedCount}
                </span>
                <span className="font-mono-med text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mt-1 block">
                  Сдано тестов
                </span>
              </div>

              <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
                <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-dark block">
                  {averageScore}%
                </span>
                <span className="font-mono-med text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mt-1 block">
                  Средний балл
                </span>
              </div>

              <div className="bg-neutral-50 rounded-item p-3 sm:p-4 text-center border border-neutral-100">
                <span className="font-mono-med text-xl sm:text-2xl lg:text-3xl font-bold text-dark block">
                  {profile.viewedNotes.length}
                </span>
                <span className="font-mono-med text-[10px] sm:text-xs text-neutral-500 uppercase tracking-wider mt-1 block">
                  Конспектов
                </span>
              </div>
            </div>

            {/* Academic Info */}
            <div className="bg-neutral-50 rounded-item p-4 sm:p-5 border border-neutral-100 text-xs sm:text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-neutral-500">Вуз:</span>
                <span className="font-semibold text-dark">{profile.university}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Факультет:</span>
                <span className="font-semibold text-dark">{profile.faculty}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Курс / Группа:</span>
                <span className="font-semibold text-dark">{profile.course} курс · {profile.group}</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-neutral-200/50">
                <span className="text-neutral-500">Тарифный план:</span>
                <span className="font-bold flex items-center gap-1.5">
                  {isPremium ? (
                    <span className="text-orange flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5 text-yellow-500" /> MedLectures PRO (Активен)
                    </span>
                  ) : (
                    <span className="text-neutral-600">
                      Базовый (Free)
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* Strict Locking Toggle */}
            <div className="bg-neutral-50 rounded-item p-4 border border-neutral-100 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-semibold text-xs sm:text-sm text-dark block">
                    Последовательная блокировка лекций
                  </span>
                  <span className="text-[11px] text-neutral-500 block leading-snug mt-0.5">
                    Тест лекции открывается после чтения конспекта; следующая лекция — после сдачи теста.
                  </span>
                </div>

                <button
                  onClick={toggleStrictLocking}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    profile.strictLocking ? 'bg-orange' : 'bg-neutral-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      profile.strictLocking ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Notifications */}
            {profile.notifications && profile.notifications.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark flex items-center justify-between">
                  <span>Уведомления портала:</span>
                  <span className="text-[10px] text-orange lowercase">{profile.notifications.length} событий</span>
                </h4>
                <div className="space-y-1.5 max-h-36 sm:max-h-48 overflow-y-auto">
                  {profile.notifications.map(n => (
                    <div key={n.id} className="p-2.5 rounded-btn bg-neutral-50 border border-neutral-100 flex items-start gap-2.5 text-xs">
                      <span className="w-2 h-2 rounded-full bg-orange mt-1.5 shrink-0" />
                      <div>
                        <p className="font-medium text-dark leading-snug">{n.title}</p>
                        <span className="font-mono-med text-[10px] text-neutral-400 mt-0.5 block">{n.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Subscription & Payment */}
        {activeTab === 'subscription' && (
          <div className="p-5 sm:p-6 lg:p-7 space-y-5">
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
                      Базовый доступ (Free)
                    </h3>
                    <p className="text-xs text-neutral-500 mt-1">
                      Вам доступны вводные лекции. Экзаменационные билеты и углубленные темы требуют подписки Pro.
                    </p>
                  </div>
                  <span className="bg-neutral-200 text-neutral-700 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill">
                    ОГРАНИЧЕН
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-neutral-600">
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span>Доступ ко всем 11 медицинским предметам</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span>Скачивание всех официальных PDF/HTML конспектов</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span>Экзаменационные билеты и тренировка госов</span>
                  </div>
                </div>

                <button
                  onClick={() => openPaymentModal('year')}
                  className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold py-3 min-h-[44px] flex items-center justify-center gap-2 shadow-sm cursor-pointer"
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
          <div className="p-5 sm:p-6 lg:p-7 space-y-5">
            {/* Server Cloud Sync Status / Form */}
            {authToken ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-card p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-xs sm:text-sm text-emerald-950">
                        Облачная сессия активна
                      </h4>
                      <span className="text-[11px] font-mono-med text-emerald-700 block">
                        {profile.email}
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
                      Облачный аккаунт студента
                    </h4>
                    <p className="text-xs text-neutral-500">
                      Войдите или зарегистрируйтесь для синхронизации подписки между телефоном и ПК.
                    </p>
                  </div>
                  <div className="flex rounded-pill bg-neutral-200 p-0.5 text-xs font-mono-med self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setAuthSubMode('login')}
                      className={`px-3 py-1 rounded-pill transition-all ${
                        authSubMode === 'login' ? 'bg-white text-dark shadow-sm font-bold' : 'text-neutral-600'
                      }`}
                    >
                      Вход
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthSubMode('register')}
                      className={`px-3 py-1 rounded-pill transition-all ${
                        authSubMode === 'register' ? 'bg-white text-dark shadow-sm font-bold' : 'text-neutral-600'
                      }`}
                    >
                      Регистрация
                    </button>
                  </div>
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

                {authSubMode === 'login' ? (
                  <form onSubmit={handleServerLogin} className="space-y-3">
                    <div>
                      <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                        Email адрес:
                      </label>
                      <input
                        type="email"
                        required
                        value={authEmail}
                        onChange={e => setAuthEmail(e.target.value)}
                        placeholder="student@med.ru"
                        className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                        Пароль:
                      </label>
                      <input
                        type="password"
                        required
                        value={authPassword}
                        onChange={e => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold py-2.5 min-h-[40px] flex items-center justify-center gap-1.5"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{authLoading ? 'Авторизация...' : 'Войти в облачный аккаунт'}</span>
                    </button>
                  </form>
                ) : (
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
                          value={authEmail}
                          onChange={e => setAuthEmail(e.target.value)}
                          placeholder="ivan@med.ru"
                          className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono-med font-semibold text-neutral-500 uppercase block mb-1">
                          Пароль:
                        </label>
                        <input
                          type="password"
                          required
                          value={authPassword}
                          onChange={e => setAuthPassword(e.target.value)}
                          placeholder="Не менее 6 символов"
                          className="w-full bg-white rounded-pill px-3 py-2 text-xs text-dark border border-neutral-300 focus:outline-none focus:border-orange min-h-[38px]"
                        />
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
                      className="w-full btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-semibold py-2.5 min-h-[40px] flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-orange" />
                      <span>{authLoading ? 'Создание...' : 'Зарегистрировать аккаунт'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {accounts.filter(a => a.id !== 'guest_device').length > 0 && (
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
                    .filter(a => a.id !== 'guest_device')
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

        {/* Footer */}
        <div className="p-4 border-t border-neutral-100 flex items-center justify-between bg-neutral-50 rounded-b-card">
          <span className="text-[11px] text-neutral-400 font-mono-med">
            {isAuthenticated ? `Активен: ${profile.name}` : 'Режим: Гость (без аккаунта)'}
          </span>
          <button
            onClick={() => setIsProfileOpen(false)}
            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium py-2 px-5 min-h-[40px] cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
