import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Discipline, 
  UserProfile, 
  Lecture, 
  ExamSection, 
  Quiz, 
  QuizAttemptResult, 
  Question,
  PaymentPlanId,
  PaymentRecord
} from '../types';
import { initialDisciplines, initialAccounts, paymentPlans } from '../data/initialData';

interface AppContextType {
  disciplines: Discipline[];
  accounts: UserProfile[];
  activeUserId: string;
  profile: UserProfile;
  currentView: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials';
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
  loginUser: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  registerUser: (data: {
    email: string;
    password: string;
    name: string;
    university: string;
    faculty: string;
    course: number;
    group: string;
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

  // Navigation
  navigateTo: (view: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials') => void;
  selectDiscipline: (disciplineId: string) => void;
  setDisciplineTab: (tab: 'lectures' | 'exam') => void;
  selectLecture: (disciplineId: string, lectureId: string, initialStep?: 1 | 2) => void;
  selectExamSection: (disciplineId: string, sectionId: string) => void;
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
  deleteExamSection: (disciplineId: string, sectionId: string) => void;
  reorderExamSections: (disciplineId: string, direction: 'up' | 'down', sectionIndex: number) => void;
  generateFinalCourseQuiz: (disciplineId: string) => void;
  addQuestionToQuiz: (quizId: string, question: Question) => void;
  updateQuestionInQuiz: (quizId: string, question: Question) => void;
  deleteQuestionFromQuiz: (quizId: string, questionId: string) => void;
  importDisciplines: (data: Discipline[]) => void;
  resetToDefaults: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_DISCIPLINES_KEY = 'medlectures_disciplines_v3';
const STORAGE_ACCOUNTS_KEY = 'medlectures_accounts_v3';
const STORAGE_ACTIVE_USER_ID_KEY = 'medlectures_active_user_id_v3';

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
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error loading accounts:', e);
    }
    return initialAccounts;
  });

