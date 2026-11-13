import React from 'react';
import { useApp } from '../context/AppContext';

interface WatermarkOverlayProps {
  className?: string;
  opacity?: number;
  dark?: boolean;
}

/**
 * Рубеж 2 — Динамические персональные водяные знаки (Dynamic Watermark)
 * Неудаляемый фоновый паттерн с идентификатором студента, email, ID аккаунта и доменом medlectures.ru.
 * Pointer-events: none, user-select: none.
 * Поддерживает адаптацию под светлые и темные фоны (dark={true}).
 */
export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({ 
  className = '',
  opacity,
  dark = false
}) => {
  const { profile } = useApp();

  const effectiveOpacity = opacity !== undefined ? opacity : (dark ? 0.08 : 0.055);
  const fillColor = dark ? '#FFFFFF' : '#1B1B1B';

  const isGuest = !profile || profile.id === 'guest_device';
  const watermarkText = isGuest
    ? `Гостевой доступ · medlectures.ru · ID: ${profile?.id || 'guest_device'}`
    : `${profile.name || 'Студент'} · ${profile.email || 'medlectures.ru'} · ID: ${profile.id} · medlectures.ru · Личный доступ`;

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
      className={`pointer-events-none select-none absolute inset-0 z-20 overflow-hidden ${className}`}
      style={{
        backgroundImage: `url("${dataUri}")`,
        backgroundRepeat: 'repeat',
        opacity: effectiveOpacity
      }}
      aria-hidden="true"
    />
  );
};
