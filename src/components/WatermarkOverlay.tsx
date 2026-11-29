import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

interface WatermarkOverlayProps {
  className?: string;
  opacity?: number;
  dark?: boolean;
  alwaysVisible?: boolean;
}

/**
 * Рубеж 2 — Динамические персональные водяные знаки (Dynamic Watermark)
 * Появляется при попытке захвата экрана (PrintScreen, горячие клавиши скриншотов, потеря фокуса/Snipping Tool)
 * и при попытке печати, не загромождая конспект при обычном чтении.
 * Неудаляемый фоновый паттерн с идентификатором студента, email, ID аккаунта и доменом medlectures.ru.
 * Pointer-events: none, user-select: none.
 * Поддерживает адаптацию под светлые и темные фоны (dark={true}).
 */
export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({ 
  className = '',
  opacity,
  dark = false,
  alwaysVisible = false
}) => {
  const { profile } = useApp();
  const [isCaptureActive, setIsCaptureActive] = useState(false);

  // Guests and free-tier visitors NEVER see watermarks — clean, aesthetic reading experience.
  const isProActive = Boolean(
    profile &&
    profile.id !== 'guest_device' &&
    profile.subscriptionTier === 'premium' &&
    (!profile.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt).getTime() > Date.now())
  );
  const isGuest = !isProActive;

  useEffect(() => {
    if (isGuest) return;

    // Detect screenshot shortcuts & window focus changes (Snipping tool / OS screenshot capture)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'PrintScreen' || 
        e.code === 'PrintScreen' || 
        e.keyCode === 44 ||
        // Windows Win+Shift+S or macOS Cmd+Shift+3/4/5
        (e.shiftKey && (e.metaKey || e.ctrlKey))
      ) {
        setIsCaptureActive(true);
        setTimeout(() => setIsCaptureActive(false), 3000);
      }
    };

    const handleBlur = () => {
      // Window blurred during screenshot tool invocation
      setIsCaptureActive(true);
    };

    const handleFocus = () => {
      setIsCaptureActive(false);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyDown, true);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('beforeprint', handleBlur);
    window.addEventListener('afterprint', handleFocus);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyDown, true);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('beforeprint', handleBlur);
      window.removeEventListener('afterprint', handleFocus);
    };
  }, [isGuest]);

  // Never show for guests. For paid students: show strictly upon capture attempt or explicit trigger.
  if (isGuest) {
    return null;
  }

  const shouldShow = alwaysVisible || isCaptureActive;

  if (!shouldShow) {
    return null;
  }

  const effectiveOpacity = opacity !== undefined ? opacity : (dark ? 0.15 : 0.12);
  const fillColor = dark ? '#FFFFFF' : '#1B1B1B';

  const userIdentifier = profile.email || (profile.telegramUsername ? `@${profile.telegramUsername}` : profile.name || profile.id);
  const watermarkText = `${profile.name || 'Студент'} · ${userIdentifier} · ID: ${profile.id} · medlectures.ru · Личный доступ`;

  // Encode text safely for SVG data URI
  const escapedText = watermarkText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="260" viewBox="0 0 520 260">
    <text x="20" y="75" transform="rotate(-24 20 75)" font-family="'JetBrains Mono', monospace, sans-serif" font-size="11" font-weight="600" fill="${fillColor}">${escapedText}</text>
    <text x="280" y="205" transform="rotate(-24 280 205)" font-family="'JetBrains Mono', monospace, sans-serif" font-size="11" font-weight="600" fill="${fillColor}">${escapedText}</text>
  </svg>`;

  const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

  return (
    <div
      className={`pointer-events-none select-none absolute inset-0 z-20 overflow-hidden transition-opacity duration-200 animate-fade-in ${className}`}
      style={{
        backgroundImage: `url("${dataUri}")`,
        backgroundRepeat: 'repeat',
        opacity: effectiveOpacity
      }}
      aria-hidden="true"
    />
  );
};