  const [activeUserId, setActiveUserId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_USER_ID_KEY);
      if (saved) return saved;
    } catch (e) {
      console.error('Error loading activeUserId:', e);
    }
    return initialAccounts[0].id;
  });

  // Current active user profile
  const profile: UserProfile = accounts.find(a => a.id === activeUserId) || accounts[0] || initialAccounts[0];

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

  const [currentView, setCurrentView] = useState<'home' | 'discipline' | 'lecture' | 'admin' | 'materials'>('home');
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string | null>(null);
  const [selectedLectureId, setSelectedLectureId] = useState<string | null>(null);
  const [selectedExamSectionId, setSelectedExamSectionId] = useState<string | null>(null);
  const [lectureStep, setLectureStep] = useState<1 | 2>(1);
  const [disciplineTab, setDisciplineTabState] = useState<'lectures' | 'exam'>('lectures');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);

  // Server Authentication Token
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('med_auth_token');
    } catch {
      return null;
    }
  });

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
              updated[idx] = { ...updated[idx], ...data.user };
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

  // Initial cloud fetch from central backend database
  useEffect(() => {
    fetch('/api/disciplines')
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
  }, []);

  // Payment modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPaymentPlan, setSelectedPaymentPlan] = useState<PaymentPlanId | null>(null);

  // Active quiz mode
  const [activeQuizContext, setActiveQuizContext] = useState<'lecture' | 'examSection' | 'finalCourse' | 'finalExam' | null>(null);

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
          title: `Тариф «${plan.title}» успешно активирован. Открыты все 11 дисциплин и экзаменационные билеты.`,
          date: 'Только что',
          isRead: false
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
          title: 'Подписка переведена в базовый тариф (Free).',
          date: 'Только что',
          isRead: false
        },
        ...(prev.notifications || [])
      ]
    }));
  };

  const isItemProLocked = (discipline: Discipline, lecture?: Lecture, examSection?: ExamSection): boolean => {
    if (profile.subscriptionTier === 'premium') return false;
    if (lecture) {
      // 1st lecture in every discipline is free preview
      return lecture.order > 1;
    }
    if (examSection) {
      return true; // Exam sections require Pro in free tier
    }
    return true;
  };

  // Accounts management
  const switchAccount = (userId: string) => {
    const target = accounts.find(a => a.id === userId);
    if (target) {
      setActiveUserId(userId);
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
    const newId = `user-${Date.now().toString().slice(-5)}`;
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
          title: 'Добро пожаловать в MedLectures! Первые лекции по всем 11 предметам открыты.',
          date: 'Только что',
          isRead: false
        }
      ]
    };

    setAccounts(prev => [...prev, newAccount]);
    setActiveUserId(newId);
  };

  const deleteAccount = (userId: string) => {
    if (accounts.length <= 1) return;
    setAccounts(prev => prev.filter(a => a.id !== userId));
    if (activeUserId === userId) {
      const remaining = accounts.filter(a => a.id !== userId);
      setActiveUserId(remaining[0]?.id || initialAccounts[0].id);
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
            updated[idx] = { ...updated[idx], ...data.user };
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

  const logoutUser = () => {
    localStorage.removeItem('med_auth_token');
    setAuthToken(null);
    setActiveUserId(initialAccounts[0].id);
  };

  // Navigation functions
  const navigateTo = (view: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials') => {
    if (view === 'discipline' && !selectedDisciplineId) {
      setSelectedDisciplineId(disciplines[0]?.id || 'chem');
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectDiscipline = (disciplineId: string) => {
    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(null);
    setActiveQuizContext(null);
    setDisciplineTabState('lectures');
    setCurrentView('discipline');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setDisciplineTab = (tab: 'lectures' | 'exam') => {
    setDisciplineTabState(tab);
    setActiveQuizContext(null);
  };

  const selectLecture = (disciplineId: string, lectureId: string, initialStep: 1 | 2 = 1) => {
    const disc = disciplines.find(d => d.id === disciplineId);
    const lec = disc?.lectures.find(l => l.id === lectureId);

    // If item is Pro locked for free user, prompt checkout modal
    if (disc && lec && isItemProLocked(disc, lec)) {
      openPaymentModal('year');
      return;
    }

    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(lectureId);
    setSelectedExamSectionId(null);
    setActiveQuizContext('lecture');
    setLectureStep(initialStep);
    setCurrentView('lecture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectExamSection = (disciplineId: string, sectionId: string) => {
    const disc = disciplines.find(d => d.id === disciplineId);
    const sec = disc?.examSections.find(s => s.id === sectionId);

    if (disc && sec && isItemProLocked(disc, undefined, sec)) {
      openPaymentModal('year');
      return;
    }

    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(sectionId);
    setActiveQuizContext('examSection');
    setLectureStep(2);
    setCurrentView('lecture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Student progress
  const markNoteViewed = (lectureId: string) => {
    setProfile(prev => {
      if (prev.viewedNotes.includes(lectureId)) return prev;
      return {
        ...prev,
        viewedNotes: [...prev.viewedNotes, lectureId]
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
      const updatedQuizzes = { ...prev.completedQuizzes, [quizId]: result };
      let updatedUnlocked = [...prev.unlockedLectures];

      // Auto unlock next lecture if in a discipline
      if (activeDiscipline && activeLecture && passed) {
        const nextOrder = activeLecture.order + 1;
        const nextLecture = activeDiscipline.lectures.find(l => l.order === nextOrder);
        if (nextLecture && !updatedUnlocked.includes(nextLecture.id)) {
          updatedUnlocked.push(nextLecture.id);
        }
      }

      return {
        ...prev,
        completedQuizzes: updatedQuizzes,
        unlockedLectures: updatedUnlocked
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
    // If free tier and lecture is Pro (order > 1)
    if (profile.subscriptionTier === 'free' && lecture.order > 1) {
      return false;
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
    if (profile.subscriptionTier === 'free') return false;
    if (!profile.strictLocking) return true;
    return discipline.lectures.every(l => {
      const res = profile.completedQuizzes[l.quiz.id];
      return res && res.passed;
    });
  };

  const isFinalExamQuizUnlocked = (discipline: Discipline): boolean => {
    if (profile.subscriptionTier === 'free') return false;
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
    } catch (e) {
      console.error(e);
    }
    setDisciplines(initialDisciplines);
    setAccounts(initialAccounts);
    setActiveUserId(initialAccounts[0].id);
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
        loginUser,
        registerUser,
        logoutUser,
        switchAccount,
        createAccount,
        deleteAccount,

        // Navigation
        navigateTo,
        selectDiscipline,
        setDisciplineTab,
        selectLecture,
        selectExamSection,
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
