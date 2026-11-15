import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Clock,
  Award,
  TrendingUp,
  Activity,
  Smartphone,
  Monitor,
  RefreshCw,
  Download,
  Search,
  Check,
  Copy,
  Calendar,
  CreditCard,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  ShieldCheck,
  ChevronRight,
  FileSpreadsheet
} from 'lucide-react';

interface AnalyticsData {
  generatedAt: string;
  onlineNow: number;
  kpis: {
    totalUsers: number;
    proSubscribers: number;
    freeUsers: number;
    conversionRate: number;
    totalRevenue: number;
    revenueToday: number;
    revenueThisWeek: number;
    usersToday: number;
    usersYesterday: number;
    usersThisHour: number;
    peakHour: string;
    peakHourUsers: number;
    dailyGrowthPercent: number;
    requestsToday: number;
  };
  hourly: Array<{
    hour: string;
    uniqueUsers: number;
    requests: number;
    isCurrentHour: boolean;
  }>;
  daily: Array<{
    date: string;
    dayLabel: string;
    uniqueUsers: number;
    requests: number;
    newUsers: number;
    proSalesCount: number;
    proRevenue: number;
  }>;
  subscriptionTiers: Array<{
    id: string;
    name: string;
    price: number;
    count: number;
    revenue: number;
    percentage: number;
  }>;
  recentTransactions: Array<{
    id: string;
    userName: string;
    userEmail: string;
    university: string;
    faculty: string;
    course: number;
    planTitle: string;
    amount: number;
    currency: string;
    paidAt: string;
    paymentMethod: string;
  }>;
  recentRegistrations: Array<{
    id: string;
    name: string;
    email: string;
    university: string;
    faculty: string;
    course: number;
    group: string;
    subscriptionTier: string;
    createdAt: string;
  }>;
  devices: {
    mobile: number;
    desktop: number;
    mobilePercent: number;
    desktopPercent: number;
  };
}

