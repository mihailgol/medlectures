/**
 * Утилиты инспектора элементов UI для Antigravity (по аналогии с проектом MedSim)
 */

export interface ComponentInfo {
  componentName: string;
  chain: string[];
  source: string | null;
}

export interface DomMeta {
  tagName: string;
  text: string;
  selector: string;
  dimensions: string;
  styles: {
    display: string;
    position: string;
    padding: string;
    margin: string;
    color: string;
    background: string;
    fontSize: string;
    borderRadius: string;
    overflow: string;
  };
}

export const isLocalhost = (): boolean => {
  if (typeof window === 'undefined') return false;
  const hostname = window.location.hostname;
  const isLocal = (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname.endsWith('.localhost') ||
    Boolean((import.meta as any)?.env?.DEV)
  );
  if (isLocal) return true;
  // In production, only allow if authenticated admin token is present in sessionStorage
  if (window.location.search.includes('inspector=true')) {
    try {
      return Boolean(sessionStorage.getItem('med_admin_token'));
    } catch {
      return false;
    }
  }
  return false;
};

export function getReactFiber(node: any): any {
  if (!node) return null;
  const key = Object.keys(node).find(
    (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
  );
  return key ? node[key] : null;
}

export function cleanSourcePath(rawPath?: string): string {
  if (!rawPath) return '';
  const srcIdx = rawPath.indexOf('/src/');
  if (srcIdx !== -1) return rawPath.slice(srcIdx + 1);
  const backslashIdx = rawPath.indexOf('\\src\\');
  if (backslashIdx !== -1) return rawPath.slice(backslashIdx + 1).replace(/\\/g, '/');
  return rawPath;
}

export function extractComponentInfo(node: HTMLElement): ComponentInfo {
  let fiber = getReactFiber(node);
  const chain: string[] = [];
  let source: { file: string; line: number; col?: number } | null = null;
  let primaryComponent = '';

  while (fiber) {
    const isComponent = typeof fiber.type === 'function' || typeof fiber.type === 'object';
    const name = fiber.type?.displayName || fiber.type?.name || '';

    if (isComponent && name && !['Suspense', 'ErrorBoundary', 'Fragment'].includes(name)) {
      if (!primaryComponent) primaryComponent = name;
      if (!chain.includes(name)) chain.push(name);
    }

    if (!source && fiber._debugSource) {
      source = {
        file: cleanSourcePath(fiber._debugSource.fileName),
        line: fiber._debugSource.lineNumber,
        col: fiber._debugSource.columnNumber,
      };
    }

    fiber = fiber.return;
  }

  return {
    componentName: primaryComponent || node.tagName.toLowerCase(),
    chain: chain.slice(0, 5),
    source: source ? `${source.file}:${source.line}` : null,
  };
}

export function getDomMeta(node: HTMLElement): DomMeta {
  const rect = node.getBoundingClientRect();
  const computed = window.getComputedStyle(node);
  const rawText = (node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ');

  const idPart = node.id ? `#${node.id}` : '';
  const classPart = node.className && typeof node.className === 'string'
    ? `.${node.className.trim().split(/\s+/).slice(0, 2).join('.')}`
    : '';
  const selector = `${node.tagName.toLowerCase()}${idPart}${classPart}`;

  return {
    tagName: node.tagName.toLowerCase(),
    text: rawText.length > 60 ? `${rawText.slice(0, 57)}...` : rawText,
    selector,
    dimensions: `${Math.round(rect.width)} × ${Math.round(rect.height)} px`,
    styles: {
      display: computed.display,
      position: computed.position,
      padding: computed.padding,
      margin: computed.margin,
      color: computed.color,
      background: computed.backgroundColor,
      fontSize: computed.fontSize,
      borderRadius: computed.borderRadius,
      overflow: computed.overflow,
    },
  };
}

export function buildMarkdownReport({
  componentInfo,
  domMeta,
  userComment,
}: {
  componentInfo: ComponentInfo;
  domMeta: DomMeta;
  userComment?: string;
}): string {
  const lines = [
    '### [UI Inspector] Отчёт об элементе UI (MedLectures)',
    `- **Файл и строка:** ${componentInfo.source ? `\`${componentInfo.source}\`` : 'Определяется в React DevTools'}`,
    `- **Компонент:** \`<${componentInfo.componentName}>\``,
  ];

  if (componentInfo.chain.length > 1) {
    lines.push(`- **Иерархия:** \`${componentInfo.chain.join(' → ')}\``);
  }

  lines.push(
    `- **DOM-элемент:** \`<${domMeta.tagName}>\` ${domMeta.text ? `("${domMeta.text}")` : ''}`,
    `- **Селектор:** \`${domMeta.selector}\``,
    `- **Размеры:** \`${domMeta.dimensions}\` | \`display: ${domMeta.styles.display}\` | \`color: ${domMeta.styles.color}\``,
    ''
  );

  lines.push(
    '**Что нужно исправить:**',
    `> ${userComment && userComment.trim() ? userComment.trim() : 'Элемент выбран для визуальной или логической доработки.'}`,
    ''
  );

  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  }
}
