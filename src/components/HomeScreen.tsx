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
  Scissors
} from 'lucide-react';
import { Discipline } from '../types';
import { pluralize } from '../utils/pluralize';

export const HomeScreen: React.FC = () => {
  const { disciplines, selectDiscipline, searchQuery, setSearchQuery } = useApp();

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

  const totalLectures = disciplines.reduce((acc, d) => acc + d.lectures.length, 0);
  const totalTests = disciplines.reduce((acc, d) => acc + d.lectures.length + d.examSections.length + 2, 0);

  return (
    <div className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pb-12 sm:pb-16 space-y-5 sm:space-y-7">
      {/* 1. Hero Block (28px radius, dark #1B1B1B) */}
      <section className="bg-dark text-white rounded-hero p-5 sm:p-8 lg:p-10 shadow-med-soft relative overflow-hidden">
        {/* Badge Pill */}
        <div className="inline-flex items-center gap-1.5 bg-orange text-white rounded-pill px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-mono-med font-bold tracking-wide uppercase mb-4 sm:mb-6">
          <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>Официальный формат подготовки</span>
        </div>

        {/* Serif Headline */}
        <h1 className="font-serif-med text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-bold leading-tight mb-4 sm:mb-5 tracking-tight max-w-4xl">
          Единая платформа подготовки к{' '}
          <span className="text-orange italic font-normal">экзаменам и зачетам</span>
        </h1>

        {/* Explanatory description */}
        <p className="text-neutral-300 text-xs sm:text-sm md:text-base leading-relaxed mb-6 sm:mb-8 max-w-3xl font-normal">
          Структурированные лекции, краткие конспекты, интерактивное тестирование,
          случайные экзаменационные билеты и{' '}
          <span className="text-orange underline decoration-orange underline-offset-4 font-medium">
            автоматическая проверка письменных ответов
          </span>{' '}
          по утверждённым эталонам.
        </p>

        {/* Stat Tiles (16px radius, responsive 2/4 columns) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#262626] rounded-item p-3.5 sm:p-5 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-orange leading-none">
              {disciplines.length}
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-400 uppercase tracking-wider mt-2">
              Дисциплин
            </span>
          </div>

          <div className="bg-[#262626] rounded-item p-3.5 sm:p-5 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-none">
              100%
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-400 uppercase tracking-wider mt-2">
              Аккредитация
            </span>
          </div>

          <div className="hidden sm:flex bg-[#262626] rounded-item p-3.5 sm:p-5 flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-none">
              {totalLectures}
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-400 uppercase tracking-wider mt-2">
              Учебных лекций
            </span>
          </div>

          <div className="hidden sm:flex bg-[#262626] rounded-item p-3.5 sm:p-5 flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl lg:text-5xl font-bold text-orange leading-none">
              {totalTests}
            </span>
            <span className="font-mono-med text-[10px] sm:text-xs font-semibold text-neutral-400 uppercase tracking-wider mt-2">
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
          <span className="font-mono-med text-xs sm:text-sm text-neutral-500 font-medium">
            {searchQuery
              ? `Найдено ${pluralize(displayedDisciplines.length, 'предмет', 'предмета', 'предметов')}`
              : pluralize(disciplines.length, 'предмет', 'предмета', 'предметов')}
          </span>
        </div>

        {/* Search input with pill styling */}
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Поиск по дисциплинам..."
            className="w-full bg-white rounded-pill pl-10 pr-4 py-2.5 sm:py-3 text-xs sm:text-sm text-dark placeholder:text-neutral-400 border border-neutral-200 focus:outline-none focus:border-orange shadow-med-soft min-h-[44px] sm:min-h-[48px]"
          />
        </div>

        {/* Discipline Cards Grid (1 col on mobile, 2 on tablet, 3 on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {displayedDisciplines.map((discipline, index) => {
            const isFirst = index === 0 && !searchQuery;
            return (
              <div
                key={discipline.id}
                onClick={() => selectDiscipline(discipline.id)}
                className="bg-white rounded-card p-3.5 sm:p-4 lg:p-5 flex items-center justify-between shadow-med-soft hover:shadow-medium cursor-pointer transition-all duration-200 active:scale-[0.99] hover:-translate-y-0.5 border border-neutral-100/60 group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Icon tile (14-16px radius) */}
                  <div
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-btn flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                      isFirst ? 'bg-orange shadow-sm' : 'bg-dark'
                    }`}
                  >
                    {renderIcon(discipline.iconName, isFirst)}
                  </div>

                  {/* Title & metadata */}
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm sm:text-base text-dark truncate group-hover:text-orange transition-colors">
                      {discipline.title}
                    </h3>
                    <div className="font-mono-med text-[10px] sm:text-[11px] text-neutral-400 uppercase tracking-wider mt-0.5 font-medium">
                      {discipline.lectures.length} лекций · Тесты · Экзамен
                    </div>
                  </div>
                </div>

                {/* Chevron */}
                <div className="text-neutral-400 pl-2 shrink-0 group-hover:text-orange group-hover:translate-x-0.5 transition-all">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            );
          })}

          {filteredDisciplines.length === 0 && (
            <div className="col-span-full bg-white rounded-card p-8 text-center text-neutral-500 shadow-med-soft">
              Ничего не найдено по запросу «{searchQuery}»
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