export const AdminAnalyticsDashboard: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [selectedHour, setSelectedHour] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'sales' | 'registrations'>('sales');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const fetchAnalytics = async (showLoadingState = true) => {
    if (showLoadingState) setLoading(true);
    setIsRefreshing(true);
    setError(null);

    try {
      const token = sessionStorage.getItem('med_admin_token');
      const response = await fetch('/api/admin/analytics', {
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        }
      });

      if (!response.ok) {
        throw new Error(`Ошибка загрузки данных (${response.status})`);
      }

      const resData = await response.json();
      if (resData.success) {
        setData(resData);
        setLastRefreshedAt(new Date());
      } else {
        throw new Error(resData.error || 'Не удалось получить данные аналитики');
      }
    } catch (err: any) {
      console.error('[Analytics Error]', err);
      setError(err.message || 'Ошибка соединения с сервером аналитики');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    // Auto-refresh every 60 seconds
    const interval = setInterval(() => {
      fetchAnalytics(false);
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email).then(() => {
      setCopiedEmail(email);
      setTimeout(() => setCopiedEmail(null), 2000);
    });
  };

  const handleExportCSV = () => {
    if (!data) return;

    let csv = '\uFEFF'; // UTF-8 BOM for Excel
    if (activeTab === 'sales') {
      csv += 'ID транзакции;Имя студента;Email;Вуз;Факультет;Курс;Тариф;Сумма (₽);Способ оплаты;Дата и время\n';
      data.recentTransactions.forEach((tx) => {
        csv += `"${tx.id}";"${tx.userName}";"${tx.userEmail}";"${tx.university}";"${tx.faculty}";"${tx.course}";"${tx.planTitle}";"${tx.amount}";"${tx.paymentMethod}";"${new Date(tx.paidAt).toLocaleString('ru-RU')}"\n`;
      });
    } else {
      csv += 'ID студента;Имя;Email;Вуз;Факультет;Курс;Группа;Тариф;Дата регистрации\n';
      data.recentRegistrations.forEach((reg) => {
        csv += `"${reg.id}";"${reg.name}";"${reg.email}";"${reg.university}";"${reg.faculty}";"${reg.course}";"${reg.group}";"${reg.subscriptionTier === 'premium' ? 'Pro' : 'Базовый'}";"${new Date(reg.createdAt).toLocaleString('ru-RU')}"\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `medlectures_${activeTab}_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Max value for hourly chart scaling
  const maxHourlyUsers = useMemo(() => {
    if (!data?.hourly || data.hourly.length === 0) return 1;
    return Math.max(...data.hourly.map((h) => h.uniqueUsers), 5);
  }, [data]);

  // Max value for daily chart scaling
  const maxDailyUsers = useMemo(() => {
    if (!data?.daily || data.daily.length === 0) return 1;
    return Math.max(...data.daily.map((d) => d.uniqueUsers), 10);
  }, [data]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    if (!data?.recentTransactions) return [];
    if (!searchQuery.trim()) return data.recentTransactions;
    const q = searchQuery.toLowerCase();
    return data.recentTransactions.filter(
      (tx) =>
        tx.userName.toLowerCase().includes(q) ||
        tx.userEmail.toLowerCase().includes(q) ||
        tx.planTitle.toLowerCase().includes(q) ||
        tx.university.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  // Filtered registrations
  const filteredRegistrations = useMemo(() => {
    if (!data?.recentRegistrations) return [];
    if (!searchQuery.trim()) return data.recentRegistrations;
    const q = searchQuery.toLowerCase();
    return data.recentRegistrations.filter(
      (reg) =>
        reg.name.toLowerCase().includes(q) ||
        reg.email.toLowerCase().includes(q) ||
        reg.university.toLowerCase().includes(q) ||
        reg.faculty.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  if (loading && !data) {
    return (
      <div className="bg-white rounded-card p-12 shadow-med-soft border border-neutral-100/60 text-center space-y-4">
        <RefreshCw className="w-8 h-8 text-orange animate-spin mx-auto" />
        <p className="font-mono-med text-sm text-neutral-600">
          Сбор и агрегация аналитики с Nginx и базы данных...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-white rounded-card p-8 shadow-med-soft border border-red-200 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          ✕
        </div>
        <h3 className="font-serif-med text-lg font-bold text-dark">
          Не удалось загрузить дашборд аналитики
        </h3>
        <p className="text-sm text-neutral-600">{error}</p>
        <button
          onClick={() => fetchAnalytics()}
          className="btn-pill bg-dark text-white px-5 py-2.5 text-xs font-mono-med inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Повторить попытку
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Top Banner: Status & Actions */}
      <div className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft border border-neutral-100/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping absolute inset-0 opacity-75" />
            <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 relative" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-med text-xs font-bold uppercase tracking-wider text-dark">
                Прямой мониторинг платформы
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-med bg-emerald-50 text-emerald-700 border border-emerald-200">
                Live
              </span>
            </div>
            <p className="text-xs text-neutral-500">
              Онлайн сейчас:{' '}
              <strong className="text-emerald-600 font-mono-med font-bold">
                {data.onlineNow} {data.onlineNow === 1 ? 'студент' : 'студентов'}
              </strong>{' '}
              • Обновлено: {lastRefreshedAt.toLocaleTimeString('ru-RU')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => fetchAnalytics(false)}
            disabled={isRefreshing}
            className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3.5 border border-neutral-200 shadow-sm transition-all"
            title="Обновить аналитику"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-orange ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Обновление...' : 'Обновить'}</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="btn-pill bg-white hover:bg-neutral-50 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3.5 border border-neutral-300 shadow-sm transition-all"
            title="Экспорт отчета в формате CSV для Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Экспорт CSV</span>
          </button>
        </div>
      </div>

      {/* 6 Primary KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {/* KPI 1: Users Today */}
        <div className="bg-white rounded-card p-4 shadow-med-soft border border-neutral-100/60 flex flex-col justify-between space-y-2 hover:border-orange/30 transition-colors">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="font-mono-med text-[10px] uppercase font-bold tracking-wider">
              Посетители / сутки
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono-med text-dark tracking-tight">
              {data.kpis.usersToday.toLocaleString('ru-RU')}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-mono-med text-neutral-500 mt-0.5">
              {data.kpis.dailyGrowthPercent >= 0 ? (
                <span className="text-emerald-600 flex items-center font-bold">
                  <ArrowUpRight className="w-3 h-3" />
                  +{data.kpis.dailyGrowthPercent}%
                </span>
              ) : (
                <span className="text-neutral-500 flex items-center">
                  <ArrowDownRight className="w-3 h-3" />
                  {data.kpis.dailyGrowthPercent}%
                </span>
              )}
              <span className="text-neutral-400">к вчера ({data.kpis.usersYesterday})</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Users This Hour */}
        <div className="bg-white rounded-card p-4 shadow-med-soft border border-neutral-100/60 flex flex-col justify-between space-y-2 hover:border-orange/30 transition-colors">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="font-mono-med text-[10px] uppercase font-bold tracking-wider">
              В этот час
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange/10 text-orange flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono-med text-dark tracking-tight">
              {data.kpis.usersThisHour.toLocaleString('ru-RU')}
            </div>
            <div className="text-[11px] font-mono-med text-neutral-500 mt-0.5">
              Пик: <strong className="text-dark">{data.kpis.peakHour}</strong> ({data.kpis.peakHourUsers} чел.)
            </div>
          </div>
        </div>

        {/* KPI 3: Pro Subscribers */}
        <div className="bg-white rounded-card p-4 shadow-med-soft border border-neutral-100/60 flex flex-col justify-between space-y-2 hover:border-purple-300 transition-colors">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="font-mono-med text-[10px] uppercase font-bold tracking-wider">
              Купили подписку
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono-med text-purple-700 tracking-tight">
              {data.kpis.proSubscribers}
            </div>
            <div className="text-[11px] font-mono-med text-neutral-500 mt-0.5">
              Конверсия: <strong className="text-emerald-600">{data.kpis.conversionRate}%</strong>
            </div>
          </div>
        </div>

        {/* KPI 4: Total Revenue */}
        <div className="bg-white rounded-card p-4 shadow-med-soft border border-neutral-100/60 flex flex-col justify-between space-y-2 hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="font-mono-med text-[10px] uppercase font-bold tracking-wider">
              Выручка от продаж
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono-med text-emerald-700 tracking-tight">
              {data.kpis.totalRevenue.toLocaleString('ru-RU')} ₽
            </div>
            <div className="text-[11px] font-mono-med text-neutral-500 mt-0.5">
              Сегодня: <strong className="text-dark">+{data.kpis.revenueToday.toLocaleString('ru-RU')} ₽</strong>
            </div>
          </div>
        </div>

        {/* KPI 5: Requests Today */}
        <div className="bg-white rounded-card p-4 shadow-med-soft border border-neutral-100/60 flex flex-col justify-between space-y-2 hover:border-neutral-300 transition-colors">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="font-mono-med text-[10px] uppercase font-bold tracking-wider">
              Запросов сегодня
            </span>
            <div className="w-8 h-8 rounded-lg bg-neutral-100 text-neutral-700 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono-med text-dark tracking-tight">
              {data.kpis.requestsToday.toLocaleString('ru-RU')}
            </div>
            <div className="text-[11px] font-mono-med text-neutral-500 mt-0.5">
              ~{Math.round(data.kpis.requestsToday / Math.max(1, data.kpis.usersToday))} на посетителя
            </div>
          </div>
        </div>

        {/* KPI 6: Devices */}
        <div className="bg-white rounded-card p-4 shadow-med-soft border border-neutral-100/60 flex flex-col justify-between space-y-2 hover:border-neutral-300 transition-colors">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="font-mono-med text-[10px] uppercase font-bold tracking-wider">
              Устройства
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono-med text-dark tracking-tight">
              {data.devices.mobilePercent}%
            </div>
            <div className="text-[11px] font-mono-med text-neutral-500 mt-0.5">
              Смартфоны • ПК: {data.devices.desktopPercent}%
            </div>
          </div>
        </div>
      </div>

      {/* Chart 1: Hourly Activity (24 Hours Today) */}
      <div className="bg-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-med text-[10px] text-orange uppercase font-bold tracking-wider bg-orange/10 px-2 py-0.5 rounded-pill border border-orange/20">
                Почасовой трафик
              </span>
              <span className="text-xs text-neutral-400 font-mono-med">Сегодня, 24 часа</span>
            </div>
            <h3 className="font-serif-med text-lg font-bold text-dark mt-1">
              Количество уникальных пользователей в каждый час суток
            </h3>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono-med text-neutral-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-orange" />
              Текущий час
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-amber-400" />
              Пик посещаемости
            </span>
          </div>
        </div>

        {/* 24-Bar Interactive Chart */}
        <div className="pt-2">
          <div className="h-44 sm:h-52 flex items-end gap-1 sm:gap-2 px-1">
            {data.hourly.map((h) => {
              const heightPercent = Math.max(8, Math.round((h.uniqueUsers / maxHourlyUsers) * 100));
              const isPeak = h.hour === data.kpis.peakHour;
              const isCurrent = h.isCurrentHour;
              const isSelected = selectedHour === h.hour;

              return (
                <div
                  key={h.hour}
                  onClick={() => setSelectedHour(isSelected ? null : h.hour)}
                  className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                >
                  {/* Floating tooltip */}
                  <div
                    className={`absolute -top-12 z-20 bg-dark text-white text-[11px] font-mono-med py-1 px-2 rounded shadow-float whitespace-nowrap pointer-events-none transition-all duration-200 ${
                      isSelected || 'group-hover:opacity-100 group-hover:scale-100'
                    } ${
                      isSelected
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 scale-95'
                    }`}
                  >
                    <strong>{h.hour}</strong>: {h.uniqueUsers} чел. ({h.requests} req)
                  </div>

                  {/* Value on top of bar for significant values */}
                  {h.uniqueUsers > 0 && (
                    <span
                      className={`text-[9px] font-mono-med font-bold mb-1 transition-colors ${
                        isCurrent
                          ? 'text-orange'
                          : isPeak
                          ? 'text-amber-600'
                          : 'text-neutral-400 group-hover:text-dark'
                      }`}
                    >
                      {h.uniqueUsers}
                    </span>
                  )}

                  {/* Bar */}
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full rounded-t transition-all duration-200 ${
                      isCurrent
                        ? 'bg-orange shadow-md shadow-orange/30 ring-2 ring-orange/40'
                        : isPeak
                        ? 'bg-gradient-to-t from-amber-500 to-amber-400 shadow-sm'
                        : isSelected
                        ? 'bg-dark'
                        : 'bg-neutral-200 hover:bg-neutral-300'
                    }`}
                  />

                  {/* X-axis label */}
                  <span
                    className={`text-[9px] sm:text-[10px] font-mono-med mt-2 transition-colors ${
                      isCurrent
                        ? 'text-orange font-bold'
                        : isPeak
                        ? 'text-amber-700 font-bold'
                        : 'text-neutral-400 group-hover:text-dark'
                    }`}
                  >
                    {h.hour.slice(0, 2)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-med text-neutral-400 pt-2 border-t border-neutral-100 mt-2 px-1">
            <span>00:00 (Полночь)</span>
            <span>12:00 (Полдень)</span>
            <span>23:00 (Конец дня)</span>
          </div>
        </div>

        {selectedHour && (() => {
          const item = data.hourly.find((h) => h.hour === selectedHour);
          if (!item) return null;
          return (
            <div className="bg-orange/5 border border-orange/20 rounded-btn p-3 text-xs font-mono-med flex items-center justify-between text-dark">
              <span>
                Выбран час: <strong>{item.hour}</strong> — <strong>{item.uniqueUsers} уникальных студентов</strong>,{' '}
                {item.requests} HTTP-запросов к лекциям и тестам.
              </span>
              <button
                onClick={() => setSelectedHour(null)}
                className="text-neutral-400 hover:text-dark text-[11px]"
              >
                ✕ Снять выбор
              </button>
            </div>
          );
        })()}
      </div>

      {/* Grid: Daily History & Subscription Tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Daily History (14 Days) */}
        <div className="lg:col-span-2 bg-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-med text-[10px] text-blue-700 uppercase font-bold tracking-wider bg-blue-50 px-2 py-0.5 rounded-pill border border-blue-200">
                  История по дням
                </span>
                <span className="text-xs text-neutral-400 font-mono-med">Уникальные студенты в сутки</span>
              </div>
              <h3 className="font-serif-med text-lg font-bold text-dark mt-1">
                Динамика аудитории по суткам
              </h3>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {data.daily.map((d) => {
              const barPercent = Math.max(6, Math.round((d.uniqueUsers / maxDailyUsers) * 100));
              const isToday = d.date === new Date().toISOString().slice(0, 10);

              return (
                <div key={d.date} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono-med">
                    <span className="flex items-center gap-1.5">
                      <strong className={isToday ? 'text-orange font-bold' : 'text-dark'}>
                        {d.dayLabel}
                      </strong>
                      {isToday && (
                        <span className="px-1.5 py-0.2 bg-orange/10 text-orange rounded text-[9px] uppercase font-bold">
                          Сегодня
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-3 text-neutral-500">
                      <span>{d.requests.toLocaleString('ru-RU')} req</span>
                      {d.proSalesCount > 0 && (
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[11px]">
                          +{d.proSalesCount} Pro ({d.proRevenue.toLocaleString('ru-RU')} ₽)
                        </span>
                      )}
                      <strong className="text-dark font-bold w-16 text-right">
                        {d.uniqueUsers.toLocaleString('ru-RU')} чел.
                      </strong>
                    </div>
                  </div>

                  <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${barPercent}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        isToday
                          ? 'bg-gradient-to-r from-orange to-orange-dark'
                          : 'bg-gradient-to-r from-blue-500 to-indigo-600'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 1 Col: Subscription Tiers Breakdown */}
        <div className="bg-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-med text-[10px] text-purple-700 uppercase font-bold tracking-wider bg-purple-50 px-2 py-0.5 rounded-pill border border-purple-200">
                Тарифные планы
              </span>
            </div>
            <h3 className="font-serif-med text-lg font-bold text-dark mt-1">
              Распределение подписок
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Статистика покупок по тарифам MedLectures
            </p>

            <div className="space-y-4 mt-5">
              {data.subscriptionTiers.map((tier) => (
                <div key={tier.id} className="p-3 rounded-btn bg-neutral-50 border border-neutral-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono-med">
                    <span className="font-bold text-dark">{tier.name}</span>
                    <strong className="text-purple-700 font-bold">{tier.count} покупок</strong>
                  </div>
                  <div className="w-full bg-neutral-200 h-2 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.max(4, tier.percentage)}%` }}
                      className="bg-purple-600 h-full rounded-full"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono-med text-neutral-500">
                    <span>Выручка: {tier.revenue.toLocaleString('ru-RU')} ₽</span>
                    <span>{tier.percentage}% от всех продаж</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Average Order Value (AOV) Summary */}
          <div className="mt-4 pt-4 border-t border-neutral-100 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono-med">
              <span className="text-neutral-500">Средний чек (AOV):</span>
              <strong className="text-dark font-bold">
                {data.kpis.proSubscribers > 0
                  ? Math.round(data.kpis.totalRevenue / data.kpis.proSubscribers).toLocaleString('ru-RU')
                  : 0}{' '}
                ₽
              </strong>
            </div>
            <div className="flex items-center justify-between text-xs font-mono-med">
              <span className="text-neutral-500">Всего студентов в базе:</span>
              <strong className="text-dark font-bold">{data.kpis.totalUsers}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Transactions & Registrations Tables */}
      <div className="bg-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('sales')}
              className={`px-3.5 py-1.5 rounded-btn text-xs font-mono-med font-bold transition-all ${
                activeTab === 'sales'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              Оплаты подписок ({data.recentTransactions.length})
            </button>
            <button
              onClick={() => setActiveTab('registrations')}
              className={`px-3.5 py-1.5 rounded-btn text-xs font-mono-med font-bold transition-all ${
                activeTab === 'registrations'
                  ? 'bg-dark text-white shadow-sm'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              Свежие регистрации ({data.recentRegistrations.length})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по имени, email или вузу..."
              className="w-full pl-9 pr-3 py-1.5 rounded-btn text-xs border border-neutral-200 focus:outline-none focus:border-orange bg-neutral-50/50"
            />
          </div>
        </div>

        {activeTab === 'sales' ? (
          <div className="overflow-x-auto">
            {filteredTransactions.length === 0 ? (
              <p className="text-xs text-neutral-400 font-mono-med py-8 text-center">
                Транзакции не найдены
              </p>
            ) : (
              <table className="w-full text-left text-xs font-mono-med">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 uppercase text-[10px]">
                    <th className="py-2.5 px-3">Студент</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Вуз / Курс</th>
                    <th className="py-2.5 px-3">Тариф</th>
                    <th className="py-2.5 px-3">Сумма</th>
                    <th className="py-2.5 px-3">Оплата</th>
                    <th className="py-2.5 px-3">Дата</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-dark">
                        {tx.userName}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-600">
                        <button
                          onClick={() => handleCopyEmail(tx.userEmail)}
                          className="hover:text-orange inline-flex items-center gap-1 group"
                          title="Скопировать email"
                        >
                          <span>{tx.userEmail}</span>
                          {copiedEmail === tx.userEmail ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-neutral-300 group-hover:text-neutral-500" />
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-neutral-600 truncate max-w-[160px]" title={`${tx.university}, ${tx.faculty}, ${tx.course} курс`}>
                        {tx.university} ({tx.course} к.)
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-50 text-purple-700 font-bold border border-purple-200">
                          {tx.planTitle}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700">
                        {tx.amount.toLocaleString('ru-RU')} ₽
                      </td>
                      <td className="py-2.5 px-3 text-neutral-500">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-400 whitespace-nowrap">
                        {new Date(tx.paidAt).toLocaleString('ru-RU', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            {filteredRegistrations.length === 0 ? (
              <p className="text-xs text-neutral-400 font-mono-med py-8 text-center">
                Студенты не найдены
              </p>
            ) : (
              <table className="w-full text-left text-xs font-mono-med">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 uppercase text-[10px]">
                    <th className="py-2.5 px-3">Имя студента</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Университет</th>
                    <th className="py-2.5 px-3">Курс / Группа</th>
                    <th className="py-2.5 px-3">Статус</th>
                    <th className="py-2.5 px-3">Дата регистрации</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-dark">
                        {reg.name}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-600">
                        <button
                          onClick={() => handleCopyEmail(reg.email)}
                          className="hover:text-orange inline-flex items-center gap-1 group"
                          title="Скопировать email"
                        >
                          <span>{reg.email}</span>
                          {copiedEmail === reg.email ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-neutral-300 group-hover:text-neutral-500" />
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-neutral-600 truncate max-w-[200px]" title={reg.university}>
                        {reg.university}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-600">
                        {reg.course} курс ({reg.group || '—'})
                      </td>
                      <td className="py-2.5 px-3">
                        {reg.subscriptionTier === 'premium' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-50 text-purple-700 font-bold border border-purple-200">
                            Pro
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-neutral-100 text-neutral-600 border border-neutral-200">
                            Базовый
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-400 whitespace-nowrap">
                        {new Date(reg.createdAt).toLocaleString('ru-RU', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
