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
  BookOpen
} from 'lucide-react';
import { Discipline } from '../types';

export const HomeScreen: React.FC = () => {
  const { disciplines, selectDiscipline, searchQuery, setSearchQuery } = useApp();
  const [showAll, setShowAll] = useState(false);

  const renderIcon = (iconName: Discipline['iconName'], isAccent = false) => {
    const className = `w-5 h-5 ${isAccent ? 'text-white' : 'text-neutral-300'}`;
    switch (iconName) {
      case 'heart-pulse':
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
      default:
        return <BookOpen className={className} />;
    }
  };

  const filteredDisciplines = disciplines.filter(d =>
    d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.shortCode && d.shortCode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const displayedDisciplines = showAll ? filteredDisciplines : filteredDisciplines.slice(0, 4);

  return (
    <div className="w-full max-w-xl mx-auto px-3 pb-12 space-y-4">
      {/* 1. Hero Block (28px radius, dark #1B1B1B) */}
      <section className="bg-dark text-white rounded-hero p-5 sm:p-7 shadow-med-soft relative overflow-hidden">
        {/* Badge Pill */}
        <div className="inline-flex items-center gap-1.5 bg-orange text-white rounded-pill px-3 py-1.5 text-[11px] font-mono-med font-bold tracking-wide uppercase mb-5">
          <GraduationCap className="w-4 h-4" />
          <span>Официальный формат подготовки</span>
        </div>

        {/* Serif Headline */}
        <h1 className="font-serif-med text-2xl sm:text-3xl lg:text-[32px] font-bold leading-tight mb-4 tracking-tight">
          Единая платформа подготовки к{' '}
          <span className="text-orange italic font-normal">экзаменам и зачетам</span>
        </h1>

        {/* Explanatory description */}
        <p className="text-neutral-300 text-xs sm:text-sm leading-relaxed mb-6 font-normal">
          Структурированные лекции, краткие конспекты, интерактивное тестирование,
          случайные экзаменационные билеты и{' '}
          <span className="text-orange underline decoration-orange underline-offset-4 font-medium">
            автоматическая проверка письменных ответов
          </span>{' '}
          по эталонам кафедры.
        </p>

        {/* 2 Stat Tiles (16px radius) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#262626] rounded-item p-3.5 sm:p-4 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl font-bold text-orange leading-none">
              {disciplines.length}
            </span>
            <span className="font-mono-med text-[10px] sm:text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mt-2">
              Дисциплин вуза
            </span>
          </div>

          <div className="bg-[#262626] rounded-item p-3.5 sm:p-4 flex flex-col justify-center border border-neutral-800">
            <span className="font-mono-med text-3xl sm:text-4xl font-bold text-white leading-none">
              100%
            </span>
            <span className="font-mono-med text-[10px] sm:text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mt-2">
              Соответствие ФГОС
            </span>
          </div>
        </div>
      </section>

      {/* 2. Disciplines Section */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-serif-med text-xl sm:text-2xl font-bold text-dark">
            Дисциплины
          </h2>
          <span className="font-mono-med text-xs text-neutral-500 font-medium">
            {disciplines.length} кафедр
          </span>
        </div>

        {/* Search input with pill styling */}
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Поиск по дисциплинам и кафедрам..."
            className="w-full bg-white rounded-pill pl-10 pr-4 py-2.5 text-xs sm:text-sm text-dark placeholder:text-neutral-400 border border-neutral-200 focus:outline-none focus:border-orange shadow-med-soft min-h-[44px]"
          />
        </div>

        {/* Discipline Cards List */}
        <div className="space-y-2.5">
          {displayedDisciplines.map((discipline, index) => {
            const isFirst = index === 0 && !searchQuery;
            return (
              <div
                key={discipline.id}
                onClick={() => selectDiscipline(discipline.id)}
                className="bg-white rounded-card p-3.5 sm:p-4 flex items-center justify-between shadow-med-soft hover:shadow-medium cursor-pointer transition-all duration-200 active:scale-[0.99] border border-neutral-100/60"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Icon tile (14-16px radius) */}
                  <div
                    className={`w-11 h-11 rounded-btn flex items-center justify-center shrink-0 ${
                      isFirst ? 'bg-orange shadow-sm' : 'bg-dark'
                    }`}
                  >
                    {renderIcon(discipline.iconName, isFirst)}
                  </div>

                  {/* Title & metadata */}
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm sm:text-base text-dark truncate">
                      {discipline.title}
                    </h3>
                    <div className="font-mono-med text-[10px] sm:text-[11px] text-neutral-400 uppercase tracking-wider mt-0.5 font-medium">
                      Лекции · Тесты · Экзамен
                    </div>
                  </div>
                </div>

                {/* Chevron */}
                <div className="text-neutral-400 pl-2 shrink-0">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            );
          })}

          {filteredDisciplines.length === 0 && (
            <div className="bg-white rounded-card p-8 text-center text-neutral-500 shadow-med-soft">
              Ничего не найдено по запросу «{searchQuery}»
            </div>
          )}
        </div>

        {/* Button: All 8 Disciplines */}
        {!searchQuery && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="w-full bg-transparent hover:bg-neutral-200/50 text-dark border border-dashed border-neutral-400/80 rounded-pill py-3 text-xs sm:text-sm font-mono-med font-medium tracking-wider uppercase transition-colors min-h-[44px] flex items-center justify-center shadow-sm"
          >
            {showAll ? 'Свернуть список' : `Все ${disciplines.length} дисциплин`}
          </button>
        )}
      </section>
    </div>
  );
};
