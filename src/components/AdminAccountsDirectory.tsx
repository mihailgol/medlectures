import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Search,
  Download,
  Filter,
  Eye,
  EyeOff,
  UserCheck,
  ShieldCheck,
  ShieldAlert,
  Send,
  Globe,
  GraduationCap,
  Calendar,
  Clock,
  Award,
  CreditCard,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  BookOpen,
  FileText,
  Lock,
  RefreshCw,
  X,
  UserPlus,
  ArrowUpDown,
  Building,
  Key,
  Receipt
} from 'lucide-react';

export interface AccountItem {
  id: string;
  name: string;
  email: string;
  telegramUsername?: string;
  authProvider: 'telegram' | 'vk' | 'email';
  university: string;
  faculty: string;
  course: number;
  group: string;
  createdAt: string;
  createdAtMsk: string;
  lastLogin: string | null;
  lastLoginMsk: string;
  subscriptionTier: string;
  subscriptionPlan: string;
  subscriptionExpiresAt: string | null;
  subscriptionExpiresAtMsk: string | null;
  quizzesPassedCount: number;
  lecturesReadCount: number;
  avgScore: number;
  paymentsCount: number;
  paymentsSum: number;
  isInternal: boolean;
  internalSubtype: string | null;
}

interface AccountsKpis {
  totalAccounts: number;
  new7d: number;
  new30d: number;
  withActiveSub: number;
  withoutSub: number;
  active7d: number;
  internalCount: number;
}

interface GrowthPoint {
  date: string;
  newUsers: number;
  cumulativeUsers: number;
}

interface AccountsFunnel {
  registered: number;
  openedLecture: number;
  passedQuiz: number;
  paid: number;
  pctOpenedLecture: number;
  pctPassedQuiz: number;
  pctPaid: number;
}

interface AdminAccountsDirectoryProps {
  includeInternal: boolean;
  onToggleInternal?: (val: boolean) => void;
}

