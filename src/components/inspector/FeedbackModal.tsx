import React, { useState, useEffect } from 'react';
import { ComponentInfo, DomMeta, buildMarkdownReport, copyTextToClipboard } from './inspectorUtils';
import { ElementInfoCard } from './ElementInfoCard';
import { Crosshair, X, Check, Copy } from 'lucide-react';

interface FeedbackModalProps {
  elementData: {
    componentInfo: ComponentInfo;
    domMeta: DomMeta;
  };
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ elementData, onClose }) => {
  const [comment, setComment] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const { componentInfo, domMeta } = elementData;

  const handleCopy = async () => {
    const markdown = buildMarkdownReport({
      componentInfo,
      domMeta,
      userComment: comment,
    });
    await copyTextToClipboard(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div
      data-inspector-ui
      className="fixed inset-0 z-[1000000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#1B1B1B] border border-neutral-800 rounded-card p-5 sm:p-6 shadow-2xl text-white space-y-4 relative animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-btn bg-orange/15 border border-orange/30 flex items-center justify-center">
              <Crosshair className="w-4 h-4 text-orange" />
            </div>
            <div>
              <h3 className="font-semibold text-sm sm:text-base text-white">
                Инспектор элемента UI
              </h3>
              <p className="font-mono-med text-[10px] text-neutral-400">
                MedLectures DevTools
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-btn bg-neutral-800/60 hover:bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Info card */}
        <ElementInfoCard componentInfo={componentInfo} domMeta={domMeta} />

        {/* Comment textarea */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-neutral-300">
            Что не так или что изменить? <span className="text-neutral-500 font-normal">(необязательно)</span>
          </label>
          <textarea
            autoFocus
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Например: съехал отступ / увеличить шрифт / изменить цвет или логику..."
            className="w-full bg-[#121212] border border-neutral-800 focus:border-orange rounded-btn p-3 text-xs sm:text-sm text-neutral-200 placeholder:text-neutral-500 focus:outline-none resize-vertical"
          />
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
          <button
            onClick={handleCopy}
            className={`w-full sm:flex-1 btn-pill text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] transition-all shadow-sm ${
              copied
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-orange hover:bg-orange-hover text-white'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Скопировано в буфер! (Ctrl+V в чат)</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Скопировать для Antigravity</span>
              </>
            )}
          </button>

          <button
            onClick={onClose}
            className="w-full sm:w-auto btn-pill bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium px-5 min-h-[44px] transition-colors"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
