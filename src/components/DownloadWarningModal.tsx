import React, { useEffect } from 'react';
import { ShieldAlert, AlertTriangle, BookOpen, X, FileText, Fingerprint, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cleanFileName } from '../utils/cleanFileName';

/**
 * Рубеж 1 — Модальное окно политики «Только онлайн-чтение» и защиты авторских прав:
 * - Уведомляет студента об уголовной (ст. 146 УК РФ) и гражданской (ст. 1301 ГК РФ) ответственности
 * - Разъясняет политику защиты контента и персональной маркировки водяными знаками
 * - Предлагает немедленный переход к изучению материала в интерактивном онлайн-ридере
 */
export const DownloadWarningModal: React.FC = () => {
  const { downloadWarningFile, closeDownloadWarning, profile, navigateTo, openPdfViewer } = useApp();

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && downloadWarningFile) {
        closeDownloadWarning();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [downloadWarningFile, closeDownloadWarning]);

  if (!downloadWarningFile) return null;

  const fileName = cleanFileName(downloadWarningFile.name) || 'Учебный_материал.pdf';
  const fileFormat = (downloadWarningFile.format || fileName.split('.').pop() || 'PDF').toUpperCase();
  const fileSize = downloadWarningFile.size || 'Учебный конспект';
  const displayTitle = downloadWarningFile.title || fileName;
  const userIdentifier = profile.email || profile.name || `ID: ${profile.id.slice(0, 8)}`;

  const handleOpenReader = () => {
    const file = downloadWarningFile;
    closeDownloadWarning();
    if (file?.url) {
      openPdfViewer({
        url: file.url,
        title: file.title || file.name,
        fileName: file.name,
        fileSize: file.size
      });
    } else {
      navigateTo('lecture');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div 
        className="bg-white rounded-card w-full max-w-lg md:max-w-xl shadow-float max-h-[92vh] flex flex-col border border-neutral-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-warning-title"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-100 flex items-center justify-between shrink-0 bg-amber-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-btn bg-dark text-orange flex items-center justify-center shrink-0 shadow-sm">
              <ShieldAlert className="w-5 h-5 text-orange" />
            </div>
            <div>
              <h2 id="download-warning-title" className="font-serif-med text-base sm:text-lg font-bold text-dark leading-tight">
                Режим защищённого онлайн-чтения
              </h2>
              <p className="font-mono-med text-[10px] sm:text-[11px] text-amber-900 font-semibold uppercase tracking-wider mt-0.5">
                Статья 146 УК РФ · Статья 1301 ГК РФ · medlectures.ru
              </p>
            </div>
          </div>
          <button
            onClick={closeDownloadWarning}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-neutral-100 flex items-center justify-center text-neutral-500 hover:text-dark transition-colors cursor-pointer border border-neutral-200/60"
            title="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto text-xs sm:text-sm text-neutral-700 leading-relaxed">
          {/* File summary tile */}
          <div className="bg-neutral-50 rounded-btn p-3 sm:p-3.5 border border-neutral-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange/10 text-orange flex items-center justify-center shrink-0 font-mono-med font-bold text-xs">
              <FileText className="w-5 h-5 text-orange" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-dark text-xs sm:text-sm truncate">
                {displayTitle}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-neutral-400 font-mono-med mt-0.5">
                <span className="uppercase font-bold text-orange">{fileFormat}</span>
                <span>·</span>
                <span>{fileSize}</span>
                <span>·</span>
                <span className="text-emerald-700 font-semibold">Лицензия: Личный доступ</span>
              </div>
            </div>
          </div>

          {/* Legal Warning Notice Box */}
          <div className="bg-amber-50/70 rounded-card p-4 sm:p-5 border border-amber-200/80 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-dark text-xs sm:text-sm">
                  Скачивание локальных копий ограничено в целях защиты контента
                </p>
                <p className="text-neutral-600 text-[11px] sm:text-xs mt-0.5">
                  Все учебные пособия, лекционные конспекты и билеты доступны для неограниченного изучения непосредственно в интерактивном ридере MedLectures.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-amber-200/60 text-[11px] sm:text-xs text-neutral-700">
              <div className="flex items-start gap-2">
                <span className="font-mono-med font-bold text-amber-800 uppercase shrink-0">УК РФ:</span>
                <p>
                  Публикация конспекта, передача в Telegram-чаты, каналы, складчины или на файлообменники влечет <strong className="text-amber-950">уголовную ответственность по ст. 146 УК РФ</strong> («Нарушение авторских и смежных прав») с наказанием вплоть до <strong className="text-amber-950">лишения свободы на срок до 6 лет</strong>.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <span className="font-mono-med font-bold text-amber-800 uppercase shrink-0">ГК РФ:</span>
                <p>
                  По <strong className="text-amber-950">ст. 1301 ГК РФ</strong> правообладатель оставляет за собой право взыскания компенсации в размере <strong className="text-amber-950">от 10 000 до 5 000 000 рублей</strong> за каждый факт несанкционированного копирования или распространения.
                </p>
              </div>
            </div>
          </div>

          {/* Dynamic Watermark Notice */}
          <div className="bg-neutral-50 rounded-btn p-3 border border-neutral-200 text-[11px] sm:text-xs text-neutral-600 flex items-start gap-2.5">
            <Fingerprint className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
            <div className="leading-snug">
              <span className="font-semibold text-dark">Динамическая персональная маркировка:</span>
              <p className="text-neutral-500 mt-0.5">
                Материалы защищены персональным водяным знаком с привязкой к Вашей учётной записи ({userIdentifier}). Любая фото- или видеофиксация однозначно идентифицирует первоисточник.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-neutral-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 shrink-0 bg-neutral-50/60">
          <button
            type="button"
            onClick={closeDownloadWarning}
            className="w-full sm:w-auto btn-pill bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-200 text-xs sm:text-sm font-semibold py-2.5 px-5 min-h-[44px] transition-colors cursor-pointer"
          >
            Закрыть
          </button>
          <button
            type="button"
            onClick={handleOpenReader}
            className="w-full sm:w-auto btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold py-2.5 px-6 min-h-[44px] flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-orange" />
            <span>Читать онлайн в ридере</span>
          </button>
        </div>
      </div>
    </div>
  );
};
