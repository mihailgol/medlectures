import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Calendar,
  Download,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Smartphone,
  Monitor,
  Send,
  Globe,
  Clock,
  Users,
  CreditCard,
  UserPlus,
  Zap,
  Info,
  X,
  ChevronRight,
  Shield,
  Layers
} from 'lucide-react';

export interface DailyHistoryItem {
  date: string;
  dayLabel: string;
  dayOfWeek: string;
  isEstimated?: boolean;
  uniqueVisitors: number;
  humanVisitors?: number;
  botVisitors?: number;
  totalVisitors?: number;
  requests: number;
  humanRequests?: number;
  botRequests?: number;
  totalRequests?: number;
  requestsPerVisitor: number;
  newRegistrations: number;
  paymentsCount: number;
  paymentsSum: number;
  peakOnline: number;
  isAnomaly: boolean;
  anomalyReason: string;
  hourlyDistribution?: Array<{ hour: string; visitors: number; requests: number }>;
  devices?: {
    mobile: number;
    desktop: number;
    mobilePercent: number;
    desktopPercent: number;
  };
  sources?: Array<{ source: string; visits: number; percentage: number }>;
  topPages?: Array<{ path: string; hits: number }>;
  topIps?: Array<{ ip: string; hits: number; isBot: boolean }>;
}

export interface AnalyticsComparison {
  periodVisitors: number;
  maxDailyVisitors?: number;
  activeOperationalDays?: number;
  prevPeriodVisitors: number;
  visitorsDeltaPct: number;
  periodRequests: number;
  prevPeriodRequests: number;
  requestsDeltaPct: number;
  sameDow: {
    currentDay: string;
    currentDayLabel: string;
    currentDayVisitors: number;
    prevWeekSameDay: string;
    prevWeekSameDayLabel: string;
    prevWeekSameDayVisitors: number;
    isPartialDay?: boolean;
    comparedUpToHour?: string | null;
    dowDeltaPct: number;
  } | null;
}

interface AdminDailyActivityProps {
  dailyHistory: DailyHistoryItem[];
  comparison: AnalyticsComparison | null;
  period: string;
  onPeriodChange: (p: string) => void;
  customFrom: string;
  setCustomFrom: (d: string) => void;
  customTo: string;
  setCustomTo: (d: string) => void;
  includeBots: boolean;
  setIncludeBots: (b: boolean) => void;
  includeInternal: boolean;
  onRefresh: () => void;
}

