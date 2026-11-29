import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { 
  Discipline, 
  UserProfile, 
  Lecture, 
  LectureMaterial,
  ExamSection, 
  Quiz, 
  QuizAttemptResult, 
  Question,
  PaymentPlanId,
  PaymentRecord,
  NotificationItem,
  NotificationType
} from '../types';
import { initialDisciplines, initialAccounts, paymentPlans } from '../data/initialData';
import { cleanFileName } from '../utils/cleanFileName';
import { resolveAssetUrl } from '../utils/assetUrl';

export interface DownloadWarningTarget {
  url: string;
  name: string;
  size?: string;
  format?: string;
  title?: string;
}

export interface ActivePdfTarget {
  url: string;
  title: string;
  fileName?: string;
  fileSize?: string;
  isProLocked?: boolean;
}

export interface SiteSettings {
  allowDownloads: boolean;
  watermarkEnabled: boolean;
}

interface AppContextType {
  disciplines: Discipline[];
  accounts: UserProfile[];
  activeUserId: string;
  profile: UserProfile;
  currentView: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials' | 'notFound';
  activeDiscipline: Discipline | null;
  activeLecture: Lecture | null;
  activeExamSection: ExamSection | null;
  activeQuiz: Quiz | null;
  activeQuizContext: 'lecture' | 'examSection' | 'finalCourse' | 'finalExam' | null;
  lectureStep: 1 | 2;
  disciplineTab: 'lectures' | 'exam';
  isProfileOpen: boolean;
  searchQuery: string;
  isCloudConnected: boolean;

  // Admin Mode & Access Control
  isAdmin: boolean;
  setIsAdmin: (val: boolean) => void;
  isStudentPreviewMode: boolean;
  setIsStudentPreviewMode: (val: boolean) => void;

  // Payments & Subscription
  isPaymentModalOpen: boolean;
  selectedPaymentPlan: PaymentPlanId | null;
  openPaymentModal: (planId?: PaymentPlanId) => void;
  closePaymentModal: () => void;
  upgradeActiveUserToPremium: (planId: PaymentPlanId, method: 'sbp' | 'card' | 'tpay') => void;
  cancelSubscription: () => void;
  isItemProLocked: (discipline: Discipline, lecture?: Lecture, examSection?: ExamSection) => boolean;

