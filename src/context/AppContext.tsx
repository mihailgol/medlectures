import React, { createContext, useContext, useState, useEffect } from 'react';
import { Discipline, UserProfile, Lecture, ExamSection, Quiz, QuizAttemptResult, Question } from '../types';
import { initialDisciplines, initialProfile } from '../data/initialData';

interface AppContextType {
  disciplines: Discipline[];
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
  deleteQuestionFromQuiz: (quizId: string, questionId: string) => void;
  resetToDefaults: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_DISCIPLINES_KEY = 'medlectures_disciplines_v2';
const STORAGE_PROFILE_KEY = 'medlectures_profile_v2';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [disciplines, setDisciplines] = useState<Discipline[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DISCIPLINES_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading disciplines:', e);
    }
    return initialDisciplines;
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading profile:', e);
    }
    return initialProfile;
  });

  const [currentView, setCurrentView] = useState<'home' | 'discipline' | 'lecture' | 'admin' | 'materials'>('home');
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string | null>(null);
  const [selectedLectureId, setSelectedLectureId] = useState<string | null>(null);
  const [selectedExamSectionId, setSelectedExamSectionId] = useState<string | null>(null);
  const [lectureStep, setLectureStep] = useState<1 | 2>(1);
  const [disciplineTab, setDisciplineTab] = useState<'lectures' | 'exam'>('lectures');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Active quiz mode
  const [activeQuizContext, setActiveQuizContext] = useState<'lecture' | 'examSection' | 'finalCourse' | 'finalExam' | null>(null);

  // Sync state to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DISCIPLINES_KEY, JSON.stringify(disciplines));
    } catch (e) {
      console.error('Failed to save disciplines', e);
    }
  }, [disciplines]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch (e) {
      console.error('Failed to save profile', e);
    }
  }, [profile]);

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

  // Navigation functions
  const navigateTo = (view: 'home' | 'discipline' | 'lecture' | 'admin' | 'materials') => {
    if (view === 'discipline' && !selectedDisciplineId) {
      setSelectedDisciplineId(disciplines[0]?.id || 'physio');
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectDiscipline = (disciplineId: string) => {
    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(null);
    setActiveQuizContext(null);
    setDisciplineTab('lectures');
    setCurrentView('discipline');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectLecture = (disciplineId: string, lectureId: string, initialStep: 1 | 2 = 1) => {
    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(lectureId);
    setSelectedExamSectionId(null);
    setLectureStep(initialStep);
    setActiveQuizContext('lecture');
    setCurrentView('lecture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectExamSection = (disciplineId: string, sectionId: string) => {
    setSelectedDisciplineId(disciplineId);
    setSelectedExamSectionId(sectionId);
    setSelectedLectureId(null);
    setActiveQuizContext('examSection');
    setLectureStep(1);
    setCurrentView('lecture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startFinalCourseTest = (disciplineId: string) => {
    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(null);
    setActiveQuizContext('finalCourse');
    setLectureStep(2);
    setCurrentView('lecture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startFinalExamTest = (disciplineId: string) => {
    setSelectedDisciplineId(disciplineId);
    setSelectedLectureId(null);
    setSelectedExamSectionId(null);
    setActiveQuizContext('finalExam');
    setLectureStep(2);
    setCurrentView('lecture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const markNoteViewed = (lectureId: string) => {
    setProfile(prev => {
      if (prev.viewedNotes.includes(lectureId)) return prev;
      return {
        ...prev,
        viewedNotes: [...prev.viewedNotes, lectureId]
      };
    });
  };

  const isLectureUnlocked = (discipline: Discipline, lecture: Lecture): boolean => {
    if (!profile.strictLocking) return true;
    if (lecture.order === 1) return true;
    const prevLecture = discipline.lectures.find(l => l.order === lecture.order - 1);
    if (!prevLecture) return true;
    const prevQuiz = profile.completedQuizzes[prevLecture.quiz.id];
    return !!prevQuiz && prevQuiz.passed;
  };

  const isLectureQuizUnlocked = (discipline: Discipline, lecture: Lecture): boolean => {
    if (!profile.strictLocking) return true;
    // Section 5: "Тест лекции N открыт после просмотра конспекта"
    return profile.viewedNotes.includes(lecture.id);
  };

  const isFinalCourseQuizUnlocked = (discipline: Discipline): boolean => {
    if (!profile.strictLocking) return true;
    return discipline.lectures.every(l => {
      const res = profile.completedQuizzes[l.quiz.id];
      return res && res.passed;
    });
  };

  const isFinalExamQuizUnlocked = (discipline: Discipline): boolean => {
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

  // Admin operations
  const addDiscipline = (discipline: Discipline) => {
    setDisciplines(prev => [...prev, discipline]);
  };

  const updateDiscipline = (discipline: Discipline) => {
    setDisciplines(prev => prev.map(d => (d.id === discipline.id ? discipline : d)));
  };

  const deleteDiscipline = (disciplineId: string) => {
    setDisciplines(prev => prev.filter(d => d.id !== disciplineId));
    if (selectedDisciplineId === disciplineId) {
      setCurrentView('home');
      setSelectedDisciplineId(null);
    }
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
        return {
          ...d,
          lectures: d.lectures.filter(l => l.id !== lectureId)
        };
      })
    );
  };

  const reorderLectures = (disciplineId: string, direction: 'up' | 'down', lectureIndex: number) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        const newLectures = [...d.lectures];
        const targetIndex = direction === 'up' ? lectureIndex - 1 : lectureIndex + 1;
        if (targetIndex < 0 || targetIndex >= newLectures.length) return d;

        const temp = newLectures[lectureIndex];
        newLectures[lectureIndex] = newLectures[targetIndex];
        newLectures[targetIndex] = temp;

        // update order fields
        const normalized = newLectures.map((item, idx) => ({
          ...item,
          order: idx + 1
        }));

        return { ...d, lectures: normalized };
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
        return {
          ...d,
          examSections: d.examSections.filter(s => s.id !== sectionId)
        };
      })
    );
  };

  const reorderExamSections = (disciplineId: string, direction: 'up' | 'down', sectionIndex: number) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        const newSections = [...d.examSections];
        const targetIndex = direction === 'up' ? sectionIndex - 1 : sectionIndex + 1;
        if (targetIndex < 0 || targetIndex >= newSections.length) return d;

        const temp = newSections[sectionIndex];
        newSections[sectionIndex] = newSections[targetIndex];
        newSections[targetIndex] = temp;

        const normalized = newSections.map((item, idx) => ({
          ...item,
          order: idx + 1
        }));

        return { ...d, examSections: normalized };
      })
    );
  };

  const generateFinalCourseQuiz = (disciplineId: string) => {
    setDisciplines(prev =>
      prev.map(d => {
        if (d.id !== disciplineId) return d;
        const allQuestions = d.lectures.flatMap(l => l.quiz.questions);
        return {
          ...d,
          finalCourseQuiz: {
            ...d.finalCourseQuiz,
            questions: allQuestions
          }
        };
      })
    );
  };

  const addQuestionToQuiz = (quizId: string, question: Question) => {
    setDisciplines(prev =>
      prev.map(d => {
        const updateQuiz = (q: Quiz): Quiz => {
          if (q.id !== quizId) return q;
          return { ...q, questions: [...q.questions, question] };
        };

        return {
          ...d,
          lectures: d.lectures.map(l => ({ ...l, quiz: updateQuiz(l.quiz) })),
          examSections: d.examSections.map(s => ({ ...s, quiz: updateQuiz(s.quiz) })),
          finalCourseQuiz: updateQuiz(d.finalCourseQuiz),
          finalExamQuiz: updateQuiz(d.finalExamQuiz)
        };
      })
    );
  };

  const deleteQuestionFromQuiz = (quizId: string, questionId: string) => {
    setDisciplines(prev =>
      prev.map(d => {
        const updateQuiz = (q: Quiz): Quiz => {
          if (q.id !== quizId) return q;
          return { ...q, questions: q.questions.filter(qu => qu.id !== questionId) };
        };

        return {
          ...d,
          lectures: d.lectures.map(l => ({ ...l, quiz: updateQuiz(l.quiz) })),
          examSections: d.examSections.map(s => ({ ...s, quiz: updateQuiz(s.quiz) })),
          finalCourseQuiz: updateQuiz(d.finalCourseQuiz),
          finalExamQuiz: updateQuiz(d.finalExamQuiz)
        };
      })
    );
  };

  const resetToDefaults = () => {
    localStorage.removeItem(STORAGE_DISCIPLINES_KEY);
    localStorage.removeItem(STORAGE_PROFILE_KEY);
    setDisciplines(initialDisciplines);
    setProfile(initialProfile);
    setCurrentView('home');
    setSelectedDisciplineId(null);
    setSelectedLectureId(null);
    setActiveQuizContext(null);
  };

  return (
    <AppContext.Provider
      value={{
        disciplines,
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
        markNoteViewed,
        submitQuizResult,
        toggleStrictLocking,
        isLectureUnlocked,
        isLectureQuizUnlocked,
        isFinalCourseQuizUnlocked,
        isFinalExamQuizUnlocked,
        getNextLecture,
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
        deleteQuestionFromQuiz,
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
