import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  FolderOpen, 
  Search, 
  Download, 
  FileText, 
  ExternalLink, 
  ArrowRight,
  Filter
} from 'lucide-react';

export const MaterialsScreen: React.FC = () => {
  const { disciplines, selectLecture, navigateTo } = useApp();
  const [selectedDisciplineFilter, setSelectedDisciplineFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Collect all lecture materials
  const allMaterials = disciplines.flatMap(d =>
    d.lectures.map(l => ({
      disciplineId: d.id,
      disciplineTitle: d.title,
      lectureId: l.id,
      lectureOrder: l.order,
      lectureTitle: l.title,
      material: l.material
    }))
  );

  const filteredMaterials = allMaterials.filter(item => {
    const matchesDisc = selectedDisciplineFilter === 'all' || item.disciplineId === selectedDisciplineFilter;
    const matchesSearch =
      item.lectureTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.disciplineTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.material.summary.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDisc && matchesSearch;
  });

  return (
    <div className="w-full max-w-xl mx-auto px-3 pb-16 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 px-1">
        <div className="w-8 h-8 rounded-btn bg-dark flex items-center justify-center text-orange">
          <FolderOpen className="w-4 h-4 text-orange" />
        </div>
        <div>
          <h1 className="font-serif-med text-xl sm:text-2xl font-bold text-dark">
            Учебные материалы
          </h1>
          <p className="font-mono-med text-[10px] sm:text-[11px] text-neutral-400 uppercase tracking-wider">
            База конспектов и методичек кафедр
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-card p-4 shadow-med-soft border border-neutral-100/60 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Поиск по конспектам, темам, файлам..."
            className="w-full bg-neutral-50 rounded-pill pl-10 pr-4 py-2.5 text-xs sm:text-sm text-dark placeholder:text-neutral-400 border border-neutral-200 focus:outline-none focus:border-orange min-h-[44px]"
          />
        </div>

        {/* Discipline Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedDisciplineFilter('all')}
            className={`btn-pill py-1.5 px-3 text-[11px] font-mono-med transition-colors min-h-[34px] ${
              selectedDisciplineFilter === 'all'
                ? 'bg-orange text-white'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            Все ({allMaterials.length})
          </button>
          {disciplines.map(d => (
            <button
              key={d.id}
              onClick={() => setSelectedDisciplineFilter(d.id)}
              className={`btn-pill py-1.5 px-3 text-[11px] font-mono-med whitespace-nowrap transition-colors min-h-[34px] ${
                selectedDisciplineFilter === d.id
                  ? 'bg-orange text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {d.shortCode || d.title}
            </button>
          ))}
        </div>
      </div>

      {/* List of Material Cards */}
      <div className="space-y-3">
        {filteredMaterials.map(item => (
          <div
            key={item.lectureId}
            className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft border border-neutral-100/60 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0 mt-0.5">
                  <FileText className="w-5 h-5 text-orange" />
                </div>
                <div className="min-w-0">
                  <span className="font-mono-med text-[10px] text-orange uppercase font-bold tracking-wider">
                    {item.disciplineTitle} · Лекция {item.lectureOrder}
                  </span>
                  <h3 className="font-semibold text-sm sm:text-base text-dark leading-snug mt-0.5">
                    {item.lectureTitle}
                  </h3>
                  <p className="font-mono-med text-[11px] text-neutral-400 mt-1">
                    {item.material.name} ({item.material.format}, {item.material.size})
                  </p>
                </div>
              </div>

              {/* Download Button */}
              <a
                href={item.material.url || '#'}
                download={item.material.name}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-btn bg-neutral-100 hover:bg-orange hover:text-white text-neutral-700 flex items-center justify-center transition-colors shrink-0 border border-neutral-200"
                title="Скачать конспект"
              >
                <Download className="w-4 h-4" />
              </a>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed bg-neutral-50 p-2.5 rounded-item line-clamp-2">
              {item.material.summary}
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => selectLecture(item.disciplineId, item.lectureId, 1)}
                className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-medium py-1.5 px-4 min-h-[38px] flex items-center gap-1.5"
              >
                <span>Изучить и пройти тест</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        {filteredMaterials.length === 0 && (
          <div className="bg-white rounded-card p-8 text-center text-neutral-500 shadow-med-soft">
            Материалы не найдены
          </div>
        )}
      </div>
    </div>
  );
};