  // Accounts & Server Auth
  authToken: string | null;
  isAuthenticated: boolean;
  profileModalTab: 'profile' | 'notifications' | 'subscription' | 'accounts';
  setProfileModalTab: (tab: 'profile' | 'notifications' | 'subscription' | 'accounts') => void;
  oauthConfig: {
    telegram: { configured: boolean; botUsername: string; botId?: string };
    vk: { configured: boolean; appId: string };
  };
  loginUser: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginWithTelegram: (data: any) => Promise<{ success: boolean; error?: string }>;
  loginWithVk: (data: any) => Promise<{ success: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string; emailSent?: boolean; demoCode?: string; telegramUrl?: string; botUsername?: string }>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  registerUser: (data: {
    email: string;
    password: string;
    name: string;
    university: string;
    faculty: string;
    course: number;
    group: string;
  }) => Promise<{ success: boolean; error?: string }>;
  updateUserProfile: (data: {
    name?: string;
    university?: string;
    faculty?: string;
    course?: number;
    group?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logoutUser: () => void;
  switchAccount: (userId: string) => void;
  createAccount: (data: {
    name: string;
    university: string;
    faculty: string;
    course: number;
    group: string;
    email?: string;
  }) => void;
  deleteAccount: (userId: string) => void;

  // Notifications
  markNotificationAsRead: (id: string) => void;
  markNotificationAsUnread: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  addNotification: (item: {
    title: string;
    message?: string;
    type?: NotificationType;
    disciplineId?: string;
    lectureId?: string;
    examSectionId?: string;
    step?: 1 | 2;
    actionUrl?: string;
    actionLabel?: string;
  }) => void;

  // Material Downloads with Copyright Warning
  downloadWarningFile: DownloadWarningTarget | null;
  openDownloadWarning: (file: DownloadWarningTarget) => void;
  closeDownloadWarning: () => void;
  confirmDownload: () => void;

  // PDF.js Online Reader
  activePdf: ActivePdfTarget | null;
  openPdfViewer: (target: ActivePdfTarget) => void;
  closePdfViewer: () => void;

  // Platform Settings
  siteSettings: SiteSettings;
  updateSiteSettings: (settings: Partial<SiteSettings>) => Promise<boolean>;

  // Navigation
  navigateTo: (view: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials' | 'notFound') => void;
  setCurrentView: (view: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials' | 'notFound') => void;
  selectDiscipline: (disciplineId: string) => void;
  setDisciplineTab: (tab: 'lectures' | 'exam') => void;
  selectLecture: (disciplineId: string, lectureId: string, initialStep?: 1 | 2) => void;
  selectExamSection: (disciplineId: string, sectionId: string, initialStep?: 1 | 2) => void;
  updateDisciplineExamMaterial: (disciplineId: string, material: LectureMaterial) => void;
  updateExamSectionMaterial: (disciplineId: string, sectionId: string, material: LectureMaterial) => void;
  startFinalCourseTest: (disciplineId: string) => void;
  startFinalExamTest: (disciplineId: string) => void;
  setLectureStep: (step: 1 | 2) => void;
  setIsProfileOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;

  // Student progress
  markNoteViewed: (lectureId: string) => void;
  submitQuizResult: (
    quizId: string,
    score: number,
    maxScore: number,
    selectedAnswers: Record<string, string[]>
  ) => QuizAttemptResult;
  toggleStrictLocking: () => void;
  isLectureUnlocked: (discipline: Discipline, lecture: Lecture) => boolean;
  isLectureQuizUnlocked: (discipline: Discipline, lecture: Lecture) => boolean;
  isFinalCourseQuizUnlocked: (discipline: Discipline) => boolean;
  isFinalExamQuizUnlocked: (discipline: Discipline) => boolean;
  getNextLecture: (disciplineId: string, currentLectureId: string) => Lecture | null;

  // Admin capabilities
  addDiscipline: (discipline: Discipline) => void;
  updateDiscipline: (discipline: Discipline) => void;
  deleteDiscipline: (disciplineId: string) => void;
  addLecture: (disciplineId: string, lecture: Lecture) => void;
  updateLecture: (disciplineId: string, lecture: Lecture) => void;
  deleteLecture: (disciplineId: string, lectureId: string) => void;
  reorderLectures: (disciplineId: string, direction: 'up' | 'down', lectureIndex: number) => void;
  addExamSection: (disciplineId: string, section: ExamSection) => void;
  updateExamSection: (disciplineId: string, sectionId: string, updates: Partial<ExamSection>) => void;
  deleteExamSection: (disciplineId: string, sectionId: string) => void;
  reorderExamSections: (disciplineId: string, direction: 'up' | 'down', sectionIndex: number) => void;
  generateFinalCourseQuiz: (disciplineId: string) => void;
  addQuestionToQuiz: (quizId: string, question: Question) => void;
  updateQuestionInQuiz: (quizId: string, question: Question) => void;
  deleteQuestionFromQuiz: (quizId: string, questionId: string) => void;
  importDisciplines: (data: Discipline[]) => void;
  resetToDefaults: () => void;
}

export const DEFAULT_GUEST_PROFILE: UserProfile = {
  id: 'guest_device',
  name: 'Вход без аккаунта',
  university: 'СЗГМУ им. И.И. Мечникова',
  faculty: 'Лечебное дело',
  course: 2,
  group: 'Курс 2',
  subscriptionTier: 'free',
  paymentHistory: [],
  unlockedLectures: [
    'chem-l1',
    'english-l1',
    'biology-l1',
    'anatomy-l1',
    'histo-l1',
    'bzhd-l1',
    'physio-l1',
    'biochem-l1',
    'microbio-l1',
    'opkh-l1',
    'hygiene-l1'
  ],
  viewedNotes: [],
  completedQuizzes: {},
  strictLocking: true,
  notifications: [
    {
      id: 'notif-welcome',
      title: '👋 Добро пожаловать в MedLectures!',
      message: 'Вам доступны вводные лекции по всем 11 предметам. Изучайте конспекты и закрепляйте знания тестами.',
      date: 'Сегодня',
      timestamp: Date.now(),
      isRead: true,
      type: 'welcome'
    }
  ]
};

const formatNotificationDate = (d: Date = new Date()): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `Сегодня, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const LEGACY_MOCKS = new Set(['user-alex', 'user-kate', 'user-dmitry']);

function mergeUserProfile(local: UserProfile, remote: Partial<UserProfile>): UserProfile {
  const mergedViewed = Array.from(new Set([...(local.viewedNotes || []), ...(remote.viewedNotes || [])]));
  const mergedUnlocked = Array.from(new Set([...(local.unlockedLectures || []), ...(remote.unlockedLectures || [])]));

  const mergedQuizzes: Record<string, any> = { ...(local.completedQuizzes || {}) };
  if (remote.completedQuizzes) {
    for (const [quizId, remoteResult] of Object.entries(remote.completedQuizzes)) {
      const localResult = mergedQuizzes[quizId];
      if (!localResult) {
        mergedQuizzes[quizId] = remoteResult;
      } else {
        const localScore = (localResult as any).score ?? 0;
        const remoteScore = (remoteResult as any).score ?? 0;
        if (remoteScore >= localScore) {
          mergedQuizzes[quizId] = remoteResult;
        }
      }
    }
  }

  const notifMap = new Map<string, NotificationItem>();
  for (const n of remote.notifications || []) {
    if (n && n.id) notifMap.set(n.id, n);
  }
  for (const n of local.notifications || []) {
    if (n && n.id) {
      if (!notifMap.has(n.id)) {
        notifMap.set(n.id, n);
      } else {
        const existing = notifMap.get(n.id)!;
        notifMap.set(n.id, { ...existing, isRead: existing.isRead || n.isRead });
      }
    }
  }

  return {
    ...local,
    ...remote,
    viewedNotes: mergedViewed,
    unlockedLectures: mergedUnlocked,
    completedQuizzes: mergedQuizzes,
    notifications: Array.from(notifMap.values()).slice(0, 50)
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_DISCIPLINES_KEY = 'medlectures_disciplines_v3';
const STORAGE_ACCOUNTS_KEY = 'medlectures_accounts_v3';
const STORAGE_ACTIVE_USER_ID_KEY = 'medlectures_active_user_id_v3';

function sanitizeNotifications(notifications?: NotificationItem[]): NotificationItem[] {
  if (!Array.isArray(notifications)) return [];
  return notifications.filter(n => {
    const title = (n.title || '').toLowerCase();
    const msg = (n.message || '').toLowerCase();
    const id = (n.id || '').toLowerCase();
    return !title.includes('продамус') && !msg.includes('продамус') && !id.includes('prodamus');
  });
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [disciplines, setDisciplines] = useState<Discipline[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DISCIPLINES_KEY);
      if (saved) {
        const parsed: Discipline[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 11) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error loading disciplines:', e);
    }
    return initialDisciplines;
  });

  const [accounts, setAccounts] = useState<UserProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      if (saved) {
        const parsed: UserProfile[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Filter out legacy mock demo accounts (user-alex, user-kate, user-dmitry) and sanitize notifications
          const valid = parsed
            .filter(a => !LEGACY_MOCKS.has(a.id))
            .map(a => ({
              ...a,
              notifications: sanitizeNotifications(a.notifications)
            }));
          if (!valid.some(a => a.id === 'guest_device')) {
            return [DEFAULT_GUEST_PROFILE, ...valid];
          }
          return valid;
        }
      }
    } catch (e) {
      console.error('Error loading accounts:', e);
    }
    return [DEFAULT_GUEST_PROFILE];
  });

  // Server Authentication Token
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('med_auth_token');
    } catch {
      return null;
    }
  });

  const [activeUserId, setActiveUserId] = useState<string>(() => {
    try {
      const token = localStorage.getItem('med_auth_token');
      const saved = localStorage.getItem(STORAGE_ACTIVE_USER_ID_KEY);
      // Only restore non-guest user if a valid server session token exists
      if (token && saved && saved !== 'guest_device') {
        return saved;
      }
    } catch (e) {
      console.error('Error loading activeUserId:', e);
    }
    return 'guest_device';
  });

  // Admin Session State: auto-unlocks full Pro tier and all materials for site administrator
  const [isAdmin, setIsAdminState] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      return sessionStorage.getItem('med_admin_auth') === 'true' || Boolean(sessionStorage.getItem('med_admin_token'));
    } catch {
      return false;
    }
  });

  // Student Preview Mode: enables administrator to inspect the portal exactly as a free student sees it
  const [isStudentPreviewMode, setIsStudentPreviewMode] = useState<boolean>(false);

  const setIsAdmin = (val: boolean) => {
    setIsAdminState(val);
    try {
      if (!val) {
        sessionStorage.removeItem('med_admin_auth');
        sessionStorage.removeItem('med_admin_token');
        setIsStudentPreviewMode(false);
      } else {
        sessionStorage.setItem('med_admin_auth', 'true');
      }
    } catch {}
  };

  // Keep admin state synced with sessionStorage
  useEffect(() => {
    const checkAdmin = () => {
      try {
        const adminAuth = sessionStorage.getItem('med_admin_auth') === 'true' || Boolean(sessionStorage.getItem('med_admin_token'));
        if (adminAuth !== isAdmin) {
          setIsAdminState(adminAuth);
        }
      } catch {}
    };
    checkAdmin();
    window.addEventListener('storage', checkAdmin);
    return () => window.removeEventListener('storage', checkAdmin);
  }, [isAdmin]);

  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'notifications' | 'subscription' | 'accounts'>('profile');

  // Authenticated state: true only if logged in via server session with real user
  const isAuthenticated = Boolean(authToken && activeUserId !== 'guest_device');

  // Current active user profile
  const rawProfile: UserProfile = accounts.find(a => a.id === activeUserId) || accounts.find(a => a.id === 'guest_device') || DEFAULT_GUEST_PROFILE;

  // When admin is authenticated and not in student preview, automatically elevate active profile to full Pro with all lectures unlocked
  const profile: UserProfile = useMemo(() => {
    if (isAdmin && !isStudentPreviewMode) {
      const allLectureIds = disciplines.flatMap(d => d.lectures.map(l => l.id));
      return {
        ...rawProfile,
        subscriptionTier: 'premium',
        subscriptionPlan: rawProfile.subscriptionPlan || 'year',
        unlockedLectures: Array.from(new Set([...rawProfile.unlockedLectures, ...allLectureIds]))
      };
    }
    // Client-side subscription expiration enforcement (IND-06 / CRIT-02)
    if (rawProfile.subscriptionTier === 'premium' && rawProfile.subscriptionExpiresAt) {
      const expires = new Date(rawProfile.subscriptionExpiresAt).getTime();
      if (!isNaN(expires) && expires <= Date.now()) {
        return {
          ...rawProfile,
          subscriptionTier: 'free'
        };
      }
    }
    return rawProfile;
  }, [rawProfile, isAdmin, isStudentPreviewMode, disciplines]);

  const setProfile = (updater: (prev: UserProfile) => UserProfile) => {
    setAccounts(prevAccounts => {
      return prevAccounts.map(acc => {
        if (acc.id === activeUserId) {
          return updater(acc);
        }
        return acc;
      });
    });
  };

  const [currentView, setCurrentViewState] = useState<'home' | 'discipline' | 'lecture' | 'admin' | 'materials' | 'notFound'>(() => {
    if (typeof window !== 'undefined') {
      const rawPath = window.location.pathname.toLowerCase();
      const path = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.replace(/\/+$/, '') : rawPath;
      const params = new URLSearchParams(window.location.search);
      if (path === '/admin' || path.startsWith('/admin/') || params.get('admin') === 'true' || params.get('view') === 'admin') {
        return 'admin';
      }
      if (path === '/materials' || params.get('view') === 'materials') {
        return 'materials';
      }
      if (path === '/' || path === '' || path === '/oferta' || path === '/privacy' || path === '/refund' || path === '/contacts') {
        return 'home';
      }
      if (path === '/discipline' || path.startsWith('/discipline/')) {
        return path.includes('/lecture/') || path.includes('/exam/') ? 'lecture' : 'discipline';
      }
      // Unknown routes show 404
      return 'notFound';
    }
    return 'home';
  });

  const setCurrentView = (view: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials' | 'notFound') => {
    setCurrentViewState(view);
    if (typeof window !== 'undefined') {
      if (view === 'home' && window.location.pathname !== '/') {
        window.history.pushState(null, '', '/');
      } else if (view === 'materials' && window.location.pathname !== '/materials') {
        window.history.pushState(null, '', '/materials');
      } else if (view === 'admin' && window.location.pathname !== '/admin') {
        window.history.pushState(null, '', '/admin');
      }
    }
  };
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/^\/discipline(?:\/([^\/]+))?/i);
      if (match && match[1]) return match[1];
    }
    return null;
  });
  const [selectedLectureId, setSelectedLectureId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/^\/discipline\/[^\/]+\/lecture\/([^\/]+)/i);
      if (match && match[1]) return match[1];
    }
    return null;
  });
  const [selectedExamSectionId, setSelectedExamSectionId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/^\/discipline\/[^\/]+\/exam\/([^\/]+)/i);
      if (match && match[1]) return match[1];
    }
    return null;
  });
  const [activeQuizContext, setActiveQuizContext] = useState<'lecture' | 'examSection' | 'finalCourse' | 'finalExam' | null>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname;
      if (p.includes('/lecture/')) return 'lecture';
      if (p.includes('/exam/')) return 'examSection';
      if (p.includes('/final-course')) return 'finalCourse';
      if (p.includes('/final-exam')) return 'finalExam';
    }
    return null;
  });
  const [lectureStep, setLectureStep] = useState<1 | 2>(1);
  const [disciplineTab, setDisciplineTabState] = useState<'lectures' | 'exam'>('lectures');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [oauthConfig, setOauthConfig] = useState<{
    telegram: { configured: boolean; botUsername: string; botId?: string };
    vk: { configured: boolean; appId: string };
  }>({
    telegram: { configured: false, botUsername: '', botId: '' },
    vk: { configured: false, appId: '' }
  });

  // Fetch OAuth configuration status (deduplicated)
  const oauthFetchedRef = useRef(false);
  useEffect(() => {
    if (oauthFetchedRef.current) return;
    oauthFetchedRef.current = true;
    fetch('/api/auth/oauth-config')
      .then(res => res.json())
      .then(data => {
        if (data && data.telegram && data.vk) {
          setOauthConfig(data);
        }
      })
      .catch(err => console.warn('Could not fetch oauth config:', err));
  }, []);

  // Fetch current user from server session if authToken exists
  useEffect(() => {
    if (!authToken) return;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.user) {
          setAccounts(prev => {
            const idx = prev.findIndex(a => a.id === data.user.id || (a.email && a.email === data.user.email));
            if (idx >= 0) {
              const updated = [...prev];
              updated[idx] = mergeUserProfile(updated[idx], data.user);
              return updated;
            }
            return [data.user, ...prev];
          });
          setActiveUserId(data.user.id);
        } else {
          localStorage.removeItem('med_auth_token');
          setAuthToken(null);
        }
      })
      .catch(() => {});
  }, [authToken]);

  // Handle return from payment gateways (/payment/success, /payment/failed or ?payment_status=...) and admin route
  useEffect(() => {
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment_status');
    const isSuccess = path.includes('/payment/success') || paymentStatus === 'success';
    const isFailed = path.includes('/payment/failed') || paymentStatus === 'failed';

    if (path === '/admin' || path.startsWith('/admin/') || params.get('admin') === 'true' || params.get('view') === 'admin') {
      setCurrentView('admin');
    }

    if (params.get('open_payment') === 'true') {
      setIsPaymentModalOpen(true);
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }

    if (isSuccess) {
      if (paymentStatus) {
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }

      const token = localStorage.getItem('med_auth_token') || authToken;
      if (token) {
        let attempts = 0;
        const maxAttempts = 5;
        const pollUserStatus = () => {
          attempts++;
          fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json())
            .then(data => {
              if (data.success && data.user) {
                setAccounts(prev => {
                  const idx = prev.findIndex(a => a.id === data.user.id);
                  if (idx >= 0) {
                    const updated = [...prev];
                    updated[idx] = mergeUserProfile(updated[idx], data.user);
                    return updated;
                  }
                  return [data.user, ...prev];
                });

                // Security fix (IND-01): Only elevate profile if confirmed by server
                const isProActive = data.user.subscriptionTier === 'premium' && (
                  !data.user.subscriptionExpiresAt || new Date(data.user.subscriptionExpiresAt).getTime() > Date.now()
                );

                if (isProActive) {
                  const allLectureIds = disciplines.flatMap(d => d.lectures.map(l => l.id));
                  setProfile(prev => ({
                    ...prev,
                    subscriptionTier: 'premium',
                    subscriptionPlan: data.user.subscriptionPlan || prev.subscriptionPlan || 'year',
                    subscriptionExpiresAt: data.user.subscriptionExpiresAt,
                    unlockedLectures: Array.from(new Set([...prev.unlockedLectures, ...allLectureIds])),
                    notifications: [
                      {
                        id: `notif-paid-${Date.now()}`,
                        title: '🎉 Подписка MedLectures Pro успешно активирована!',
                        message: 'Тариф Pro подтверждён сервером. Открыты все 11 дисциплин, полные конспекты и экзаменационные тесты.',
                        date: formatNotificationDate(),
                        timestamp: Date.now(),
                        isRead: false,
                        type: 'pro',
                        actionLabel: 'К дисциплинам'
                      },
                      ...(prev.notifications || [])
                    ]
                  }));
                } else if (attempts < maxAttempts) {
                  setTimeout(pollUserStatus, 1500);
                }
              }
            })
            .catch(() => {
              if (attempts < maxAttempts) {
                setTimeout(pollUserStatus, 1500);
              }
            });
        };
        pollUserStatus();
      }
    } else if (isFailed) {
      if (paymentStatus) {
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
      setProfile(prev => ({
        ...prev,
        notifications: [
          {
            id: `notif-failed-${Date.now()}`,
            title: 'Оплата не была завершена',
            message: 'Платёж был отменён. Средства не списаны. Вы можете оформить тариф в любое удобное время.',
            date: formatNotificationDate(),
            timestamp: Date.now(),
            isRead: false,
            type: 'system'
          },
          ...(prev.notifications || [])
        ]
      }));
    }
  }, [disciplines]);

  // Cloud fetch from central backend database on mount & when returning to tab (deduplicated)
  const lastDiscFetchRef = useRef<number>(0);
  useEffect(() => {
    const fetchLatestDisciplines = () => {
      const now = Date.now();
      if (now - lastDiscFetchRef.current < 4000) return; // Prevent duplicate immediate fetches
      lastDiscFetchRef.current = now;

      const adminToken = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('med_admin_token') : null;
      const studentToken = typeof localStorage !== 'undefined' ? localStorage.getItem('med_auth_token') : null;
      const token = adminToken || studentToken;

      fetch('/api/disciplines', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
        .then(res => {
          if (!res.ok) throw new Error('API unreachable');
          return res.json();
        })
        .then((data: Discipline[]) => {
          if (Array.isArray(data) && data.length > 0) {
            setDisciplines(data);
            setIsCloudConnected(true);
          }
        })
        .catch(() => {
          setIsCloudConnected(false);
        });
    };

    fetchLatestDisciplines();
  }, []);

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPaymentPlan, setSelectedPaymentPlan] = useState<PaymentPlanId | null>(null);

  // Browser Back/Forward navigation and initial route resolution
  useEffect(() => {
    const handleLocationChange = () => {
      if (typeof window === 'undefined') return;
      const rawPath = window.location.pathname.toLowerCase();
      const path = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.replace(/\/+$/, '') : rawPath;

      if (path === '/' || path === '') {
        setSelectedDisciplineId(null);
        setSelectedLectureId(null);
        setSelectedExamSectionId(null);
        setActiveQuizContext(null);
        setCurrentViewState('home');
      } else if (path === '/materials') {
        setActiveQuizContext(null);
        setCurrentViewState('materials');
      } else if (path === '/admin') {
        setActiveQuizContext(null);
        setCurrentViewState('admin');
      } else if (path === '/discipline' || path.startsWith('/discipline/')) {
        const parts = path.split('/').filter(Boolean); // ['discipline', ':discId'?, ...]
        const discId = parts[1] || disciplines[0]?.id || 'chem';
        const disc = disciplines.find(d => d.id === discId || d.slug === discId) || disciplines[0];
        if (disc) {
          setSelectedDisciplineId(disc.id);
          if (parts[2] === 'lecture' && parts[3]) {
            const lec = disc.lectures.find(l => l.id === parts[3]);
            if (lec) {
              setSelectedLectureId(lec.id);
              setSelectedExamSectionId(null);
              setActiveQuizContext('lecture');
              setCurrentViewState('lecture');
            } else {
              setCurrentViewState('notFound');
            }
          } else if (parts[2] === 'exam' && parts[3]) {
            const sec = disc.examSections.find(s => s.id === parts[3]);
            if (sec) {
              setSelectedExamSectionId(sec.id);
              setSelectedLectureId(null);
              setActiveQuizContext('examSection');
              setCurrentViewState('lecture');
            } else {
              setCurrentViewState('notFound');
            }
          } else if (parts[2] === 'final-course') {
            setSelectedLectureId(null);
            setSelectedExamSectionId(null);
            setActiveQuizContext('finalCourse');
            setLectureStep(2);
            setCurrentViewState('lecture');
          } else if (parts[2] === 'final-exam') {
            setSelectedLectureId(null);
            setSelectedExamSectionId(null);
            setActiveQuizContext('finalExam');
            setLectureStep(2);
            setCurrentViewState('lecture');
          } else {
            setSelectedLectureId(null);
            setSelectedExamSectionId(null);
            setActiveQuizContext(null);
            setCurrentViewState('discipline');
          }
        } else if (disciplines.length > 0) {
          setCurrentViewState('notFound');
        }
      } else if (path === '/oferta' || path === '/privacy' || path === '/refund' || path === '/contacts') {
        setActiveQuizContext(null);
        setCurrentViewState('home');
      } else {
        setCurrentViewState('notFound');
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    // Resolve initial deep-link once disciplines are loaded
    if (disciplines.length > 0) {
      handleLocationChange();
    }
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, [disciplines]);

  // Sync state to LocalStorage and Central Cloud Backend
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DISCIPLINES_KEY, JSON.stringify(disciplines));
    } catch (e) {
      console.error('Failed to save disciplines', e);
    }

    // Debounced sync to server backend (persisting changes globally for all users)
    const adminToken = sessionStorage.getItem('med_admin_token');
    if (!adminToken) {
      // Free users or unauthenticated viewers must not mutate disciplines on server
      return;
    }

    const timer = setTimeout(() => {
      fetch('/api/disciplines', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify(disciplines)
      })
        .then(res => {
          if (res.ok) {
            setIsCloudConnected(true);
          }
        })
        .catch(() => {
          // Offline fallback
        });
    }, 600);

    return () => clearTimeout(timer);
  }, [disciplines]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch (e) {
      console.error('Failed to save accounts', e);
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_USER_ID_KEY, activeUserId);
    } catch (e) {
      console.error('Failed to save activeUserId', e);
    }
  }, [activeUserId]);

  // Debounced sync of student learning progress to server backend
  useEffect(() => {
    if (!authToken || activeUserId === 'guest_device') return;
    const currentAcc = accounts.find(a => a.id === activeUserId);
    if (!currentAcc) return;

    const timer = setTimeout(() => {
      fetch('/api/auth/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          viewedNotes: currentAcc.viewedNotes,
          unlockedLectures: currentAcc.unlockedLectures,
          notifications: currentAcc.notifications
        })
      }).catch(err => console.warn('[Sync] Progress sync warning:', err));
    }, 600);

    return () => clearTimeout(timer);
  }, [
    authToken,
    activeUserId,
    profile.viewedNotes,
    profile.unlockedLectures,
    profile.notifications
  ]);

  // Derived objects
  const activeDiscipline = disciplines.find(d => d.id === selectedDisciplineId) || null;
  const activeLecture = activeDiscipline?.lectures.find(l => l.id === selectedLectureId) || null;
  const activeExamSection = activeDiscipline?.examSections.find(s => s.id === selectedExamSectionId) || null;

  let activeQuiz: Quiz | null = null;
  if (activeQuizContext === 'lecture' && activeLecture) {
    activeQuiz = activeLecture.quiz;
  } else if (activeQuizContext === 'examSection' && activeExamSection) {
    activeQuiz = activeExamSection.quiz;
  } else if (activeQuizContext === 'finalCourse' && activeDiscipline) {
    activeQuiz = activeDiscipline.finalCourseQuiz;
  } else if (activeQuizContext === 'finalExam' && activeDiscipline) {
    activeQuiz = activeDiscipline.finalExamQuiz;
  }

  // Payment & Subscription methods
  const openPaymentModal = (planId?: PaymentPlanId) => {
    if (planId) setSelectedPaymentPlan(planId);
    setIsPaymentModalOpen(true);
  };

  const closePaymentModal = () => {
    setIsPaymentModalOpen(false);
  };

  const upgradeActiveUserToPremium = (planId: PaymentPlanId, method: 'sbp' | 'card' | 'tpay') => {
    const plan = paymentPlans.find(p => p.id === planId) || paymentPlans[1];
    const now = new Date();
    const expiry = new Date();
    expiry.setMonth(now.getMonth() + plan.durationMonths);

    const paymentRecord: PaymentRecord = {
      id: `TX-${Date.now().toString().slice(-6)}`,
      planId,
      planTitle: plan.title,
      amount: plan.price,
      currency: 'RUB',
      method,
      timestamp: now.toISOString(),
      status: 'succeeded',
      receiptUrl: '#'
    };

    // Collect all lecture IDs to unlock for Pro user
    const allLectureIds = disciplines.flatMap(d => d.lectures.map(l => l.id));

    setProfile(prev => ({
      ...prev,
      subscriptionTier: 'premium',
      subscriptionPlan: planId,
      subscriptionExpiresAt: expiry.toISOString(),
      paymentHistory: [paymentRecord, ...prev.paymentHistory],
      unlockedLectures: Array.from(new Set([...prev.unlockedLectures, ...allLectureIds])),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `👑 Тариф «${plan.title}» активирован!`,
          message: `Вам открыты все 11 дисциплин, экзаменационные билеты и полные конспекты до ${expiry.toLocaleDateString('ru-RU')}.`,
          date: formatNotificationDate(),
          timestamp: Date.now(),
          isRead: false,
          type: 'pro',
          actionLabel: 'К дисциплинам'
        },
        ...(prev.notifications || [])
      ]
    }));
  };

  const cancelSubscription = () => {
    setProfile(prev => ({
      ...prev,
      subscriptionTier: 'free',
      subscriptionPlan: undefined,
      subscriptionExpiresAt: undefined,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: 'Подписка переведена в базовый тариф (Free)',
          message: 'Вы можете продолжать бесплатно изучать первые лекции по всем предметам и проходить базовые тесты.',
          date: formatNotificationDate(),
          timestamp: Date.now(),
          isRead: false,
          type: 'system'
        },
        ...(prev.notifications || [])
      ]
    }));
  };

  const isItemProLocked = (discipline: Discipline, lecture?: Lecture, examSection?: ExamSection): boolean => {
    if (isAdmin && !isStudentPreviewMode) return false;

    // Check if subscription has expired (IND-06 / CRIT-02)
    const isProActive = profile.subscriptionTier === 'premium' && (
      !profile.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt).getTime() > Date.now()
    );
    if (isProActive) return false;

    if (lecture) {
      // Check if unlocked via quiz progression (IND-10)
      if (profile.unlockedLectures && profile.unlockedLectures.includes(lecture.id)) {
        return false;
      }
      // 1st lecture in every discipline is free preview
      return lecture.order > 1;
    }
    if (examSection) {
      return true; // Exam sections require Pro in free tier
    }
    return false;
  };

  // Accounts management
  const switchAccount = (userId: string) => {
    const target = accounts.find(a => a.id === userId);
    if (target) {
      setActiveUserId(userId);
      if (target.token) {
        localStorage.setItem('med_auth_token', target.token);
        setAuthToken(target.token);
      } else {
        localStorage.removeItem('med_auth_token');
        setAuthToken(null);
      }
    }
  };

  const createAccount = (data: {
    name: string;
    university: string;
    faculty: string;
    course: number;
    group: string;
    email?: string;
  }) => {
    const newId = `usr_local_${Date.now().toString().slice(-6)}`;
    // Free tier: unlock first lecture of each discipline
    const initialFreeLectures = disciplines.map(d => `${d.id}-l1`);

    const newAccount: UserProfile = {
      id: newId,
      name: data.name,
      email: data.email || `${newId}@student.med.ru`,
      university: data.university,
      faculty: data.faculty,
      course: data.course,
      group: data.group,
      subscriptionTier: 'free',
      paymentHistory: [],
      unlockedLectures: initialFreeLectures,
      viewedNotes: [],
      completedQuizzes: {},
      strictLocking: false,
      notifications: [
        {
          id: `notif-welcome-${Date.now()}`,
          title: '👋 Добро пожаловать в MedLectures!',
          message: 'Аккаунт успешно создан. Первые лекции по всем 11 предметам уже открыты.',
          date: formatNotificationDate(),
          timestamp: Date.now(),
          isRead: false,
          type: 'welcome'
        }
      ]
    };

    setAccounts(prev => [...prev, newAccount]);
    setActiveUserId(newId);
  };

  const deleteAccount = (userId: string) => {
    if (userId === 'guest_device') return;
    setAccounts(prev => prev.filter(a => a.id !== userId));
    if (activeUserId === userId) {
      setActiveUserId('guest_device');
      setAuthToken(null);
      localStorage.removeItem('med_auth_token');
    }
  };

  const loginUser = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        localStorage.setItem('med_auth_token', data.token);
        setAuthToken(data.token);
        setAccounts(prev => {
          const idx = prev.findIndex(a => a.id === data.user.id || (a.email && a.email === data.user.email));
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = mergeUserProfile(updated[idx], data.user);
            return updated;
          }
          return [data.user, ...prev];
        });
        setActiveUserId(data.user.id);
        return { success: true };
      }
      return { success: false, error: data.error || 'Ошибка входа' };
    } catch (err: any) {
      const found = accounts.find(a => a.email?.toLowerCase() === email.toLowerCase());
      if (found) {
        setActiveUserId(found.id);
        return { success: true };
      }
      return { success: false, error: 'Сервер недоступен: ' + err.message };
    }
  };

  const registerUser = async (formData: {
    email: string;
    password: string;
    name: string;
    university: string;
    faculty: string;
    course: number;
    group: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        localStorage.setItem('med_auth_token', data.token);
        setAuthToken(data.token);
        setAccounts(prev => [data.user, ...prev]);
        setActiveUserId(data.user.id);
        return { success: true };
      }
      return { success: false, error: data.error || 'Ошибка регистрации' };
    } catch {
      createAccount(formData);
      return { success: true };
    }
  };

  const loginWithTelegram = async (telegramData: any): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(telegramData)
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        localStorage.setItem('med_auth_token', data.token);
        setAuthToken(data.token);
        setAccounts(prev => {
          const idx = prev.findIndex(a => a.id === data.user.id || (a.telegramId && a.telegramId === data.user.telegramId));
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = mergeUserProfile(updated[idx], data.user);
            return updated;
          }
          return [data.user, ...prev];
        });
        setActiveUserId(data.user.id);
        return { success: true };
      }
      return { success: false, error: data.error || 'Ошибка входа через Telegram' };
    } catch (err: any) {
      return { success: false, error: 'Сервер недоступен: ' + err.message };
    }
  };

  const loginWithVk = async (vkData: any): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/vk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vkData)
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        localStorage.setItem('med_auth_token', data.token);
        setAuthToken(data.token);
        setAccounts(prev => {
          const idx = prev.findIndex(a => a.id === data.user.id || (a.vkId && a.vkId === data.user.vkId));
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = mergeUserProfile(updated[idx], data.user);
            return updated;
          }
          return [data.user, ...prev];
        });
        setActiveUserId(data.user.id);
        return { success: true };
      }
      return { success: false, error: data.error || 'Ошибка входа через VK ID' };
    } catch (err: any) {
      return { success: false, error: 'Сервер недоступен: ' + err.message };
    }
  };

  const requestPasswordReset = async (email: string): Promise<{ success: boolean; error?: string; emailSent?: boolean; demoCode?: string; telegramUrl?: string; botUsername?: string }> => {
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        return {
          success: true,
          emailSent: data.emailSent,
          demoCode: data.demoCode,
          telegramUrl: data.telegramUrl,
          botUsername: data.botUsername
        };
      }
      return { success: false, error: data.error || 'Не удалось сформировать проверочный код.' };
    } catch (err: any) {
      return { success: false, error: 'Ошибка соединения с сервером: ' + err.message };
    }
  };

  const resetPassword = async (email: string, code: string, newPassword: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword })
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        localStorage.setItem('med_auth_token', data.token);
        setAuthToken(data.token);
        setAccounts(prev => {
          const idx = prev.findIndex(a => a.id === data.user.id || (a.email && a.email === data.user.email));
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = mergeUserProfile(updated[idx], data.user);
            return updated;
          }
          return [data.user, ...prev];
        });
        setActiveUserId(data.user.id);
        return { success: true };
      }
      return { success: false, error: data.error || 'Ошибка восстановления пароля.' };
    } catch (err: any) {
      return { success: false, error: 'Ошибка соединения с сервером: ' + err.message };
    }
  };

  const updateUserProfile = async (profileData: {
    name?: string;
    university?: string;
    faculty?: string;
    course?: number;
    group?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!authToken || activeUserId === 'guest_device') {
      return { success: false, error: 'Для изменения профиля необходимо войти в аккаунт.' };
    }
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(profileData)
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        setAccounts(prev =>
          prev.map(acc => (acc.id === activeUserId ? mergeUserProfile(acc, data.user) : acc))
        );
        return { success: true };
      }
      return { success: false, error: data.error || 'Не удалось обновить профиль.' };
    } catch (err: any) {
      return { success: false, error: 'Сервер недоступен: ' + err.message };
    }
  };

  // Handle incoming OAuth callback query/hash on load (VK & Telegram)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. VK OAuth Callback via URL search query
    const params = new URLSearchParams(window.location.search);
    const vkCode = params.get('code');
    if (vkCode) {
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      loginWithVk({ code: vkCode, redirectUri: cleanUrl });
    }

    // 2. Telegram OAuth Callback via URL hash
    if (window.location.hash.includes('tgAuthResult=')) {
      try {
        const hashMatch = window.location.hash.match(/tgAuthResult=([^&]+)/);
        if (hashMatch && hashMatch[1]) {
          let b64 = hashMatch[1].replace(/-/g, '+').replace(/_/g, '/');
          while (b64.length % 4) b64 += '=';
          const binary = atob(b64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const raw = new TextDecoder('utf-8').decode(bytes);
          const user = JSON.parse(raw);
          if (user && user.id) {
            const cleanUrl = window.location.origin + window.location.pathname + window.location.search;
            window.history.replaceState({}, document.title, cleanUrl);
            loginWithTelegram(user);
          }
        }
      } catch (err) {
        console.warn('Failed to parse tgAuthResult from hash:', err);
      }
    }

    // 3. Telegram OAuth message event from popup window
    const onMessage = (e: MessageEvent) => {
      if (e.data && typeof e.data === 'string' && e.data.startsWith('{')) {
        try {
          const parsed = JSON.parse(e.data);
          if (parsed && parsed.event === 'auth_result' && parsed.result) {
            loginWithTelegram(parsed.result);
          }
        } catch {}
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const logoutUser = () => {
    localStorage.removeItem('med_auth_token');
    localStorage.removeItem(STORAGE_ACTIVE_USER_ID_KEY);
    setAuthToken(null);
    setActiveUserId('guest_device');
  };

  // Notification management
  const markNotificationAsRead = (id: string) => {
    setProfile(prev => ({
      ...prev,
      notifications: (prev.notifications || []).map(n =>
        n.id === id ? { ...n, isRead: true } : n
      )
    }));
  };

  const markNotificationAsUnread = (id: string) => {
    setProfile(prev => ({
      ...prev,
      notifications: (prev.notifications || []).map(n =>
        n.id === id ? { ...n, isRead: false } : n
      )
    }));
  };

  const markAllNotificationsAsRead = () => {
    setProfile(prev => ({
      ...prev,
      notifications: (prev.notifications || []).map(n => ({ ...n, isRead: true }))
    }));
  };

  const deleteNotification = (id: string) => {
    setProfile(prev => ({
      ...prev,
      notifications: (prev.notifications || []).filter(n => n.id !== id)
    }));
  };

  const clearAllNotifications = () => {
    setProfile(prev => ({
      ...prev,
      notifications: []
    }));
  };

  const addNotification = (item: {
    title: string;
    message?: string;
    type?: NotificationType;
    disciplineId?: string;
    lectureId?: string;
    examSectionId?: string;
    step?: 1 | 2;
    actionUrl?: string;
    actionLabel?: string;
  }) => {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: item.title,
      message: item.message,
      date: formatNotificationDate(),
      timestamp: Date.now(),
      isRead: false,
      type: item.type || 'system',
      disciplineId: item.disciplineId,
      lectureId: item.lectureId,
      examSectionId: item.examSectionId,
      step: item.step,
      actionUrl: item.actionUrl,
      actionLabel: item.actionLabel
    };

    setProfile(prev => ({
      ...prev,
      notifications: [newNotif, ...(prev.notifications || [])].slice(0, 50)
    }));
  };

  // Material Downloads with Copyright Warning
  const [downloadWarningFile, setDownloadWarningFile] = useState<DownloadWarningTarget | null>(null);

  const openDownloadWarning = (file: DownloadWarningTarget) => {
    setDownloadWarningFile(file);
  };

  const closeDownloadWarning = () => {
    setDownloadWarningFile(null);
  };

  const confirmDownload = () => {
    // Рубеж 1: Прямое сохранение файлов отключено («Только онлайн-чтение»).
    // Закрываем предупреждение и открываем материал в интерактивном PDF-ридере.
    const file = downloadWarningFile;
    setDownloadWarningFile(null);
    if (file?.url) {
      openPdfViewer({
        url: file.url,
        title: file.title || file.name,
        fileName: file.name,
        fileSize: file.size
      });
    }
  };

  // PDF.js Online Reader State
  const [activePdf, setActivePdf] = useState<ActivePdfTarget | null>(null);

  const openPdfViewer = (target: ActivePdfTarget) => {
    setActivePdf(target);
  };

  const closePdfViewer = () => {
    setActivePdf(null);
  };

  // Platform Settings State
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    allowDownloads: false,
    watermarkEnabled: true
  });

  const settingsFetchedRef = useRef(false);
  useEffect(() => {
    if (settingsFetchedRef.current) return;
    settingsFetchedRef.current = true;
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.allowDownloads === 'boolean') {
          setSiteSettings(data);
        }
      })
      .catch(() => {});
  }, []);

  const updateSiteSettings = async (settings: Partial<SiteSettings>): Promise<boolean> => {
    try {
      const adminTok =
        sessionStorage.getItem('med_admin_token') ||
        localStorage.getItem('med_admin_token') ||
        authToken ||
        '';
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminTok}`
        },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.settings) {
          setSiteSettings(data.settings);
          return true;
        }
      }
      return false;
    } catch (e) {
      console.error('Failed to update site settings:', e);
      return false;
    }
  };

  // Global hotkey: Ctrl + Shift + A / Cmd + Shift + A to open admin
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a' || e.code === 'KeyA')) {
        e.preventDefault();
        navigateTo('admin');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Navigation functions
  const navigateTo = (view: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials' | 'notFound') => {
    const targetDiscId = selectedDisciplineId || disciplines[0]?.id || 'chem';
    if (view === 'discipline' && !selectedDisciplineId) {
      setSelectedDisciplineId(targetDiscId);
    }
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      const targetPath = view === 'home' ? '/' : view === 'discipline' ? `/discipline/${targetDiscId}` : `/${view}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectDiscipline = (disciplineId: string) => {
    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(null);
    setActiveQuizContext(null);
    setDisciplineTabState('lectures');
    setCurrentView('discipline');
    if (typeof window !== 'undefined') {
      const targetPath = `/discipline/${disciplineId}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setDisciplineTab = (tab: 'lectures' | 'exam') => {
    setDisciplineTabState(tab);
    setActiveQuizContext(null);
  };

  const selectLecture = (disciplineId: string, lectureId: string, initialStep: 1 | 2 = 1) => {
    const disc = disciplines.find(d => d.id === disciplineId);
    const lec = disc?.lectures.find(l => l.id === lectureId);

    // If student clicks directly on Step 2 (Test) and it's Pro locked, prompt Pro modal
    if (initialStep === 2 && disc && lec && isItemProLocked(disc, lec)) {
      openPaymentModal('year');
      return;
    }

    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(lectureId);
    setSelectedExamSectionId(null);
    setActiveQuizContext('lecture');
    setLectureStep(initialStep);
    setCurrentViewState('lecture');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/discipline/${disciplineId}/lecture/${lectureId}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectExamSection = (disciplineId: string, sectionId: string, initialStep: 1 | 2 = 1) => {
    const disc = disciplines.find(d => d.id === disciplineId);
    const sec = disc?.examSections.find(s => s.id === sectionId);

    // If student clicks directly on Step 2 (Exam Test) and it's Pro locked, prompt Pro modal
    if (initialStep === 2 && disc && sec && isItemProLocked(disc, undefined, sec)) {
      openPaymentModal('year');
      return;
    }

    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(sectionId);
    setActiveQuizContext('examSection');
    setLectureStep(initialStep);
    setCurrentViewState('lecture');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/discipline/${disciplineId}/exam/${sectionId}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateDisciplineExamMaterial = (disciplineId: string, material: LectureMaterial) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        return {
          ...d,
          examMaterial: material
        };
      })
    );
  };

  const updateExamSectionMaterial = (disciplineId: string, sectionId: string, material: LectureMaterial) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        return {
          ...d,
          examSections: d.examSections.map(s => {
            if (s.id !== sectionId) return s;
            return {
              ...s,
              material
            };
          })
        };
      })
    );
  };

  const startFinalCourseTest = (disciplineId: string) => {
    const disc = disciplines.find(d => d.id === disciplineId);
    if (disc && isItemProLocked(disc)) {
      openPaymentModal('year');
      return;
    }

    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(null);
    setActiveQuizContext('finalCourse');
    setLectureStep(2);
    setCurrentView('lecture');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/discipline/${disciplineId}/final-course`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startFinalExamTest = (disciplineId: string) => {
    const disc = disciplines.find(d => d.id === disciplineId);
    if (disc && isItemProLocked(disc)) {
      openPaymentModal('year');
      return;
    }

    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(null);
    setActiveQuizContext('finalExam');
    setLectureStep(2);
    setCurrentView('lecture');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/discipline/${disciplineId}/final-exam`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Student progress
  const markNoteViewed = (lectureId: string) => {
    setProfile(prev => {
      if (prev.viewedNotes.includes(lectureId)) return prev;

      let foundLecture: Lecture | undefined;
      let foundDiscipline: Discipline | undefined;
      for (const d of disciplines) {
        const l = d.lectures.find(lec => lec.id === lectureId);
        if (l) {
          foundLecture = l;
          foundDiscipline = d;
          break;
        }
      }

      const updatedViewed = [...prev.viewedNotes, lectureId];
      let updatedNotifications = prev.notifications || [];

      if (foundLecture && foundDiscipline) {
        const newNotif: NotificationItem = {
          id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          title: `📖 Конспект изучен: «${foundLecture.title}»`,
          message: `Материал по предмету «${foundDiscipline.title}» прочитан. Проверьте полученные знания в тесте!`,
          date: formatNotificationDate(),
          timestamp: Date.now(),
          isRead: false,
          type: 'note',
          disciplineId: foundDiscipline.id,
          lectureId: foundLecture.id,
          step: 2,
          actionLabel: 'Пройти тест'
        };
        updatedNotifications = [newNotif, ...updatedNotifications].slice(0, 50);
      }

      return {
        ...prev,
        viewedNotes: updatedViewed,
        notifications: updatedNotifications
      };
    });
  };

  const submitQuizResult = (
    quizId: string,
    score: number,
    maxScore: number,
    selectedAnswers: Record<string, string[]>
  ): QuizAttemptResult => {
    const percentage = Math.round((score / Math.max(1, maxScore)) * 100);
    const passed = percentage >= 70;
    const result: QuizAttemptResult = {
      quizId,
      score,
      maxScore,
      percentage,
      passed,
      selectedAnswers,
      timestamp: new Date().toISOString()
    };

    setProfile(prev => {
      const prevResult = prev.completedQuizzes[quizId];
      const bestScore = prevResult ? Math.max(prevResult.score, score) : score;
      const bestPercentage = prevResult ? Math.max(prevResult.percentage, percentage) : percentage;
      const bestPassed = Boolean(prevResult?.passed || passed);
      const updatedQuizzes = {
        ...prev.completedQuizzes,
        [quizId]: {
          ...result,
          score: bestScore,
          percentage: bestPercentage,
          passed: bestPassed
        }
      };
      let updatedUnlocked = [...prev.unlockedLectures];
      let nextLec: Lecture | undefined;

      // Auto unlock next lecture if in a discipline
      if (activeDiscipline && activeLecture && passed) {
        const nextOrder = activeLecture.order + 1;
        nextLec = activeDiscipline.lectures.find(l => l.order === nextOrder);
        if (nextLec && !updatedUnlocked.includes(nextLec.id)) {
          updatedUnlocked.push(nextLec.id);
        }
      }

      const subjectName = activeDiscipline?.title || 'Дисциплина';
      const testTitle = activeQuiz?.title || activeLecture?.title || activeExamSection?.title || 'Тест по теме';

      let notifTitle = '';
      let notifMessage = '';
      let notifType: NotificationType = 'quiz_pass';
      let notifLectureId: string | undefined = activeLecture?.id;
      let notifStep: 1 | 2 = 1;

      if (passed) {
        notifType = 'quiz_pass';
        notifTitle = `🎉 Тест сдан на ${percentage}%!`;
        if (nextLec) {
          notifMessage = `Отличный результат по теме «${testTitle}» (${subjectName}). Открыта следующая тема: «${nextLec.title}».`;
          notifLectureId = nextLec.id;
          notifStep = 1;
        } else {
          notifMessage = `Отличный результат по теме «${testTitle}» (${subjectName}). Материал успешно усвоен!`;
          notifStep = 2;
        }
      } else {
        notifType = 'quiz_fail';
        notifTitle = `⚠️ Тест не сдан (${percentage}% из 70%)`;
        notifMessage = `Тема «${testTitle}» (${subjectName}) требует повторения. Рекомендуем повторить конспект перед пересдачей.`;
        notifStep = 1;
      }

      const newNotif: NotificationItem = {
        id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: notifTitle,
        message: notifMessage,
        date: formatNotificationDate(),
        timestamp: Date.now(),
        isRead: false,
        type: notifType,
        disciplineId: activeDiscipline?.id,
        lectureId: notifLectureId,
        examSectionId: activeExamSection?.id,
        step: notifStep,
        actionLabel: passed ? (nextLec ? 'К следующей лекции' : 'Посмотреть результат') : 'Повторить конспект'
      };

      return {
        ...prev,
        completedQuizzes: updatedQuizzes,
        unlockedLectures: updatedUnlocked,
        notifications: [newNotif, ...(prev.notifications || [])].slice(0, 50)
      };
    });

    return result;
  };

  const toggleStrictLocking = () => {
    setProfile(prev => ({
      ...prev,
      strictLocking: !prev.strictLocking
    }));
  };

  const isLectureUnlocked = (discipline: Discipline, lecture: Lecture): boolean => {
    if (isAdmin && !isStudentPreviewMode) return true;
    const isProActive = profile.subscriptionTier === 'premium' && (
      !profile.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt).getTime() > Date.now()
    );
    // If not active Pro and lecture is Pro (order > 1)
    if (!isProActive && lecture.order > 1) {
      if (!profile.unlockedLectures?.includes(lecture.id)) {
        return false;
      }
    }
    if (!profile.strictLocking) return true;
    if (lecture.order === 1) return true;
    const prevLecture = discipline.lectures.find(l => l.order === lecture.order - 1);
    if (!prevLecture) return true;
    const prevQuiz = profile.completedQuizzes[prevLecture.quiz.id];
    return !!prevQuiz && prevQuiz.passed;
  };

  const isLectureQuizUnlocked = (discipline: Discipline, lecture: Lecture): boolean => {
    if (!profile.strictLocking) return true;
    return profile.viewedNotes.includes(lecture.id);
  };

  const isFinalCourseQuizUnlocked = (discipline: Discipline): boolean => {
    if (isAdmin && !isStudentPreviewMode) return true;
    const isProActive = profile.subscriptionTier === 'premium' && (
      !profile.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt).getTime() > Date.now()
    );
    if (!isProActive) return false;
    if (!profile.strictLocking) return true;
    return discipline.lectures.every(l => {
      const res = profile.completedQuizzes[l.quiz.id];
      return res && res.passed;
    });
  };

  const isFinalExamQuizUnlocked = (discipline: Discipline): boolean => {
    if (isAdmin && !isStudentPreviewMode) return true;
    const isProActive = profile.subscriptionTier === 'premium' && (
      !profile.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt).getTime() > Date.now()
    );
    if (!isProActive) return false;
    if (!profile.strictLocking) return true;
    return discipline.examSections.every(s => {
      const res = profile.completedQuizzes[s.quiz.id];
      return res && res.passed;
    });
  };

  const getNextLecture = (disciplineId: string, currentLectureId: string): Lecture | null => {
    const discipline = disciplines.find(d => d.id === disciplineId);
    if (!discipline) return null;
    const currentLecture = discipline.lectures.find(l => l.id === currentLectureId);
    if (!currentLecture) return null;
    return discipline.lectures.find(l => l.order === currentLecture.order + 1) || null;
  };

  // Admin operations
  const addDiscipline = (discipline: Discipline) => {
    setDisciplines(prev => [...prev, discipline]);
  };

  const updateDiscipline = (discipline: Discipline) => {
    setDisciplines(prev => prev.map(d => (d.id === discipline.id ? discipline : d)));
  };

  const deleteDiscipline = (disciplineId: string) => {
    setDisciplines(prev => prev.filter(d => d.id !== disciplineId));
  };

  const addLecture = (disciplineId: string, lecture: Lecture) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        return {
          ...d,
          lectures: [...d.lectures, lecture]
        };
      })
    );
  };

  const updateLecture = (disciplineId: string, lecture: Lecture) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        return {
          ...d,
          lectures: d.lectures.map(l => (l.id === lecture.id ? lecture : l))
        };
      })
    );
  };

  const deleteLecture = (disciplineId: string, lectureId: string) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        const filtered = d.lectures.filter(l => l.id !== lectureId);
        const reindexed = filtered.map((l, idx) => ({ ...l, order: idx + 1 }));
        return { ...d, lectures: reindexed };
      })
    );
  };

  const reorderLectures = (disciplineId: string, direction: 'up' | 'down', lectureIndex: number) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        const targetIndex = direction === 'up' ? lectureIndex - 1 : lectureIndex + 1;
        if (targetIndex < 0 || targetIndex >= d.lectures.length) return d;

        const copy = [...d.lectures];
        const temp = copy[lectureIndex];
        copy[lectureIndex] = copy[targetIndex];
        copy[targetIndex] = temp;

        const reindexed = copy.map((l, idx) => ({ ...l, order: idx + 1 }));
        return { ...d, lectures: reindexed };
      })
    );
  };

  const addExamSection = (disciplineId: string, section: ExamSection) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        return {
          ...d,
          examSections: [...d.examSections, section]
        };
      })
    );
  };

  const updateExamSection = (disciplineId: string, sectionId: string, updates: Partial<ExamSection>) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        return {
          ...d,
          examSections: d.examSections.map(s => {
            if (s.id !== sectionId) return s;
            return { ...s, ...updates };
          })
        };
      })
    );
  };

  const deleteExamSection = (disciplineId: string, sectionId: string) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        const filtered = d.examSections.filter(s => s.id !== sectionId);
        const reindexed = filtered.map((s, idx) => ({ ...s, order: idx + 1 }));
        return { ...d, examSections: reindexed };
      })
    );
  };

  const reorderExamSections = (disciplineId: string, direction: 'up' | 'down', sectionIndex: number) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        const targetIndex = direction === 'up' ? sectionIndex - 1 : sectionIndex + 1;
        if (targetIndex < 0 || targetIndex >= d.examSections.length) return d;

        const copy = [...d.examSections];
        const temp = copy[sectionIndex];
        copy[sectionIndex] = copy[targetIndex];
        copy[targetIndex] = temp;

        const reindexed = copy.map((s, idx) => ({ ...s, order: idx + 1 }));
        return { ...d, examSections: reindexed };
      })
    );
  };

  const generateFinalCourseQuiz = (disciplineId: string) => {
    const discipline = disciplines.find(d => d.id === disciplineId);
    if (!discipline) return;

    const pooledQuestions: Question[] = [];
    discipline.lectures.forEach(l => {
      l.quiz.questions.forEach(q => {
        if (pooledQuestions.length < 10) {
          pooledQuestions.push({
            ...q,
            id: `pooled-${q.id}`
          });
        }
      });
    });

    const newQuiz: Quiz = {
      id: `quiz-${discipline.id}-final-course`,
      title: `Итоговый зачетный тест по всему курсу «${discipline.title}»`,
      passingScorePercent: 75,
      questions: pooledQuestions
    };

    setDisciplines(prev =>
      prev.map(d => (d.id === disciplineId ? { ...d, finalCourseQuiz: newQuiz } : d))
    );
  };

  const addQuestionToQuiz = (quizId: string, question: Question) => {
    setDisciplines(prev =>
      prev.map(d => {
        const updatedLectures = d.lectures.map(l => {
          if (l.quiz.id === quizId) {
            return {
              ...l,
              quiz: {
                ...l.quiz,
                questions: [...l.quiz.questions, question]
              }
            };
          }
          return l;
        });

        const updatedExamSections = d.examSections.map(s => {
          if (s.quiz.id === quizId) {
            return {
              ...s,
              quiz: {
                ...s.quiz,
                questions: [...s.quiz.questions, question]
              }
            };
          }
          return s;
        });

        let updatedFinalCourse = d.finalCourseQuiz;
        if (d.finalCourseQuiz.id === quizId) {
          updatedFinalCourse = {
            ...d.finalCourseQuiz,
            questions: [...d.finalCourseQuiz.questions, question]
          };
        }

        let updatedFinalExam = d.finalExamQuiz;
        if (d.finalExamQuiz.id === quizId) {
          updatedFinalExam = {
            ...d.finalExamQuiz,
            questions: [...d.finalExamQuiz.questions, question]
          };
        }

        return {
          ...d,
          lectures: updatedLectures,
          examSections: updatedExamSections,
          finalCourseQuiz: updatedFinalCourse,
          finalExamQuiz: updatedFinalExam
        };
      })
    );
  };

  const deleteQuestionFromQuiz = (quizId: string, questionId: string) => {
    setDisciplines(prev =>
      prev.map(d => {
        const updatedLectures = d.lectures.map(l => {
          if (l.quiz.id === quizId) {
            return {
              ...l,
              quiz: {
                ...l.quiz,
                questions: l.quiz.questions.filter(q => q.id !== questionId)
              }
            };
          }
          return l;
        });

        const updatedExamSections = d.examSections.map(s => {
          if (s.quiz.id === quizId) {
            return {
              ...s,
              quiz: {
                ...s.quiz,
                questions: s.quiz.questions.filter(q => q.id !== questionId)
              }
            };
          }
          return s;
        });

        let updatedFinalCourse = d.finalCourseQuiz;
        if (d.finalCourseQuiz.id === quizId) {
          updatedFinalCourse = {
            ...d.finalCourseQuiz,
            questions: d.finalCourseQuiz.questions.filter(q => q.id !== questionId)
          };
        }

        let updatedFinalExam = d.finalExamQuiz;
        if (d.finalExamQuiz.id === quizId) {
          updatedFinalExam = {
            ...d.finalExamQuiz,
            questions: d.finalExamQuiz.questions.filter(q => q.id !== questionId)
          };
        }

        return {
          ...d,
          lectures: updatedLectures,
          examSections: updatedExamSections,
          finalCourseQuiz: updatedFinalCourse,
          finalExamQuiz: updatedFinalExam
        };
      })
    );
  };

  const updateQuestionInQuiz = (quizId: string, question: Question) => {
    setDisciplines(prev =>
      prev.map(d => {
        const updatedLectures = d.lectures.map(l => {
          if (l.quiz.id === quizId) {
            return {
              ...l,
              quiz: {
                ...l.quiz,
                questions: l.quiz.questions.map(q => (q.id === question.id ? question : q))
              }
            };
          }
          return l;
        });

        const updatedExamSections = d.examSections.map(s => {
          if (s.quiz.id === quizId) {
            return {
              ...s,
              quiz: {
                ...s.quiz,
                questions: s.quiz.questions.map(q => (q.id === question.id ? question : q))
              }
            };
          }
          return s;
        });

        let updatedFinalCourse = d.finalCourseQuiz;
        if (d.finalCourseQuiz.id === quizId) {
          updatedFinalCourse = {
            ...d.finalCourseQuiz,
            questions: d.finalCourseQuiz.questions.map(q => (q.id === question.id ? question : q))
          };
        }

        let updatedFinalExam = d.finalExamQuiz;
        if (d.finalExamQuiz.id === quizId) {
          updatedFinalExam = {
            ...d.finalExamQuiz,
            questions: d.finalExamQuiz.questions.map(q => (q.id === question.id ? question : q))
          };
        }

        return {
          ...d,
          lectures: updatedLectures,
          examSections: updatedExamSections,
          finalCourseQuiz: updatedFinalCourse,
          finalExamQuiz: updatedFinalExam
        };
      })
    );
  };

  const importDisciplines = (data: Discipline[]) => {
    if (!Array.isArray(data) || data.length === 0) return;
    setDisciplines(data);
  };

  const resetToDefaults = () => {
    try {
      localStorage.removeItem(STORAGE_DISCIPLINES_KEY);
      localStorage.removeItem(STORAGE_ACCOUNTS_KEY);
      localStorage.removeItem(STORAGE_ACTIVE_USER_ID_KEY);
      localStorage.removeItem('med_auth_token');
    } catch (e) {
      console.error(e);
    }
    setDisciplines(initialDisciplines);
    setAccounts([DEFAULT_GUEST_PROFILE]);
    setActiveUserId('guest_device');
    setAuthToken(null);
  };

  return (
    <AppContext.Provider
      value={{
        disciplines,
        accounts,
        activeUserId,
        profile,
        currentView,
        activeDiscipline,
        activeLecture,
        activeExamSection,
        activeQuiz,
        activeQuizContext,
        lectureStep,
        disciplineTab,
        isProfileOpen,
        searchQuery,
        isCloudConnected,

        // Admin Mode & Access Control
        isAdmin,
        setIsAdmin,
        isStudentPreviewMode,
        setIsStudentPreviewMode,

        // Payments & Subscription
        isPaymentModalOpen,
        selectedPaymentPlan,
        openPaymentModal,
        closePaymentModal,
        upgradeActiveUserToPremium,
        cancelSubscription,
        isItemProLocked,

        // Accounts & Server Auth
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
        switchAccount,
        createAccount,
        deleteAccount,

        // Notifications
        markNotificationAsRead,
        markNotificationAsUnread,
        markAllNotificationsAsRead,
        deleteNotification,
        clearAllNotifications,
        addNotification,

        // Material Downloads with Copyright Warning
        downloadWarningFile,
        openDownloadWarning,
        closeDownloadWarning,
        confirmDownload,

        // PDF.js Online Reader
        activePdf,
        openPdfViewer,
        closePdfViewer,

        // Platform Settings
        siteSettings,
        updateSiteSettings,

        // Navigation
        navigateTo,
        setCurrentView,
        selectDiscipline,
        setDisciplineTab,
        selectLecture,
        selectExamSection,
        updateDisciplineExamMaterial,
        updateExamSectionMaterial,
        startFinalCourseTest,
        startFinalExamTest,
        setLectureStep,
        setIsProfileOpen,
        setSearchQuery,

        // Student progress
        markNoteViewed,
        submitQuizResult,
        toggleStrictLocking,
        isLectureUnlocked,
        isLectureQuizUnlocked,
        isFinalCourseQuizUnlocked,
        isFinalExamQuizUnlocked,
        getNextLecture,

        // Admin
        addDiscipline,
        updateDiscipline,
        deleteDiscipline,
        addLecture,
        updateLecture,
        deleteLecture,
        reorderLectures,
        addExamSection,
        updateExamSection,
        deleteExamSection,
        reorderExamSections,
        generateFinalCourseQuiz,
        addQuestionToQuiz,
        updateQuestionInQuiz,
        deleteQuestionFromQuiz,
        importDisciplines,
        resetToDefaults
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