export const AdminDailyActivity: React.FC<AdminDailyActivityProps> = ({
  dailyHistory = [],
  comparison,
  period,
  onPeriodChange,
  customFrom,
  setCustomFrom,
  customTo,
  setCustomTo,
  includeBots,
  setIncludeBots,
  includeInternal,
  onRefresh
}) => {
  const [chartMode, setChartMode] = useState<'both' | 'visitors' | 'requests'>('both');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<DailyHistoryItem | null>(null);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [showEstimatedHistory, setShowEstimatedHistory] = useState(false);

  // Exclude estimated pre-10.11 rows from active metrics by default (show only real collected data)
  const effectiveHistory = showEstimatedHistory ? dailyHistory : dailyHistory.filter(d => !d.isEstimated);
  const estimatedCount = dailyHistory.filter(d => d.isEstimated).length;

  // Reverse list so newest days are on top in the table
  const reversedHistory = [...effectiveHistory].reverse();

  // Handle CSV export
  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const params = new URLSearchParams();
      params.set('period', period);
      if (period === 'custom') {
        params.set('dateFrom', customFrom);
        params.set('dateTo', customTo);
      }
      params.set('includeInternal', includeInternal ? 'true' : 'false');
      params.set('includeBots', includeBots ? 'true' : 'false');
      params.set('includeEstimated', showEstimatedHistory ? 'true' : 'false');

      const res = await fetch(`/api/admin/analytics/export-daily-csv?${params.toString()}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        }
      });
      if (!res.ok) throw new Error('Ошибка экспорта CSV');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medlectures_daily_activity_${period}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('[Export CSV Error]', err);
      alert('Не удалось выгрузить CSV: ' + (err.message || 'Ошибка сети'));
    } finally {
      setIsExportingCsv(false);
    }
  };

  // Compute summary values across the current daily slice
  const totalVisitorsInView = effectiveHistory.reduce((acc, d) => acc + (d.uniqueVisitors || 0), 0);
  const totalHumanVisitorsInView = effectiveHistory.reduce((acc, d) => acc + (d.humanVisitors ?? d.uniqueVisitors ?? 0), 0);
  const totalBotVisitorsInView = effectiveHistory.reduce((acc, d) => acc + (d.botVisitors ?? 0), 0);
  const totalRequestsInView = effectiveHistory.reduce((acc, d) => acc + (d.requests || 0), 0);
  const avgRequestsPerVisitor = totalVisitorsInView > 0 ? (totalRequestsInView / totalVisitorsInView).toFixed(1) : '0';
  const totalNewRegistrations = effectiveHistory.reduce((acc, d) => acc + (d.newRegistrations || 0), 0);
  const totalPaymentsSum = effectiveHistory.reduce((acc, d) => acc + (d.paymentsSum || 0), 0);
  const totalPaymentsCount = effectiveHistory.reduce((acc, d) => acc + (d.paymentsCount || 0), 0);
  const anomalyDaysCount = effectiveHistory.filter(d => d.isAnomaly).length;

  // Chart bounds calculation
  const maxVisitors = Math.max(...effectiveHistory.map(d => d.uniqueVisitors || 0), 10);
  const maxRequests = Math.max(...effectiveHistory.map(d => d.requests || 0), 100);

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar: Period Selector, Custom Dates, Bot Toggle, CSV Export */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <Activity className="w-5 h-5 text-orange mr-2" />
                <span>Активность по дням и динамика трафика</span>
              </h2>
              {anomalyDaysCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700/50 inline-flex items-center space-x-1">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  <span>{anomalyDaysCount} {anomalyDaysCount === 1 ? 'аномалия' : 'аномалии'}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Непрерывная история посещаемости, серверных запросов и конверсий с 10 ноября по сегодняшний день
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Bot Filter Toggle */}
            <label className="flex items-center space-x-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 cursor-pointer select-none text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
              <input
                type="checkbox"
                checked={includeBots}
                onChange={e => setIncludeBots(e.target.checked)}
                className="w-4 h-4 text-orange rounded border-zinc-300 focus:ring-orange cursor-pointer"
              />
              <Bot className="w-3.5 h-3.5 text-zinc-500" />
              <span>Включая ботов</span>
            </label>

            {/* CSV Export Button */}
            <button
              onClick={handleExportCsv}
              disabled={isExportingCsv}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 rounded-xl text-xs font-bold transition-all shadow-sm inline-flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              title="Выгрузить данные таблицы по дням в формате CSV (Excel)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingCsv ? 'Выгрузка...' : 'Экспорт CSV по дням'}</span>
            </button>
          </div>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-zinc-400 font-semibold mr-1.5">Период:</span>
            {[
              { id: '7days', label: '7 дней' },
              { id: '30days', label: '30 дней' },
              { id: '90days', label: '90 дней' },
              { id: 'all', label: 'Всё время (с 10 ноя)' },
              { id: 'custom', label: 'Свой диапазон' }
            ].map(p => (
              <button
                key={p.id}
                onClick={() => onPeriodChange(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  period === p.id
                    ? 'bg-orange text-white shadow-sm'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom Date Pickers */}
          {period === 'custom' && (
            <div className="flex items-center space-x-2 text-xs">
              <span className="text-zinc-500 font-medium">С</span>
              <input
                type="date"
                value={customFrom}
                onChange={e => setCustomFrom(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
              />
              <span className="text-zinc-500 font-medium">По</span>
              <input
                type="date"
                value={customTo}
                onChange={e => setCustomTo(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
              />
              <button
                onClick={onRefresh}
                className="px-2.5 py-1 bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900 rounded-lg font-bold"
              >
                Применить
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Comparison KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Visitors */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Визиты за период</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {totalVisitorsInView.toLocaleString('ru-RU')}
            </span>
            <span className="text-xs text-zinc-400 font-medium">чел.-дн.</span>
          </div>
          <div className="text-[11px] text-zinc-500">
            Макс. за сутки: <span className="font-semibold text-zinc-800 dark:text-zinc-200">{Math.max(...effectiveHistory.map(d => d.uniqueVisitors || 0), 0).toLocaleString('ru-RU')} чел.</span>
          </div>
          {comparison && (
            <div className="flex items-center space-x-1.5 text-xs font-semibold">
              {comparison.visitorsDeltaPct >= 0 ? (
                <span className="text-emerald-600 inline-flex items-center">
                  <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                  +{comparison.visitorsDeltaPct}%
                </span>
              ) : (
                <span className="text-rose-600 inline-flex items-center">
                  <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                  {comparison.visitorsDeltaPct}%
                </span>
              )}
              <span className="text-zinc-400 font-normal">к пред. периоду</span>
            </div>
          )}
          {includeBots && (
            <div className="text-[11px] text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800">
              Люди: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{totalHumanVisitorsInView.toLocaleString('ru-RU')}</span> · Боты: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{totalBotVisitorsInView.toLocaleString('ru-RU')}</span>
            </div>
          )}
        </div>

        {/* Requests */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Запросы к серверу</span>
            <Activity className="w-4 h-4 text-orange" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {totalRequestsInView.toLocaleString('ru-RU')}
            </span>
            <span className="text-xs text-zinc-400 font-medium">запросов</span>
          </div>
          {comparison && (
            <div className="flex items-center space-x-1.5 text-xs font-semibold">
              {comparison.requestsDeltaPct >= 0 ? (
                <span className="text-emerald-600 inline-flex items-center">
                  <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                  +{comparison.requestsDeltaPct}%
                </span>
              ) : (
                <span className="text-rose-600 inline-flex items-center">
                  <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                  {comparison.requestsDeltaPct}%
                </span>
              )}
              <span className="text-zinc-400 font-normal">к пред. периоду</span>
            </div>
          )}
          <div className="text-[11px] text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800">
            В среднем за сутки: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{effectiveHistory.length > 0 ? Math.round(totalRequestsInView / effectiveHistory.length).toLocaleString('ru-RU') : 0}</span>
          </div>
        </div>

        {/* Requests per Visitor (Intensity) */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Интенсивность сессий</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {avgRequestsPerVisitor}
            </span>
            <span className="text-xs text-zinc-400 font-medium">запр./посетителя</span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Норма: 5–18 запр./чел. Выше 30 помечается как всплеск/аномалия
          </p>
          <div className="text-[11px] text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800">
            Регистраций: <span className="font-semibold text-zinc-700 dark:text-zinc-300">+{totalNewRegistrations}</span> · Оплат: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{totalPaymentsCount} ({totalPaymentsSum.toLocaleString('ru-RU')} ₽)</span>
          </div>
        </div>

        {/* Same Day of Week Comparison */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-semibold">
            <span>Сравнение день к дню недели</span>
            <Calendar className="w-4 h-4 text-purple-500" />
          </div>
          {comparison?.sameDow ? (
            <>
              <div className="flex items-baseline space-x-2">
                <span className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {comparison.sameDow.currentDayLabel} vs {comparison.sameDow.prevWeekSameDayLabel}
                </span>
              </div>
              <div className="flex items-center space-x-2 text-xs font-semibold">
                {comparison.sameDow.dowDeltaPct >= 0 ? (
                  <span className="text-emerald-600 inline-flex items-center">
                    <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                    +{comparison.sameDow.dowDeltaPct}% по людям
                  </span>
                ) : (
                  <span className="text-rose-600 inline-flex items-center">
                    <TrendingDown className="w-3.5 h-3.5 mr-0.5" />
                    {comparison.sameDow.dowDeltaPct}% по людям
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400">
                {comparison.sameDow.currentDayVisitors} чел. против {comparison.sameDow.prevWeekSameDayVisitors} чел. 7 дней назад
                {comparison.sameDow.isPartialDay && (
                  <span className="ml-1 text-amber-600 font-semibold">
                    (неполный день{comparison.sameDow.comparedUpToHour ? `, до ${comparison.sameDow.comparedUpToHour}` : ''})
                  </span>
                )}
              </p>
            </>
          ) : (
            <p className="text-xs text-zinc-400 pt-2">Недостаточно данных для сравнения с прошлой неделей</p>
          )}
        </div>
      </div>

      {/* 3. Explanatory Footnote Banner */}
      <div className="flex items-start justify-between gap-3 flex-wrap p-3.5 bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 rounded-xl text-xs text-blue-900 dark:text-blue-300">
        <div className="flex items-start space-x-2.5 flex-1 min-w-[260px]">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Методология расчёта метрик активности (история реального сбора с 10.11.2026):</span>
            <p className="text-blue-800/90 dark:text-blue-300/80">
              <b>Посетитель</b> = уникальный человек (visitor_id / браузер) за сутки Europe/Moscow (боты исключены по умолчанию).{' '}
              <b>Норма:</b> 5–18 запр./чел.{' '}
              <b>Аномалия</b> фиксируется по единому правилу: посетителей &gt; 3× медианы 7 дней ИЛИ запросов/посетителя &gt; 30 ИЛИ пик онлайна &gt; 5× медианы.
            </p>
          </div>
        </div>
        {estimatedCount > 0 && (
          <label className="flex items-center space-x-1.5 text-[11px] font-semibold cursor-pointer select-none bg-white/80 dark:bg-zinc-900 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800">
            <input
              type="checkbox"
              checked={showEstimatedHistory}
              onChange={e => setShowEstimatedHistory(e.target.checked)}
              className="w-3.5 h-3.5 accent-orange"
            />
            <span>Оценочные до 10.11 ({estimatedCount} дн.)</span>
          </label>
        )}
      </div>

      {/* 4. Dual Metric Chart (Visitors & Requests) */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
              <span>График посещаемости и запросов по дням</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Наведите курсор на день для просмотра точных значений, регистраций и аномалий
            </p>
          </div>

          <div className="flex items-center space-x-1.5 self-start sm:self-auto bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setChartMode('both')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                chartMode === 'both' ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-bold shadow-sm' : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Оба показателя
            </button>
            <button
              onClick={() => setChartMode('visitors')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                chartMode === 'visitors' ? 'bg-white dark:bg-zinc-900 text-blue-600 font-bold shadow-sm' : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Только посетители
            </button>
            <button
              onClick={() => setChartMode('requests')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                chartMode === 'requests' ? 'bg-white dark:bg-zinc-900 text-orange font-bold shadow-sm' : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Только запросы
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          {(chartMode === 'both' || chartMode === 'visitors') && (
            <div className="flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block"></span>
              <span className="font-medium text-zinc-700 dark:text-zinc-300">Уникальные посетители (человек)</span>
            </div>
          )}
          {(chartMode === 'both' || chartMode === 'requests') && (
            <div className="flex items-center space-x-1.5">
              <span className="w-3 h-1.5 rounded-full bg-orange inline-block"></span>
              <span className="font-medium text-zinc-700 dark:text-zinc-300">Запросы к серверу</span>
            </div>
          )}
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
            <span className="font-medium text-zinc-700 dark:text-zinc-300">Аномальный день</span>
          </div>
        </div>

        {/* Interactive SVG Dual-Axis Chart */}
        <div className="relative pt-6 pb-2">
          {hoveredIndex !== null && effectiveHistory[hoveredIndex] && (() => {
            const hoveredDay = effectiveHistory[hoveredIndex];
            return (
              <div className="absolute top-1 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-2 z-30 p-3 bg-zinc-900/95 text-white rounded-xl shadow-float text-xs min-w-[220px] max-w-[92vw] pointer-events-none border border-zinc-700">
                <div className="flex items-center justify-between gap-3 pb-1.5 mb-1.5 border-b border-zinc-700 font-bold">
                  <span>{hoveredDay.dayLabel} ({hoveredDay.dayOfWeek})</span>
                  {hoveredDay.isAnomaly && (
                    <span className="text-[10px] text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded">
                      ⚠️ Аномалия
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-400">Посетители:</span>
                    <span className="font-bold text-blue-400">{hoveredDay.uniqueVisitors} чел.</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-400">Запросы:</span>
                    <span className="font-bold text-orange">{hoveredDay.requests}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-400">Запр./посетителя:</span>
                    <span className="font-semibold text-zinc-200">{hoveredDay.requestsPerVisitor}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-400">Регистрации:</span>
                    <span className="font-semibold text-emerald-400">+{hoveredDay.newRegistrations}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-400">Оплаты:</span>
                    <span className="font-semibold text-purple-400">{hoveredDay.paymentsCount} ({hoveredDay.paymentsSum} ₽)</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-zinc-400">Пик онлайн:</span>
                    <span className="font-semibold text-zinc-300">{hoveredDay.peakOnline} чел.</span>
                  </div>
                  {hoveredDay.isAnomaly && (
                    <div className="pt-1.5 text-[11px] text-amber-300 border-t border-zinc-700/60">
                      {hoveredDay.anomalyReason}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {effectiveHistory.length === 0 ? (
            <div className="py-16 text-center text-xs text-zinc-400 font-medium">
              Нет данных активности за выбранный период
            </div>
          ) : (
            <div className="overflow-x-auto pb-4">
              <div className="min-w-[700px] h-64 relative flex items-end justify-between gap-1.5 px-4 border-b border-zinc-200 dark:border-zinc-800">
                {effectiveHistory.map((day, idx) => {
                  const visitorsHeight = day.uniqueVisitors > 0 ? Math.max(6, Math.round((day.uniqueVisitors / maxVisitors) * 192)) : 0;
                  const requestsHeight = day.requests > 0 ? Math.max(6, Math.round((day.requests / maxRequests) * 192)) : 0;
                  const isHovered = hoveredIndex === idx;

                  return (
                    <div
                      key={day.date}
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onClick={() => setSelectedDay(day)}
                      className="flex-1 flex flex-col items-center justify-end h-full relative cursor-pointer group"
                    >

                      {/* Anomaly Dot on Top */}
                      {day.isAnomaly && (
                        <div className="absolute top-1 z-10 w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse ring-2 ring-amber-300" title={day.anomalyReason}></div>
                      )}

                      {/* Visual Bars Container */}
                      <div className="w-full flex items-end justify-center gap-0.5 h-full pb-1">
                        {/* Visitors Bar */}
                        {(chartMode === 'both' || chartMode === 'visitors') && (
                          <div
                            style={{ height: `${visitorsHeight}px` }}
                            className={`w-full max-w-[14px] rounded-t-sm transition-all ${
                              isHovered
                                ? 'bg-blue-400'
                                : day.isAnomaly
                                ? 'bg-amber-500/80'
                                : 'bg-blue-500/80 hover:bg-blue-500'
                            }`}
                          />
                        )}

                        {/* Requests Bar / Line Representation */}
                        {(chartMode === 'both' || chartMode === 'requests') && (
                          <div
                            style={{ height: `${requestsHeight}px` }}
                            className={`w-full max-w-[10px] rounded-t-sm transition-all ${
                              isHovered
                                ? 'bg-orange'
                                : 'bg-orange/60 hover:bg-orange'
                            }`}
                          />
                        )}
                      </div>

                      {/* Date label at bottom */}
                      <div className="pt-2 text-[10px] font-mono text-zinc-400 whitespace-nowrap rotate-[-45deg] origin-top-left h-10">
                        {idx % Math.max(1, Math.ceil(effectiveHistory.length / 15)) === 0 ? day.dayLabel : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Daily Activity Table */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
              <span>Таблица активности по дням ({reversedHistory.length} суток)</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Кликните по любой строке или бейджу аномалии для открытия детального среза дня
            </p>
          </div>
          <span className="text-xs text-zinc-400">Новые дни сверху</span>
        </div>

        <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                <th className="py-3 px-3.5">Дата</th>
                <th className="py-3 px-3">День</th>
                <th className="py-3 px-3">Посетители (люди)</th>
                <th className="py-3 px-3">Запросы</th>
                <th className="py-3 px-3">Запр./посетителя</th>
                <th className="py-3 px-3">Регистрации</th>
                <th className="py-3 px-3">Оплаты (Robokassa)</th>
                <th className="py-3 px-3">Пик онлайн</th>
                <th className="py-3 px-3">Статус дня</th>
                <th className="py-3 px-3 text-right">Детали</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {reversedHistory.map((day) => {
                const isHeavyRatio = day.requestsPerVisitor > 30;

                return (
                  <tr
                    key={day.date}
                    onClick={() => setSelectedDay(day)}
                    className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer group whitespace-nowrap"
                  >
                    {/* Date */}
                    <td className="py-3 px-3.5 font-bold text-zinc-900 dark:text-zinc-100">
                      {day.date}
                    </td>

                    {/* Day of week */}
                    <td className="py-3 px-3 text-zinc-500 font-semibold">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        day.dayOfWeek === 'Сб' || day.dayOfWeek === 'Вс'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                      }`}>
                        {day.dayOfWeek}
                      </span>
                    </td>

                    {/* Visitors */}
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {day.uniqueVisitors.toLocaleString('ru-RU')}
                        </span>
                        {includeBots && day.botVisitors ? (
                          <span className="text-[10px] text-zinc-400">
                            (+{day.botVisitors} бот.)
                          </span>
                        ) : null}
                      </div>
                    </td>

                    {/* Requests */}
                    <td className="py-3 px-3 font-semibold text-zinc-700 dark:text-zinc-300">
                      {day.requests.toLocaleString('ru-RU')}
                    </td>

                    {/* Requests per visitor */}
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        isHeavyRatio
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'text-zinc-700 dark:text-zinc-300 font-medium'
                      }`}>
                        {day.requestsPerVisitor}
                      </span>
                    </td>

                    {/* Registrations */}
                    <td className="py-3 px-3">
                      {day.newRegistrations > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          +{day.newRegistrations}
                        </span>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>

                    {/* Payments */}
                    <td className="py-3 px-3">
                      {day.paymentsCount > 0 ? (
                        <span className="font-bold text-purple-600 dark:text-purple-400">
                          {day.paymentsCount} ({day.paymentsSum.toLocaleString('ru-RU')} ₽)
                        </span>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>

                    {/* Peak online */}
                    <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 font-medium">
                      {day.peakOnline} чел.
                    </td>

                    {/* Anomaly Badge */}
                    <td className="py-3 px-3">
                      {day.isAnomaly ? (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800 inline-flex items-center space-x-1"
                          title={day.anomalyReason}
                        >
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>Аномалия</span>
                        </span>
                      ) : (
                        <span className="text-zinc-400 text-[11px]">Норма</span>
                      )}
                    </td>

                    {/* Details Action */}
                    <td className="py-3 px-3 text-right">
                      <span className="text-orange text-xs font-semibold group-hover:underline inline-flex items-center space-x-0.5">
                        <span>Детали</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Day Details Modal / Drawer */}
      {selectedDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl space-y-5 p-5 sm:p-6 text-zinc-900 dark:text-zinc-100">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <div className="flex items-center space-x-2 flex-wrap">
                  <h3 className="text-lg font-bold">
                    Детализация за {selectedDay.date} ({selectedDay.dayOfWeek})
                  </h3>
                  {selectedDay.isAnomaly && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700 inline-flex items-center space-x-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Аномальный день</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Уникальных посетителей: <b>{selectedDay.uniqueVisitors}</b> · Запросов: <b>{selectedDay.requests}</b> · Запросов на человека: <b>{selectedDay.requestsPerVisitor}</b>
                </p>
              </div>

              <button
                onClick={() => setSelectedDay(null)}
                className="p-1.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Anomaly Reason Warning Banner if present */}
            {selectedDay.isAnomaly && (
              <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Причина обнаружения аномалии:</span>
                  <p className="mt-0.5">{selectedDay.anomalyReason}</p>
                </div>
              </div>
            )}

            {/* Section A: 24h Hourly Distribution */}
            {selectedDay.hourlyDistribution && selectedDay.hourlyDistribution.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1.5 text-purple-500" />
                  <span>Почасовое распределение трафика (24 часа по Europe/Moscow)</span>
                </h4>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-x-auto">
                  <div className="min-w-[480px] flex items-end gap-1 h-28 pt-2">
                    {selectedDay.hourlyDistribution.map(h => {
                      const maxHReq = Math.max(...(selectedDay.hourlyDistribution?.map(x => x.requests) || [10]), 10);
                      const barH = Math.max(4, Math.round((h.requests / maxHReq) * 76));
                      return (
                        <div key={h.hour} className="flex-1 min-w-[14px] flex flex-col items-center justify-end h-full group relative" title={`${h.hour}: ${h.visitors} чел., ${h.requests} запр.`}>
                          <div
                            style={{ height: `${barH}px` }}
                            className="w-full bg-orange/70 hover:bg-orange rounded-t-sm transition-colors"
                          />
                          <span className="text-[9px] leading-none text-zinc-400 mt-1.5 font-mono">{h.hour.split(':')[0]}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Section B: Devices & Traffic Sources */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Devices */}
              {selectedDay.devices && (
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center">
                    <Smartphone className="w-3.5 h-3.5 mr-1.5 text-orange" />
                    <span>Устройства студентов</span>
                  </h4>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-center">
                    <div className="p-2.5 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
                      <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{selectedDay.devices.mobilePercent}%</span>
                      <span className="text-[10px] text-zinc-500 block">Смартфоны ({selectedDay.devices.mobile} запр.)</span>
                    </div>
                    <div className="p-2.5 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
                      <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{selectedDay.devices.desktopPercent}%</span>
                      <span className="text-[10px] text-zinc-500 block">ПК / Ноутбуки ({selectedDay.devices.desktop} запр.)</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Sources */}
              {selectedDay.sources && (
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center">
                    <Send className="w-3.5 h-3.5 mr-1.5 text-blue-500" />
                    <span>Источники переходов</span>
                  </h4>
                  <div className="space-y-1.5 pt-1">
                    {selectedDay.sources.map(s => (
                      <div key={s.source} className="flex justify-between text-xs py-1 border-b border-zinc-100 dark:border-zinc-700/60 last:border-0">
                        <span className="text-zinc-600 dark:text-zinc-400">{s.source}</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">{s.percentage}% ({s.visits})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Section C: Top 20 Pages / Requests */}
            {selectedDay.topPages && selectedDay.topPages.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center">
                  <Layers className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
                  <span>Топ страниц и адресов по числу обращений</span>
                </h4>
                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-zinc-50 dark:bg-zinc-800/80 text-[10px] text-zinc-500 uppercase font-bold sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Маршрут / URL</th>
                        <th className="py-2 px-3 text-right">Обращений</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {selectedDay.topPages.map(p => (
                        <tr key={p.path} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                          <td className="py-1.5 px-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 truncate max-w-[400px]">
                            {p.path}
                          </td>
                          <td className="py-1.5 px-3 text-right font-bold text-orange">
                            {p.hits.toLocaleString('ru-RU')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Section D: Top 20 IPs / Subnets */}
            {selectedDay.topIps && selectedDay.topIps.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center">
                  <Shield className="w-3.5 h-3.5 mr-1.5 text-blue-500" />
                  <span>Топ IP-адресов по числу запросов (аудит безопасности)</span>
                </h4>
                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-zinc-50 dark:bg-zinc-800/80 text-[10px] text-zinc-500 uppercase font-bold sticky top-0">
                      <tr>
                        <th className="py-2 px-3">IP / Подсеть</th>
                        <th className="py-2 px-3">Тип</th>
                        <th className="py-2 px-3 text-right">Запросов</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {selectedDay.topIps.map(ip => (
                        <tr key={ip.ip} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                          <td className="py-1.5 px-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                            {ip.ip}
                          </td>
                          <td className="py-1.5 px-3">
                            {ip.isBot ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                Робот/Краулер
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                                Пользователь
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 px-3 text-right font-bold text-zinc-900 dark:text-zinc-100">
                            {ip.hits.toLocaleString('ru-RU')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
              <button
                onClick={() => setSelectedDay(null)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Закрыть детали
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
