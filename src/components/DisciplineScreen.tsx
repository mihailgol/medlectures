import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ChevronLeft, 
  FileText, 
  Check, 
  Lock, 
  ArrowRight, 
  Award,
  Sparkles
} from 'lucide-react';
import { Lecture, ExamSection } from '../types';

export const DisciplineScreen: React.FC = () => {
  const [showAllLectures, setShowAllLectures] = useState(false);
  const [showAllExamSections, setShowAllExamSections] = useState(false);

  const { 
    activeDiscipline, 
    disciplineTab, 
    setDisciplineTab, 
    navigateTo, 
    selectLecture, 
    selectExamSection, 
    startFinalCourseTest, 
    startFinalExamTest,
    profile,
    isLectureUnlocked,
    isLectureQuizUnlocked,
    isFinalCourseQuizUnlocked,
    isFinalExamQuizUnlocked,
    isItemProLocked,
    openPaymentModal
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

  return (
    <div className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pb-16 space-y-4 sm:space-y-6">
      {/* 1. Top Bar: Back pill and portal tag */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateTo('home')}
          className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-mono-med flex items-center gap-1.5 shadow-med-soft"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>дисциплины</span>
        </button>

        <span className="font-mono-med text-xs sm:text-sm tracking-widest text-neutral-500 uppercase font-semibold">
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
          className={`flex-1 rounded-pill py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-all text-center ${
            disciplineTab === 'lectures'
              ? 'bg-orange text-white shadow-sm font-semibold'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          Лекции
        </button>
        <button
          onClick={() => setDisciplineTab('exam')}
          className={`flex-1 rounded-pill py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-all text-center ${
            disciplineTab === 'exam'
              ? 'bg-orange text-white shadow-sm font-semibold'
              : 'text-neutral-300 hover:text-white'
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
            <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-0.5">
              Конспект лекции, затем тест по ней.
            </p>
          </div>

          {/* List of Lectures (1 col on mobile, 2 cols on tablet/desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {activeDiscipline.lectures.slice(0, showAllLectures ? undefined : 3).map((lecture) => {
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
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-btn bg-dark flex items-center justify-center font-mono-med text-xs font-bold text-orange shrink-0">
                      {String(lecture.order).padStart(2, '0')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="font-semibold text-sm sm:text-base text-dark leading-snug truncate">
                          Лекция {lecture.order} · {lecture.title}
                        </h3>
                        {isPro && (
                          <span className="bg-orange/10 text-orange border border-orange/20 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill shrink-0">
                            PRO
                          </span>
                        )}
                      </div>
                      {lecture.subtitle && (
                        <p className="text-[11px] text-neutral-400 truncate mt-0.5">
                          {lecture.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bottom Action Buttons Row (min-h 44px) */}
                  {isPro ? (
                    <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                      <button
                        onClick={() => openPaymentModal('year')}
                        className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5 text-orange" />
                        <span>Конспект</span>
                      </button>
                      <button
                        onClick={() => openPaymentModal('year')}
                        className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Открыть Pro</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                      {/* Button 1: Конспект */}
                      <button
                        onClick={() => selectLecture(activeDiscipline.id, lecture.id, 1)}
                        className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2"
                      >
                        <FileText className="w-4 h-4 text-neutral-600" />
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
                          className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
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
                          className="btn-pill bg-neutral-200 text-neutral-500 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:bg-neutral-300"
                          title={!isUnlocked ? 'Пройдите предыдущую лекцию' : 'Сначала изучите конспект'}
                        >
                          <Lock className="w-3.5 h-3.5 text-neutral-500" />
                          <span>Тест закрыт</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Expander button: ЕЩЁ [N] ЛЕКЦИЙ */}
          {activeDiscipline.lectures.length > 3 && (
            <div className="pt-2 flex justify-center">
              <button
                onClick={() => setShowAllLectures(!showAllLectures)}
                className="w-full sm:max-w-md bg-transparent hover:bg-neutral-200/50 text-dark border border-dashed border-neutral-400/80 rounded-pill py-3 text-xs sm:text-sm font-mono-med font-medium tracking-wider uppercase transition-colors min-h-[44px] flex items-center justify-center shadow-sm"
              >
                {showAllLectures ? 'Свернуть лекции' : `Ещё ${activeDiscipline.lectures.length - 3} лекций`}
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
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  Открывается после прохождения всех лекций курса.
                </p>
              </div>

              <div className="w-full md:w-auto md:min-w-[240px] shrink-0">
                {isFinalCourseQuizUnlocked(activeDiscipline) ? (
                  <button
                    onClick={() => startFinalCourseTest(activeDiscipline.id)}
                    className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm py-3 min-h-[44px]"
                  >
                    <Award className="w-4 h-4" />
                    <span>Пройти итоговый тест</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full btn-pill bg-[#262626] text-neutral-400 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-not-allowed border border-neutral-800 py-3 min-h-[44px]"
                  >
                    <Lock className="w-4 h-4 text-neutral-500" />
                    <span>Пока закрыт</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section Jumper Card: to Exam */}
          <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 flex items-center justify-between mt-3">
            <div>
              <div className="font-mono-med text-[10px] sm:text-[11px] uppercase text-orange font-bold tracking-wider">
                Экзаменационный трек
              </div>
              <h4 className="font-serif-med font-bold text-dark text-sm sm:text-base md:text-lg">
                Подготовка к экзамену
              </h4>
              <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                {totalExamSections} разделов с материалами билетов и тестами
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
              Подготовка к <span className="text-orange italic font-normal">экзамену</span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-0.5">
              Та же схема: материал, тест по нему, затем общий экзаменационный тест.
            </p>
          </div>

          {/* Exam Sections List (1 col on mobile, 2 cols on tablet/desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {activeDiscipline.examSections.slice(0, showAllExamSections ? undefined : 1).map((section) => {
              const isProSec = isItemProLocked(activeDiscipline, undefined, section);
              const quizResult = profile.completedQuizzes[section.quiz.id];
              const isPassed = quizResult && quizResult.passed;

              return (
                <div
                  key={section.id}
                  className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft space-y-3.5 border border-neutral-100/60 flex flex-col justify-between hover:shadow-medium hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-btn bg-dark flex items-center justify-center font-mono-med text-xs font-bold text-orange shrink-0">
                      {String(section.order).padStart(2, '0')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="font-semibold text-sm sm:text-base text-dark truncate">
                          Раздел {section.order} · {section.title}
                        </h3>
                        {isProSec && (
                          <span className="bg-orange/10 text-orange border border-orange/20 text-[10px] font-mono-med font-bold px-2 py-0.5 rounded-pill shrink-0">
                            PRO
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-0.5 line-clamp-1">
                        {section.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
                    {isProSec ? (
                      <>
                        <button
                          onClick={() => openPaymentModal('year')}
                          className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5 text-orange" />
                          <span>Материал</span>
                        </button>
                        <button
                          onClick={() => openPaymentModal('year')}
                          className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Открыть Pro</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => selectExamSection(activeDiscipline.id, section.id)}
                          className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs font-medium flex items-center justify-center gap-2"
                        >
                          <FileText className="w-4 h-4 text-neutral-600" />
                          <span>Материал</span>
                        </button>

                        {isPassed ? (
                          <button
                            onClick={() => selectExamSection(activeDiscipline.id, section.id)}
                            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
                          >
                            <Check className="w-4 h-4 text-green-400 stroke-[3]" />
                            <span>Тест пройден</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => selectExamSection(activeDiscipline.id, section.id)}
                            className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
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

          {/* Expander button: ЕЩЁ [N] РАЗДЕЛОВ */}
          {activeDiscipline.examSections.length > 1 && (
            <div className="pt-2 flex justify-center">
              <button
                onClick={() => setShowAllExamSections(!showAllExamSections)}
                className="w-full sm:max-w-md bg-transparent hover:bg-neutral-200/50 text-dark border border-dashed border-neutral-400/80 rounded-pill py-3 text-xs sm:text-sm font-mono-med font-medium tracking-wider uppercase transition-colors min-h-[44px] flex items-center justify-center shadow-sm"
              >
                {showAllExamSections ? 'Свернуть разделы' : `Ещё ${activeDiscipline.examSections.length - 1} разделов`}
              </button>
            </div>
          )}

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
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  Объединяет все разделы экзаменационной подготовки.
                </p>
              </div>

              <div className="w-full md:w-auto md:min-w-[240px] shrink-0">
                {isFinalExamQuizUnlocked(activeDiscipline) ? (
                  <button
                    onClick={() => startFinalExamTest(activeDiscipline.id)}
                    className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm py-3 min-h-[44px]"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Начать экзамен</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full btn-pill bg-[#262626] text-neutral-400 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-not-allowed border border-neutral-800 py-3 min-h-[44px]"
                  >
                    <Lock className="w-4 h-4 text-neutral-500" />
                    <span>Пока закрыт</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section Jumper Card: to Lectures */}
          <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 flex items-center justify-between mt-3">
            <div>
              <div className="font-mono-med text-[10px] sm:text-[11px] uppercase text-orange font-bold tracking-wider">
                Лекционный трек
              </div>
              <h4 className="font-serif-med font-bold text-dark text-sm sm:text-base md:text-lg">
                Лекционный курс
              </h4>
              <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                {totalLectures} лекций с подробными конспектами и тестами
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
    </div>
  );
};
