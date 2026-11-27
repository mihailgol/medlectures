import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  GraduationCap, 
  ChevronRight, 
  Activity, 
  Microscope, 
  Stethoscope, 
  Pill, 
  Dna, 
  Bone, 
  Sparkles, 
  Bug, 
  Search, 
  BookOpen, 
  FlaskConical, 
  Languages, 
  Shield, 
  Scissors,
  Check
} from 'lucide-react';
import { Discipline } from '../types';
import { pluralize } from '../utils/pluralize';
import { paymentPlans } from '../data/initialData';

export const HomeScreen: React.FC = () => {
  const { disciplines, selectDiscipline, searchQuery, setSearchQuery, openPaymentModal } = useApp();

  const renderIcon = (iconName: Discipline['iconName'], isAccent = false) => {
    const className = `w-5 h-5 ${isAccent ? 'text-white' : 'text-neutral-300'}`;
    switch (iconName) {
      case 'heart-pulse':
      case 'activity':
        return <Activity className={className} />;
      case 'microscope':
        return <Microscope className={className} />;
      case 'stetho':
        return <Stethoscope className={className} />;
      case 'pill':
        return <Pill className={className} />;
      case 'dna':
        return <Dna className={className} />;
      case 'bone':
        return <Bone className={className} />;
      case 'cells':
        return <Sparkles className={className} />;
      case 'virus':
        return <Bug className={className} />;
      case 'flask':
        return <FlaskConical className={className} />;
      case 'languages':
        return <Languages className={className} />;
      case 'shield':
        return <Shield className={className} />;
      case 'scissors':
        return <Scissors className={className} />;
      default:
        return <BookOpen className={className} />;
    }
  };

  const filteredDisciplines = disciplines.filter(d =>
    d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.shortCode && d.shortCode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const displayedDisciplines = filteredDisciplines;

  // Consistent catalog stats: exclude empty coming-soon disciplines & stubs, deduplicate questions by ID
  const catalogStats = React.useMemo(() => {
    const uniqueQIds = new Set<string>();
    let totalLectures = 0;
    let totalTestBlocks = 0;
    let activeDisciplines = 0;
    let comingSoonDisciplines = 0;

    for (const d of disciplines) {
      const hasContent = d.lectures.length > 0 || d.examSections.length > 0;
      if (!hasContent) {
        comingSoonDisciplines += 1;
        continue;
      }
      activeDisciplines += 1;
      totalLectures += d.lectures.length;

      const collectQuiz = (quiz: any) => {
        if (!quiz || quiz.isPlaceholder) return;
        const qs = quiz.questions || [];
        if (qs.length === 0) return;
        totalTestBlocks += 1;
        for (const q of qs) {
          const key = q.id ? String(q.id) : String(q.text || '').trim().toLowerCase();
          if (key) uniqueQIds.add(key);
        }
      };

      for (const lec of d.lectures) collectQuiz(lec.quiz);
      for (const exam of d.examSections) collectQuiz(exam.quiz);
      collectQuiz(d.finalCourseQuiz);
    }

    return {
      activeDisciplines,
      comingSoonDisciplines,
      totalLectures,
      totalTestBlocks,
      totalQuestions: uniqueQIds.size
    };
  }, [disciplines]);

  const { activeDisciplines, comingSoonDisciplines, totalLectures, totalTestBlocks: totalTests, totalQuestions } = catalogStats;

  return (
    <div className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pb-12 sm:pb-16 space-y-5 sm:space-y-7">
      {/* 1. Hero Block (28px radius, dark #1B1B1B) */}
      <section className="bg-dark text-white rounded-hero p-5 sm:p-8 lg:p-10 shadow-med-soft relative overflow-hidden">
        {/* Badge Pill */}
        <div className="inline-flex items-center gap-1.5 bg-orange-cta text-white rounded-pill px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-mono-med font-bold tracking-wide uppercase mb-4 sm:mb-6">
          <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>Материалы для самоподготовки</span>
        </div>

        {/* Serif Headline */}
        <h1 className="font-serif-med text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-bold leading-tight mb-4 sm:mb-5 tracking-tight max-w-4xl">
          Единая платформа подготовки к{' '}
          <span className="text-orange italic font-normal">экзаменам и зачетам</span>
        </h1>

        {/* Explanatory description */}
        <p className="text-neutral-200 text-xs sm:text-sm md:text-base leading-relaxed mb-6 sm:mb-8 max-w-3xl font-normal">
          Структурированные лекции, краткие конспекты, интерактивное тестирование,
          случайные экзаменационные билеты и{' '}
          <span className="text-orange underline decoration-orange underline-offset-4 font-medium">
            автоматическая проверка письменных ответов
          </span>{' '}
          по эталонным ответам из материалов портала.
        </p>

        {/* Stat Tiles (16px radius, responsive 2/4 columns) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#262626] rounded-item p-3.5 sm:p-5 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-orange leading-none">
              {activeDisciplines}
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-300 uppercase tracking-wider mt-2">
              Дисциплин с материалами
            </span>
            {comingSoonDisciplines > 0 && (
              <span className="text-[10px] text-neutral-300 mt-0.5">+ {comingSoonDisciplines} готовятся</span>
            )}
          </div>

          <div className="bg-[#262626] rounded-item p-3.5 sm:p-5 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-none">
              {totalQuestions}
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-300 uppercase tracking-wider mt-2">
              Уникальных вопросов
            </span>
          </div>

          <div className="bg-[#262626] rounded-item p-3.5 sm:p-5 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-none">
              {totalLectures}
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-300 uppercase tracking-wider mt-2">
              Учебных лекций
            </span>
          </div>

          <div className="bg-[#262626] rounded-item p-3.5 sm:p-5 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-orange leading-none">
              {totalTests}
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-300 uppercase tracking-wider mt-2">
              Тестовых блоков
            </span>
          </div>
        </div>
      </section>

      {/* 2. Disciplines Section */}
      <section className="space-y-3 sm:space-y-4 pt-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-serif-med text-xl sm:text-2xl md:text-3xl font-bold text-dark">
            Дисциплины
          </h2>
          <span className="font-mono-med text-xs sm:text-sm text-neutral-600 font-medium">
            {searchQuery
              ? `Найдено ${pluralize(displayedDisciplines.length, 'предмет', 'предмета', 'предметов')}`
              : pluralize(disciplines.length, 'предмет', 'предмета', 'предметов')}
          </span>
        </div>

        {/* Search input with pill styling */}
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Поиск по дисциплинам..."
            aria-label="Поиск по дисциплинам"
            className="w-full bg-white rounded-pill pl-10 pr-4 py-2.5 sm:py-3 text-xs sm:text-sm text-dark placeholder:text-neutral-600 border border-neutral-300 focus:outline-none focus:border-orange-cta focus-visible:ring-2 focus-visible:ring-orange/40 shadow-med-soft min-h-[44px] sm:min-h-[48px]"
          />
        </div>

        {/* Discipline Cards Grid (1 col on mobile, 2 on tablet, 3 on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {displayedDisciplines.map((discipline, index) => {
            const isFirst = index === 0 && !searchQuery;
            const isComingSoon = discipline.lectures.length === 0 && discipline.examSections.length === 0;
            return (
              <div
                key={discipline.id}
                role="button"
                tabIndex={0}
                onClick={() => selectDiscipline(discipline.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectDiscipline(discipline.id);
                  }
                }}
                className="bg-white rounded-card p-3.5 sm:p-4 lg:p-5 flex items-center justify-between shadow-med-soft hover:shadow-medium cursor-pointer transition-all duration-200 active:scale-[0.99] hover:-translate-y-0.5 border border-neutral-100/60 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 min-h-[68px]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Icon tile (14-16px radius) */}
                  <div
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-btn flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                      isFirst ? 'bg-orange-cta shadow-sm' : 'bg-dark'
                    }`}
                  >
                    {renderIcon(discipline.iconName, isFirst)}
                  </div>

                  {/* Title & metadata */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm sm:text-base text-dark line-clamp-2 group-hover:text-orange-dark transition-colors">
                        {discipline.title}
                      </h3>
                      {isComingSoon && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wider shrink-0">
                          Скоро
                        </span>
                      )}
                    </div>
                    <div className="font-mono-med text-[10px] sm:text-[11px] text-neutral-600 uppercase tracking-wider mt-0.5 font-medium">
                      {isComingSoon
                        ? 'Раздел наполняется'
                        : `${discipline.lectures.length} лекций · ${discipline.examSections.length} экз. разделов`}
                    </div>
                  </div>
                </div>

                {/* Chevron */}
                <div className="text-neutral-600 pl-2 shrink-0 group-hover:text-orange-dark group-hover:translate-x-0.5 transition-all">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            );
          })}

          {filteredDisciplines.length === 0 && (
            <div className="col-span-full bg-white rounded-card p-8 text-center text-neutral-600 shadow-med-soft">
              Ничего не найдено по запросу «{searchQuery}»
            </div>
          )}
        </div>
      </section>

      {/* 3. Tariffs Section (Требование Робокассы и эквайринга: открытые тарифы на витрине) */}
      <section className="space-y-4 pt-4 border-t border-neutral-200/60">
        <div className="text-center max-w-2xl mx-auto space-y-1.5">
          <h2 className="font-serif-med text-xl sm:text-2xl md:text-3xl font-bold text-dark">
            Тарифные планы и доступ
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600">
            Мгновенный доступ ко всем лекциям, конспектам и экзаменационным тестам платформы.
            Чек самозанятого из приложения «Мой налог» направляется на email, указанный при оплате.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {paymentPlans.map(plan => {
            const isPopular = plan.popular;
            return (
              <div
                key={plan.id}
                className={`bg-white rounded-card p-5 sm:p-6 flex flex-col justify-between border transition-all duration-200 shadow-med-soft hover:shadow-medium ${
                  isPopular
                    ? 'border-orange-cta ring-1 ring-orange/30 relative'
                    : 'border-neutral-200/80'
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-orange-cta text-white text-[10px] font-mono-med font-bold uppercase tracking-wider px-3 py-0.5 rounded-pill shadow-xs">
                    Популярный выбор
                  </span>
                )}

                <div className="space-y-3">
                  <div>
                    <h3 className="font-serif-med text-lg font-bold text-dark">{plan.title}</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="font-mono-med text-3xl font-bold text-dark">{plan.price} ₽</span>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {plan.description}
                  </p>

                  <ul className="space-y-1.5 text-xs text-neutral-700 pt-2 border-t border-neutral-100">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-green-700 shrink-0" />
                      <span>Все 11 дисциплин портала</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-green-700 shrink-0" />
                      <span>Экзаменационные тесты с эталонами</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-green-700 shrink-0" />
                      <span>Онлайн-чтение конспектов и PDF</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-5">
                  <button
                    type="button"
                    onClick={() => openPaymentModal(plan.id)}
                    className={`w-full btn-pill py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      isPopular
                        ? 'bg-orange-cta hover:bg-orange-hover text-white shadow-xs'
                        : 'bg-dark hover:bg-neutral-800 text-white'
                    }`}
                  >
                    Выбрать тариф {plan.price} ₽
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Уведомление об условиях доступа под ценами тарифов */}
        <div className="mt-4 p-3 sm:p-3.5 rounded-xl bg-orange/5 border border-orange/20 max-w-xl mx-auto text-center space-y-1">
          <p className="text-xs sm:text-[13px] font-semibold text-dark leading-snug">
            ⚠️ Оплата открывает доступ к материалам для самостоятельной подготовки, а не оценку или результат экзамена. Результат не гарантируется, ответственность несёт студент.
          </p>
          <p className="text-[11px] text-neutral-600 font-mono-med">
            Условия закреплены в <a href="/oferta" target="_blank" rel="noopener noreferrer" className="text-orange-dark underline font-semibold hover:text-orange-hover inline-flex items-center min-h-[44px] sm:min-h-0">публичной оферте (п. 2.4)</a>
          </p>
        </div>

        <div className="text-center text-[11px] text-neutral-600 font-mono-med pt-2">
          <p>Оплата банковскими картами РФ (МИР, Visa, Mastercard), СБП, T-Pay / SberPay · Безопасное TLS-соединение</p>
        </div>
      </section>
    </div>
  );
};
