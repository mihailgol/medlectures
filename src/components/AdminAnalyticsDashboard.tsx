import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initialDisciplines } from '../data/initialData';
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
  ShieldAlert,
  UserPlus,
  Upload,
  Key,
  X,
  ChevronRight,
  FileSpreadsheet,
  BookOpen,
  FileText,
  Eye,
  EyeOff,
  AlertTriangle,
  Receipt,
  DollarSign,
  Wallet,
  Building,
  GraduationCap,
  Percent,
  CheckCircle2,
  XCircle,
  HelpCircle,
  BarChart3,
  Filter,
  Plus,
  Trash2,
  Layers,
  Send,
  ChevronDown
} from 'lucide-react';
import { AdminDailyActivity, DailyHistoryItem, AnalyticsComparison } from './AdminDailyActivity';
import { AdminAccountsDirectory } from './AdminAccountsDirectory';

const norm = (value: unknown): string => String(value ?? '').toLowerCase();

class DashboardErrorBoundary extends React.Component<
  { title: string; children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { title: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'Неизвестная ошибка' };
  }

  componentDidCatch(error: Error) {
    console.error(`[DashboardErrorBoundary:${this.props.title}]`, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl text-xs text-rose-800 dark:text-rose-200 space-y-1.5">
          <div className="font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Не удалось загрузить блок «{this.props.title}»</span>
          </div>
          <p className="text-[11px] text-rose-600 dark:text-rose-300 font-mono">{this.state.errorMessage}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface TariffItem {
  id: string;
  name: string;
  price: number;
  count: number;
  gross: number;
  refunds: number;
  refundsSum: number;
  netCount: number;
  netRevenue: number;
  percentage: number;
  percentageByCount?: number;
  percentageByAmount?: number;
  commission: number;
}

interface PaymentMethodItem {
  method: string;
  count: number;
  amount: number;
  percentage: number;
  percentageByCount?: number;
  percentageByAmount?: number;
}

interface MissingReceiptItem {
  id: string;
  invId: string;
  orderId: string;
  robokassaOpId: string;
  amount: number;
  planTitle: string;
  email: string;
  consentEmail?: string;
  hasEmail: boolean;
  userName: string;
  receiptNote?: string;
  dateMsk: string;
}

interface RefundItem {
  id: string;
  invId: string;
  orderId: string;
  robokassaOpId: string;
  amount: number;
  commission?: number;
  email: string;
  userName: string;
  userId: string;
  receiptRevoked?: boolean;
  accessRevoked?: boolean;
  accessStatus?: string;
  accessStatusNote?: string;
  dateMsk: string;
  refundCreatedAtMsk?: string;
  refundedAtMsk: string;
  reason: string;
}

interface ExpenseItem {
  id: string;
  date: string;
  category: string;
  title: string;
  amount: number;
}

interface SubscriberItem {
  id: string;
  name: string;
  email: string;
  expiresAt: string;
  expiresAtMsk: string;
}

interface AnalyticsData {
  generatedAt: string;
  generatedAtMsk: string;
  timezone: string;
  period: {
    id: string;
    label: string;
    dateFrom: string;
    dateTo: string;
    prevDateFrom: string;
    prevDateTo: string;
  };
  onlineNow: number;
  kpis: {
    totalUsers: number;
    totalStudents: number;
    proSubscribers: number;
    freeUsers: number;
    conversionRate: number;
    grossRevenue: number;
    totalRevenue: number;
    netBalance: number;
    netAfterTax: number;
    commissionRobokassa: number;
    revenueToday: number;
    revenueThisWeek: number;
    usersToday: number;
    usersYesterday: number;
    usersThisHour: number;
    peakHour: string;
    peakHourUsers: number;
    dailyGrowthPercent: number;
    requestsToday: number;
    deltaGross: number;
    isFilteredInternal?: boolean;
    internalAccountsCount?: number;
  };
  internalAccounts?: {
    total: number;
    activeNow: number;
    bySubtype: {
      employee: number;
      test: number;
      developer: number;
      other: number;
    };
    byPlan: {
      lifetime: number;
      year: number;
      semester: number;
      free: number;
    };
    auditOrphanEmails?: string[];
    list: Array<{
      id: string;
      email: string;
      name: string;
      role: string;
      isInternal: boolean;
      internalSubtype: string;
      internalReason: string;
      subscriptionTier: string;
      subscriptionPlan: string;
      accessTypeLabel?: string;
      subscriptionExpiresAt?: string;
      subscriptionExpiresAtMsk?: string;
      createdAt?: string;
      createdAtMsk?: string;
      lastLogin?: string | null;
      lastLoginMsk?: string;
    }>;
  };
  invariants?: Array<{ date: string; code: string; message: string; severity: 'error' | 'warning' }>;
  finance: {
    grossRevenue: number;
    paymentsCount: number;
    paymentsSum: number;
    refundsCount: number;
    refundsSum: number;
    commissionRobokassa: number;
    netBalance: number;
    taxSettings: {
      taxRate: number;
      effectiveTaxRate?: number;
      taxMode: string;
      taxBaseMode?: 'gross' | 'net';
      taxBonusActive: boolean;
    };
    taxBase: number;
    taxAmount: number;
    netAfterTax: number;
    payoutsSum: number;
    currentRobokassaBalance: number;
    balanceMeta?: {
      current: number;
      isManual: boolean;
      updatedAtMsk: string;
      payouts: Array<{ id: string; dateMsk: string; amount: number | null; destination: string; status: string; needsAmount?: boolean }>;
      payoutsSum: number;
      payoutsInPeriodSum?: number;
      allTimeNetBalance?: number;
      unenteredPayoutsCount?: number;
      impliedUnenteredPayouts?: number;
      expectedBalanceCheck: number | null;
    };
    monthTaxProjection: number;
    paymentDeadline: string;
    aov: number;
    tariffBreakdown: TariffItem[];
    methodsBreakdown: PaymentMethodItem[];
    reconciliation: {
      siteTotal: number;
      robokassaTotal: number;
      robokassaPaymentsCount?: number;
      manuallyMarkedTotal?: number;
      manuallyMarkedCount?: number;
      myTaxTotal?: number;
      myTaxInputAmount?: number | null;
      discrepancyAmount: number | null;
      missingReceiptsCount: number;
      missingReceiptsList: MissingReceiptItem[];
      unlinkedPaidCount?: number;
      unlinkedPaidList?: Array<{ id: string; invId: string; roboxId: string; email: string; userName: string; amount: number; planId: string; planTitle: string; dateMsk: string }>;
      missingEmailCount?: number;
      missingEmailCount7d?: number;
      missingEmailList?: any[];
      pendingCount?: number;
      pendingSum?: number;
      pendingOperations?: Array<{ id: string; invId: string; orderId: string; planTitle: string; email: string; userName: string; amount: number; dateMsk: string }>;
      refundsCount: number;
      refundsList: RefundItem[];
      lastReconcile?: { atMsk: string; csvRowsChecked: number; xmlCheckedCount: number; discrepanciesCount: number } | null;
      callbacksCount?: number;
    };
    expenses: ExpenseItem[];
    expensesTotal: number;
    operatingProfit: number;
    roiPercent: number;
  };
  subscriptions: {
    activeCount: number;
    paidSubscriptionsTotal?: number;
    unlinkedPaidCount?: number;
    expiring30DaysCount: number;
    lifetimeCount: number;
    renewalsCount: number;
    refundPendingCount: number;
    expiringList: SubscriberItem[];
    refundPendingList: Array<{ id: string; name: string; email: string; status: string }>;
  };
  funnel: {
    userFunnelSteps: Array<{
      step: number;
      name: string;
      count: number;
      conversionFromPrev: number;
      conversionFromStart: number;
    }>;
    checkoutFunnel: {
      viewedPlans: number;
      initiatedPayment: number;
      completedPayment: number;
      abandonedCount: number;
      abandonedList: Array<{ email: string; planId: string; dateMsk: string; ip: string }>;
    };
  };
  students: {
    dau: number;
    wau: number;
    mau: number;
    byUniversity: Array<{ name: string; count: number }>;
    byCourse: Array<{ course: number; count: number }>;
    retentionCohorts: Array<{ cohort: string; size: number; w1: number; w2: number; w3: number; w4: number }>;
  };
  content: {
    popularContent: {
      disciplines: Array<{ id: string; title: string; views: number; uniqueUsers?: number; totalViews?: number; percentage: number }>;
      lectures: Array<{ id: string; disciplineTitle: string; lectureTitle: string; views: number; uniqueUsers?: number; totalViews?: number; quizPassRate?: number }>;
      materials: Array<{ filename: string; title: string; views: number; uniqueUsers?: number; totalViews?: number }>;
    };
    avgScoresByDiscipline: Array<{ title: string; avgScore: number }>;
    difficultQuestions: Array<{ question: string; disciplineTitle: string; attempts: number; correctRate: number }>;
    emptyDisciplines: Array<{ id: string; title: string; lecturesCount: number; viewsCount: number }>;
  };
  traffic: {
    sources: Array<{ source: string; visits: number; conversions: number; conversionRate: number }>;
    hourly: Array<{ hour: string; uniqueUsers: number; requests: number; isCurrentHour: boolean }>;
    daily: Array<{ date: string; dayLabel: string; uniqueUsers: number; requests: number; newUsers: number; proSalesCount: number; proRevenue: number; calendarEvent?: string }>;
    devices: {
      mobile: number;
      desktop: number;
      mobilePercent: number;
      desktopPercent: number;
    };
  };
  dailyHistory?: DailyHistoryItem[];
  comparison?: AnalyticsComparison;
  calendarMilestones: Array<{ date: string; title: string; type: string }>;
  recentTransactions: Array<{
    id: string;
    invId: string;
    orderId: string;
    robokassaOpId: string;
    userName: string;
    userEmail: string;
    planTitle: string;
    amount: number;
    commission: number;
    netAmount: number;
    currency: string;
    paidAt?: string;
    date?: string;
    dateMsk: string;
    paymentMethod: string;
    status: string;
    hasReceipt: boolean;
    receiptNumber?: string;
    warningNoEmail?: boolean;
    missingEmailReason?: string;
    receiptRevoked?: boolean;
    refund?: any;
    hasConsent?: boolean;
    consentDateMsk?: string | null;
    consentText?: string | null;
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
    subscriptionPlan: string;
    createdAt: string;
    createdAtMsk: string;
  }>;
  auditLog: Array<{
    id: string;
    timestamp: string;
    timestampMsk: string;
    action: string;
    details: string;
    actor: string;
    ip: string;
  }>;
}

export const AdminAnalyticsDashboard: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  // Period & Filter State
  const [period, setPeriod] = useState<string>('30days');
  const [customFrom, setCustomFrom] = useState<string>(() => new Date(Date.now() - 14 * 86400 * 1000).toISOString().slice(0, 10));
  const [customTo, setCustomTo] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [filterDiscipline, setFilterDiscipline] = useState<string>('all');
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [filterPlan, setFilterPlan] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [includeInternal, setIncludeInternal] = useState(false);
  const [includeBots, setIncludeBots] = useState(false);

  // UI Navigation Tabs
  const [activeTab, setActiveTab] = useState<'dailyActivity' | 'accounts' | 'finance' | 'students' | 'internal' | 'funnel' | 'content' | 'traffic' | 'transactions'>('dailyActivity');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [showMaskedEmails, setShowMaskedEmails] = useState(false);
  const [revealedEmails, setRevealedEmails] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Internal Accounts Management State
  const [internalSubtypeFilter, setInternalSubtypeFilter] = useState<'all' | 'employee' | 'test' | 'developer'>('all');
  const [internalSearch, setInternalSearch] = useState('');
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [grantEmail, setGrantEmail] = useState('');
  const [grantName, setGrantName] = useState('');
  const [grantPassword, setGrantPassword] = useState('');
  const [grantPlan, setGrantPlan] = useState<'lifetime' | 'year' | 'semester'>('lifetime');
  const [grantSubtype, setGrantSubtype] = useState<'employee' | 'test' | 'developer'>('employee');
  const [grantReason, setGrantReason] = useState('');
  const [grantSubmitting, setGrantSubmitting] = useState(false);
  const [grantSuccessMsg, setGrantSuccessMsg] = useState<string | null>(null);

  const [showBulkMarkModal, setShowBulkMarkModal] = useState(false);
  const [bulkEmailsText, setBulkEmailsText] = useState('');
  const [bulkIsInternal, setBulkIsInternal] = useState(true);
  const [bulkSubtype, setBulkSubtype] = useState<'employee' | 'test' | 'developer'>('employee');
  const [bulkReason, setBulkReason] = useState('');
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkSuccessMsg, setBulkSuccessMsg] = useState<string | null>(null);

  // Expense modal / form state
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [newExpCategory, setNewExpCategory] = useState('Хостинг и сервер');
  const [newExpTitle, setNewExpTitle] = useState('');
  const [newExpAmount, setNewExpAmount] = useState('');

  // Receipt Modal State
  const [markingReceiptOp, setMarkingReceiptOp] = useState<MissingReceiptItem | null>(null);
  const [receiptInputNumber, setReceiptInputNumber] = useState('');
  const [receiptInputDate, setReceiptInputDate] = useState('');

  // Link Unlinked Paid Order Modal State
  const [linkingOp, setLinkingOp] = useState<{ invId: string; email: string; amount: number; planTitle: string } | null>(null);
  const [linkEmailInput, setLinkEmailInput] = useState('');
  const [linkSubmitting, setLinkSubmitting] = useState(false);

  // Robokassa CSV / OpStateExt Reconciliation Modal State
  const [showReconcileModal, setShowReconcileModal] = useState(false);
  const [reconcileCsvText, setReconcileCsvText] = useState('');
  const [reconcileRunning, setReconcileRunning] = useState(false);
  const [reconcileResult, setReconcileResult] = useState<{ discrepancies: Array<{ type: string; invId: string; message: string }>; csvRowsChecked: number } | null>(null);

  // Refund Revocation State
  const [revokingRefund, setRevokingRefund] = useState<RefundItem | null>(null);

  // Real revenue from Moy Nalog State
  const [myTaxInput, setMyTaxInput] = useState<string>('');
  const [isSavingMyTax, setIsSavingMyTax] = useState(false);
  const [isUpdatingTaxRate, setIsUpdatingTaxRate] = useState(false);

  // Payouts & Robokassa balance checkpoint Modal State
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [editingPayoutId, setEditingPayoutId] = useState<string | null>(null);
  const [payoutDateMsk, setPayoutDateMsk] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutDestination, setPayoutDestination] = useState('Вывод на карту самозанятого');
  const [payoutCurrentBalance, setPayoutCurrentBalance] = useState('');
  const [savingPayout, setSavingPayout] = useState(false);

  const fetchAnalytics = async (showLoadingState = true) => {
    if (showLoadingState) setLoading(true);
    setIsRefreshing(true);
    setError(null);

    try {
      const token = sessionStorage.getItem('med_admin_token');
      const params = new URLSearchParams();
      params.set('period', period);
      if (period === 'custom') {
        if (customFrom) params.set('dateFrom', customFrom);
        if (customTo) params.set('dateTo', customTo);
      }
      if (filterDiscipline !== 'all') params.set('discipline', filterDiscipline);
      if (filterCourse !== 'all') params.set('course', filterCourse);
      if (filterPlan !== 'all') params.set('plan', filterPlan);
      if (filterSource !== 'all') params.set('source', filterSource);
      params.set('includeInternal', includeInternal ? 'true' : 'false');
      params.set('includeBots', includeBots ? 'true' : 'false');

      const response = await fetch(`/api/admin/analytics?${params.toString()}`, {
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
        const serverMyTax = resData.finance?.reconciliation?.myTaxInputAmount;
        if (serverMyTax !== undefined && serverMyTax !== null) {
          setMyTaxInput(prev => (prev && prev !== 'null' ? prev : String(serverMyTax)));
        }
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

  const fetchLatestRef = useRef(fetchAnalytics);
  fetchLatestRef.current = fetchAnalytics;

  useEffect(() => {
    fetchAnalytics(true);
  }, [period, filterDiscipline, filterCourse, filterPlan, filterSource, includeInternal, includeBots]);

  // Polling update every 60 seconds using fresh ref to avoid stale customFrom/customTo closures
  useEffect(() => {
    const timer = setInterval(() => {
      fetchLatestRef.current(false);
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  // Email mask helper
  const formatEmail = (email: string, id: string) => {
    if (!email) return '—';
    if (showMaskedEmails || revealedEmails[id]) return email;
    const parts = email.split('@');
    if (parts.length !== 2) return email;
    const name = parts[0];
    const domain = parts[1];
    const maskedName = name.length > 2 ? `${name[0]}***${name[name.length - 1]}` : `${name}***`;
    return `${maskedName}@${domain}`;
  };

  const toggleRevealEmail = (id: string, emailValue?: string) => {
    const nextState = !revealedEmails[id];
    setRevealedEmails(prev => ({ ...prev, [id]: nextState }));
    if (nextState) {
      const token = sessionStorage.getItem('med_admin_token');
      fetch('/api/admin/audit-log/unmask-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ userId: id, email: emailValue || '' })
      }).catch(() => {});
    }
  };

  // Receipt marking action (validates receiptNumber and date)
  const handleConfirmReceipt = async () => {
    if (!markingReceiptOp) return;
    const cleanNum = receiptInputNumber.trim();
    if (!cleanNum) {
      alert('Укажите номер чека из приложения «Мой налог»');
      return;
    }
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/receipt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          opId: markingReceiptOp.id,
          hasReceipt: true,
          receiptNumber: cleanNum,
          receiptDate: receiptInputDate.trim() || undefined
        })
      });
      const json = await res.json();
      if (res.ok) {
        setMarkingReceiptOp(null);
        setReceiptInputNumber('');
        setReceiptInputDate('');
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Ошибка сохранения чека');
      }
    } catch (e: any) {
      alert(e?.message || 'Ошибка сети при сохранении чека');
    }
  };

  // Link unlinked paid order to student account
  const handleLinkPaymentAccount = async () => {
    if (!linkingOp || !linkEmailInput.trim()) return;
    setLinkSubmitting(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/link-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          invId: linkingOp.invId,
          email: linkEmailInput.trim()
        })
      });
      const json = await res.json();
      if (res.ok) {
        setLinkingOp(null);
        setLinkEmailInput('');
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Не удалось привязать аккаунт');
      }
    } catch (e: any) {
      alert(e.message || 'Ошибка сети');
    } finally {
      setLinkSubmitting(false);
    }
  };

  // Run Robokassa CSV / XML reconciliation
  const handleRunReconcile = async () => {
    setReconcileRunning(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/robokassa/reconcile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          csvContent: reconcileCsvText
        })
      });
      const json = await res.json();
      if (res.ok) {
        setReconcileResult({
          discrepancies: json.discrepancies || [],
          csvRowsChecked: json.csvRowsChecked || 0
        });
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Ошибка сверки');
      }
    } catch (e: any) {
      alert(e.message || 'Ошибка сети');
    } finally {
      setReconcileRunning(false);
    }
  };

  // Revoke refund pro access
  const handleRefundAction = async (revokeAccess: boolean) => {
    if (!revokingRefund) return;
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/refund/revoke', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          userId: revokingRefund.userId,
          revokeAccess
        })
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setRevokingRefund(null);
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Ошибка обновления доступа по возврату');
      }
    } catch (e: any) {
      alert(e?.message || 'Ошибка сети');
    }
  };

  // Save real revenue from Moy Nalog (empty string clears to null)
  const handleSaveMyTaxAmount = async () => {
    const trimmed = myTaxInput.trim();
    const amt = trimmed === '' ? null : parseFloat(trimmed);
    if (amt !== null && (isNaN(amt) || amt < 0)) {
      alert('Введите корректную сумму дохода или очистите поле');
      return;
    }
    setIsSavingMyTax(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/my-tax-amount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ amount: amt })
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        if (amt === null) setMyTaxInput('');
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Не удалось сохранить сумму «Мой налог»');
      }
    } catch (err: any) {
      alert(err?.message || 'Ошибка сети при сохранении суммы «Мой налог»');
    } finally {
      setIsSavingMyTax(false);
    }
  };

  const handleResetMyTaxAmount = async () => {
    setMyTaxInput('');
    setIsSavingMyTax(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/my-tax-amount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ amount: null })
      });
      if (res.ok) {
        fetchAnalytics(false);
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error || 'Не удалось сбросить значение «Мой налог»');
      }
    } catch (err: any) {
      alert(err?.message || 'Ошибка сети');
    } finally {
      setIsSavingMyTax(false);
    }
  };

  const openPayoutModal = (existingPayout?: { id: string; dateMsk: string; amount: number | null; destination?: string }) => {
    if (existingPayout) {
      setEditingPayoutId(existingPayout.id);
      setPayoutDateMsk(existingPayout.dateMsk || '');
      setPayoutAmount(existingPayout.amount !== null && existingPayout.amount !== undefined ? String(existingPayout.amount) : '');
      setPayoutDestination(existingPayout.destination || 'Вывод на карту самозанятого');
    } else {
      setEditingPayoutId(null);
      setPayoutDateMsk(new Date().toLocaleDateString('ru-RU'));
      setPayoutAmount('');
      setPayoutDestination('Вывод на карту самозанятого');
    }
    setPayoutCurrentBalance(
      data?.finance?.currentRobokassaBalance !== undefined
        ? String(data.finance.currentRobokassaBalance)
        : ''
    );
    setShowPayoutModal(true);
  };

  const handleSavePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPayout(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const parsedBal = payoutCurrentBalance.trim() !== '' ? Number(payoutCurrentBalance) : undefined;
      const bodyPayload: Record<string, any> = {};
      if (editingPayoutId) bodyPayload.id = editingPayoutId;
      if (payoutDateMsk.trim()) bodyPayload.dateMsk = payoutDateMsk.trim();
      if (payoutAmount.trim() !== '') {
        const parsedAmt = Number(payoutAmount);
        if (isNaN(parsedAmt) || parsedAmt < 0) {
          alert('Введите корректную сумму вывода');
          setSavingPayout(false);
          return;
        }
        bodyPayload.amount = parsedAmt;
      }
      if (payoutDestination.trim()) bodyPayload.destination = payoutDestination.trim();
      if (parsedBal !== undefined && !isNaN(parsedBal)) bodyPayload.currentBalance = parsedBal;

      const res = await fetch('/api/admin/finance/payout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify(bodyPayload)
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setShowPayoutModal(false);
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Не удалось сохранить вывод / остаток');
      }
    } catch (err: any) {
      alert(err?.message || 'Ошибка сети при сохранении вывода');
    } finally {
      setSavingPayout(false);
    }
  };

  // Update tax rate (e.g. 0.03 or 0.04) and/or base mode ('gross' | 'net')
  const handleUpdateTaxRate = async (rate?: number, taxBaseMode?: 'gross' | 'net') => {
    setIsUpdatingTaxRate(true);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/tax-rate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          ...(rate !== undefined ? { taxRate: rate } : {}),
          ...(taxBaseMode !== undefined ? { taxBaseMode } : {})
        })
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Не удалось обновить налоговые настройки');
      }
    } catch (err: any) {
      alert(err?.message || 'Ошибка сети');
    } finally {
      setIsUpdatingTaxRate(false);
    }
  };

  // Toggle refund receipt revoked
  const handleToggleRefundReceipt = async (opId: string) => {
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch(`/api/admin/finance/refunds/${encodeURIComponent(opId)}/toggle-receipt-revoked`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        }
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Ошибка обновления статуса чека возврата');
      }
    } catch (err: any) {
      alert(err?.message || 'Ошибка сети');
    }
  };

  // Export CSV of orders without email
  const handleExportMissingEmailsCsv = () => {
    if (!data) return;
    const missing = data.recentTransactions.filter(t => t.warningNoEmail || !t.userEmail);
    let csv = '\uFEFFДата (МСК);Сумма (₽);InvId;Номер Robokassa;Студент;User ID;Тариф;Причина отсутствия email;Статус\n';
    missing.forEach(t => {
      csv += `"${t.dateMsk}";${t.amount};"${t.invId}";"${t.robokassaOpId}";"${(t.userName || 'Студент').replace(/"/g, '""')}";"${t.id || ''}";"${(t.planTitle || '').replace(/"/g, '""')}";"${(t.missingEmailReason || 'нет в аккаунте').replace(/"/g, '""')}";"${t.status === 'refunded' ? 'Возврат' : 'Оплачено'}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `medlectures_missing_emails_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Grant Access
  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail || !grantReason) {
      alert('Email и причина выдачи обязательны для заполнения');
      return;
    }
    setGrantSubmitting(true);
    setGrantSuccessMsg(null);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/internal-accounts/grant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          email: grantEmail,
          name: grantName,
          password: grantPassword || undefined,
          plan: grantPlan,
          internalSubtype: grantSubtype,
          reason: grantReason
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setGrantSuccessMsg(`Доступ успешно выдан для ${grantEmail}`);
        setGrantEmail('');
        setGrantName('');
        setGrantPassword('');
        setGrantReason('');
        setTimeout(() => {
          setShowGrantModal(false);
          setGrantSuccessMsg(null);
        }, 1200);
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Ошибка выдачи доступа');
      }
    } catch (err: any) {
      alert(err.message || 'Ошибка сети');
    } finally {
      setGrantSubmitting(false);
    }
  };

  // Handle Bulk Mark
  const handleBulkMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkEmailsText || !bulkReason) {
      alert('Список email и причина разметки обязательны для заполнения');
      return;
    }
    const emails = bulkEmailsText
      .split(/[\n,;\s]+/)
      .map(e => norm(e).trim())
      .filter(e => e.includes('@'));

    if (emails.length === 0) {
      alert('Не найдено корректных email-адресов');
      return;
    }

    setBulkSubmitting(true);
    setBulkSuccessMsg(null);
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/internal-accounts/mark', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          emails,
          isInternal: bulkIsInternal,
          internalSubtype: bulkSubtype,
          reason: bulkReason
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setBulkSuccessMsg(`Успешно обновлено ${json.updatedCount} аккаунтов`);
        setBulkEmailsText('');
        setBulkReason('');
        setTimeout(() => {
          setShowBulkMarkModal(false);
          setBulkSuccessMsg(null);
        }, 1200);
        fetchAnalytics(false);
      } else {
        alert(json.error || 'Ошибка массовой разметки');
      }
    } catch (err: any) {
      alert(err.message || 'Ошибка сети');
    } finally {
      setBulkSubmitting(false);
    }
  };

  // Toggle single user internal status
  const handleToggleSingleAccount = async (targetUser: any, makeInternal: boolean, subtype = 'employee') => {
    if (!confirm(makeInternal
      ? `Назначить пользователя ${targetUser.email} служебным аккаунтом? Он будет исключен из выручки и метрик.`
      : `Снять признак служебного с пользователя ${targetUser.email}? Он вернется в расчеты как реальный студент.`
    )) return;

    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/internal-accounts/mark', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          userIds: [targetUser.id],
          emails: [targetUser.email],
          isInternal: makeInternal,
          internalSubtype: subtype,
          reason: makeInternal ? 'Переведено в служебные из панели управления' : 'Снят статус служебного аккаунта'
        })
      });
      if (res.ok) {
        fetchAnalytics(false);
      } else {
        const json = await res.json();
        alert(json.error || 'Ошибка обновления статуса');
      }
    } catch (e: any) {
      alert(e.message || 'Ошибка сети');
    }
  };

  // Add expense
  const handleAddExpense = async () => {
    if (!newExpTitle || !newExpAmount) return;
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/finance/expense', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          category: newExpCategory,
          title: newExpTitle,
          amount: Number(newExpAmount)
        })
      });
      if (res.ok) {
        setIsAddingExpense(false);
        setNewExpTitle('');
        setNewExpAmount('');
        fetchAnalytics(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete expense
  const handleDeleteExpense = async (id: string) => {
    try {
      const token = sessionStorage.getItem('med_admin_token');
      const res = await fetch(`/api/admin/finance/expense/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        }
      });
      if (res.ok) {
        fetchAnalytics(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // CSV Exporters
  const exportCSV = (type: 'finance' | 'students' | 'content' | 'funnel') => {
    if (!data) return;
    const csvCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    let csvContent = '';
    const filename = `medlectures_${type}_${new Date().toISOString().slice(0, 10)}.csv`;

    if (type === 'finance') {
      csvContent = 'ID;Номер Robokassa;Дата MSK;Студент;Email;Тариф;Сумма (₽);Комиссия (₽);Зачислено (₽);Чек («Мой налог»);Согласие;Статус\n';
      data.recentTransactions.forEach(t => {
        const consentStr = t.hasConsent && t.consentDateMsk ? `Да (${t.consentDateMsk})` : (t as any).consentStatus || 'Не зафиксировано';
        csvContent += [
          csvCell(t.id),
          csvCell(t.robokassaOpId),
          csvCell(t.dateMsk),
          csvCell(t.userName),
          csvCell(t.userEmail || '—'),
          csvCell(t.planTitle),
          t.amount,
          t.commission,
          t.netAmount,
          csvCell(t.hasReceipt ? 'Сформирован: ' + t.receiptNumber : 'Не сформирован'),
          csvCell(consentStr),
          csvCell(t.status === 'refunded' ? 'Возврат' : 'Успешно')
        ].join(';') + '\n';
      });
    } else if (type === 'students') {
      csvContent = 'ID;Имя;Email;Вуз;Факультет;Курс;Группа;Тариф;Дата регистрации MSK\n';
      data.recentRegistrations.forEach(r => {
        csvContent += [
          csvCell(r.id),
          csvCell(r.name),
          csvCell(r.email),
          csvCell(r.university),
          csvCell(r.faculty),
          r.course,
          csvCell(r.group),
          csvCell(r.subscriptionTier),
          csvCell(r.createdAtMsk)
        ].join(';') + '\n';
      });
    } else if (type === 'content') {
      csvContent = 'Тип;Название;Читатели (уник.);Просмотры всего;Доля (%)\n';
      data.content.popularContent.disciplines.forEach(d => {
        csvContent += [
          csvCell('Предмет'),
          csvCell(d.title),
          d.uniqueUsers || d.views,
          d.totalViews || d.views,
          `${d.percentage}%`
        ].join(';') + '\n';
      });
      data.content.popularContent.lectures.forEach(l => {
        csvContent += [
          csvCell('Лекция'),
          csvCell(`${l.disciplineTitle}: ${l.lectureTitle}`),
          l.uniqueUsers || l.views,
          l.totalViews || l.views,
          '-'
        ].join(';') + '\n';
      });
    } else if (type === 'funnel') {
      csvContent = 'Шаг;Этап;Количество;Конверсия от предыд. (%);Сквозная конверсия (%)\n';
      data.funnel.userFunnelSteps.forEach(s => {
        csvContent += `${s.step};${csvCell(s.name)};${s.count};${s.conversionFromPrev}%;${s.conversionFromStart}%\n`;
      });
    }

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4">
        <RefreshCw className="w-10 h-10 text-orange-600 animate-spin" />
        <p className="text-zinc-500 font-medium text-sm">Загрузка данных аналитики и финансового реестра...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-8 text-center bg-red-50 dark:bg-red-950/20 rounded-2xl border border-red-200 dark:border-red-900/30">
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-red-800 dark:text-red-400">Ошибка загрузки аналитики</h3>
        <p className="text-sm text-red-600 dark:text-red-300 mt-1 mb-4">{error}</p>
        <button
          onClick={() => fetchAnalytics(true)}
          className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-semibold transition-all inline-flex items-center space-x-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Повторить запрос</span>
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { kpis, finance, subscriptions, funnel, students, content, traffic } = data;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Header Toolbar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                Онлайн сейчас: {data.onlineNow} чел.
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1" />
                Europe/Moscow (UTC+3)
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
              Панель аналитики и финансов
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Синхронизировано (сервер): {data.generatedAtMsk} · Последний запрос: {lastRefreshedAt.toLocaleTimeString('ru-RU')} · Автообновление каждые 60 сек
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => fetchAnalytics(false)}
              disabled={isRefreshing}
              className="p-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-medium transition-all inline-flex items-center space-x-1.5"
              title="Обновить данные"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-orange-600' : ''}`} />
              <span className="hidden sm:inline">Обновить</span>
            </button>

            {/* CSV Export Dropdown */}
            <div className="relative group">
              <button className="px-3.5 py-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-all inline-flex items-center space-x-1.5">
                <Download className="w-4 h-4 text-orange-600" />
                <span>Экспорт CSV</span>
              </button>
              <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl py-1 hidden group-hover:block z-30">
                <button
                  onClick={() => exportCSV('finance')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center space-x-2 text-zinc-700 dark:text-zinc-300"
                >
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Финансы и чеки</span>
                </button>
                <button
                  onClick={() => exportCSV('students')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center space-x-2 text-zinc-700 dark:text-zinc-300"
                >
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>База студентов</span>
                </button>
                <button
                  onClick={() => exportCSV('content')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center space-x-2 text-zinc-700 dark:text-zinc-300"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                  <span>Просмотры контента</span>
                </button>
                <button
                  onClick={() => exportCSV('funnel')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center space-x-2 text-zinc-700 dark:text-zinc-300"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
                  <span>Воронка конверсии</span>
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowMaskedEmails(!showMaskedEmails)}
              className="px-3.5 py-2.5 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 hover:bg-orange-100 rounded-xl text-xs font-semibold transition-all inline-flex items-center space-x-1.5"
            >
              {showMaskedEmails ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{showMaskedEmails ? 'Маскировать email' : 'Показать email'}</span>
            </button>
          </div>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl">
            {[
              { id: 'today', label: 'Сегодня' },
              { id: '7days', label: '7 дней' },
              { id: '30days', label: '30 дней' },
              { id: 'semester', label: 'Семестр' },
              { id: 'all', label: 'Всё время' },
              { id: 'custom', label: 'Свой диапазон' }
            ].map(p => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  period === p.id
                    ? 'bg-white dark:bg-zinc-900 text-orange-600 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom Date Pickers */}
          {period === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 bg-orange-50/50 dark:bg-orange-950/20 p-1.5 rounded-xl border border-orange-200/50 dark:border-orange-900/30">
              <span className="text-xs text-zinc-500 font-medium">От:</span>
              <input
                type="date"
                value={customFrom}
                onChange={e => setCustomFrom(e.target.value)}
                className="px-2 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
              />
              <span className="text-xs text-zinc-500 font-medium">До:</span>
              <input
                type="date"
                value={customTo}
                onChange={e => setCustomTo(e.target.value)}
                className="px-2 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
              />
              <button
                onClick={() => fetchAnalytics(true)}
                className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Применить
              </button>
            </div>
          )}

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <select
              value={filterCourse}
              onChange={e => setFilterCourse(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
              <option value="all">Все курсы</option>
              <option value="1">1 курс</option>
              <option value="2">2 курс</option>
              <option value="3">3 курс</option>
              <option value="4">4 курс</option>
            </select>

            <select
              value={filterPlan}
              onChange={e => setFilterPlan(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
              <option value="all">Все тарифы</option>
              <option value="semester">Семестр (890 ₽)</option>
              <option value="year">Учебный год (1790 ₽)</option>
              <option value="lifetime">Бессрочный (2990 ₽)</option>
            </select>

            <select
              value={filterSource}
              onChange={e => setFilterSource(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
              <option value="all">Все источники</option>
              <option value="Telegram-канал">Telegram-канал</option>
              <option value="Прямые заходы">Прямые заходы</option>
              <option value="Поисковые системы">Поисковые системы</option>
              <option value="ВКонтакте">ВКонтакте</option>
              <option value="Не определён">Не определён</option>
            </select>

            {/* Internal Accounts Filter Toggle */}
            <label className="flex items-center flex-wrap gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 cursor-pointer select-none hover:bg-zinc-50 dark:hover:bg-zinc-700/50 transition-colors max-w-full">
              <input
                type="checkbox"
                checked={includeInternal}
                onChange={e => setIncludeInternal(e.target.checked)}
                className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 cursor-pointer accent-orange"
              />
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                Показывать служебные
              </span>
              {(data?.internalAccounts?.total || 0) > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  includeInternal
                    ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400'
                }`}>
                  {includeInternal ? `Включая ${data?.internalAccounts?.total}` : `${data?.internalAccounts?.total} скрыто`}
                </span>
              )}
            </label>
          </div>
        </div>
      </div>

      {/* 1.5 Data Invariant Alerts */}
      {data.invariants && data.invariants.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-3.5 text-xs space-y-1">
          <div className="font-bold text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Обнаружены аномалии инвариантов данных ({data.invariants.length}):</span>
          </div>
          {data.invariants.map((inv, idx) => (
            <div key={idx} className="text-[11px] text-rose-700 dark:text-rose-300 pl-6">
              • {inv.message}
            </div>
          ))}
        </div>
      )}

      {/* 2. Top Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        {/* Card 1: Gross Revenue */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1" title="Выручка брутто = сумма действующих (не возвращённых) оплат в Robokassa">
              Выручка брутто <Info className="w-3 h-3 text-zinc-400" />
            </span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 flex items-baseline">
            <span>{finance.grossRevenue.toLocaleString('ru-RU')} ₽</span>
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 space-y-0.5">
            <div>{finance.paymentsCount} действующих оплат</div>
            {finance.refundsCount > 0 && (
              <div className="text-rose-600 font-semibold">
                Возвраты: {finance.refundsCount} шт. / −{finance.refundsSum.toLocaleString('ru-RU')} ₽
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Net Credited (Balance) */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1" title="Зачислено (нетто) = выручка брутто − комиссия шлюза Robokassa">
              Зачислено (нетто) <Info className="w-3 h-3 text-zinc-400" />
            </span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {finance.netBalance.toLocaleString('ru-RU')} ₽
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Комиссия (расчётная/факт.): {finance.commissionRobokassa.toLocaleString('ru-RU')} ₽
          </div>
        </div>

        {/* Card 3: Net After Tax */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1" title="Чистыми после налога = зачислено (нетто) − налог НПД. База налога задаётся в настройках.">
              Чистыми после налога <Info className="w-3 h-3 text-zinc-400" />
            </span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {finance.netAfterTax.toLocaleString('ru-RU')} ₽
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            НПД {Math.round(((finance.taxSettings?.effectiveTaxRate ?? finance.taxSettings?.taxRate) || 0.04) * 100)}%{finance.taxSettings?.taxBonusActive ? ' (бонус)' : ''} ({finance.taxSettings?.taxBaseMode === 'net' ? 'с нетто' : 'с брутто'}): {finance.taxAmount.toLocaleString('ru-RU')} ₽
          </div>
        </div>

        {/* Card 4: Visitors (Like-for-like to yesterday) */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Посетители (к вчера)</span>
            <Activity className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 flex items-baseline space-x-1.5">
            <span>{kpis.usersToday}</span>
            <span className={`text-xs font-bold ${kpis.dailyGrowthPercent >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {kpis.dailyGrowthPercent >= 0 ? `+${kpis.dailyGrowthPercent}%` : `${kpis.dailyGrowthPercent}%`}
            </span>
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Вчера: {kpis.usersYesterday} чел.
          </div>
        </div>

        {/* Card 5: Pro Subscribers */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Подписчики Pro</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-purple-600 dark:text-purple-400 mt-1 flex items-baseline">
            <span>{subscriptions.activeCount} чел.</span>
            {Boolean(subscriptions.unlinkedPaidCount) && (
              <span className="text-[11px] text-amber-600 font-semibold ml-1" title="Оплачено в Robokassa, но аккаунт студента на сайте ещё не привязан">
                (+{subscriptions.unlinkedPaidCount} без акк.)
              </span>
            )}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Бессрочные: {subscriptions.lifetimeCount} чел.
          </div>
        </div>

        {/* Card 6: Conversion Rate */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Конверсия</span>
            <Percent className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
            {kpis.conversionRate}%
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            {subscriptions.activeCount} из {kpis.totalUsers} студентов
          </div>
        </div>
      </div>

      {/* 2.1 Dedicated Internal Accounts Card / Bar */}
      <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 dark:from-amber-950/30 dark:via-orange-950/20 dark:to-zinc-900 border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 dark:bg-amber-500/30 flex items-center justify-center shrink-0 text-amber-700 dark:text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap">
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Служебные и тестовые аккаунты
                </h4>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                  {data?.internalAccounts?.total || 0} аккаунтов
                </span>
                {includeInternal ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-600 text-white">
                    Включены в метрики
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Исключены из выручки и расчетов
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                Сотрудники: <b>{data?.internalAccounts?.bySubtype?.employee || 0}</b> • Тестовые: <b>{data?.internalAccounts?.bySubtype?.test || 0}</b> • Разработчики: <b>{data?.internalAccounts?.bySubtype?.developer || 0}</b> • Бессрочный доступ Pro: <b>{data?.internalAccounts?.byPlan?.lifetime || 0}</b> • Активно за 24ч: <b>{data?.internalAccounts?.activeNow || 0}</b>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setShowGrantModal(true)}
              className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1 shadow-sm cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Выдать доступ</span>
            </button>
            <button
              onClick={() => setShowBulkMarkModal(true)}
              className="px-3 py-1.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Массовая разметка</span>
            </button>
            <button
              onClick={() => setActiveTab('internal')}
              className="px-3 py-1.5 bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 text-amber-900 dark:text-amber-200 rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1 cursor-pointer"
            >
              <span>Открыть реестр ({data?.internalAccounts?.total || 0}) →</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Section Navigation: Responsive Dropdown on Mobile/Tablet (< 1024px), Wrapped Tabs on Desktop (>= 1024px) */}
      {(() => {
        const tabs = [
          { id: 'dailyActivity', label: 'Активность по дням', icon: Activity },
          { id: 'accounts', label: 'Все аккаунты', icon: Users },
          { id: 'finance', label: 'Финансы и сверка Robokassa', icon: DollarSign },
          { id: 'students', label: 'Подписки и студенты', icon: GraduationCap },
          { id: 'internal', label: `Служебные аккаунты (${data?.internalAccounts?.total || 0})`, icon: ShieldCheck },
          { id: 'funnel', label: 'Воронка продаж и оплат', icon: TrendingUp },
          { id: 'content', label: 'Контент и успеваемость', icon: BookOpen },
          { id: 'traffic', label: 'Трафик и устройства', icon: BarChart3 },
          { id: 'transactions', label: 'Реестр операций', icon: Receipt }
        ];
        const activeTabObj = tabs.find(t => t.id === activeTab) || tabs[0];
        const ActiveIcon = activeTabObj.icon;

        return (
          <>
            {/* Mobile / Tablet Dropdown Selector (< 1024px) */}
            <div className="lg:hidden relative">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(prev => !prev)}
                className="w-full flex items-center justify-between px-4 py-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 min-h-[44px] cursor-pointer"
              >
                <div className="flex items-center space-x-2.5 truncate">
                  <ActiveIcon className="w-4 h-4 text-orange shrink-0" />
                  <span className="truncate">{activeTabObj.label}</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-zinc-400 shrink-0 ml-2 transition-transform duration-200 ${isMobileNavOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMobileNavOpen && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-float z-30 p-1.5 space-y-1">
                  {tabs.map(tab => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id as any);
                          setIsMobileNavOpen(false);
                        }}
                        className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-left ${
                          isActive
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold'
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop Section Navigation Tabs (>= 1024px) */}
            <div className="hidden lg:flex flex-wrap items-center gap-1.5 border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
              {tabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        );
      })()}

      {/* TAB 0: DAILY ACTIVITY */}
      {activeTab === 'dailyActivity' && (
        <DashboardErrorBoundary title="Активность по дням">
          <AdminDailyActivity
            dailyHistory={data?.dailyHistory || []}
            comparison={data?.comparison || null}
            period={period}
            onPeriodChange={setPeriod}
            customFrom={customFrom}
            setCustomFrom={setCustomFrom}
            customTo={customTo}
            setCustomTo={setCustomTo}
            includeBots={includeBots}
            setIncludeBots={setIncludeBots}
            includeInternal={includeInternal}
            onRefresh={() => fetchAnalytics(true)}
          />
        </DashboardErrorBoundary>
      )}

      {/* TAB 0.5: ALL REGISTERED ACCOUNTS */}
      {activeTab === 'accounts' && (
        <DashboardErrorBoundary title="Все аккаунты">
          <AdminAccountsDirectory
            includeInternal={includeInternal}
            onToggleInternal={setIncludeInternal}
          />
        </DashboardErrorBoundary>
      )}

      {/* TAB 1: FINANCE & RECONCILIATION */}
      {activeTab === 'finance' && (
        <DashboardErrorBoundary title="Финансы и сверка Robokassa">
        <div className="space-y-6">
          {/* Reconciliation Block (СВЕРКА) */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center space-x-2 flex-wrap gap-1">
                  <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    Блок «Сверка»: Robokassa vs Сайт vs «Мой налог»
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    Контроль НПД (422-ФЗ)
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Сверка поступлений на платформе с операциями шлюза Robokassa (InvId) и чеками самозанятого
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowReconcileModal(true)}
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Импорт CSV Robokassa / Сверить</span>
                </button>
                <div className="px-2.5 py-1 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-zinc-500">Остаток Robokassa: </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {finance.currentRobokassaBalance.toLocaleString('ru-RU')} ₽
                  </span>
                  {finance.balanceMeta?.isManual && (
                    <span className="text-[10px] text-zinc-400">
                      (вручную {finance.balanceMeta.updatedAtMsk})
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => openPayoutModal()}
                    className="ml-1 px-2 py-0.5 text-[10px] font-bold rounded bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-zinc-800 dark:text-zinc-100 cursor-pointer"
                  >
                    + Вывод / остаток
                  </button>
                </div>
              </div>
            </div>

            {finance.balanceMeta?.payouts && finance.balanceMeta.payouts.length > 0 && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs flex-wrap gap-1">
                  <span className="font-bold text-zinc-700 dark:text-zinc-300">
                    Выводы средств из Robokassa ({finance.balanceMeta.payouts.length})
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {finance.balanceMeta.expectedBalanceCheck !== null && finance.balanceMeta.expectedBalanceCheck !== undefined
                      ? `Контроль (за всё время): нетто (${(finance.balanceMeta.allTimeNetBalance ?? finance.netBalance).toLocaleString('ru-RU')} ₽) − выводы (${(finance.payoutsSum || 0).toLocaleString('ru-RU')} ₽) = ${finance.balanceMeta.expectedBalanceCheck.toLocaleString('ru-RU')} ₽ (факт: ${finance.currentRobokassaBalance.toLocaleString('ru-RU')} ₽)`
                      : `Учтено за всё время: ${(finance.payoutsSum || 0).toLocaleString('ru-RU')} ₽${period !== 'all' && finance.balanceMeta.payoutsInPeriodSum !== undefined ? ` (за период: ${finance.balanceMeta.payoutsInPeriodSum.toLocaleString('ru-RU')} ₽)` : ''} · Остаток: ${finance.currentRobokassaBalance.toLocaleString('ru-RU')} ₽ · В ${finance.balanceMeta.unenteredPayoutsCount || 0} неучтённых выводах ожидается ≈ ${(finance.balanceMeta.impliedUnenteredPayouts || 0).toLocaleString('ru-RU')} ₽`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {finance.balanceMeta.payouts.map(p => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => openPayoutModal(p)}
                      title="Нажмите, чтобы указать или изменить сумму вывода"
                      className={`px-2.5 py-1 rounded-lg text-[11px] border transition-colors cursor-pointer ${
                        p.amount === null
                          ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200'
                          : 'bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-700 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      <b>{p.dateMsk.split(',')[0]}</b>: {p.amount !== null ? `${p.amount.toLocaleString('ru-RU')} ₽` : 'указать сумму'} ({p.status === 'completed' ? 'Выполнен' : p.status}) ✎
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input field for actual revenue from Moy Nalog */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-800/60 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700/60 text-xs">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-orange-600" />
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Сумма дохода в приложении «Мой налог»:
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <input
                    type="number"
                    value={myTaxInput}
                    onChange={e => setMyTaxInput(e.target.value)}
                    placeholder="Напр. 39880"
                    className="w-36 px-3 pr-7 py-1.5 text-xs font-mono font-bold rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-orange-500"
                  />
                  <span className="absolute right-2.5 top-1.5 text-zinc-400 font-bold">₽</span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveMyTaxAmount}
                  disabled={isSavingMyTax}
                  className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-900 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                >
                  {isSavingMyTax ? 'Сохранение...' : 'Сохранить для сверки'}
                </button>
                {finance.reconciliation.myTaxInputAmount !== null && (
                  <button
                    type="button"
                    onClick={handleResetMyTaxAmount}
                    disabled={isSavingMyTax}
                    className="px-2.5 py-1.5 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-zinc-700 dark:text-zinc-200 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                  >
                    Сбросить
                  </button>
                )}
              </div>
            </div>

            {/* Reconciliation Comparison Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <span className="text-[11px] font-semibold text-zinc-500 block">1. Выручка на сайте</span>
                <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-1 block">
                  {finance.reconciliation.siteTotal.toLocaleString('ru-RU')} ₽
                </span>
                <span className="text-[10px] text-zinc-400 mt-0.5 block">Подтверждённые заказы</span>
              </div>

              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <span className="text-[11px] font-semibold text-zinc-500 block">2. Реестр Robokassa</span>
                <span className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-1 block">
                  {finance.reconciliation.robokassaTotal.toLocaleString('ru-RU')} ₽
                </span>
                <span className="text-[10px] text-zinc-400 mt-0.5 block">{finance.paymentsCount} оплат брутто</span>
              </div>

              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <span className="text-[11px] font-semibold text-zinc-500 block">3. Отмечено вручную</span>
                <span className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-1 block">
                  {(finance.reconciliation.manuallyMarkedTotal ?? finance.reconciliation.myTaxTotal ?? 0).toLocaleString('ru-RU')} ₽
                </span>
                <span className="text-[10px] text-zinc-400 mt-0.5 block">{finance.reconciliation.manuallyMarkedCount || 0} оплат подтверждено</span>
              </div>

              <div className={`p-3.5 rounded-xl border ${
                finance.reconciliation.discrepancyAmount === null
                  ? 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-800'
                  : finance.reconciliation.discrepancyAmount === 0
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40'
                    : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40'
              }`}>
                <span className="text-[11px] font-semibold block text-zinc-600 dark:text-zinc-300">
                  4. Расхождение («Мой налог» vs Robokassa)
                </span>
                {finance.reconciliation.discrepancyAmount === null ? (
                  <>
                    <span className="text-sm font-bold text-zinc-600 dark:text-zinc-300 mt-1.5 block">
                      Введите сумму из Мой налог
                    </span>
                    <span className="text-[10px] text-zinc-400 mt-0.5 block">
                      Поле пустое — галочка совпадения не ставится
                    </span>
                  </>
                ) : (
                  <>
                    <span className={`text-lg font-bold mt-1 block ${
                      finance.reconciliation.discrepancyAmount === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                    }`}>
                      {finance.reconciliation.discrepancyAmount === 0 ? '0 ₽' : `${finance.reconciliation.discrepancyAmount > 0 ? '+' : ''}${finance.reconciliation.discrepancyAmount.toLocaleString('ru-RU')} ₽`}
                    </span>
                    <span className={`text-[10px] mt-0.5 block ${
                      finance.reconciliation.discrepancyAmount === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                    }`}>
                      {finance.reconciliation.discrepancyAmount === 0 ? '✓ Полное совпадение с доходом «Мой налог»' : 'Расхождение с введенным доходом из «Мой налог»'}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Unlinked paid orders requiring manual account binding */}
            {(finance.reconciliation.unlinkedPaidCount || 0) > 0 && (
              <div className="p-4 bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-900 dark:text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>Требуют ручной привязки к аккаунту ({finance.reconciliation.unlinkedPaidCount}):</span>
                </div>
                <div className="space-y-1.5">
                  {finance.reconciliation.unlinkedPaidList?.map(op => (
                    <div key={op.id} className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-zinc-900 px-3 py-2 rounded-lg border border-rose-200/70 dark:border-rose-900/30 text-xs">
                      <div>
                        <span className="font-mono font-bold">InvId {op.invId}</span>
                        <span className="text-zinc-500 ml-2">({op.dateMsk})</span>
                        <span className="ml-2 font-semibold">{op.amount} ₽ · {op.planTitle}</span>
                        <span className="ml-2 text-zinc-600 dark:text-zinc-300 font-mono">{op.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setLinkingOp(op); setLinkEmailInput(op.email || ''); }}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-semibold cursor-pointer"
                      >
                        Привязать к аккаунту
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Block: Orders without email & full list with receipt status */}
            <div className="p-4 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      Оплаты без email: {finance.reconciliation.missingEmailCount || 0}
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                      за последние 7 дней: {finance.reconciliation.missingEmailCount7d || 0}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                    Без email покупателя Robokassa не может отправить чек самозанятого из «Мой налог». Показаны оплаты без email за выбранный срез ({finance.reconciliation.missingEmailCount || 0}) и статус их чеков.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportMissingEmailsCsv}
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>📥 Экспорт CSV без email</span>
                </button>
              </div>

              {(finance.reconciliation.missingEmailList || []).length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {finance.reconciliation.missingEmailList!.map((item: any) => (
                    <div key={item.id} className="px-3 py-2 bg-white dark:bg-zinc-900 rounded-lg border border-amber-200/70 dark:border-amber-900/30 flex items-center justify-between text-[11px] gap-2">
                      <div>
                        <span className="font-mono font-bold">{item.invId}</span>
                        <span className="text-zinc-400 ml-1.5">(Robox {item.robokassaOpId})</span>
                        <div className="text-zinc-500">{item.dateMsk} · {item.amount} ₽</div>
                        {item.consentEmail && (
                          <div className="text-emerald-700 dark:text-emerald-400 font-mono text-[10px]">
                            Email согласия: {formatEmail(item.consentEmail, item.id)}
                          </div>
                        )}
                      </div>
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                        item.hasReceipt
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}>
                        {item.hasReceipt ? `Пробит (${item.receiptNumber || 'да'})` : 'Не пробит'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Line-by-line Manual Receipt Checklist */}
            {finance.reconciliation.missingReceiptsCount > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center">
                  <Receipt className="w-3.5 h-3.5 text-zinc-500 mr-1.5" />
                  <span>Отметить сформированные чеки («Мой налог»):</span>
                </h3>
                <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Robokassa №</th>
                        <th className="px-3.5 py-2.5 font-semibold">Дата MSK</th>
                        <th className="px-3.5 py-2.5 font-semibold">Студент</th>
                        <th className="px-3.5 py-2.5 font-semibold">Email</th>
                        <th className="px-3.5 py-2.5 font-semibold">Тариф</th>
                        <th className="px-3.5 py-2.5 font-semibold">Сумма</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Действие</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {finance.reconciliation.missingReceiptsList.map(op => (
                        <tr key={op.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                          <td className="px-3.5 py-2.5 font-mono text-zinc-700 dark:text-zinc-300">{op.robokassaOpId}</td>
                          <td className="px-3.5 py-2.5 text-zinc-600 dark:text-zinc-400">{op.dateMsk}</td>
                          <td className="px-3.5 py-2.5 font-medium text-zinc-800 dark:text-zinc-200">{op.userName}</td>
                          <td className="px-3.5 py-2.5">
                            {op.email && op.email !== '—' ? (
                              <span className="text-zinc-600 dark:text-zinc-400 font-mono text-[11px]">
                                {formatEmail(op.email, op.id)}
                              </span>
                            ) : op.consentEmail ? (
                              <span className="text-emerald-700 dark:text-emerald-400 font-mono text-[11px]" title="Email из согласия перед оплатой (в профиле не сохранён)">
                                {formatEmail(op.consentEmail, op.id)} (согласие)
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                ⚠️ Без email
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-2.5 text-zinc-700 dark:text-zinc-300">{op.planTitle}</td>
                          <td className="px-3.5 py-2.5 font-bold text-zinc-900 dark:text-zinc-100">{op.amount} ₽</td>
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              onClick={() => {
                                setMarkingReceiptOp(op);
                                setReceiptInputNumber(`чек_${op.invId}`);
                                setReceiptInputDate(op.dateMsk || '');
                              }}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-semibold transition-all inline-flex items-center space-x-1 cursor-pointer"
                            >
                              <Receipt className="w-3 h-3" />
                              <span>Отметить чек</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pending Orders waiting for Robokassa ResultURL */}
            {(finance.reconciliation.pendingCount || 0) > 0 && (
              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-500" />
                    Ожидают подтверждения от Robokassa ({finance.reconciliation.pendingCount} шт. / {(finance.reconciliation.pendingSum || 0).toLocaleString('ru-RU')} ₽)
                  </span>
                </div>
                <div className="space-y-1">
                  {finance.reconciliation.pendingOperations?.map(op => (
                    <div key={op.id} className="flex flex-wrap items-center justify-between text-[11px] bg-white dark:bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-200/70 dark:border-zinc-800">
                      <span><b className="font-mono">{op.invId}</b> · {op.dateMsk} · {op.userName} ({op.email || 'без email'})</span>
                      <span className="font-semibold text-amber-600">{op.amount} ₽ ({op.planTitle})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Refunds Section in Reconciliation */}
            {finance.reconciliation.refundsCount > 0 && (
              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <h3 className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center">
                  <XCircle className="w-3.5 h-3.5 mr-1.5" />
                  <span>Зафиксированные возвраты ({finance.reconciliation.refundsCount} шт. / −{finance.refundsSum.toLocaleString('ru-RU')} ₽):</span>
                </h3>
                <div className="overflow-x-auto border border-rose-200 dark:border-rose-900/30 rounded-xl bg-rose-50/20 dark:bg-rose-950/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300">
                      <tr>
                        <th className="px-3.5 py-2 font-semibold">InvId / Robox</th>
                        <th className="px-3.5 py-2 font-semibold">Создан / Выполнен</th>
                        <th className="px-3.5 py-2 font-semibold">Студент</th>
                        <th className="px-3.5 py-2 font-semibold">Сумма / Комиссия</th>
                        <th className="px-3.5 py-2 font-semibold">Причина</th>
                        <th className="px-3.5 py-2 font-semibold">Чек по возврату</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Статус доступа</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100 dark:divide-rose-900/20">
                      {finance.reconciliation.refundsList.map(r => (
                        <tr key={r.id}>
                          <td className="px-3.5 py-2 font-mono text-zinc-800 dark:text-zinc-200">
                            <div className="font-bold">{r.invId || r.robokassaOpId}</div>
                            {r.robokassaOpId && r.robokassaOpId !== r.invId && (
                              <div className="text-[10px] text-zinc-400">Robox: {r.robokassaOpId}</div>
                            )}
                          </td>
                          <td className="px-3.5 py-2 text-zinc-600 dark:text-zinc-400">
                            <div>{r.refundedAtMsk}</div>
                            {r.refundCreatedAtMsk && r.refundCreatedAtMsk !== '—' && (
                              <div className="text-[10px] text-zinc-400">Заявка: {r.refundCreatedAtMsk}</div>
                            )}
                          </td>
                          <td className="px-3.5 py-2 text-zinc-800 dark:text-zinc-200">
                            {r.userName} ({formatEmail(r.email, r.id)})
                          </td>
                          <td className="px-3.5 py-2">
                            <div className="font-bold text-rose-600">-{r.amount} ₽</div>
                            <div className="text-[10px] text-zinc-400">Комиссия: -{r.commission ?? 0} ₽</div>
                          </td>
                          <td className="px-3.5 py-2 text-zinc-500">{r.reason}</td>
                          <td className="px-3.5 py-2">
                            {r.receiptRevoked ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                                ✓ Аннулирован в «Мой налог»
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggleRefundReceipt(r.id || r.robokassaOpId)}
                                className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 transition-colors cursor-pointer"
                              >
                                Аннулировать чек
                              </button>
                            )}
                          </td>
                          <td className="px-3.5 py-2 text-right space-y-1">
                            <div className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                              r.accessRevoked
                                ? 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            }`}>
                              {r.accessStatusNote || (r.accessRevoked ? 'Доступ отозван' : 'Доступ сохранён')}
                            </div>
                            {r.userId && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setRevokingRefund(r)}
                                  className="text-[10px] text-orange-600 hover:underline font-semibold cursor-pointer"
                                >
                                  Управление Pro доступом
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Tariffs & Methods Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Tariffs Breakdown */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <Layers className="w-4 h-4 text-orange-600 mr-2" />
                <span>Распределение по тарифам (по числу и по сумме)</span>
              </h3>
              <div className="space-y-2.5">
                {finance.tariffBreakdown.map(t => (
                  <div key={t.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {t.name} ({t.price.toLocaleString('ru-RU')} ₽)
                      </span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        {t.netCount} оплат ({t.percentageByCount ?? t.percentage}% по числу) · {t.netRevenue.toLocaleString('ru-RU')} ₽ ({t.percentageByAmount ?? t.percentage}% по сумме)
                      </span>
                    </div>
                    <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-orange-600 h-full rounded-full transition-all"
                        style={{ width: `${t.percentageByAmount ?? t.percentage}%` }}
                      ></div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>Комиссия шлюза: {t.commission.toLocaleString('ru-RU')} ₽</span>
                      <span>Чистыми: {(t.netRevenue - t.commission).toLocaleString('ru-RU')} ₽</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Methods & Tax Summary */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <CreditCard className="w-4 h-4 text-blue-600 mr-2" />
                <span>Способы оплаты (Robokassa) и налог самозанятого</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/50 dark:border-emerald-900/30 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-zinc-500 font-semibold block">Ставка налога (НПД)</span>
                    <span className="text-xs font-bold text-emerald-600">
                      {Math.round((finance.taxSettings?.taxRate || 0.04) * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleUpdateTaxRate(0.03)}
                      disabled={isUpdatingTaxRate}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        (finance.taxSettings?.taxRate || 0.04) <= 0.035
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-300'
                      }`}
                    >
                      3% (бонус)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateTaxRate(0.04)}
                      disabled={isUpdatingTaxRate}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        (finance.taxSettings?.taxRate || 0.04) > 0.035
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-300'
                      }`}
                    >
                      4% (стандарт)
                    </button>
                  </div>
                  <div className="flex items-center gap-1 pt-1">
                    <button
                      type="button"
                      onClick={() => handleUpdateTaxRate(undefined, 'gross')}
                      disabled={isUpdatingTaxRate}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        (finance.taxSettings?.taxBaseMode || 'gross') === 'gross'
                          ? 'bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      с брутто
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateTaxRate(undefined, 'net')}
                      disabled={isUpdatingTaxRate}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        finance.taxSettings?.taxBaseMode === 'net'
                          ? 'bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      с зачисленной суммы
                    </button>
                  </div>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 block">
                    Налог: <strong className="text-zinc-900 dark:text-zinc-100">{finance.taxAmount.toLocaleString('ru-RU')} ₽</strong> (база: {finance.taxBase.toLocaleString('ru-RU')} ₽, {finance.taxSettings?.taxBaseMode === 'net' ? 'зачислено нетто' : 'выручка брутто'})
                  </span>
                </div>
                <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200/50 dark:border-blue-900/30">
                  <span className="text-[11px] text-zinc-500 font-semibold block">Срок уплаты налога</span>
                  <span className="text-sm font-bold text-blue-600 mt-1 block">{finance.paymentDeadline}</span>
                  <span className="text-[10px] text-zinc-400 mt-0.5 block">В приложении «Мой налог»</span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
                  Платежные методы (сумма = 100%):
                </span>
                {finance.methodsBreakdown.map(m => (
                  <div key={m.method} className="flex items-center justify-between text-xs py-1 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                    <span className="text-zinc-600 dark:text-zinc-400">{m.method}</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {m.count} оплат ({m.percentageByCount ?? m.percentage}% по числу) · {m.amount.toLocaleString('ru-RU')} ₽ ({m.percentageByAmount ?? m.percentage}% по сумме)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Expenses & Operating ROI */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                  <Building className="w-4 h-4 text-zinc-600 mr-2" />
                  <span>Учёт расходов платформы и чистая операционная прибыль</span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Сервер, хостинг, реклама в студенческих Telegram-каналах и доменные имена
                </p>
              </div>
              <button
                onClick={() => setIsAddingExpense(true)}
                className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold transition-all inline-flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить расход</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                <span className="text-xs text-zinc-500 font-semibold block">Всего расходов</span>
                <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-1 block">
                  {finance.expensesTotal.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/50">
                <span className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold block">Чистая прибыль (EBIT)</span>
                <span className="text-lg font-bold text-emerald-600 mt-1 block">
                  {finance.operatingProfit.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200/50">
                <span className="text-xs text-blue-800 dark:text-blue-300 font-semibold block">Рентабельность (ROI)</span>
                <span className="text-lg font-bold text-blue-600 mt-1 block">
                  {finance.roiPercent}%
                </span>
              </div>
            </div>

            {finance.expenses.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500">
                    <tr>
                      <th className="px-3.5 py-2 font-semibold">Категория</th>
                      <th className="px-3.5 py-2 font-semibold">Название</th>
                      <th className="px-3.5 py-2 font-semibold">Сумма</th>
                      <th className="px-3.5 py-2 font-semibold text-right">Удалить</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {finance.expenses.map(e => (
                      <tr key={e.id}>
                        <td className="px-3.5 py-2 text-zinc-600 dark:text-zinc-400">{e.category}</td>
                        <td className="px-3.5 py-2 font-medium text-zinc-900 dark:text-zinc-100">{e.title}</td>
                        <td className="px-3.5 py-2 font-bold text-zinc-900 dark:text-zinc-100">{e.amount} ₽</td>
                        <td className="px-3.5 py-2 text-right">
                          <button
                            onClick={() => handleDeleteExpense(e.id)}
                            className="text-zinc-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        </DashboardErrorBoundary>
      )}

      {/* TAB 2: STUDENTS & SUBSCRIPTIONS */}
      {activeTab === 'students' && (
        <DashboardErrorBoundary title="Подписки и студенты">
        <div className="space-y-6">
          {/* Subscriptions Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-xs text-zinc-500 font-semibold block">Активные Pro</span>
              <span className="text-2xl font-bold text-purple-600 mt-1 block">{subscriptions.activeCount}</span>
              <span className="text-[11px] text-zinc-400 mt-1 block">Доступ ко всем 11 предметам</span>
            </div>

            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-xs text-zinc-500 font-semibold block">Истекают в 30 дней</span>
              <span className="text-2xl font-bold text-amber-600 mt-1 block">{subscriptions.expiring30DaysCount}</span>
              <span className="text-[11px] text-zinc-400 mt-1 block">Кандидаты на продление</span>
            </div>

            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-xs text-zinc-500 font-semibold block">Бессрочные (вечные)</span>
              <span className="text-2xl font-bold text-emerald-600 mt-1 block">{subscriptions.lifetimeCount}</span>
              <span className="text-[11px] text-zinc-400 mt-1 block">Тариф «Навсегда» (2 990 ₽)</span>
            </div>

            <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-xs text-zinc-500 font-semibold block">Повторные покупки</span>
              <span className="text-2xl font-bold text-blue-600 mt-1 block">{subscriptions.renewalsCount}</span>
              <span className="text-[11px] text-zinc-400 mt-1 block">Продления подписки</span>
            </div>
          </div>

          {/* Universities & Courses Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* By University */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <GraduationCap className="w-4 h-4 text-orange-600 mr-2" />
                <span>Студенты по медицинским вузам</span>
              </h3>
              <div className="space-y-2">
                {students.byUniversity.map(u => (
                  <div key={u.name} className="flex items-center justify-between text-xs py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{u.name}</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-lg">
                      {u.count} чел.
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* By Course */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <Users className="w-4 h-4 text-blue-600 mr-2" />
                <span>Распределение по курсам</span>
              </h3>
              <div className="space-y-2">
                {students.byCourse.map(c => (
                  <div key={c.course} className="flex items-center justify-between text-xs py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{c.course} курс</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-lg">
                      {c.count} чел.
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Retention Matrix */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
              <Activity className="w-4 h-4 text-emerald-600 mr-2" />
              <span>Недельные когорты удержания студентов (Retention Matrix)</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Когорта</th>
                    <th className="px-3.5 py-2 font-semibold">Размер</th>
                    <th className="px-3.5 py-2 font-semibold">1-я неделя</th>
                    <th className="px-3.5 py-2 font-semibold">2-я неделя</th>
                    <th className="px-3.5 py-2 font-semibold">3-я неделя</th>
                    <th className="px-3.5 py-2 font-semibold">4-я неделя</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {students.retentionCohorts.map((c: any) => (
                    <tr key={c.cohort}>
                      <td className="px-3.5 py-2 font-medium text-zinc-800 dark:text-zinc-200">{c.cohort}</td>
                      <td className="px-3.5 py-2 font-bold">{c.size} чел.</td>
                      <td className="px-3.5 py-2 text-emerald-600 font-bold">{c.w1 === null ? '—' : `${c.w1}%`}</td>
                      <td className="px-3.5 py-2 text-emerald-600 font-bold">{c.w2 === null ? '—' : `${c.w2}%`}</td>
                      <td className="px-3.5 py-2 text-emerald-600 font-bold">{c.w3 === null ? '—' : `${c.w3}%`}</td>
                      <td className="px-3.5 py-2 text-emerald-600 font-bold">{c.w4 === null ? '—' : `${c.w4}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        </DashboardErrorBoundary>
      )}

      {/* TAB: INTERNAL ACCOUNTS (ВНУТРЕННИЕ АККАУНТЫ) */}
      {activeTab === 'internal' && (
        <DashboardErrorBoundary title="Служебные аккаунты">
        <div className="space-y-6">
          {/* Top Control Bar for Internal Accounts */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                  <ShieldCheck className="w-4 h-4 text-amber-500 mr-2" />
                  <span>Реестр внутренних и служебных аккаунтов</span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Аккаунты команды, тестировщиков и разработчиков с полным доступом ко всем материалам без искажения финансовых метрик
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowGrantModal(true)}
                  className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Выдать доступ вручную</span>
                </button>
                <button
                  onClick={() => setShowBulkMarkModal(true)}
                  className="px-3.5 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Массовая разметка</span>
                </button>
              </div>
            </div>

            {/* Quick KPI stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl">
                <span className="text-[11px] font-semibold text-zinc-500 block">Всего служебных</span>
                <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {data?.internalAccounts?.total || 0}
                </span>
                <span className="text-[10px] text-zinc-400">В базе данных</span>
              </div>
              <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 block">Сотрудники</span>
                <span className="text-xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5 block">
                  {data?.internalAccounts?.bySubtype?.employee || 0}
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Командный доступ</span>
              </div>
              <div className="p-3 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-100 dark:border-purple-900/30">
                <span className="text-[11px] font-semibold text-purple-800 dark:text-purple-300 block">Тестировщики / QA</span>
                <span className="text-xl font-bold text-purple-700 dark:text-purple-300 mt-0.5 block">
                  {data?.internalAccounts?.bySubtype?.test || 0}
                </span>
                <span className="text-[10px] text-purple-600 dark:text-purple-400">Тестовые аккаунты</span>
              </div>
              <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-100 dark:border-blue-900/30">
                <span className="text-[11px] font-semibold text-blue-800 dark:text-blue-300 block">Бессрочный доступ</span>
                <span className="text-xl font-bold text-blue-700 dark:text-blue-300 mt-0.5 block">
                  {data?.internalAccounts?.byPlan?.lifetime || 0}
                </span>
                <span className="text-[10px] text-blue-600 dark:text-blue-400">Пожизненный Pro</span>
              </div>
            </div>

            {/* Subtype Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
                {[
                  { id: 'all', label: `Все (${data?.internalAccounts?.total || 0})` },
                  { id: 'employee', label: `Сотрудники (${data?.internalAccounts?.bySubtype?.employee || 0})` },
                  { id: 'test', label: `Тестировщики (${data?.internalAccounts?.bySubtype?.test || 0})` },
                  { id: 'developer', label: `Разработчики (${data?.internalAccounts?.bySubtype?.developer || 0})` }
                ].map(sub => (
                  <button
                    key={sub.id}
                    onClick={() => setInternalSubtypeFilter(sub.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      internalSubtypeFilter === sub.id
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Поиск по email или имени..."
                  value={internalSearch}
                  onChange={e => setInternalSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Table of Internal Accounts */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-500 uppercase tracking-wider text-[10px] font-bold border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3">Пользователь / Email</th>
                    <th className="px-4 py-3">Категория</th>
                    <th className="px-4 py-3">Тариф доступа</th>
                    <th className="px-4 py-3">Причина выдачи</th>
                    <th className="px-4 py-3">Создан / Вход</th>
                    <th className="px-4 py-3 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {(() => {
                    const list = (data?.internalAccounts?.list || []).filter(u => {
                      if (internalSubtypeFilter !== 'all' && u.internalSubtype !== internalSubtypeFilter) return false;
                      if (internalSearch) {
                        const s = norm(internalSearch);
                        return norm(u.email).includes(s) || norm(u.name).includes(s);
                      }
                      return true;
                    });

                    if (list.length === 0) {
                      return (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                            Служебные аккаунты по выбранным критериям не найдены.
                          </td>
                        </tr>
                      );
                    }

                    return list.map(u => {
                      const isRevealed = showMaskedEmails || revealedEmails[u.id];
                      const masked = formatEmail(u.email, u.id);

                      return (
                        <tr key={u.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center space-x-2">
                              <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-bold flex items-center justify-center text-xs shrink-0">
                                {(u.name || u.email || 'С')[0].toUpperCase()}
                              </div>
                              <div>
                                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                                  {u.name || 'Служебный аккаунт'}
                                </div>
                                <div className="text-[11px] text-zinc-500 flex items-center space-x-1">
                                  <span>{isRevealed ? u.email : masked}</span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(u.email);
                                      setCopiedId(`email_${u.id}`);
                                      setTimeout(() => setCopiedId(null), 1500);
                                    }}
                                    className="p-0.5 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                                    title="Скопировать email"
                                  >
                                    {copiedId === `email_${u.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              u.internalSubtype === 'employee'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : u.internalSubtype === 'test'
                                  ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                                  : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                            }`}>
                              {u.internalSubtype === 'employee' ? 'Сотрудник' : u.internalSubtype === 'test' ? 'Тестировщик' : 'Разработчик'}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 font-semibold text-[11px]">
                              {u.accessTypeLabel || (u.subscriptionPlan === 'lifetime' ? 'Бессрочный Pro' : u.subscriptionPlan === 'year' ? 'Учебный год Pro' : 'Семестр Pro')}
                            </span>
                            {u.subscriptionExpiresAtMsk && (
                              <div className="text-[10px] text-zinc-400 mt-0.5">Срок: {u.subscriptionExpiresAtMsk}</div>
                            )}
                          </td>

                          <td className="px-4 py-3">
                            <span className="text-zinc-600 dark:text-zinc-300 text-[11px] max-w-[200px] truncate block" title={u.internalReason}>
                              {u.internalReason || '—'}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-zinc-500 text-[11px]">
                            <div>Создан: {u.createdAtMsk || 'неизвестно'}</div>
                            <div className="text-[10px] text-zinc-400">Вход: {u.lastLoginMsk || 'Не входил'}</div>
                          </td>

                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleToggleSingleAccount(u, false)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                              title="Снять служебный статус и вернуть в студенты"
                            >
                              Снять статус
                            </button>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Log on Internal Accounts */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center">
              <ShieldAlert className="w-4 h-4 text-orange-600 mr-2" />
              <span>Журнал действий со служебными аккаунтами</span>
            </h4>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-60 overflow-y-auto">
              {(data?.auditLog || [])
                .filter(l => l.action.includes('INTERNAL') || l.action.includes('GRANT'))
                .slice(0, 10)
                .map(l => (
                  <div key={l.id} className="py-2 flex items-start justify-between text-xs">
                    <div>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">{l.action}</span>
                      <p className="text-zinc-600 dark:text-zinc-400 text-[11px] mt-0.5">{l.details}</p>
                    </div>
                    <div className="text-[10px] text-zinc-400 shrink-0 ml-3 text-right">
                      <div>{l.timestampMsk}</div>
                      <div>{l.actor}</div>
                    </div>
                  </div>
                ))}
              {(!data?.auditLog || data.auditLog.filter(l => l.action.includes('INTERNAL') || l.action.includes('GRANT')).length === 0) && (
                <div className="py-3 text-center text-xs text-zinc-400">
                  Записей в журнале аудита пока нет.
                </div>
              )}
              {data?.internalAccounts?.auditOrphanEmails && data.internalAccounts.auditOrphanEmails.length > 0 && (
                <div className="mt-2 p-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 rounded-lg text-[11px] text-amber-800 dark:text-amber-200">
                  ⚠️ В журнале аудита упоминаются удалённые/тестовые аккаунты, отсутствующие в текущем списке: <b>{data.internalAccounts.auditOrphanEmails.join(', ')}</b>
                </div>
              )}
            </div>
          </div>
        </div>
        </DashboardErrorBoundary>
      )}

      {/* TAB 3: FUNNEL & CHECKOUT */}
      {activeTab === 'funnel' && (
        <DashboardErrorBoundary title="Воронка продаж и оплат">
        <div className="space-y-6">
          {/* Main User Progression Funnel */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Сквозная воронка активации и оплаты (Visitor → Pro)
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Конверсия перехода студентов по ключевым образовательным рубежам
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 pt-2">
              {funnel.userFunnelSteps.map((s, idx) => (
                <div
                  key={s.step}
                  className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800 relative"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-bold">Шаг {s.step}</span>
                    <span className="font-semibold text-emerald-600">{s.conversionFromStart}%</span>
                  </div>
                  <div className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-1">
                    {s.count.toLocaleString('ru-RU')} чел.
                  </div>
                  <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mt-1">
                    {s.name}
                  </div>
                  {idx > 0 && (
                    <div className="mt-2 text-[11px] text-zinc-400">
                      Конверсия шага: <span className="font-bold text-zinc-700 dark:text-zinc-200">{s.conversionFromPrev}%</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Checkout Funnel & Abandoned Checkouts */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                  <CreditCard className="w-4 h-4 text-orange-600 mr-2" />
                  <span>Брошенные корзины и попытки оплаты</span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Студенты, которые заполнили оферту и перешли к оплате Robokassa, но не завершили транзакцию
                </p>
              </div>
              <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300">
                Брошено: {funnel.checkoutFunnel.abandonedCount} шт.
              </span>
            </div>

            {funnel.checkoutFunnel.abandonedList.length > 0 && (
              <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500">
                    <tr>
                      <th className="px-3.5 py-2 font-semibold">Email студента</th>
                      <th className="px-3.5 py-2 font-semibold">Выбранный тариф</th>
                      <th className="px-3.5 py-2 font-semibold">Дата попытки MSK</th>
                      <th className="px-3.5 py-2 font-semibold text-right">Статус</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {funnel.checkoutFunnel.abandonedList.map((a, i) => (
                      <tr key={i} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20">
                        <td className="px-3.5 py-2 font-mono text-zinc-700 dark:text-zinc-300">
                          {formatEmail(a.email, `ab_${i}`)}
                          {(a as any).attempts > 1 && (
                            <span className="ml-1.5 text-[10px] text-zinc-400">({(a as any).attempts} попыток)</span>
                          )}
                        </td>
                        <td className="px-3.5 py-2 font-medium text-zinc-800 dark:text-zinc-200">
                          {a.planId === 'year' ? 'Учебный год (1790 ₽)' : a.planId === 'lifetime' ? 'Бессрочный (2990 ₽)' : 'Семестр (890 ₽)'}
                        </td>
                        <td className="px-3.5 py-2 text-zinc-500">{a.dateMsk}</td>
                        <td className="px-3.5 py-2 text-right">
                          {(a as any).paidLater ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                              ✓ Оплатил позже
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                              Не оплачено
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
        </div>
        </DashboardErrorBoundary>
      )}

      {/* TAB 4: CONTENT & QUIZZES */}
      {activeTab === 'content' && (
        <DashboardErrorBoundary title="Контент и успеваемость">
        <div className="space-y-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Фильтр по дисциплине:
            </span>
            <select
              value={filterDiscipline}
              onChange={e => setFilterDiscipline(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 max-w-full"
            >
              <option value="all">Все дисциплины ({initialDisciplines.length})</option>
              {initialDisciplines.map(d => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Top Studied Disciplines */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                  <BookOpen className="w-4 h-4 text-orange-600 mr-2" />
                  <span>Топ изучаемых предметов</span>
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {(content.popularContent as any).denominatorLabel || 'Уникальные читатели по дисциплинам'} (всего {(content.popularContent as any).totalDisciplineReaders ?? '—'}, сумма = 100%)
                </p>
              </div>
              <div className="space-y-2">
                {content.popularContent.disciplines.map(d => (
                  <div key={d.id} className="p-2.5 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">{d.title}</span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">{d.uniqueUsers || d.views} чел. ({d.percentage}%)</span>
                    </div>
                    <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-orange-600 h-full rounded-full" style={{ width: `${d.percentage}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Average Score & Hardest Questions */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <Award className="w-4 h-4 text-emerald-600 mr-2" />
                <span>Средний балл тестирования по дисциплинам</span>
              </h3>
              <div className="space-y-2">
                {content.avgScoresByDiscipline.map((d: any) => (
                  <div key={d.title} className="flex items-center justify-between text-xs py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {d.title}
                      {d.attempts !== undefined && (
                        <span className="text-[10px] text-zinc-400 ml-1.5">(n={d.attempts}{d.lowSample ? ', мало данных' : ''})</span>
                      )}
                    </span>
                    <span className="font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg">
                      {d.avgScore}% верных
                    </span>
                  </div>
                ))}
              </div>

              {content.difficultQuestions.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
                    Самые сложные экзаменационные вопросы:
                  </span>
                  <div className="space-y-1.5">
                    {content.difficultQuestions.map((q, i) => (
                      <div key={i} className="p-2 bg-rose-50/50 dark:bg-rose-950/20 rounded-lg text-xs flex items-center justify-between">
                        <span className="text-zinc-700 dark:text-zinc-300 truncate max-w-[280px]" title={q.question}>
                          {q.question}
                        </span>
                        <span className="font-bold text-rose-600">{q.correctRate}% верных</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Empty Disciplines Demand */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
              <HelpCircle className="w-4 h-4 text-amber-600 mr-2" />
              <span>Спрос на дисциплины без полных лекций (кандидаты на добавление контента)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {content.emptyDisciplines.map(d => (
                <div key={d.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <span className="font-semibold text-xs text-zinc-800 dark:text-zinc-200 block truncate">{d.title}</span>
                  <span className="text-lg font-bold text-orange-600 mt-1 block">{d.viewsCount} кликов</span>
                  <span className="text-[10px] text-zinc-400 mt-0.5 block">{d.lecturesCount} лекции (вводные)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        </DashboardErrorBoundary>
      )}

      {/* TAB 5: TRAFFIC & CALENDAR */}
      {activeTab === 'traffic' && (
        <DashboardErrorBoundary title="Трафик и устройства">
        <div className="space-y-6">
          {/* Traffic Sources & Devices */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                  <Send className="w-4 h-4 text-blue-500 mr-2" />
                  <span>Источники трафика (модель первого касания)</span>
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Каждая регистрация и оплата приписана ровно одному источнику (UTM / реферер / провайдер входа)
                </p>
              </div>
              <div className="space-y-2">
                {traffic.sources.map((s: any) => (
                  <div key={s.source} className="flex items-center justify-between text-xs py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0 gap-2">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{s.source}</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-right">
                      {s.visits > 0 ? `${s.visits} визитов · ` : ''}{s.registrations ?? 0} рег. · {s.conversions} оплат ({(s.revenue || 0).toLocaleString('ru-RU')} ₽, CR рег→опл: {s.crRegToPay ?? s.conversionRate}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <Smartphone className="w-4 h-4 text-orange-600 mr-2" />
                <span>Устройства студентов</span>
              </h3>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl text-center">
                  <Smartphone className="w-6 h-6 text-orange-600 mx-auto mb-1" />
                  <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{traffic.devices.mobilePercent}%</span>
                  <span className="text-xs text-zinc-500 block">Смартфоны ({traffic.devices.mobile} запросов)</span>
                </div>
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl text-center">
                  <Monitor className="w-6 h-6 text-blue-600 mx-auto mb-1" />
                  <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{traffic.devices.desktopPercent}%</span>
                  <span className="text-xs text-zinc-500 block">Ноутбуки и ПК ({traffic.devices.desktop} запросов)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Academic Calendar Milestones Annotation */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
              <Calendar className="w-4 h-4 text-emerald-600 mr-2" />
              <span>Календарь учебного года СЗГМУ на графиках активности</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {data.calendarMilestones.map(m => (
                <div key={m.date} className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <span className="text-xs font-bold text-orange-600 block">{m.date}</span>
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mt-0.5 block">{m.title}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        </DashboardErrorBoundary>
      )}

      {/* TAB 6: TRANSACTIONS & AUDIT */}
      {activeTab === 'transactions' && (
        <DashboardErrorBoundary title="Реестр операций">
        <div className="space-y-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Реестр всех оплат платформы (источник истины Robokassa)
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Каждая транзакция хранит точный номер операции, сумму, комиссию, статус чека самозанятого и возврат
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportMissingEmailsCsv}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold shrink-0 transition-colors cursor-pointer shadow-sm inline-flex items-center gap-1.5"
                  title="Выгрузить все оплаты без email в формате CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">CSV без email</span>
                </button>

                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Поиск по email, имени или №..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 w-56 sm:w-64"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">№ заказа (InvId)</th>
                    <th className="px-3.5 py-2.5 font-semibold">Дата MSK</th>
                    <th className="px-3.5 py-2.5 font-semibold">Студент</th>
                    <th className="px-3.5 py-2.5 font-semibold">Email</th>
                    <th className="px-3.5 py-2.5 font-semibold">Тариф / Способ</th>
                    <th className="px-3.5 py-2.5 font-semibold">Сумма</th>
                    <th className="px-3.5 py-2.5 font-semibold">Комиссия</th>
                    <th className="px-3.5 py-2.5 font-semibold">Чек («Мой налог»)</th>
                    <th className="px-3.5 py-2.5 font-semibold">Согласие</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {data.recentTransactions
                    .filter(t => {
                      if (!searchQuery) return true;
                      const q = norm(searchQuery);
                      return (
                        norm(t.userName).includes(q) ||
                        norm(t.userEmail).includes(q) ||
                        norm(t.invId).includes(q) ||
                        norm(t.robokassaOpId).includes(q) ||
                        norm(t.planTitle).includes(q) ||
                        norm(t.paymentMethod).includes(q)
                      );
                    })
                    .map(t => (
                      <tr key={t.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                        <td className="px-3.5 py-2.5 font-mono text-zinc-700 dark:text-zinc-300">
                          <div className="font-bold">{t.invId || t.robokassaOpId}</div>
                          {(t as any).roboxId && (t as any).roboxId !== t.invId && (
                            <div className="text-[10px] text-zinc-400">ID Robox: {(t as any).roboxId}</div>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-zinc-600 dark:text-zinc-400">{t.dateMsk}</td>
                        <td className="px-3.5 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">{t.userName || 'Студент'}</td>
                        <td className="px-3.5 py-2.5">
                          {t.warningNoEmail ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                ⚠️ Без email
                              </span>
                              <div className="text-[10px] text-zinc-500 font-medium">
                                {t.missingEmailReason || 'нет в аккаунте'}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                              <span>{formatEmail(t.userEmail, t.id)}</span>
                              <button
                                onClick={() => toggleRevealEmail(t.id, t.userEmail)}
                                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                              >
                                {revealedEmails[t.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-zinc-800 dark:text-zinc-200">
                          <div>{t.planTitle}</div>
                          <div className="text-[10px] text-zinc-400">{t.paymentMethod}</div>
                        </td>
                        <td className="px-3.5 py-2.5 font-bold text-zinc-900 dark:text-zinc-100">{t.amount} ₽</td>
                        <td className="px-3.5 py-2.5 text-zinc-500">-{t.commission} ₽</td>
                        <td className="px-3.5 py-2.5">
                          {t.hasReceipt ? (
                            <span className="inline-flex items-center text-emerald-600 text-[11px] font-semibold" title={(t as any).receiptFormatNote || ''}>
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              {t.receiptNumber || 'Пробит'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-amber-600 text-[11px] font-semibold">
                              <Clock className="w-3.5 h-3.5 mr-1" />
                              Не пробит
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          {(t as any).consentStatus === 'до введения согласия' ? (
                            <span className="text-[10px] text-zinc-400 font-medium">до введения согласия</span>
                          ) : (!(t as any).consentMissingError && (t.hasConsent || ((t as any).consentStatus && (t as any).consentStatus !== 'ошибка: нет согласия'))) ? (
                            <div className="flex items-center space-x-1" title={t.consentText || 'Согласие на подготовку зафиксировано'}>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                {t.consentDateMsk ? t.consentDateMsk.split(',')[0] : ((t as any).consentStatus || 'Подписано')}
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                              <AlertTriangle className="w-3 h-3 mr-1 shrink-0" />
                              Ошибка: нет согласия
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right space-y-0.5">
                          {t.status === 'refunded' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                              Возврат ({(t.refund?.amount || t.amount).toLocaleString('ru-RU')} ₽)
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                              Подтверждён
                            </span>
                          )}
                          {(t as any).accountMatchStatus === 'unlinked' && (
                            <div className="text-[10px] text-rose-600 font-semibold">аккаунт не найден</div>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        </DashboardErrorBoundary>
      )}

      {/* MODAL 1: Mark Receipt Form */}
      {markingReceiptOp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Отметить чек в приложении «Мой налог»
            </h3>
            <p className="text-xs text-zinc-500">
              Заказ InvId <b>{markingReceiptOp.invId}</b> на сумму <b>{markingReceiptOp.amount} ₽</b> ({markingReceiptOp.planTitle}).
            </p>
            <div className="space-y-2.5">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Номер чека из «Мой налог» *
                </label>
                <input
                  type="text"
                  value={receiptInputNumber}
                  onChange={e => setReceiptInputNumber(e.target.value)}
                  placeholder="чек_793572316"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Дата и время чека (МСК)
                </label>
                <input
                  type="text"
                  value={receiptInputDate}
                  onChange={e => setReceiptInputDate(e.target.value)}
                  placeholder="25.11.2026, 18:00"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setMarkingReceiptOp(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl"
              >
                Отмена
              </button>
              <button
                onClick={handleConfirmReceipt}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold"
              >
                Сохранить в сверку
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Link Unlinked Paid Order */}
      {linkingOp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Привязать платёж InvId {linkingOp.invId} к аккаунту
            </h3>
            <p className="text-xs text-zinc-500">
              Оплата {linkingOp.amount} ₽ ({linkingOp.planTitle}). Укажите email зарегистрированного студента на сайте.
            </p>
            <input
              type="email"
              value={linkEmailInput}
              onChange={e => setLinkEmailInput(e.target.value)}
              placeholder="student@example.com"
              className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setLinkingOp(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl"
              >
                Отмена
              </button>
              <button
                onClick={handleLinkPaymentAccount}
                disabled={linkSubmitting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                {linkSubmitting ? 'Привязка...' : 'Привязать и выдать Pro'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Robokassa CSV Import & Reconcile */}
      {showReconcileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-xl w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Импорт CSV Robokassa и сверка операций
            </h3>
            <p className="text-xs text-zinc-500">
              Вставьте содержимое CSV из кабинета Robokassa («Операции и возвраты» → Экспорт CSV) или загрузите файл.
            </p>
            <input
              type="file"
              accept=".csv,.txt"
              onChange={e => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setReconcileCsvText(String(reader.result || ''));
                reader.readAsText(file, 'utf-8');
              }}
              className="text-xs"
            />
            <textarea
              rows={5}
              value={reconcileCsvText}
              onChange={e => setReconcileCsvText(e.target.value)}
              placeholder="InvId;Дата;Сумма;Статус;Способ оплаты;Email"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
            {reconcileResult && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl text-xs space-y-1 max-h-40 overflow-y-auto">
                <div className="font-bold">
                  Проверено строк: {reconcileResult.csvRowsChecked}, расхождений: {reconcileResult.discrepancies.length}
                </div>
                {reconcileResult.discrepancies.length === 0 ? (
                  <div className="text-emerald-600 font-semibold">✓ Полное совпадение (0 расхождений)</div>
                ) : (
                  reconcileResult.discrepancies.map((d, idx) => (
                    <div key={idx} className="text-rose-600">• {d.message}</div>
                  ))
                )}
              </div>
            )}
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => { setShowReconcileModal(false); setReconcileResult(null); }}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl"
              >
                Закрыть
              </button>
              <button
                onClick={handleRunReconcile}
                disabled={reconcileRunning}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                {reconcileRunning ? 'Сверка...' : 'Сверить сейчас'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Revoke Refund Access */}
      {revokingRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Подтверждение отзыва Pro доступа
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">
              По студенту <b>{revokingRefund.userName}</b> ({revokingRefund.email}) зафиксирован возврат Robokassa №{revokingRefund.robokassaOpId} на сумму <b>{revokingRefund.amount} ₽</b>.
            </p>
            <p className="text-xs text-zinc-500">
              В соответствии с правилами отзыв подписки производится только по подтверждению владельца платформы.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setRevokingRefund(null)}
                className="px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-xl"
              >
                Закрыть
              </button>
              <button
                onClick={() => handleRefundAction(false)}
                className="px-3.5 py-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 rounded-xl text-xs font-semibold"
              >
                Оставить Pro доступ
              </button>
              <button
                onClick={() => handleRefundAction(true)}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold"
              >
                Отозвать Pro доступ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Add Expense Form */}
      {isAddingExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Добавить операционный расход
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Категория
                </label>
                <select
                  value={newExpCategory}
                  onChange={e => setNewExpCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                >
                  <option value="Хостинг и сервер">Хостинг и сервер (VPS / Домен)</option>
                  <option value="Реклама">Реклама в Telegram и соцсетях</option>
                  <option value="Комиссии и сервисы">Банковские комиссии и софт</option>
                  <option value="Прочее">Прочие расходы</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Название расхода
                </label>
                <input
                  type="text"
                  placeholder="Например, Продление домена medlectures.ru"
                  value={newExpTitle}
                  onChange={e => setNewExpTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Сумма в рублях
                </label>
                <input
                  type="number"
                  placeholder="1200"
                  value={newExpAmount}
                  onChange={e => setNewExpAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setIsAddingExpense(false)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-xl"
              >
                Отмена
              </button>
              <button
                onClick={handleAddExpense}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold"
              >
                Добавить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Manual Grant Internal Access */}
      {showGrantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-lg w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <UserPlus className="w-5 h-5 text-orange-600 mr-2" />
                <span>Выдать служебный доступ к материалам</span>
              </h3>
              <button
                onClick={() => setShowGrantModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-500">
              Служебный доступ выдаётся без создания транзакции в Robokassa, не начисляет налог Самозанятого и исключается из статистики продаж.
            </p>

            {grantSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center space-x-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{grantSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleGrantAccess} className="space-y-3 pt-1">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Email пользователя *
                </label>
                <input
                  type="email"
                  required
                  placeholder="assistant@medlectures.ru"
                  value={grantEmail}
                  onChange={e => setGrantEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    ФИО или отображаемое имя
                  </label>
                  <input
                    type="text"
                    placeholder="Иванов Иван Иванович"
                    value={grantName}
                    onChange={e => setGrantName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Пароль для входа (опционально)
                  </label>
                  <input
                    type="text"
                    placeholder="Оставьте пустым для авто"
                    value={grantPassword}
                    onChange={e => setGrantPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Тариф доступа
                  </label>
                  <select
                    value={grantPlan}
                    onChange={e => setGrantPlan(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium"
                  >
                    <option value="lifetime">Бессрочный (Навсегда)</option>
                    <option value="year">Учебный год (365 дней)</option>
                    <option value="semester">Семестр (180 дней)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Категория служебного аккаунта
                  </label>
                  <select
                    value={grantSubtype}
                    onChange={e => setGrantSubtype(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium"
                  >
                    <option value="employee">Сотрудник (команда проекта)</option>
                    <option value="test">Тестировщик (QA / тест)</option>
                    <option value="developer">Разработчик (dev / admin)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Причина выдачи * (для журнала аудита)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Например, Ассистент кафедры патофизиологии для верификации лекций"
                  value={grantReason}
                  onChange={e => setGrantReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowGrantModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={grantSubmitting}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {grantSubmitting ? 'Выдача...' : 'Выдать доступ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Bulk Mark Internal Accounts */}
      {showBulkMarkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-lg w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center">
                <Upload className="w-5 h-5 text-orange-600 mr-2" />
                <span>Массовая разметка служебных аккаунтов</span>
              </h3>
              <button
                onClick={() => setShowBulkMarkModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-500">
              Введите список email (по одному в строке или через запятую). Все указанные пользователи будут помечены служебными или возвращены в студенты.
            </p>

            {bulkSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center space-x-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{bulkSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleBulkMark} className="space-y-3 pt-1">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Список email-адресов *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="test1@medlectures.ru&#10;test2@medlectures.ru&#10;team@medlectures.ru"
                  value={bulkEmailsText}
                  onChange={e => setBulkEmailsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Действие
                  </label>
                  <select
                    value={bulkIsInternal ? 'mark' : 'unmark'}
                    onChange={e => setBulkIsInternal(e.target.value === 'mark')}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium"
                  >
                    <option value="mark">Назначить служебными (исключить)</option>
                    <option value="unmark">Снять статус (вернуть в студенты)</option>
                  </select>
                </div>

                {bulkIsInternal && (
                  <div>
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                      Категория
                    </label>
                    <select
                      value={bulkSubtype}
                      onChange={e => setBulkSubtype(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium"
                    >
                      <option value="employee">Сотрудник (команда)</option>
                      <option value="test">Тестировщик (QA)</option>
                      <option value="developer">Разработчик (dev)</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Причина разметки * (для журнала аудита)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Например, Массовая регистрация служебных аккаунтов кафедры"
                  value={bulkReason}
                  onChange={e => setBulkReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowBulkMarkModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={bulkSubmitting}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {bulkSubmitting ? 'Применение...' : 'Применить разметку'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Payouts & Robokassa Balance Checkpoint */}
      {showPayoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                {editingPayoutId ? 'Редактировать вывод Robokassa' : 'Выводы и остаток баланса Robokassa'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPayoutModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePayout} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Дата вывода (МСК):
                </label>
                <input
                  type="text"
                  value={payoutDateMsk}
                  onChange={e => setPayoutDateMsk(e.target.value)}
                  placeholder="Напр. 18.11.2026"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Сумма вывода (₽):
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutAmount}
                  onChange={e => setPayoutAmount(e.target.value)}
                  placeholder="Оставьте пустым, если обновляете только остаток"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Назначение / комментарий:
                </label>
                <input
                  type="text"
                  value={payoutDestination}
                  onChange={e => setPayoutDestination(e.target.value)}
                  placeholder="Вывод на карту самозанятого"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Текущий остаток на балансе Robokassa (₽):
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={payoutCurrentBalance}
                  onChange={e => setPayoutCurrentBalance(e.target.value)}
                  placeholder="Напр. 855.29"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowPayoutModal(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={savingPayout}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-xl font-bold cursor-pointer"
                >
                  {savingPayout ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
