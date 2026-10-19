import React, { useState, useEffect, useCallback, useRef } from 'react';
import { extractComponentInfo, getDomMeta, isLocalhost, ComponentInfo, DomMeta } from './inspectorUtils';
import { FeedbackModal } from './FeedbackModal';
import { Crosshair } from 'lucide-react';

export const DevInspector: React.FC = () => {
  // Only available on localhost / development environment
  const enabled = isLocalhost();

  const [inspecting, setInspecting] = useState(false);
  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string>('');
  const [selectedData, setSelectedData] = useState<{
    componentInfo: ComponentInfo;
    domMeta: DomMeta;
  } | null>(null);

  const inspectingRef = useRef(inspecting);
  inspectingRef.current = inspecting;

  const handleInspectTarget = useCallback((target: HTMLElement) => {
    if (!target || target.closest('[data-inspector-ui]')) return;
    const componentInfo = extractComponentInfo(target);
    const domMeta = getDomMeta(target);
    setSelectedData({ componentInfo, domMeta });
    setInspecting(false);
    setHoveredRect(null);
  }, []);

  // Global shortcuts: Alt+I to toggle, Alt+Click to instantly inspect, Escape to cancel
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.altKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setInspecting((prev) => !prev);
      }
      if (e.key === 'Escape' && inspectingRef.current) {
        setInspecting(false);
        setHoveredRect(null);
      }
    };

    const handleGlobalClick = (e: MouseEvent) => {
      if (e.altKey) {
        const target = e.target as HTMLElement | null;
        if (target && !target.closest('[data-inspector-ui]')) {
          e.preventDefault();
          e.stopPropagation();
          handleInspectTarget(target);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('click', handleGlobalClick, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleGlobalClick, true);
    };
  }, [enabled, handleInspectTarget]);

  // Active inspecting mouse listeners
  useEffect(() => {
    if (!enabled || !inspecting) {
      setHoveredRect(null);
      return;
    }

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('[data-inspector-ui]')) {
        setHoveredRect(null);
        return;
      }
      const rect = target.getBoundingClientRect();
      const comp = extractComponentInfo(target);
      setHoveredRect(rect);
      setHoveredLabel(`<${comp.componentName}>`);
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('[data-inspector-ui]')) return;
      e.preventDefault();
      e.stopPropagation();
      handleInspectTarget(target);
    };

    window.addEventListener('mouseover', handleMouseOver, true);
    window.addEventListener('click', handleClick, true);
    return () => {
      window.removeEventListener('mouseover', handleMouseOver, true);
      window.removeEventListener('click', handleClick, true);
    };
  }, [enabled, inspecting, handleInspectTarget]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      {/* 1. Element Highlighting Box */}
      {inspecting && hoveredRect && (
        <div
          data-inspector-ui
          style={{
            position: 'fixed',
            left: hoveredRect.left,
            top: hoveredRect.top,
            width: hoveredRect.width,
            height: hoveredRect.height,
            border: '2px solid #F05A0A',
            background: 'rgba(240, 90, 10, 0.12)',
            boxShadow: '0 0 14px rgba(240, 90, 10, 0.45)',
            pointerEvents: 'none',
            zIndex: 999999,
            borderRadius: 6,
            transition: 'all 0.05s ease-out',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: hoveredRect.top < 26 ? 2 : -24,
              left: 0,
              background: '#1B1B1B',
              border: '1px solid #F05A0A',
              color: '#F05A0A',
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 4,
              fontFamily: '"JetBrains Mono", monospace',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
            }}
          >
            {hoveredLabel}
          </span>
        </div>
      )}

      {/* 2. Floating Dev Button at Bottom-Right */}
      <div
        data-inspector-ui
        className="fixed bottom-4 right-4 z-[999990] select-none"
      >
        <button
          onClick={() => setInspecting((p) => !p)}
          title="Инспектор UI MedLectures: кликните по элементу или зажмите Alt+Клик (шорткат: Alt+I)"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-pill text-xs font-mono-med font-bold cursor-pointer transition-all duration-200 shadow-med-soft backdrop-blur-md min-h-[44px] ${
            inspecting
              ? 'bg-orange text-white border-2 border-orange shadow-[0_0_18px_rgba(240,90,10,0.5)]'
              : 'bg-[#1B1B1B]/90 hover:bg-[#252525] text-neutral-300 hover:text-white border border-neutral-700/80 hover:border-orange/60'
          }`}
        >
          <Crosshair className={`w-4 h-4 ${inspecting ? 'text-white animate-spin' : 'text-orange'}`} />
          <span>{inspecting ? 'Выбор элемента (Esc)' : 'Инспектор (Alt+I)'}</span>
        </button>
      </div>

      {/* 3. Feedback Modal on selection */}
      {selectedData && (
        <FeedbackModal
          elementData={selectedData}
          onClose={() => setSelectedData(null)}
        />
      )}
    </>
  );
};

export default DevInspector;
