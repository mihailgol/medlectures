import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ChevronLeft, 
  FileText, 
  Check, 
  Lock, 
  ArrowRight, 
  Award,
  Sparkles,
  Upload,
  BookOpen,
  AlertCircle
} from 'lucide-react';
import { Lecture, ExamSection } from '../types';
import { cleanFileName } from '../utils/cleanFileName';
import { pluralize } from '../utils/pluralize';
import { WatermarkOverlay } from './WatermarkOverlay';

export const DisciplineScreen: React.FC = () => {
  const [showAllLectures, setShowAllLectures] = useState(false);

  // Exam file direct upload state
  const examFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingExamFile, setIsUploadingExamFile] = useState(false);
  const [examUploadSuccess, setExamUploadSuccess] = useState<string | null>(null);
  const [examUploadError, setExamUploadError] = useState<string | null>(null);

  // Admin password prompt for upload
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminAuthErr, setAdminAuthErr] = useState<string | null>(null);
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  const { 
    activeDiscipline, 
    disciplineTab, 
    setDisciplineTab, 
    navigateTo, 
    selectLecture, 
    selectExamSection, 
    updateDisciplineExamMaterial,
    startFinalCourseTest, 
    startFinalExamTest,
    profile,
    isLectureUnlocked,
    isLectureQuizUnlocked,
    isFinalCourseQuizUnlocked,
    isFinalExamQuizUnlocked,
    isItemProLocked,
    openPaymentModal,
    setIsAdmin,
    openPdfViewer
  } = useApp();

  if (!activeDiscipline) {
    return (
      <div className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-12 text-center">
        <p className="text-neutral-500 mb-4">Дисциплина не выбрана</p>
        <button
          onClick={() => navigateTo('home')}
          className="btn-pill bg-dark text-white text-xs sm:text-sm font-mono-med"
        >
          Вернуться на главную
        </button>
      </div>
    );
  }

  // Calculate lecture tests progress
  const totalLectures = activeDiscipline.lectures.length;
  const passedLectureQuizzes = activeDiscipline.lectures.filter(l => {
    const res = profile.completedQuizzes[l.quiz.id];
    return res && res.passed;
  }).length;

  const totalExamSections = activeDiscipline.examSections.length;

  const triggerExamUpload = () => {
    const adminToken = sessionStorage.getItem('med_admin_token');
    if (!adminToken) {
      setShowAdminAuthModal(true);
      return;
    }
    examFileInputRef.current?.click();
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthorizing(true);
    setAdminAuthErr(null);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassInput })
      });
      const data = await res.json();

      if (res.ok && data.success && data.token) {
        sessionStorage.setItem('med_admin_auth', 'true');
        sessionStorage.setItem('med_admin_token', data.token);
        setIsAdmin(true);
        setShowAdminAuthModal(false);
        setAdminPassInput('');
        setTimeout(() => {
          examFileInputRef.current?.click();
        }, 150);
      } else {
        setAdminAuthErr(data.error || 'Неверный пароль администратора.');
      }
    } catch {
      setAdminAuthErr('Ошибка соединения с сервером.');
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleExamFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingExamFile(true);
    setExamUploadError(null);
    setExamUploadSuccess(null);

    const adminToken = sessionStorage.getItem('med_admin_token');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
        body: formData
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Ошибка сервера: ${res.status}`);
      }

      const data = await res.json();
      updateDisciplineExamMaterial(activeDiscipline.id, {
        name: data.name || file.name,
        url: data.url,
        size: data.size,
        format: data.format || 'PDF',
        summary: `Экзаменационные билеты и методическая программа (${data.format || 'PDF'})`
      });

      setExamUploadSuccess(`Файл «${file.name}» успешно загружен и прикреплен к экзамену!`);
      setTimeout(() => setExamUploadSuccess(null), 5000);
    } catch (err: any) {
      setExamUploadError(err.message || 'Не удалось загрузить файл на сервер.');
      setTimeout(() => setExamUploadError(null), 6000);
    } finally {
      setIsUploadingExamFile(false);
      if (examFileInputRef.current) examFileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pb-16 space-y-4 sm:space-y-6">
      {/* 1. Top Bar: Back pill and portal tag */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateTo('home')}
          className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 shadow-med-soft cursor-pointer"
          title="Вернуться ко всем предметам"
        >
          <ChevronLeft className="w-4 h-4 text-orange" />
          <span>Все предметы</span>
        </button>

        <span className="font-mono-med text-xs sm:text-sm tracking-widest text-neutral-600 uppercase font-semibold">
          MedLectures
        </span>
      </div>

      {/* 2. Discipline Hero Card (24px radius, #1B1B1B) */}
      <div className="bg-dark text-white rounded-card sm:rounded-hero p-5 sm:p-7 lg:p-8 shadow-med-soft">
        <div className="font-mono-med text-[10px] sm:text-[11px] font-bold text-orange uppercase tracking-wider mb-1.5">
          Дисциплина
        </div>
        <h1 className="font-serif-med text-2xl sm:text-3xl md:text-4xl font-bold leading-tight mb-4 tracking-tight">
          {activeDiscipline.title}
        </h1>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="bg-[#262626] border border-neutral-800 rounded-pill px-3.5 sm:px-4 py-1.5 sm:py-2 font-mono-med text-[11px] sm:text-xs text-neutral-300 font-medium">
            ЛЕКЦИЙ: <span className="text-white font-bold">{totalLectures}</span>
          </div>
          <div className="bg-[#262626] border border-neutral-800 rounded-pill px-3.5 sm:px-4 py-1.5 sm:py-2 font-mono-med text-[11px] sm:text-xs text-neutral-300 font-medium">
            ТЕСТОВ: <span className="text-white font-bold">{totalLectures + totalExamSections + 2}</span>
          </div>
          <div className="bg-[#262626] border border-neutral-800 rounded-pill px-3.5 sm:px-4 py-1.5 sm:py-2 font-mono-med text-[11px] sm:text-xs text-orange font-medium sm:ml-auto">
            ПРОЙДЕНО: {passedLectureQuizzes}/{totalLectures}
          </div>
        </div>
      </div>

      {/* 3. Big Switch Pill: «Лекции / Экзамен» (999px) */}
      <div className="bg-dark p-1 sm:p-1.5 rounded-pill flex items-center shadow-med-soft min-h-[48px] sm:min-h-[52px]">
        <button
          onClick={() => setDisciplineTab('lectures')}
          className={`flex-1 rounded-pill py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-all text-center min-h-[44px] cursor-pointer ${
            disciplineTab === 'lectures'
              ? 'bg-orange-cta text-white shadow-sm font-semibold'
              : 'text-neutral-200 hover:text-white'
          }`}
        >
          Лекции
        </button>
        <button
          onClick={() => setDisciplineTab('exam')}
          className={`flex-1 rounded-pill py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-all text-center min-h-[44px] cursor-pointer ${
            disciplineTab === 'exam'
              ? 'bg-orange-cta text-white shadow-sm font-semibold'
              : 'text-neutral-200 hover:text-white'
          }`}
        >
          Экзамен
        </button>
      </div>

      {/* 4. Tab Content */}
      {disciplineTab === 'lectures' ? (
        /* --- TAB: ЛЕКЦИИ --- */
        <div className="space-y-3.5 sm:space-y-4">
          <div className="px-1">
            <h2 className="font-serif-med text-xl sm:text-2xl font-bold text-dark">
              Лекционный курс
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 font-normal mt-0.5">
              Конспект лекции, затем тест по ней.
            </p>
          </div>

          {/* List of Lectures (first 3 always visible; remaining smoothly expand via CSS grid-template-rows) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {activeDiscipline.lectures.slice(0, 3).map((lecture) => {
              const isPro = isItemProLocked(activeDiscipline, lecture);
              const quizResult = profile.completedQuizzes[lecture.quiz.id];
              const isPassed = quizResult && quizResult.passed;
              const isUnlocked = isLectureUnlocked(activeDiscipline, lecture);
              const isQuizUnlocked = isLectureQuizUnlocked(activeDiscipline, lecture);

              return (
                <div
                  key={lecture.id}
                  className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft space-y-3.5 border border-neutral-100/60 flex flex-col justify-between hover:shadow-medium hover:-translate-y-0.5 transition-all duration-200"
                >
                  {/* Top row: Number pill + Lecture Title */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-btn bg-dark flex items-center justify-center font-mono-med text-xs font-bold text-orange shrink-0 mt-0.5">
                      {String(lecture.order).padStart(2, '0')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="font-semibold text-sm sm:text-base text-dark leading-snug line-clamp-2">
                          Лекция {lecture.order} · {lecture.title}
                        </h3>
                        {isPro && (
                          <span className="bg-orange/10 text-orange-dark border border-orange/25 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill shrink-0">
                            PRO
                          </span>
                        )}
                      </div>
                      {lecture.subtitle && (
                        <p className="text-[11px] text-neutral-600 line-clamp-2 mt-0.5">
                          {lecture.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bottom Action Buttons Row (min-h 44px) */}
                  {isPro ? (
                    <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                      <button
                        onClick={() => selectLecture(activeDiscipline.id, lecture.id, 1)}
                        className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                        title="Читать полный конспект лекции"
                      >
                        <FileText className="w-4 h-4 text-neutral-700" />
                        <span>Конспект</span>
                      </button>
                      <button
                        onClick={() => openPaymentModal('year')}
                        className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        title="Интерактивное тестирование доступно в тарифе MedLectures Pro"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Тест Pro</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                      {/* Button 1: Конспект */}
                      <button
                        onClick={() => selectLecture(activeDiscipline.id, lecture.id, 1)}
                        className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2"
                      >
                        <FileText className="w-4 h-4 text-neutral-700" />
                        <span>Конспект</span>
                      </button>

                      {/* Button 2: Тест (3 states: Пройден, Пройти, Закрыт) */}
                      {isPassed ? (
                        <button
                          onClick={() => selectLecture(activeDiscipline.id, lecture.id, 2)}
                          className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4 text-green-400 stroke-[3]" />
                          <span>Тест пройден</span>
                        </button>
                      ) : isUnlocked && isQuizUnlocked ? (
                        <button
                          onClick={() => selectLecture(activeDiscipline.id, lecture.id, 2)}
                          className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Пройти тест</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            if (!isUnlocked) {
                              alert(`Сначала необходимо сдать тест предыдущей лекции (${lecture.order - 1})`);
                            } else if (!isQuizUnlocked) {
                              selectLecture(activeDiscipline.id, lecture.id, 1);
                            }
                          }}
                          className="btn-pill bg-neutral-200 text-neutral-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:bg-neutral-300"
                          title={!isUnlocked ? 'Пройдите предыдущую лекцию' : 'Сначала изучите конспект'}
                        >
                          <Lock className="w-3.5 h-3.5 text-neutral-600" />
                          <span>Тест закрыт</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {activeDiscipline.lectures.length > 3 && (
            <div
              className="grid transition-[grid-template-rows] duration-300 ease-out"
              style={{ gridTemplateRows: showAllLectures ? '1fr' : '0fr' }}
            >
              <div className="overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 pt-1">
                  {activeDiscipline.lectures.slice(3).map((lecture) => {
                    const isPro = isItemProLocked(activeDiscipline, lecture);
                    const quizResult = profile.completedQuizzes[lecture.quiz.id];
                    const isPassed = quizResult && quizResult.passed;
                    const isUnlocked = isLectureUnlocked(activeDiscipline, lecture);
                    const isQuizUnlocked = isLectureQuizUnlocked(activeDiscipline, lecture);

                    return (
                      <div
                        key={lecture.id}
                        className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft space-y-3.5 border border-neutral-100/60 flex flex-col justify-between hover:shadow-medium hover:-translate-y-0.5 transition-all duration-200"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-btn bg-dark flex items-center justify-center font-mono-med text-xs font-bold text-orange shrink-0 mt-0.5">
                            {String(lecture.order).padStart(2, '0')}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <h3 className="font-semibold text-sm sm:text-base text-dark leading-snug line-clamp-2">
                                Лекция {lecture.order} · {lecture.title}
                              </h3>
                              {isPro && (
                                <span className="bg-orange/10 text-orange-dark border border-orange/25 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill shrink-0">
                                  PRO
                                </span>
                              )}
                            </div>
                            {lecture.subtitle && (
                              <p className="text-[11px] text-neutral-600 line-clamp-2 mt-0.5">
                                {lecture.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        {isPro ? (
                          <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                            <button
                              onClick={() => selectLecture(activeDiscipline.id, lecture.id, 1)}
                              className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                              title="Читать полный конспект лекции"
                            >
                              <FileText className="w-4 h-4 text-neutral-700" />
                              <span>Конспект</span>
                            </button>
                            <button
                              onClick={() => openPaymentModal('year')}
                              className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                              title="Интерактивное тестирование доступно в тарифе MedLectures Pro"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Тест Pro</span>
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                            <button
                              onClick={() => selectLecture(activeDiscipline.id, lecture.id, 1)}
                              className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2"
                            >
                              <FileText className="w-4 h-4 text-neutral-700" />
                              <span>Конспект</span>
                            </button>
                            {isPassed ? (
                              <button
                                onClick={() => selectLecture(activeDiscipline.id, lecture.id, 2)}
                                className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
                              >
                                <Check className="w-4 h-4 text-green-400 stroke-[3]" />
                                <span>Тест пройден</span>
                              </button>
                            ) : isUnlocked && isQuizUnlocked ? (
                              <button
                                onClick={() => selectLecture(activeDiscipline.id, lecture.id, 2)}
                                className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                              >
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                                <span>Пройти тест</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  if (!isUnlocked) {
                                    alert(`Сначала необходимо сдать тест предыдущей лекции (${lecture.order - 1})`);
                                  } else if (!isQuizUnlocked) {
                                    selectLecture(activeDiscipline.id, lecture.id, 1);
                                  }
                                }}
                                className="btn-pill bg-neutral-200 text-neutral-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:bg-neutral-300"
                                title={!isUnlocked ? 'Пройдите предыдущую лекцию' : 'Сначала изучите конспект'}
                              >
                                <Lock className="w-3.5 h-3.5 text-neutral-600" />
                                <span>Тест закрыт</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Expander button: ЕЩЁ [N] ЛЕКЦИЙ */}
          {activeDiscipline.lectures.length > 3 && (
            <div className="pt-2 flex justify-center">
              <button
                onClick={() => setShowAllLectures(!showAllLectures)}
                aria-expanded={showAllLectures}
                className="w-full sm:max-w-md bg-transparent hover:bg-neutral-200/50 text-dark border border-dashed border-neutral-500 rounded-pill py-3 text-xs sm:text-sm font-mono-med font-medium tracking-wider uppercase transition-colors min-h-[44px] flex items-center justify-center shadow-sm cursor-pointer"
              >
                {showAllLectures ? 'Свернуть лекции' : `Ещё ${pluralize(activeDiscipline.lectures.length - 3, 'лекция', 'лекции', 'лекций')}`}
              </button>
            </div>
          )}

          {/* Final Course Test Card (28px radius, dark #1B1B1B) */}
          <div className="bg-dark text-white rounded-hero p-5 sm:p-7 lg:p-8 shadow-med-soft space-y-3 sm:space-y-4 mt-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1.5 max-w-xl">
                <div className="font-mono-med text-[10px] sm:text-[11px] font-bold text-orange uppercase tracking-wider">
                  Финал курса
                </div>
                <h3 className="font-serif-med text-lg sm:text-xl md:text-2xl font-bold leading-snug">
                  Итоговый тест по всему лекционному курсу
                </h3>
                <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                  Открывается после прохождения всех лекций курса.
                </p>
              </div>

              <div className="w-full md:w-auto md:min-w-[240px] shrink-0">
                {isFinalCourseQuizUnlocked(activeDiscipline) ? (
                  <button
                    onClick={() => startFinalCourseTest(activeDiscipline.id)}
                    className="w-full btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm py-3 min-h-[44px]"
                  >
                    <Award className="w-4 h-4" />
                    <span>Пройти итоговый тест</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full btn-pill bg-[#262626] text-neutral-300 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-not-allowed border border-neutral-800 py-3 min-h-[44px]"
                  >
                    <Lock className="w-4 h-4 text-neutral-400" />
                    <span>Пока закрыт</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section Jumper Card: to Exam */}
          <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 flex items-center justify-between mt-3">
            <div>
              <div className="font-mono-med text-[10px] sm:text-[11px] uppercase text-orange-dark font-bold tracking-wider">
                Экзаменационный трек
              </div>
              <h4 className="font-serif-med font-bold text-dark text-sm sm:text-base md:text-lg">
                Подготовка к экзамену
              </h4>
              <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                {pluralize(totalExamSections, 'раздел', 'раздела', 'разделов')} с материалами билетов и тестами
              </p>
            </div>
            <button
              onClick={() => setDisciplineTab('exam')}
              className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium shrink-0 ml-3 px-4 sm:px-5 py-2.5 min-h-[44px] flex items-center"
            >
              <span>Перейти</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>
      ) : (
        /* --- TAB: ЭКЗАМЕН --- */
        <div className="space-y-3.5 sm:space-y-4">
          <div className="px-1">
            <h2 className="font-serif-med text-xl sm:text-2xl font-bold text-dark">
              Подготовка к <span className="text-orange-dark italic font-normal">экзамену</span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 font-normal mt-0.5">
              Та же схема: материал, тест по нему, затем общий экзаменационный тест.
            </p>
          </div>

          {/* 1. Official Exam Material & Direct File Upload (with Dynamic Watermark & Protection) */}
          <div 
            onContextMenu={e => e.preventDefault()}
            className="relative overflow-hidden protected-learning-content bg-gradient-to-br from-neutral-900 via-neutral-900 to-[#1f1f1f] text-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-700/60 space-y-4"
          >
            {/* Dynamic Watermark for dark exam header */}
            <WatermarkOverlay dark={true} opacity={0.065} />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono-med text-[10px] sm:text-[11px] font-bold text-orange uppercase tracking-wider bg-orange/20 px-2.5 py-0.5 rounded-pill border border-orange/30">
                    Экзаменационные материалы
                  </span>
                  <span className="text-neutral-400 text-xs font-mono-med">
                    {activeDiscipline.academicDepartment}
                  </span>
                </div>
                <h3 className="font-serif-med text-lg sm:text-xl font-bold text-white">
                  Экзаменационные билеты, вопросы и ситуационные задачи
                </h3>
                <p className="text-xs text-neutral-300 max-w-2xl leading-relaxed">
                  Перечень вопросов, клинических ситуационных задач и методических указаний для самоподготовки к сдаче экзамена по дисциплине «{activeDiscipline.title}».
                </p>
                {activeDiscipline.examMaterial && (
                  <div className="flex items-center gap-2 pt-1 font-mono-med text-xs text-neutral-300">
                    <FileText className="w-4 h-4 text-orange shrink-0" />
                    <span className="font-semibold text-white truncate max-w-xs">{cleanFileName(activeDiscipline.examMaterial.name)}</span>
                    <span className="text-neutral-500">·</span>
                    <span className="text-orange uppercase">{activeDiscipline.examMaterial.format}</span>
                    <span className="text-neutral-500">·</span>
                    <span className="text-neutral-400">{activeDiscipline.examMaterial.size}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const targetUrl = activeDiscipline.examMaterial?.url || (activeDiscipline.examSections.length > 0 ? activeDiscipline.examSections[0].material?.url : null);
                    if (targetUrl) {
                      openPdfViewer({
                        url: targetUrl,
                        title: `Экзаменационные билеты: ${activeDiscipline.title}`,
                        fileName: activeDiscipline.examMaterial?.name || 'Экзаменационные билеты.pdf',
                        fileSize: activeDiscipline.examMaterial?.size || 'PDF',
                        isProLocked: isItemProLocked(activeDiscipline)
                      });
                    } else {
                      triggerExamUpload();
                    }
                  }}
                  className="btn-pill bg-white hover:bg-neutral-100 text-dark font-semibold text-xs sm:text-sm py-2.5 px-4 flex items-center gap-2 shadow-sm cursor-pointer"
                  title="Читать экзаменационные билеты онлайн в защищенном ридере"
                >
                  <BookOpen className="w-4 h-4 text-orange" />
                  <span>Читать билеты онлайн</span>
                </button>

                <button
                  type="button"
                  onClick={triggerExamUpload}
                  disabled={isUploadingExamFile}
                  className="btn-pill bg-orange-cta hover:bg-orange-hover text-white font-semibold text-xs sm:text-sm py-2.5 px-4 flex items-center gap-2 shadow-sm cursor-pointer"
                  title="Загрузить файл билетов с вашего устройства (до 250 МБ)"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isUploadingExamFile ? 'Загрузка...' : '+ Загрузить файл к экзамену'}</span>
                </button>
              </div>
            </div>

            {/* Hidden Input for Upload */}
            <input
              type="file"
              ref={examFileInputRef}
              onChange={handleExamFileUpload}
              accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip"
              className="hidden"
            />

            {/* Notification Badges */}
            {examUploadSuccess && (
              <div className="bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs px-3.5 py-2.5 rounded-btn font-mono-med flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{examUploadSuccess}</span>
              </div>
            )}
            {examUploadError && (
              <div className="bg-red-500/20 border border-red-400/50 text-red-300 text-xs px-3.5 py-2.5 rounded-btn font-mono-med flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{examUploadError}</span>
              </div>
            )}
          </div>

          {/* Dedicated Exam File Card (Direct Reader Launch) */}
          {activeDiscipline.examMaterial && activeDiscipline.examMaterial.url && (
            <div
              onClick={() => {
                openPdfViewer({
                  url: activeDiscipline.examMaterial!.url!,
                  title: `Экзаменационные билеты: ${activeDiscipline.title}`,
                  fileName: activeDiscipline.examMaterial!.name,
                  fileSize: activeDiscipline.examMaterial!.size,
                  isProLocked: isItemProLocked(activeDiscipline)
                });
              }}
              className="bg-white rounded-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-med-soft border border-neutral-100/60 cursor-pointer hover:border-orange/50 hover:shadow-medium transition-all group"
              title="Открыть официальный экзаменационный сборник в онлайн-ридере"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0 group-hover:scale-105 transition-transform shadow-sm">
                  <FileText className="w-6 h-6 text-orange" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-sm sm:text-base text-dark truncate group-hover:text-orange transition-colors">
                    {cleanFileName(activeDiscipline.examMaterial.name)}
                  </h4>
                  <div className="font-mono-med text-xs text-neutral-400 mt-0.5">
                    ОФИЦИАЛЬНЫЙ СБОРНИК · {activeDiscipline.examMaterial.format || 'PDF'}, {activeDiscipline.examMaterial.size}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openPdfViewer({
                      url: activeDiscipline.examMaterial!.url!,
                      title: `Экзаменационные билеты: ${activeDiscipline.title}`,
                      fileName: activeDiscipline.examMaterial!.name,
                      fileSize: activeDiscipline.examMaterial!.size,
                      isProLocked: isItemProLocked(activeDiscipline)
                    });
                  }}
                  className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold py-2.5 px-4 flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-orange" />
                  <span>Открыть экзаменационный файл</span>
                </button>
              </div>
            </div>
          )}

          {/* Section Divider & Header */}
          {activeDiscipline.examSections.length > 0 && (
            <div className="pt-2">
              <h4 className="font-semibold text-sm sm:text-base text-dark">
                Темы и разделы экзамена ({activeDiscipline.examSections.length})
              </h4>
            </div>
          )}

          {/* Exam Sections List (1 col on mobile, 2 cols on tablet/desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {activeDiscipline.examSections.map((section) => {
              const isProSec = isItemProLocked(activeDiscipline, undefined, section);
              const quizResult = profile.completedQuizzes[section.quiz.id];
              const isPassed = quizResult && quizResult.passed;

              return (
                <div
                  key={section.id}
                  className="protected-learning-content bg-white rounded-card p-4 sm:p-5 shadow-med-soft space-y-3.5 border border-neutral-100/60 flex flex-col justify-between hover:shadow-medium hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-btn bg-dark flex items-center justify-center font-mono-med text-xs font-bold text-orange shrink-0 mt-0.5">
                      {String(section.order).padStart(2, '0')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="font-semibold text-sm sm:text-base text-dark leading-snug line-clamp-2">
                          Раздел {section.order} · {section.title}
                        </h3>
                        {isProSec && (
                          <span className="bg-orange/10 text-orange-dark border border-orange/25 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill shrink-0">
                            PRO
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-600 mt-0.5 line-clamp-2">
                        {section.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                    {isProSec ? (
                      <>
                        <button
                          onClick={() => {
                            if (section.material?.url) {
                              openPdfViewer({
                                url: section.material.url,
                                title: `${activeDiscipline.title} · Раздел ${section.order}`,
                                fileName: section.material.name,
                                fileSize: section.material.size,
                                isProLocked: true
                              });
                            } else {
                              selectExamSection(activeDiscipline.id, section.id, 1);
                            }
                          }}
                          className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                          title="Ознакомиться с материалами раздела"
                        >
                          <BookOpen className="w-4 h-4 text-orange-dark" />
                          <span>Материал</span>
                        </button>
                        <button
                          onClick={() => openPaymentModal('year')}
                          className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          title="Экзаменационное тестирование доступно в тарифе MedLectures Pro"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Тест Pro</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            if (section.material?.url) {
                              openPdfViewer({
                                url: section.material.url,
                                title: `${activeDiscipline.title} · Раздел ${section.order}`,
                                fileName: section.material.name,
                                fileSize: section.material.size,
                                isProLocked: false
                              });
                            } else {
                              selectExamSection(activeDiscipline.id, section.id, 1);
                            }
                          }}
                          className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4 text-orange-dark" />
                          <span>Материал</span>
                        </button>

                        {isPassed ? (
                          <button
                            onClick={() => selectExamSection(activeDiscipline.id, section.id, 2)}
                            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
                          >
                            <Check className="w-4 h-4 text-green-400 stroke-[3]" />
                            <span>Тест пройден</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => selectExamSection(activeDiscipline.id, section.id, 2)}
                            className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Пройти тест</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Final Exam Test Card (28px radius, dark #1B1B1B) */}
          <div className="bg-dark text-white rounded-hero p-5 sm:p-7 lg:p-8 shadow-med-soft space-y-3 sm:space-y-4 mt-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1.5 max-w-xl">
                <div className="font-mono-med text-[10px] sm:text-[11px] font-bold text-orange uppercase tracking-wider">
                  Финал подготовки
                </div>
                <h3 className="font-serif-med text-lg sm:text-xl md:text-2xl font-bold leading-snug">
                  Итоговый экзаменационный тест
                </h3>
                <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                  Объединяет все разделы экзаменационной подготовки.
                </p>
              </div>

              <div className="w-full md:w-auto md:min-w-[240px] shrink-0">
                {isFinalExamQuizUnlocked(activeDiscipline) ? (
                  <button
                    onClick={() => startFinalExamTest(activeDiscipline.id)}
                    className="w-full btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm py-3 min-h-[44px]"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Начать экзамен</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full btn-pill bg-[#262626] text-neutral-300 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-not-allowed border border-neutral-800 py-3 min-h-[44px]"
                  >
                    <Lock className="w-4 h-4 text-neutral-400" />
                    <span>Пока закрыт</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section Jumper Card: to Lectures */}
          <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 flex items-center justify-between mt-3">
            <div>
              <div className="font-mono-med text-[10px] sm:text-[11px] uppercase text-orange-dark font-bold tracking-wider">
                Лекционный трек
              </div>
              <h4 className="font-serif-med font-bold text-dark text-sm sm:text-base md:text-lg">
                Лекционный курс
              </h4>
              <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                {pluralize(totalLectures, 'лекция', 'лекции', 'лекций')} с подробными конспектами и тестами
              </p>
            </div>
            <button
              onClick={() => setDisciplineTab('lectures')}
              className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium shrink-0 ml-3 px-4 sm:px-5 py-2.5 min-h-[44px] flex items-center"
            >
              <span>К лекциям</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>
      )}

      {/* Modal: Admin Password for Direct Exam Upload */}
      {showAdminAuthModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-card p-6 sm:p-7 w-full max-w-md shadow-float space-y-4">
            <div className="flex items-center gap-2 text-dark font-serif-med text-lg font-bold">
              <Lock className="w-5 h-5 text-orange-dark" />
              <span>Доступ преподавателя</span>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Загрузка экзаменационных материалов доступна преподавателям. Введите мастер-пароль админки для загрузки файлов:
            </p>
            <form onSubmit={handleAdminAuthSubmit} className="space-y-3">
              <div>
                <input
                  type="password"
                  required
                  autoFocus
                  value={adminPassInput}
                  onChange={e => setAdminPassInput(e.target.value)}
                  placeholder="Введите мастер-пароль"
                  className="w-full bg-neutral-50 border border-neutral-300 rounded-btn px-3 py-2 text-xs sm:text-sm text-dark focus:border-orange-cta focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px]"
                />
              </div>
              {adminAuthErr && (
                <div className="text-xs text-red-600 font-mono-med bg-red-50 p-2 rounded border border-red-200">
                  {adminAuthErr}
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdminAuthModal(false)}
                  className="flex-1 btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-medium py-2 min-h-[40px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isAuthorizing}
                  className="flex-1 btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold py-2 min-h-[40px]"
                >
                  {isAuthorizing ? 'Проверка...' : 'Продолжить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
