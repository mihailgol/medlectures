import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  FolderOpen, 
  Search, 
  BookOpen, 
  FileText, 
  ArrowRight, 
  Lock, 
  Sparkles,
  Award
} from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';
import { cleanFileName } from '../utils/cleanFileName';

interface MaterialItem {
  disciplineId: string;
  disciplineTitle: string;
  id: string;
  title: string;
  order?: number;
  type: 'lecture' | 'examSection' | 'disciplineExam';
  material: {
    name: string;
    format: string;
    size: string;
    url?: string;
    summary: string;
  };
  isProOnly: boolean;
}

export const MaterialsScreen: React.FC = () => {
  const { 
    disciplines, 
    selectLecture, 
    selectExamSection, 
    selectDiscipline, 
    setDisciplineTab, 
    navigateTo, 
    profile, 
    openPaymentModal,
    isAdmin,
    isStudentPreviewMode,
    openPdfViewer
  } = useApp();

  const [selectedDisciplineFilter, setSelectedDisciplineFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lecture' | 'exam'>('all');

  // Collect all learning materials: lectures, exam section tickets, and discipline exam materials
  const allMaterials: MaterialItem[] = disciplines.flatMap(d => {
    const items: MaterialItem[] = [];

    // 1. Lecture materials
    for (const l of d.lectures) {
      items.push({
        disciplineId: d.id,
        disciplineTitle: d.title,
        id: l.id,
        title: l.title,
        order: l.order,
        type: 'lecture',
        material: l.material,
        isProOnly: l.order > 1
      });
    }

    // 2. Exam Section materials
    for (const s of d.examSections) {
      items.push({
        disciplineId: d.id,
        disciplineTitle: d.title,
        id: s.id,
        title: s.title,
        order: s.order,
        type: 'examSection',
        material: s.material,
        isProOnly: true
      });
    }

    // 3. Discipline overarching exam material
    if (d.examMaterial) {
      items.push({
        disciplineId: d.id,
        disciplineTitle: d.title,
        id: `${d.id}-exam-mat`,
        title: `Экзаменационные вопросы: ${d.title}`,
        type: 'disciplineExam',
        material: d.examMaterial,
        isProOnly: false
      });
    }

    return items;
  });

  const filteredMaterials = allMaterials.filter(item => {
    const matchesDisc = selectedDisciplineFilter === 'all' || item.disciplineId === selectedDisciplineFilter;
    const matchesType = typeFilter === 'all' 
      ? true 
      : typeFilter === 'lecture' 
        ? item.type === 'lecture' 
        : item.type === 'examSection' || item.type === 'disciplineExam';
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.disciplineTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.material.summary.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDisc && matchesType && matchesSearch;
  });

  const handleOpenMaterial = (item: MaterialItem) => {
    if (item.type === 'lecture') {
      selectLecture(item.disciplineId, item.id, 1);
    } else if (item.type === 'examSection') {
      selectExamSection(item.disciplineId, item.id, 1);
    } else {
      selectDiscipline(item.disciplineId);
      setDisciplineTab('exam');
      navigateTo('discipline');
    }
  };

  const handleReadOnline = (item: MaterialItem) => {
    const isLocked = (!isAdmin || isStudentPreviewMode) && profile.subscriptionTier === 'free' && item.isProOnly;
    if (item.material.url) {
      openPdfViewer({
        url: item.material.url,
        title: item.title,
        fileName: item.material.name,
        fileSize: item.material.size,
        isProLocked: isLocked
      });
    } else {
      handleOpenMaterial(item);
    }
  };

  return (
    <div className="w-full max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pb-16 space-y-4 sm:space-y-6 min-w-0 overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-1 min-w-0">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0">
          <FolderOpen className="w-4 h-4 sm:w-5 sm:h-5 text-orange" />
        </div>
        <div className="min-w-0">
          <h1 className="font-serif-med text-xl sm:text-2xl md:text-3xl font-bold text-dark">
            Учебные материалы
          </h1>
          <p className="font-mono-med text-[10px] sm:text-xs text-neutral-600 uppercase tracking-wider">
            База лекционных конспектов и экзаменационных билетов
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft border border-neutral-100/60 space-y-3 sm:space-y-4 min-w-0 max-w-full overflow-hidden">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Поиск по конспектам, экзаменационным билетам, файлам..."
            aria-label="Поиск по учебным материалам"
            className="w-full bg-neutral-50 rounded-pill pl-10 pr-4 py-2.5 sm:py-3 text-xs sm:text-sm text-dark placeholder:text-neutral-600 border border-neutral-300 focus:outline-none focus:border-orange-cta focus-visible:ring-2 focus-visible:ring-orange/40 min-h-[44px] sm:min-h-[48px]"
          />
        </div>

        {/* Type Filter Buttons */}
        <div className="flex items-center gap-2 pt-1 border-t border-neutral-100 flex-wrap min-w-0">
          <span className="font-mono-med text-xs text-neutral-600 uppercase font-semibold shrink-0">Тип:</span>
          <div className="flex gap-1.5 flex-wrap min-w-0">
            <button
              onClick={() => setTypeFilter('all')}
              className={`py-2 px-3.5 min-h-[44px] rounded-pill text-xs font-mono-med transition-all cursor-pointer ${
                typeFilter === 'all'
                  ? 'bg-dark text-white font-bold'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Все ({allMaterials.length})
            </button>
            <button
              onClick={() => setTypeFilter('lecture')}
              className={`py-2 px-3.5 min-h-[44px] rounded-pill text-xs font-mono-med transition-all cursor-pointer ${
                typeFilter === 'lecture'
                  ? 'bg-dark text-white font-bold'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Лекции ({allMaterials.filter(m => m.type === 'lecture').length})
            </button>
            <button
              onClick={() => setTypeFilter('exam')}
              className={`py-2 px-3.5 min-h-[44px] rounded-pill text-xs font-mono-med transition-all cursor-pointer ${
                typeFilter === 'exam'
                  ? 'bg-dark text-white font-bold'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Экзаменационные ({allMaterials.filter(m => m.type !== 'lecture').length})
            </button>
          </div>
        </div>

        {/* Discipline Filter Chips */}
        <div className="w-full min-w-0 max-w-full flex items-center gap-1.5 sm:gap-2 overflow-x-auto sm:flex-wrap pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedDisciplineFilter('all')}
            className={`btn-pill py-2 px-3.5 sm:px-4 text-[11px] sm:text-xs font-mono-med transition-colors min-h-[44px] shrink-0 whitespace-nowrap cursor-pointer ${
              selectedDisciplineFilter === 'all'
                ? 'bg-orange-cta text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            Все дисциплины
          </button>
          {disciplines.map(d => (
            <button
              key={d.id}
              onClick={() => setSelectedDisciplineFilter(d.id)}
              className={`btn-pill py-2 px-3.5 sm:px-4 text-[11px] sm:text-xs font-mono-med whitespace-nowrap transition-colors min-h-[44px] shrink-0 cursor-pointer ${
                selectedDisciplineFilter === d.id
                  ? 'bg-orange-cta text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              {d.shortCode || d.title}
            </button>
          ))}
        </div>
      </div>

      {/* List of Material Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 min-w-0">
        {filteredMaterials.map(item => {
          const isLocked = (!isAdmin || isStudentPreviewMode) && profile.subscriptionTier === 'free' && item.isProOnly;
          const isExam = item.type === 'examSection' || item.type === 'disciplineExam';

          return (
            <div
              key={`${item.disciplineId}-${item.id}`}
              className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft border border-neutral-100/60 flex flex-col justify-between space-y-3 hover:shadow-medium hover:-translate-y-0.5 transition-all duration-200 min-w-0 max-w-full"
            >
              <div className="flex items-start justify-between gap-3 min-w-0">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-btn flex items-center justify-center shrink-0 mt-0.5 ${
                    isExam ? 'bg-orange/10 text-orange-dark border border-orange/25' : 'bg-dark text-orange'
                  }`}>
                    {isExam ? <Award className="w-5 h-5" /> : <FileText className="w-5 h-5 text-orange" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-med text-[10px] sm:text-[11px] text-orange-dark uppercase font-bold tracking-wider">
                        {item.disciplineTitle} · {
                          item.type === 'lecture'
                            ? `Лекция #${item.order}`
                            : item.type === 'examSection'
                              ? `Билет #${item.order}`
                              : 'Экзамен'
                        }
                      </span>
                      {isLocked && (
                        <span className="bg-orange/10 text-orange-dark border border-orange/25 text-[9px] font-mono-med font-bold px-1.5 py-0.2 rounded-pill">
                          PRO
                        </span>
                      )}
                      {isExam && (
                        <span className="bg-neutral-100 text-neutral-700 text-[9px] font-mono-med font-semibold px-1.5 py-0.2 rounded">
                          Экзамен
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-sm sm:text-base text-dark leading-snug mt-0.5 break-words">
                      {item.title}
                    </h3>
                    <p className="font-mono-med text-[11px] text-neutral-600 mt-1 break-words">
                      {cleanFileName(item.material.name)} ({item.material.format}, {item.material.size})
                    </p>
                  </div>
                </div>

                {/* Online Reader Quick Action */}
                <button
                  type="button"
                  onClick={() => handleReadOnline(item)}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-btn bg-neutral-100 hover:bg-dark hover:text-white text-neutral-700 flex items-center justify-center transition-colors shrink-0 border border-neutral-200 cursor-pointer"
                  title="Читать онлайн в защищённом ридере MedLectures"
                  aria-label="Читать онлайн в защищённом ридере MedLectures"
                >
                  <BookOpen className="w-4 h-4 text-orange-dark" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed bg-neutral-50 p-3 rounded-item line-clamp-2">
                {item.material.summary}
              </p>

              <div className="flex items-center justify-end gap-2 pt-1 mt-auto flex-wrap">
                {item.material.url && (
                  <button
                    type="button"
                    onClick={() => handleReadOnline(item)}
                    className="btn-pill bg-white hover:bg-neutral-100 text-dark border border-neutral-300 text-xs sm:text-sm font-medium py-2.5 px-3.5 sm:px-4 min-h-[44px] flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                    title="Открыть в PDF-ридере онлайн"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-orange-dark" />
                    <span>Читать PDF</span>
                  </button>
                )}

                <button
                  onClick={() => handleOpenMaterial(item)}
                  className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium py-2.5 px-4 sm:px-5 min-h-[44px] flex items-center gap-1.5 cursor-pointer"
                >
                  {isLocked ? (
                    <>
                      <span>{isExam ? 'К билету и конспекту' : 'Читать конспект'}</span>
                      <span className="text-[10px] text-orange font-mono-med font-bold tracking-wider ml-1">· PRO</span>
                    </>
                  ) : (
                    <>
                      <span>{isExam ? 'К билету и тесту' : 'Изучить и пройти тест'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}

        {filteredMaterials.length === 0 && (
          <div className="col-span-full bg-white rounded-card p-8 text-center text-neutral-600 shadow-med-soft">
            Материалы не найдены
          </div>
        )}
      </div>
    </div>
  );
};
