import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, Download, X, Lock, FileText, CheckCircle2, Fingerprint } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cleanFileName } from '../utils/cleanFileName';

export const DownloadWarningModal: React.FC = () => {
  const { downloadWarningFile, closeDownloadWarning, confirmDownload, profile } = useApp();
  const [hasAgreed, setHasAgreed] = useState(false);

  // Reset agreement state whenever a new file is targeted
  useEffect(() => {
    if (downloadWarningFile) {
      setHasAgreed(false);
    }
  }, [downloadWarningFile]);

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

  const handleConfirm = () => {
    if (!hasAgreed) return;
    confirmDownload();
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
        <div className="p-4 sm:p-5 border-b border-neutral-100 flex items-center justify-between shrink-0 bg-red-50/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-btn bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 id="download-warning-title" className="font-serif-med text-base sm:text-lg font-bold text-dark leading-tight">
                Защита авторских прав
              </h2>
              <p className="font-mono-med text-[10px] sm:text-[11px] text-red-700 font-semibold uppercase tracking-wider mt-0.5">
                Статья 146 УК РФ · Статья 1301 ГК РФ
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
          <div className="bg-red-50/60 rounded-card p-4 sm:p-5 border border-red-200/80 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-900 text-xs sm:text-sm">
                  Распространение за пределы платформы строго запрещено!
                </p>
                <p className="text-[11px] sm:text-xs text-red-800/90 mt-1">
                  Данный материал подготовлен правообладателем (Самозанятый Абасов М. М., ИНН 780535095202) и предоставляется исключительно для Вашего индивидуального самостоятельного обучения без права передачи третьим лицам.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-red-200/60 space-y-2 text-[11px] sm:text-xs text-neutral-700">
              <div className="flex items-start gap-2">
                <span className="font-mono-med font-bold text-red-700 uppercase shrink-0">УК РФ:</span>
                <p>
                  Публикация конспекта, передача в Telegram-чаты, каналы, складчины или на файлообменники влечет <strong className="text-red-900">уголовную ответственность по ст. 146 УК РФ</strong> («Нарушение авторских и смежных прав») с наказанием вплоть до <strong className="text-red-900">лишения свободы на срок до 6 лет</strong> со штрафом.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <span className="font-mono-med font-bold text-red-700 uppercase shrink-0">ГК РФ:</span>
                <p>
                  По <strong className="text-red-900">ст. 1301 ГК РФ</strong> правообладатель оставляет за собой право взыскания компенсации в размере <strong className="text-red-900">от 10 000 до 5 000 000 рублей</strong> за каждый факт несанкционированного копирования или распространения.
                </p>
              </div>
            </div>
          </div>

          {/* Digital Fingerprint Notice */}
          <div className="bg-neutral-50 rounded-btn p-3 border border-neutral-200 text-[11px] sm:text-xs text-neutral-600 flex items-start gap-2.5">
            <Fingerprint className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
            <div className="leading-snug">
              <span className="font-semibold text-dark">Цифровая идентификация документа:</span>
              <p className="text-neutral-500 mt-0.5">
                Экземпляр файла содержит скрытый цифровой водяной знак с привязкой к Вашему аккаунту ({userIdentifier}). При обнаружении документа в открытом доступе или сторонних каналах первоисточник утечки устанавливается автоматически.
              </p>
            </div>
          </div>

          {/* Mandatory Checkbox Agreement */}
          <label className="flex items-start gap-3 p-3 rounded-btn border border-neutral-200 hover:border-orange bg-white transition-colors cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasAgreed}
              onChange={e => setHasAgreed(e.target.checked)}
              className="w-4 h-4 mt-0.5 text-orange rounded border-neutral-300 focus:ring-orange accent-orange cursor-pointer"
            />
            <span className="text-[11px] sm:text-xs text-neutral-700 leading-snug">
              Я подтверждаю, что скачиваю материал <strong className="text-dark">исключительно для личного изучения</strong>, и уведомлен(а) об уголовной ответственности по <strong className="text-dark">ст. 146 УК РФ</strong> и гражданской по <strong className="text-dark">ст. 1301 ГК РФ</strong> за его передачу третьим лицам или размещение в сети Интернет.
            </span>
          </label>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-neutral-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 shrink-0 bg-neutral-50/60">
          <button
            type="button"
            onClick={closeDownloadWarning}
            className="w-full sm:w-auto btn-pill bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-200 text-xs sm:text-sm font-semibold py-2.5 px-5 min-h-[44px] transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!hasAgreed}
            className={`w-full sm:w-auto btn-pill text-xs sm:text-sm font-semibold py-2.5 px-6 min-h-[44px] flex items-center justify-center gap-2 shadow-sm transition-all ${
              hasAgreed
                ? 'bg-dark hover:bg-neutral-800 text-white cursor-pointer'
                : 'bg-neutral-200 text-neutral-400 cursor-not-allowed border border-neutral-300/60'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Подтверждаю и скачиваю</span>
          </button>
        </div>
      </div>
    </div>
  );
};
