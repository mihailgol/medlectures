import React from 'react';
import { ComponentInfo, DomMeta } from './inspectorUtils';
import { Layers, FileCode, Box } from 'lucide-react';

interface ElementInfoCardProps {
  componentInfo: ComponentInfo;
  domMeta: DomMeta;
}

export const ElementInfoCard: React.FC<ElementInfoCardProps> = ({ componentInfo, domMeta }) => {
  return (
    <div className="bg-[#141414] rounded-btn p-3.5 mb-4 text-xs border border-neutral-800 space-y-2.5">
      {/* Component */}
      <div className="flex items-center gap-2">
        <Layers className="w-3.5 h-3.5 text-orange shrink-0" />
        <span className="text-neutral-400 font-medium">Компонент:</span>
        <code className="bg-[#242424] text-orange px-2 py-0.5 rounded font-mono-med text-[11px] font-bold">
          &lt;{componentInfo.componentName}&gt;
        </code>
      </div>

      {/* Component Hierarchy */}
      {componentInfo.chain.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
          <span className="text-neutral-500 text-[10px] uppercase font-mono-med font-semibold shrink-0">
            Иерархия:
          </span>
          <span className="font-mono-med text-[10px] text-neutral-300 truncate">
            {componentInfo.chain.join(' → ')}
          </span>
        </div>
      )}

      {/* Source File */}
      {componentInfo.source && (
        <div className="flex items-center gap-2">
          <FileCode className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="text-neutral-400 font-medium">Файл:</span>
          <code className="bg-[#242424] text-blue-300 px-2 py-0.5 rounded font-mono-med text-[11px]">
            {componentInfo.source}
          </code>
        </div>
      )}

      {/* DOM element & selector */}
      <div className="flex items-start gap-2 pt-1 border-t border-neutral-800/80">
        <Box className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
        <div className="min-w-0 space-y-1">
          <div className="text-neutral-200 font-mono-med text-[11px]">
            &lt;<span className="text-orange">{domMeta.tagName}</span>&gt;{' '}
            {domMeta.text && (
              <span className="text-neutral-400 italic">"{domMeta.text}"</span>
            )}
          </div>
          <div className="text-[10px] font-mono-med text-neutral-400">
            Размеры: <span className="text-neutral-200">{domMeta.dimensions}</span>
            {domMeta.styles.display && (
              <> · display: <span className="text-neutral-300">{domMeta.styles.display}</span></>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