export const AdminAccountsDirectory: React.FC<AdminAccountsDirectoryProps> = ({
  includeInternal,
  onToggleInternal
}) => {
  // Data state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [kpis, setKpis] = useState<AccountsKpis | null>(null);
  const [growthCurve, setGrowthCurve] = useState<GrowthPoint[]>([]);
  const [funnel, setFunnel] = useState<AccountsFunnel | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filters & Pagination State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [authFilter, setAuthFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [quickFilter, setQuickFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Security / Privacy: Unmasked emails cache
  const [unmaskedEmails, setUnmaskedEmails] = useState<Record<string, boolean>>({});

  // Modals state
  const [selectedAccount, setSelectedAccount] = useState<any | null>(null);
  const [accountCardLoading, setAccountCardLoading] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  // Grant access form inside modal
  const [showGrantForm, setShowGrantForm] = useState(false);
  const [grantPlan, setGrantPlan] = useState<'month' | 'semester' | 'year' | 'lifetime'>('semester');
  const [grantReason, setGrantReason] = useState('');
  const [grantSubmitting, setGrantSubmitting] = useState(false);

  // Mark internal form inside modal
  const [showInternalForm, setShowInternalForm] = useState(false);
  const [internalSubtype, setInternalSubtype] = useState<'employee' | 'test' | 'developer'>('employee');
  const [internalReason, setInternalReason] = useState('');
  const [internalSubmitting, setInternalSubmitting] = useState(false);

  // Fetch Accounts with filters
  const fetchAccounts = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(limit));
      if (search.trim()) params.set('search', search.trim());
      if (tierFilter !== 'all') params.set('tier', tierFilter);
      if (authFilter !== 'all') params.set('authMethod', authFilter);
      if (courseFilter !== 'all') params.set('course', courseFilter);
      if (quickFilter) params.set('quickFilter', quickFilter);
      params.set('sortBy', sortBy);
      params.set('sortDir', sortDir);
      params.set('includeInternal', includeInternal ? 'true' : 'false');

      const res = await fetch(`/api/admin/accounts?${params.toString()}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        }
      });

      if (!res.ok) throw new Error(`Ошибка загрузки реестра (${res.status})`);
      const data = await res.json();
      if (data.success) {
        setAccounts(data.accounts || []);
        setKpis(data.kpis || null);
        setGrowthCurve(data.growthCurve || []);
        setFunnel(data.funnel || null);
        setTotalCount(data.totalCount || 0);
        setTotalPages(data.totalPages || 1);
      } else {
        throw new Error(data.error || 'Не удалось загрузить реестр аккаунтов');
      }
    } catch (err: any) {
      console.error('[Admin Accounts Error]', err);
      setError(err.message || 'Ошибка соединения');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, tierFilter, authFilter, courseFilter, quickFilter, sortBy, sortDir, includeInternal]);

  // Load on mount and when filter criteria change
  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // Handle email unmask with audit logging
  const handleToggleUnmask = async (userId: string, email: string) => {
    if (unmaskedEmails[userId]) {
      setUnmaskedEmails(prev => ({ ...prev, [userId]: false }));
      return;
    }

    try {
      const token = sessionStorage.getItem('med_admin_token');
      // Inform server to record unmask action in audit log
      await fetch('/api/admin/audit-log/unmask-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ userId, email })
      });
      setUnmaskedEmails(prev => ({ ...prev, [userId]: true }));
    } catch (err) {
      console.error('[Unmask Email Log Error]', err);
      setUnmaskedEmails(prev => ({ ...prev, [userId]: true }));
    }
  };

  // Mask helper: ka***@gmail.com
  const maskEmail = (email: string) => {
    if (!email) return '—';
    const parts = email.split('@');
    if (parts.length !== 2) return email;
    const name = parts[0];
    const domain = parts[1];
    const masked = name.length > 2 ? `${name.slice(0, 2)}***${name.slice(-1)}` : `${name}***`;
    return `${masked}@${domain}`;
  };

  // Open Full Account Card Modal
  const handleOpenAccountCard = async (userId: string) => {
    setAccountCardLoading(true);
    setSelectedAccount(null);
    setShowGrantForm(false);
    setShowInternalForm(false);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch(`/api/admin/accounts/${userId}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        }
      });
      if (!res.ok) throw new Error('Ошибка загрузки карточки пользователя');
      const data = await res.json();
      if (data.success && data.user) {
        setSelectedAccount(data.user);
      }
    } catch (err: any) {
      alert('Ошибка: ' + (err.message || 'Не удалось открыть профиль'));
    } finally {
      setAccountCardLoading(false);
    }
  };

  // Handle Grant Access Submission
  const handleGrantAccessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    if (!grantReason.trim()) {
      alert('Пожалуйста, обязательно укажите причину/обоснование выдачи доступа');
      return;
    }
    setGrantSubmitting(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch(`/api/admin/accounts/${selectedAccount.id}/grant-access`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          plan: grantPlan,
          reason: grantReason.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('Доступ успешно предоставлен! Данные обновлены.');
        setShowGrantForm(false);
        setGrantReason('');
        handleOpenAccountCard(selectedAccount.id);
        fetchAccounts(false);
      } else {
        alert('Ошибка: ' + (data.error || 'Не удалось предоставить доступ'));
      }
    } catch (err: any) {
      alert('Сетевая ошибка: ' + err.message);
    } finally {
      setGrantSubmitting(false);
    }
  };

  // Handle Mark as Internal Submission
  const handleMarkInternalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    setInternalSubmitting(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch(`/api/admin/accounts/${selectedAccount.id}/mark-internal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          isInternal: !selectedAccount.isInternal,
          internalSubtype,
          reason: internalReason.trim() || 'Разметка администратором'
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('Статус внутреннего аккаунта обновлён!');
        setShowInternalForm(false);
        setInternalReason('');
        handleOpenAccountCard(selectedAccount.id);
        fetchAccounts(false);
      } else {
        alert('Ошибка: ' + (data.error || 'Не удалось обновить статус'));
      }
    } catch (err: any) {
      alert('Сетевая ошибка: ' + err.message);
    } finally {
      setInternalSubmitting(false);
    }
  };

  // Export Accounts CSV
  const handleExportAccountsCsv = async () => {
    setIsExportingCsv(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (tierFilter !== 'all') params.set('tier', tierFilter);
      if (authFilter !== 'all') params.set('authMethod', authFilter);
      if (courseFilter !== 'all') params.set('course', courseFilter);
      if (quickFilter) params.set('quickFilter', quickFilter);
      params.set('includeInternal', includeInternal ? 'true' : 'false');

      const res = await fetch(`/api/admin/accounts-export/csv?${params.toString()}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        }
      });
      if (!res.ok) throw new Error('Ошибка экспорта CSV аккаунтов');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medlectures_registered_accounts_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Ошибка экспорта: ' + (err.message || 'Ошибка'));
    } finally {
      setIsExportingCsv(false);
    }
  };

  // Column sort toggler
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('desc');
    }
    setPage(1);
  };

  // Max value in growth curve for scaling chart
  const maxGrowth = Math.max(...growthCurve.map(g => g.cumulativeUsers), 10);
  const maxDailyReg = Math.max(...growthCurve.map(g => g.newUsers), 5);

  return (
    <div className="space-y-6">
      {/* 1. Top 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Accounts */}
        <div className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Всего студентов</span>
            <Users className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <span className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100 block">
            {kpis?.totalAccounts || 0}
          </span>
          <div className="text-[11px] text-zinc-400">
            +{kpis?.new7d || 0} за 7д · +{kpis?.new30d || 0} за 30д
          </div>
        </div>

        {/* Active Pro */}
        <div className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Активные Pro</span>
            <UserCheck className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <span className="text-xl sm:text-2xl font-bold text-purple-600 dark:text-purple-400 block">
            {kpis?.withActiveSub || 0}
          </span>
          <div className="text-[11px] text-zinc-400">
            {kpis?.totalAccounts ? Math.round((kpis.withActiveSub / kpis.totalAccounts) * 100) : 0}% от базы
          </div>
        </div>

        {/* FREE without sub */}
        <div className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Без подписки (FREE)</span>
            <Lock className="w-3.5 h-3.5 text-zinc-400" />
          </div>
          <span className="text-xl sm:text-2xl font-bold text-zinc-700 dark:text-zinc-300 block">
            {kpis?.withoutSub || 0}
          </span>
          <div className="text-[11px] text-zinc-400">
            Потенциал допродажи
          </div>
        </div>

        {/* Active 7d */}
        <div className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Активны за 7д</span>
            <Clock className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <span className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 block">
            {kpis?.active7d || 0}
          </span>
          <div className="text-[11px] text-zinc-400">
            Заходили на этой неделе
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Конверсия базы</span>
            <TrendingUp className="w-3.5 h-3.5 text-orange" />
          </div>
          <span className="text-xl sm:text-2xl font-bold text-orange block">
            {funnel?.pctPaid || 0}%
          </span>
          <div className="text-[11px] text-zinc-400">
            {funnel?.paid || 0} совершили оплату
          </div>
        </div>

        {/* Internal accounts */}
        <div className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Служебные аккаунты</span>
            <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <span className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400 block">
            {kpis?.internalCount || 0}
          </span>
          <div className="text-[11px] text-zinc-400">
            {includeInternal ? 'Включены в таблицу' : 'Исключены из выручки'}
          </div>
        </div>
      </div>

      {/* 2. Registration Growth Chart & User Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Growth Curve */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <TrendingUp className="w-4 h-4 text-orange mr-2" />
                <span>Динамика регистраций и рост пользовательской базы</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Новые регистрации в день (столбики) и накопленный итог базы
              </p>
            </div>
          </div>

          {growthCurve.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-400">
              Нет данных динамики регистраций
            </div>
          ) : (
            <div className="overflow-x-auto pb-3 pt-4">
              <div className="min-w-[480px] h-48 relative flex items-end justify-between gap-1 px-2 border-b border-zinc-200 dark:border-zinc-800">
                {growthCurve.map((point, idx) => {
                  const barH = Math.max(4, Math.round((point.newUsers / maxDailyReg) * 120));
                  return (
                    <div
                      key={point.date}
                      className="flex-1 flex flex-col items-center justify-end h-full relative group cursor-pointer"
                      title={`${point.date}: +${point.newUsers} новых, всего в базе: ${point.cumulativeUsers}`}
                    >
                      <div
                        style={{ height: `${barH}px` }}
                        className="w-full max-w-[12px] bg-orange/70 hover:bg-orange rounded-t-sm transition-colors"
                      />
                      <span className="text-[9px] text-zinc-400 mt-1 font-mono whitespace-nowrap rotate-[-45deg] origin-top-left h-8">
                        {idx % Math.max(1, Math.ceil(growthCurve.length / 10)) === 0 ? point.date.slice(5) : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* User Conversion Funnel */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
              <Award className="w-4 h-4 text-purple-500 mr-2" />
              <span>Воронка пути студента на платформе</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Конверсия: Регистрация → Открытие лекции → Сдача теста → Оплата Pro
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {/* Step 1: Registered */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-zinc-700 dark:text-zinc-300">1. Зарегистрировались на medlectures.ru</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">{funnel?.registered || 0} чел. (100%)</span>
              </div>
              <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full w-full"></div>
              </div>
            </div>

            {/* Step 2: Opened Lecture */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-zinc-700 dark:text-zinc-300">2. Открыли лекцию или конспект</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">{funnel?.openedLecture || 0} чел. ({funnel?.pctOpenedLecture || 0}%)</span>
              </div>
              <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${funnel?.pctOpenedLecture || 0}%` }}
                  className="h-full bg-indigo-500 rounded-full transition-all"
                ></div>
              </div>
            </div>

            {/* Step 3: Passed Quiz */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-zinc-700 dark:text-zinc-300">3. Прошли проверочный тест / экзамен</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">{funnel?.passedQuiz || 0} чел. ({funnel?.pctPassedQuiz || 0}%)</span>
              </div>
              <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${funnel?.pctPassedQuiz || 0}%` }}
                  className="h-full bg-purple-500 rounded-full transition-all"
                ></div>
              </div>
            </div>

            {/* Step 4: Paid */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-zinc-700 dark:text-zinc-300">4. Оплатили подписку Pro (Robokassa)</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{funnel?.paid || 0} чел. ({funnel?.pctPaid || 0}%)</span>
              </div>
              <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${funnel?.pctPaid || 0}%` }}
                  className="h-full bg-emerald-500 rounded-full transition-all"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Поиск по имени, email или Telegram..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-orange/30"
            />
          </div>

          {/* Quick Actions */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => fetchAccounts()}
              disabled={loading}
              className="p-2 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer"
              title="Обновить реестр"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={handleExportAccountsCsv}
              disabled={isExportingCsv}
              className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 rounded-xl text-xs font-bold transition-all shadow-sm inline-flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingCsv ? 'Экспорт...' : 'Экспорт базы (CSV)'}</span>
            </button>
          </div>
        </div>

        {/* Dropdown Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
          {/* Tier Filter */}
          <select
            value={tierFilter}
            onChange={e => {
              setTierFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-700 dark:text-zinc-300 font-medium"
          >
            <option value="all">Все тарифы</option>
            <option value="pro">Только с подпиской Pro</option>
            <option value="free">Только FREE (без подписки)</option>
            <option value="lifetime">Тариф «Навсегда» (Вечные)</option>
            <option value="year">Тариф «Год»</option>
            <option value="semester">Тариф «Семестр»</option>
            <option value="refunded">С оформленным возвратом</option>
          </select>

          {/* Auth Method Filter */}
          <select
            value={authFilter}
            onChange={e => {
              setAuthFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-700 dark:text-zinc-300 font-medium"
          >
            <option value="all">Все способы входа</option>
            <option value="telegram">Только Telegram</option>
            <option value="vk">Только ВКонтакте</option>
            <option value="email">По логину и паролю (Email)</option>
          </select>

          {/* Course Filter */}
          <select
            value={courseFilter}
            onChange={e => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-700 dark:text-zinc-300 font-medium"
          >
            <option value="all">Все курсы</option>
            <option value="1">1 курс</option>
            <option value="2">2 курс</option>
            <option value="3">3 курс</option>
            <option value="4">4 курс</option>
            <option value="5">5 курс</option>
            <option value="6">6 курс</option>
          </select>

          {/* Limit / per page */}
          <select
            value={limit}
            onChange={e => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-700 dark:text-zinc-300 font-medium"
          >
            <option value={25}>Показывать по 25</option>
            <option value={50}>Показывать по 50</option>
            <option value={100}>Показывать по 100</option>
          </select>
        </div>

        {/* Quick Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800">
          <span className="text-[11px] font-semibold text-zinc-400 mr-1">Быстрые выборки:</span>
          {[
            { id: '', label: 'Все' },
            { id: 'notBought', label: 'Зарегистрированы, но не покупали' },
            { id: 'inactive14', label: 'Не заходили > 14 дней' },
            { id: 'expiring30', label: 'Подписка истекает в 30 дней' },
            { id: 'onlyInternal', label: 'Только служебные аккаунты' }
          ].map(chip => (
            <button
              key={chip.id}
              onClick={() => {
                setQuickFilter(chip.id);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                quickFilter === chip.id
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold'
                  : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Accounts Table */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Список зарегистрированных аккаунтов (найдено {totalCount})
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Email маскирован по 152-ФЗ РФ. Нажмите на иконку глаза для раскрытия с записью в аудит-лог
            </p>
          </div>

          {/* Pagination Controls Top */}
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-zinc-400">
              Стр. {page} из {totalPages || 1}
            </span>
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                <th className="py-3 px-3.5 cursor-pointer" onClick={() => handleSort('name')}>
                  <div className="flex items-center space-x-1">
                    <span>Имя студента</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3">E-mail</th>
                <th className="py-3 px-3">Вход</th>
                <th className="py-3 px-3">ВУЗ / Курс</th>
                <th className="py-3 px-3 cursor-pointer" onClick={() => handleSort('createdAt')}>
                  <div className="flex items-center space-x-1">
                    <span>Регистрация</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3 cursor-pointer" onClick={() => handleSort('lastLogin')}>
                  <div className="flex items-center space-x-1">
                    <span>Последний вход</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3">Тариф / Статус</th>
                <th className="py-3 px-3">Доступ до</th>
                <th className="py-3 px-3 cursor-pointer" onClick={() => handleSort('quizzesPassedCount')}>
                  <div className="flex items-center space-x-1">
                    <span>Успеваемость</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3 cursor-pointer" onClick={() => handleSort('paymentsSum')}>
                  <div className="flex items-center space-x-1">
                    <span>Оплаты (₽)</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3 text-right">Карточка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-xs text-zinc-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-orange" />
                    <span>Загрузка списка аккаунтов...</span>
                  </td>
                </tr>
              ) : accounts.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-xs text-zinc-400">
                    Аккаунты не найдены по заданным фильтрам
                  </td>
                </tr>
              ) : (
                accounts.map(acc => {
                  const isPro = Boolean((acc as any).isPro) || acc.subscriptionTier === 'pro' || acc.subscriptionTier === 'premium';
                  const isRevealed = unmaskedEmails[acc.id];
                  const emailDisplay = isRevealed ? acc.email : maskEmail(acc.email);

                  return (
                    <tr
                      key={acc.id}
                      className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer group whitespace-nowrap"
                    >
                      {/* Name */}
                      <td
                        className="py-3 px-3.5 font-bold text-zinc-900 dark:text-zinc-100"
                        onClick={() => handleOpenAccountCard(acc.id)}
                      >
                        <div className="flex items-center space-x-1.5">
                          <span>{acc.name}</span>
                          {acc.isInternal && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              Служебный
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Email + Unmask Toggle */}
                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono text-zinc-600 dark:text-zinc-400 text-[11px]">
                            {emailDisplay}
                          </span>
                          {acc.email && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleUnmask(acc.id, acc.email);
                              }}
                              className="text-zinc-400 hover:text-orange transition-colors p-0.5 cursor-pointer"
                              title={isRevealed ? 'Скрыть email' : 'Показать полный email (фиксация в аудит-логе)'}
                            >
                              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Auth Provider */}
                      <td className="py-3 px-3" onClick={() => handleOpenAccountCard(acc.id)}>
                        {acc.authProvider === 'telegram' ? (
                          <div className="flex items-center space-x-1 text-sky-600 dark:text-sky-400">
                            <Send className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-medium text-[11px] truncate max-w-[120px]">
                              {acc.telegramUsername ? `@${acc.telegramUsername}` : 'Telegram'}
                            </span>
                          </div>
                        ) : acc.authProvider === 'vk' ? (
                          <div className="flex items-center space-x-1 text-blue-600 dark:text-blue-400">
                            <Globe className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-medium text-[11px]">VK ID</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1 text-zinc-500">
                            <Key className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-[11px]">Email/Пароль</span>
                          </div>
                        )}
                      </td>

                      {/* University & Course */}
                      <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400" onClick={() => handleOpenAccountCard(acc.id)}>
                        <span className="font-medium truncate max-w-[150px] block" title={acc.university}>
                          {acc.university.replace('Северо-Западный государственный медицинский университет', 'СЗГМУ')} · {acc.course} курс
                        </span>
                      </td>

                      {/* Registration Date */}
                      <td className="py-3 px-3 text-zinc-500" onClick={() => handleOpenAccountCard(acc.id)}>
                        {acc.createdAtMsk || acc.createdAt?.slice(0, 10)}
                      </td>

                      {/* Last Login */}
                      <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400" onClick={() => handleOpenAccountCard(acc.id)}>
                        {acc.lastLoginMsk || 'Не заходил'}
                      </td>

                      {/* Tariff / Status Badge */}
                      <td className="py-3 px-3" onClick={() => handleOpenAccountCard(acc.id)}>
                        {isPro ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            ПРО {acc.subscriptionPlan === 'lifetime' ? 'Вечный' : acc.subscriptionPlan === 'year' ? 'Год' : acc.subscriptionPlan === 'month' ? 'Месяц' : 'Семестр'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                            FREE (Базовый)
                          </span>
                        )}
                      </td>

                      {/* Access Expiration */}
                      <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400" onClick={() => handleOpenAccountCard(acc.id)}>
                        {isPro
                          ? acc.subscriptionPlan === 'lifetime'
                            ? 'Бессрочно'
                            : acc.subscriptionExpiresAtMsk
                              ? acc.subscriptionExpiresAtMsk.split(' ')[0]
                              : 'Бессрочно'
                          : '—'}
                      </td>

                      {/* Academic Activity */}
                      <td className="py-3 px-3" onClick={() => handleOpenAccountCard(acc.id)}>
                        <div className="text-[11px] space-y-0.5">
                          <span className="font-medium text-zinc-800 dark:text-zinc-200">
                            Тесты: {acc.quizzesPassedCount} · Лекции: {acc.lecturesReadCount}
                          </span>
                          {acc.avgScore > 0 && (
                            <span className="block text-zinc-400 text-[10px]">
                              Ср. балл: <b>{acc.avgScore}%</b>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Payments */}
                      <td className="py-3 px-3 font-semibold" onClick={() => handleOpenAccountCard(acc.id)}>
                        {acc.paymentsCount > 0 ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            {acc.paymentsCount} ({acc.paymentsSum.toLocaleString('ru-RU')} ₽)
                          </span>
                        ) : (
                          <span className="text-zinc-400">0 ₽</span>
                        )}
                      </td>

                      {/* Card Action */}
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenAccountCard(acc.id)}
                          className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Открыть
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls Bottom */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
          <span className="text-zinc-500">
            Показано {accounts.length} из {totalCount} аккаунтов (страница {page} из {totalPages || 1})
          </span>

          <div className="flex items-center space-x-1.5 self-end sm:self-auto">
            <button
              disabled={page <= 1}
              onClick={() => setPage(1)}
              className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer font-medium"
            >
              Первая
            </button>
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer font-medium"
            >
              Назад
            </button>
            <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 font-bold rounded-lg">
              {page}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer font-medium"
            >
              Вперёд
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(totalPages)}
              className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 disabled:opacity-30 cursor-pointer font-medium"
            >
              Последняя
            </button>
          </div>
        </div>
      </div>

      {/* 5. Account Card Modal */}
      {selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl space-y-5 p-5 sm:p-6 text-zinc-900 dark:text-zinc-100">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <div className="flex items-center space-x-2 flex-wrap">
                  <h3 className="text-lg font-bold">
                    {selectedAccount.name || 'Студент'}
                  </h3>
                  {(selectedAccount.isPro || selectedAccount.subscriptionTier === 'pro' || selectedAccount.subscriptionTier === 'premium') ? (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
                      ПРО Доступ ({selectedAccount.subscriptionPlan === 'lifetime' ? 'Вечный' : selectedAccount.subscriptionPlan === 'year' ? 'Год' : selectedAccount.subscriptionPlan === 'month' ? 'Месяц' : 'Семестр'})
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                      FREE (Базовый)
                    </span>
                  )}
                  {selectedAccount.isInternal && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      Служебный ({selectedAccount.internalSubtype || 'сотрудник'})
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  ID: <span className="font-mono">{selectedAccount.id}</span> · Регистрация: {selectedAccount.createdAt ? new Date(selectedAccount.createdAt).toLocaleString('ru-RU') : '—'}
                </p>
              </div>

              <button
                onClick={() => setSelectedAccount(null)}
                className="p-1.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Overview Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <div>
                <span className="text-zinc-400 block font-semibold">Контакты и авторизация:</span>
                <span className="font-medium text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  Email: <b>{selectedAccount.email || 'Не указан'}</b>
                </span>
                {selectedAccount.telegramUsername && (
                  <span className="text-sky-600 dark:text-sky-400 font-medium block mt-0.5">
                    Telegram: @{selectedAccount.telegramUsername} (ID: {selectedAccount.telegramId || '—'})
                  </span>
                )}
                {selectedAccount.vkId && (
                  <span className="text-blue-600 dark:text-blue-400 font-medium block mt-0.5">
                    VK ID: {selectedAccount.vkId}
                  </span>
                )}
              </div>

              <div>
                <span className="text-zinc-400 block font-semibold">Обучение в медицинском ВУЗе:</span>
                <span className="font-medium text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {selectedAccount.university || 'СЗГМУ им. И.И. Мечникова'}
                </span>
                <span className="text-zinc-500 block mt-0.5">
                  Факультет: {selectedAccount.faculty || 'Лечебное дело'} · {selectedAccount.course || 2} курс (группа {selectedAccount.group || '—'})
                </span>
                <span className="text-zinc-500 block mt-0.5">
                  Последний вход: <b>{selectedAccount.lastLogin ? new Date(selectedAccount.lastLogin).toLocaleString('ru-RU') : 'Не заходил'}</b>
                </span>
              </div>
            </div>

            {/* Academic Activity & PDF Annotations */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center">
                <BookOpen className="w-3.5 h-3.5 mr-1.5 text-orange" />
                <span>Успеваемость, тесты и пометки в PDF-ридере</span>
              </h4>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 block">
                    {Object.keys(selectedAccount.completedQuizzes || {}).length}
                  </span>
                  <span className="text-[11px] text-zinc-400">Тестов сдано</span>
                </div>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 block">
                    {(selectedAccount.viewedNotes || []).length}
                  </span>
                  <span className="text-[11px] text-zinc-400">Лекций изучено</span>
                </div>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <span className="text-lg font-bold text-purple-600 dark:text-purple-400 block">
                    {selectedAccount.personalNotesCount ?? 0}
                  </span>
                  <span className="text-[11px] text-zinc-400">Пометок в PDF</span>
                </div>
              </div>
            </div>

            {/* Payment History via Robokassa */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center">
                <Receipt className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
                <span>История платежей Robokassa</span>
              </h4>
              {(!selectedAccount.paymentHistory || selectedAccount.paymentHistory.length === 0) ? (
                <p className="text-xs text-zinc-400 py-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl text-center">
                  Платежей не зафиксировано (FREE доступ)
                </p>
              ) : (
                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-zinc-50 dark:bg-zinc-800 text-[10px] uppercase font-bold text-zinc-500">
                      <tr>
                        <th className="py-2 px-3">Дата</th>
                        <th className="py-2 px-3">Сумма</th>
                        <th className="py-2 px-3">Тариф</th>
                        <th className="py-2 px-3">Номер инвойса / Чека</th>
                        <th className="py-2 px-3">Статус</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {selectedAccount.paymentHistory.map((p: any, idx: number) => (
                        <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                          <td className="py-2 px-3 text-zinc-600 dark:text-zinc-400">
                            {(p.date || p.paidAt) ? new Date(p.date || p.paidAt).toLocaleString('ru-RU') : '—'}
                          </td>
                          <td className="py-2 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                            {(p.amount || 0).toLocaleString('ru-RU')} ₽
                          </td>
                          <td className="py-2 px-3 font-medium">
                            {p.planTitle || p.plan || p.planId || 'Pro'}
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px] text-zinc-500">
                            Inv #{p.invId || p.orderId || '—'}
                          </td>
                          <td className="py-2 px-3">
                            {(p.status === 'confirmed' || (!p.status && !p.refund)) ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                Оплачен
                              </span>
                            ) : p.status === 'refunded' || p.refund ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                                Возврат
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-100 text-zinc-600">
                                {p.status || 'В обработке'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Administrator Actions */}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block">
                Действия администратора
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGrantForm(prev => !prev)}
                  className="px-3 py-1.5 bg-orange hover:bg-orange-600 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Выдать доступ Pro</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInternalForm(prev => !prev)}
                  className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{selectedAccount.isInternal ? 'Убрать статус служебного' : 'Отметить как служебный'}</span>
                </button>
              </div>

              {/* Grant Access Inline Form */}
              {showGrantForm && (
                <form onSubmit={handleGrantAccessSubmit} className="p-4 bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/40 rounded-xl space-y-3 text-xs">
                  <div className="font-bold text-orange-900 dark:text-orange-300">
                    Ручная выдача подписки (без кассы Robokassa)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold block mb-1 text-zinc-700 dark:text-zinc-300">Тариф доступа:</label>
                      <select
                        value={grantPlan}
                        onChange={e => setGrantPlan(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                      >
                        <option value="month">ПРО Месяц (30 дней, ручная выдача)</option>
                        <option value="semester">ПРО Семестр (4 мес · 890 ₽)</option>
                        <option value="year">ПРО Учебный Год (12 мес · 1 790 ₽)</option>
                        <option value="lifetime">ПРО Бессрочно (навсегда · 2 990 ₽)</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold block mb-1 text-zinc-700 dark:text-zinc-300">Обоснование / Причина (обязательно):</label>
                      <input
                        type="text"
                        required
                        value={grantReason}
                        onChange={e => setGrantReason(e.target.value)}
                        placeholder="Победитель олимпиады, слушатель курса..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowGrantForm(false)}
                      className="px-3 py-1 rounded-lg text-zinc-500 font-semibold cursor-pointer"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      disabled={grantSubmitting}
                      className="px-3 py-1 bg-orange text-white font-bold rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {grantSubmitting ? 'Сохранение...' : 'Подтвердить выдачу'}
                    </button>
                  </div>
                </form>
              )}

              {/* Mark Internal Inline Form */}
              {showInternalForm && (
                <form onSubmit={handleMarkInternalSubmit} className="p-4 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl space-y-3 text-xs">
                  <div className="font-bold text-amber-900 dark:text-amber-300">
                    Настройка статуса служебного аккаунта
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold block mb-1 text-zinc-700 dark:text-zinc-300">Подтип аккаунта:</label>
                      <select
                        value={internalSubtype}
                        onChange={e => setInternalSubtype(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                      >
                        <option value="employee">Сотрудник / Преподаватель СЗГМУ</option>
                        <option value="test">Тестовый аккаунт</option>
                        <option value="developer">Разработчик платформы</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold block mb-1 text-zinc-700 dark:text-zinc-300">Примечание:</label>
                      <input
                        type="text"
                        value={internalReason}
                        onChange={e => setInternalReason(e.target.value)}
                        placeholder="Для тестирования онлайн-ридера..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowInternalForm(false)}
                      className="px-3 py-1 rounded-lg text-zinc-500 font-semibold cursor-pointer"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      disabled={internalSubmitting}
                      className="px-3 py-1 bg-amber-600 text-white font-bold rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {internalSubmitting ? 'Сохранение...' : 'Обновить статус'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAccount(null)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
