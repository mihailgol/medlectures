import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * Рубеж 3 и 4 — Защита от копирования, печати и захвата экрана:
 * - Blur on Blur: размытие контента при потере фокуса (переключение окон, Snipping Tool, захват экрана)
 * - Intercept hotkeys: Ctrl+S, Cmd+S, Ctrl+P, Cmd+P, Ctrl+U, non-admin F12, Ctrl+A
 * - Intercept PrintScreen: блокировка на keydown и keyup + очистка буфера обмена navigator.clipboard.writeText('')
 * - ContextMenu & Copy/Cut suppression: блокировка правого клика и копирования на учебных экранах
 */
export const ContentProtection: React.FC = () => {
  const { currentView, profile, isAdmin, isStudentPreviewMode } = useApp();
  const [isWindowBlurred, setIsWindowBlurred] = useState(false);
  const [securityToast, setSecurityToast] = useState<string | null>(null);

  const isEducationalView = currentView === 'lecture' || currentView === 'materials' || currentView === 'discipline';
  const shouldEnforceProtection = isEducationalView && (!isAdmin || isStudentPreviewMode);

  // Trigger security toast with auto-dismiss
  const showToast = useCallback((msg: string) => {
    setSecurityToast(msg);
    const timer = setTimeout(() => {
      setSecurityToast(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  // 1. Blur on Blur & Visibility Change
  useEffect(() => {
    if (!shouldEnforceProtection) {
      setIsWindowBlurred(false);
      return;
    }

    const handleBlur = () => {
      setIsWindowBlurred(true);
    };

    const handleFocus = () => {
      if (document.hasFocus() && document.visibilityState === 'visible') {
        setIsWindowBlurred(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden || document.visibilityState !== 'visible') {
        setIsWindowBlurred(true);
      } else if (document.hasFocus()) {
        setIsWindowBlurred(false);
      }
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [shouldEnforceProtection]);

  // 2. Hotkey Suppression & PrintScreen Clipboard Erasure
  useEffect(() => {
    const handlePrintScreen = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen' || e.keyCode === 44) {
        e.preventDefault();
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText('').catch(() => {});
          }
        } catch {}
        showToast('Снимок экрана заблокирован. Материалы защищены авторским правом (ст. 146 УК РФ).');
        if (shouldEnforceProtection) {
          setIsWindowBlurred(true);
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      // Intercept PrintScreen (PrtScn)
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen' || e.keyCode === 44) {
        handlePrintScreen(e);
        return;
      }

      // Suppress Save (Ctrl+S / Cmd+S)
      if (isCmdOrCtrl && (key === 's' || e.code === 'KeyS')) {
        e.preventDefault();
        showToast('Сохранение файлов отключено. Материалы доступны для онлайн-изучения.');
        return;
      }

      // Suppress Print (Ctrl+P / Cmd+P)
      if (isCmdOrCtrl && (key === 'p' || e.code === 'KeyP')) {
        e.preventDefault();
        showToast('Печать материалов заблокирована в целях защиты авторских прав.');
        return;
      }

      // Suppress View Source (Ctrl+U / Cmd+U)
      if (isCmdOrCtrl && (key === 'u' || e.code === 'KeyU')) {
        e.preventDefault();
        return;
      }

      // Suppress Select All (Ctrl+A / Cmd+A) on educational views, preserving admin shortcut (Ctrl+Shift+A)
      if (shouldEnforceProtection && isCmdOrCtrl && !e.shiftKey && (key === 'a' || e.code === 'KeyA')) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        e.preventDefault();
        showToast('Выделение конспекта отключено в целях защиты авторских прав.');
        return;
      }

      // Suppress DevTools shortcuts for non-admin users
      if (!isAdmin || isStudentPreviewMode) {
        if (
          e.key === 'F12' ||
          (isCmdOrCtrl && e.shiftKey && (key === 'i' || key === 'c' || key === 'j')) ||
          (e.metaKey && e.altKey && (key === 'i' || key === 'c' || key === 'j'))
        ) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handlePrintScreen, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handlePrintScreen, true);
    };
  }, [isAdmin, isStudentPreviewMode, shouldEnforceProtection, showToast]);

  // 3. Global ContextMenu & Copy/Cut Interception on Educational Views
  useEffect(() => {
    if (!shouldEnforceProtection) return;

    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
      showToast('Контекстное меню отключено. Контент защищён авторским правом.');
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
      if (e.clipboardData) {
        e.clipboardData.clearData();
      }
      showToast('Копирование учебных материалов MedLectures запрещено (ст. 146 УК РФ).');
    };

    window.addEventListener('contextmenu', handleContextMenu, true);
    window.addEventListener('copy', handleCopyOrCut, true);
    window.addEventListener('cut', handleCopyOrCut, true);

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu, true);
      window.removeEventListener('copy', handleCopyOrCut, true);
      window.removeEventListener('cut', handleCopyOrCut, true);
    };
  }, [shouldEnforceProtection, showToast]);

  const studentIdentifier = profile.id === 'guest_device'
    ? 'Гостевой доступ · medlectures.ru'
    : `${profile.name || 'Студент'} (ID: ${profile.id.slice(0, 10)})`;

  return (
    <>
      {/* Toast Notification for Intercepted Actions */}
      {securityToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-short max-w-sm bg-dark/95 text-white p-3.5 rounded-btn shadow-med-float border border-orange/40 flex items-center gap-2.5 text-xs font-mono-med">
          <AlertCircle className="w-4 h-4 text-orange shrink-0" />
          <span className="leading-snug">{securityToast}</span>
        </div>
      )}

      {/* Blur on Blur Overlay */}
      {isWindowBlurred && shouldEnforceProtection && (
        <div 
          onClick={() => setIsWindowBlurred(false)}
          className="fixed inset-0 z-40 backdrop-blur-2xl bg-neutral-900/60 flex items-center justify-center p-4 select-none cursor-pointer animate-fade-in"
          role="alert"
          aria-label="Контент защищён авторским правом"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-card p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-med-float border border-neutral-200"
          >
            <div className="w-14 h-14 rounded-full bg-orange/10 text-orange mx-auto flex items-center justify-center">
              <ShieldAlert className="w-7 h-7 text-orange" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
                Контент защищён авторским правом
              </h3>
              <p className="font-mono-med text-xs text-neutral-500 uppercase tracking-wider">
                {studentIdentifier}
              </p>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Окно браузера не активно. Для продолжения изучения конспекта нажмите в любое место экрана.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsWindowBlurred(false)}
                className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold px-6 py-2.5 min-h-[44px]"
              >
                Вернуться к конспекту
              </button>
            </div>

            <p className="text-[10px] font-mono-med text-neutral-400">
              Статья 146 УК РФ · medlectures.ru
            </p>
          </div>
        </div>
      )}
    </>
  );
};
