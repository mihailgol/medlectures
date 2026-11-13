import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  X, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  Minimize, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  List, 
  FileText, 
  AlertCircle, 
  RotateCw, 
  Download, 
  ShieldCheck, 
  Lock,
  ArrowRight
} from 'lucide-react';
import { pdfjsLib } from '../utils/pdfWorker';
import { useApp } from '../context/AppContext';
import { WatermarkOverlay } from './WatermarkOverlay';
import { resolveAssetUrl } from '../utils/assetUrl';
import { cleanFileName } from '../utils/cleanFileName';

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  url: string;
  title: string;
  fileName?: string;
  fileSize?: string;
  isProLocked?: boolean;
}

interface OutlineItem {
  title: string;
  dest: any;
  items?: OutlineItem[];
  pageNumber?: number;
}

interface SearchMatch {
  pageNumber: number;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  isOpen,
  onClose,
  url,
  title,
  fileName,
  fileSize,
  isProLocked = false
}) => {
  const { siteSettings, openPaymentModal, profile } = useApp();

  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [scale, setScale] = useState<number>(1.25);
  const [fitWidth, setFitWidth] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Table of contents / Outline
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [isOutlineOpen, setIsOutlineOpen] = useState<boolean>(false);

  // Search
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState<number>(-1);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // Last page memory toast
  const [resumedPageNotice, setResumedPageNotice] = useState<number | null>(null);

  // Containers
  const modalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const renderedPagesRef = useRef<Set<number>>(new Set());
  const renderTasksRef = useRef<Map<number, any>>(new Map());

  // Resolved safe URL
  const resolvedUrl = useMemoUrl(url);

  function useMemoUrl(rawUrl: string): string {
    if (!rawUrl) return '';
    const resolved = resolveAssetUrl(rawUrl);
    // If relative path without protocol, ensure leading slash or host
    if (resolved.startsWith('http://') || resolved.startsWith('https://') || resolved.startsWith('blob:')) {
      return encodeURI(decodeURI(resolved));
    }
    return resolved;
  }

  // Last read page storage key
  const storageKey = `med_pdf_last_page_${url}`;

  // Reset state when closing / switching URL
  useEffect(() => {
    if (!isOpen) {
      if (pdfDoc) {
        try {
          pdfDoc.destroy();
        } catch {}
      }
      setPdfDoc(null);
      setNumPages(0);
      setCurrentPage(1);
      setPageInput('1');
      setIsLoading(true);
      setLoadingProgress(0);
      setErrorMessage(null);
      setOutline([]);
      setIsOutlineOpen(false);
      setSearchMatches([]);
      setCurrentMatchIndex(-1);
      setIsSearchOpen(false);
      setResumedPageNotice(null);
      renderedPagesRef.current.clear();
      renderTasksRef.current.clear();
    }
  }, [isOpen, url]);

  // Dynamically calculate responsive scale to fit container width without squashing
  const calculateFitScale = useCallback((customPageWidth?: number) => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const horizontalPadding = isMobile ? 24 : 48;
    const containerWidth = scrollContainerRef.current 
      ? scrollContainerRef.current.clientWidth - horizontalPadding 
      : (typeof window !== 'undefined' ? window.innerWidth - horizontalPadding : 595.28);
    const available = Math.max(260, containerWidth);
    const baseWidth = customPageWidth && customPageWidth > 0 ? customPageWidth : 595.28;
    const rawScale = available / baseWidth;
    return +Math.min(2.5, Math.max(0.35, rawScale)).toFixed(2);
  }, []);

  // Load PDF with byte-range streaming support
  const loadPdf = useCallback(async () => {
    if (!isOpen || !resolvedUrl || isProLocked) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadingProgress(10);
    setErrorMessage(null);
    renderedPagesRef.current.clear();
    renderTasksRef.current.clear();

    try {
      const loadingTask = pdfjsLib.getDocument({
        url: resolvedUrl,
        rangeChunkSize: 65536, // 64KB chunk streaming for fast 206 partial response
        disableAutoFetch: false,
        disableStream: false,
        cMapUrl: 'https://unpkg.com/pdfjs-dist@4.10.38/cmaps/',
        cMapPacked: true
      });

      loadingTask.onProgress = (progressData: { loaded: number; total: number }) => {
        if (progressData.total > 0) {
          const pct = Math.min(99, Math.round((progressData.loaded / progressData.total) * 100));
          setLoadingProgress(pct);
        }
      };

      const doc = await loadingTask.promise;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setIsLoading(false);
      setLoadingProgress(100);

      // Extract outline / bookmarks if available
      try {
        const rawOutline = await doc.getOutline();
        if (rawOutline && rawOutline.length > 0) {
          // Resolve destinations to page numbers
          const resolvedItems: OutlineItem[] = [];
          for (const item of rawOutline) {
            let pageNum: number | undefined;
            if (item.dest) {
              try {
                let ref: any = item.dest;
                if (typeof ref === 'string') {
                  ref = await doc.getDestination(ref);
                }
                if (Array.isArray(ref) && ref[0]) {
                  pageNum = (await doc.getPageIndex(ref[0])) + 1;
                }
              } catch {}
            }
            resolvedItems.push({
              title: item.title,
              dest: item.dest,
              pageNumber: pageNum
            });
          }
          setOutline(resolvedItems);
        }
      } catch (err) {
        console.warn('Outline extraction skipped:', err);
      }

      // Dynamically fit to screen width on initial load
      try {
        const firstPage = await doc.getPage(1);
        const unscaledViewport = firstPage.getViewport({ scale: 1.0 });
        const initialScale = calculateFitScale(unscaledViewport.width);
        setScale(initialScale);
        setFitWidth(true);
      } catch {
        setScale(calculateFitScale(595.28));
      }

      // Check last read page from localStorage
      const savedPageStr = localStorage.getItem(storageKey);
      if (savedPageStr) {
        const savedPage = parseInt(savedPageStr, 10);
        if (savedPage > 1 && savedPage <= doc.numPages) {
          setCurrentPage(savedPage);
          setPageInput(String(savedPage));
          setResumedPageNotice(savedPage);
          setTimeout(() => {
            scrollToPage(savedPage, 'auto');
          }, 150);
          setTimeout(() => {
            setResumedPageNotice(null);
          }, 4000);
        }
      }
    } catch (err: any) {
      console.error('Failed to load PDF document:', err);
      setIsLoading(false);
      setErrorMessage(
        'Файл недоступен, попробуйте позже. Возможно, файл перемещён или сервер обновляет раздачу.'
      );
    }
  }, [isOpen, resolvedUrl, isProLocked, storageKey, calculateFitScale]);

  useEffect(() => {
    if (isOpen) {
      loadPdf();
    }
  }, [isOpen, loadPdf]);

  // Re-adjust scale on window resize if fitWidth mode is active
  useEffect(() => {
    if (!isOpen || !fitWidth) return;
    const handleResize = () => {
      const newScale = calculateFitScale();
      setScale(newScale);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen, fitWidth, calculateFitScale]);

  // Scroll to a specific page
  const scrollToPage = useCallback((targetPage: number, behavior: ScrollBehavior = 'smooth') => {
    if (targetPage < 1 || targetPage > numPages) return;
    const el = pageRefs.current.get(targetPage);
    if (el && scrollContainerRef.current) {
      el.scrollIntoView({ behavior, block: 'start' });
    }
    setCurrentPage(targetPage);
    setPageInput(String(targetPage));
    try {
      localStorage.setItem(storageKey, String(targetPage));
    } catch {}
  }, [numPages, storageKey]);

  // Track active page via scroll position
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current || numPages === 0) return;
    const containerTop = scrollContainerRef.current.scrollTop;
    const offset = 180; // Top header offset

    let closestPage = 1;
    let minDistance = Infinity;

    pageRefs.current.forEach((el, pageNum) => {
      const top = el.offsetTop;
      const distance = Math.abs(top - containerTop - offset);
      if (distance < minDistance) {
        minDistance = distance;
        closestPage = pageNum;
      }
    });

    if (closestPage !== currentPage) {
      setCurrentPage(closestPage);
      setPageInput(String(closestPage));
      try {
        localStorage.setItem(storageKey, String(closestPage));
      } catch {}
    }
  }, [numPages, currentPage, storageKey]);

  // Page input submission
  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(pageInput, 10);
    if (!isNaN(p) && p >= 1 && p <= numPages) {
      scrollToPage(p);
    } else {
      setPageInput(String(currentPage));
    }
  };

  // Zoom controls
  const handleZoomIn = () => {
    setFitWidth(false);
    setScale(prev => Math.min(3.0, +(prev + 0.15).toFixed(2)));
  };

  const handleZoomOut = () => {
    setFitWidth(false);
    setScale(prev => Math.max(0.35, +(prev - 0.15).toFixed(2)));
  };

  const handleZoomFitWidth = () => {
    setFitWidth(true);
    const newScale = calculateFitScale();
    setScale(newScale);
  };

  const handleZoom100 = () => {
    setFitWidth(false);
    setScale(1.0);
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!modalRef.current) return;
    if (!document.fullscreenElement) {
      modalRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Text search implementation
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim().toLowerCase();
    if (!query || !pdfDoc) {
      setSearchMatches([]);
      setCurrentMatchIndex(-1);
      return;
    }

    setIsSearching(true);
    const matches: SearchMatch[] = [];

    try {
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const textContent = await page.getTextContent();
        const text = textContent.items
          .map((item: any) => item.str || '')
          .join(' ')
          .toLowerCase();

        if (text.includes(query)) {
          matches.push({ pageNumber: p });
        }
      }

      setSearchMatches(matches);
      if (matches.length > 0) {
        setCurrentMatchIndex(0);
        scrollToPage(matches[0].pageNumber);
      } else {
        setCurrentMatchIndex(-1);
      }
    } catch (err) {
      console.warn('Search execution failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const goToNextMatch = () => {
    if (searchMatches.length === 0) return;
    const nextIdx = (currentMatchIndex + 1) % searchMatches.length;
    setCurrentMatchIndex(nextIdx);
    scrollToPage(searchMatches[nextIdx].pageNumber);
  };

  const goToPrevMatch = () => {
    if (searchMatches.length === 0) return;
    const prevIdx = (currentMatchIndex - 1 + searchMatches.length) % searchMatches.length;
    setCurrentMatchIndex(prevIdx);
    scrollToPage(searchMatches[prevIdx].pageNumber);
  };

  // Download action if permitted
  const handleDownload = () => {
    if (!siteSettings?.allowDownloads) return;
    const a = document.createElement('a');
    a.href = resolvedUrl;
    a.download = cleanFileName(fileName || 'medlectures-document.pdf');
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (currentPage < numPages) scrollToPage(currentPage + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (currentPage > 1) scrollToPage(currentPage - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToPage(1);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToPage(numPages);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentPage, numPages, scrollToPage, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Просмотрщик PDF"
      className="fixed inset-0 z-50 flex flex-col bg-[#141414] text-white select-none overflow-hidden"
      onContextMenu={e => e.preventDefault()}
    >
      {/* 1. TOP HEADER TOOLBAR */}
      <header className="h-14 sm:h-16 bg-[#1B1B1B] border-b border-neutral-800 px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-30 shadow-md">
        {/* Left: Document details and Outline drawer toggle */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-btn bg-[#262626] border border-neutral-700/60 flex items-center justify-center text-orange shrink-0">
            <FileText className="w-4 h-4 text-orange" />
          </div>

          <div className="min-w-0 pr-1">
            <h2 className="text-xs sm:text-sm font-semibold text-white truncate max-w-[180px] sm:max-w-xs md:max-w-md lg:max-w-lg leading-tight" title={title}>
              {cleanFileName(title || 'Документ')}
            </h2>
            <div className="font-mono-med text-[10px] sm:text-[11px] text-neutral-400 truncate flex items-center gap-1.5 mt-0.5">
              {fileName && <span>{cleanFileName(fileName)}</span>}
              {fileSize && (
                <>
                  <span className="text-neutral-600">·</span>
                  <span>{fileSize}</span>
                </>
              )}
              {numPages > 0 && (
                <>
                  <span className="text-neutral-600">·</span>
                  <span className="text-neutral-300 font-semibold">{numPages} стр.</span>
                </>
              )}
            </div>
          </div>

          {/* Outline / Table of Contents Button (if outline exists) */}
          {outline.length > 0 && (
            <button
              type="button"
              onClick={() => setIsOutlineOpen(prev => !prev)}
              className={`p-2 rounded-btn border text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                isOutlineOpen 
                  ? 'bg-orange text-white border-orange' 
                  : 'bg-[#262626] text-neutral-300 hover:text-white border-neutral-700'
              }`}
              title="Оглавление документа"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden md:inline font-mono-med">Оглавление</span>
            </button>
          )}
        </div>

        {/* Center: Page Navigation & Zoom controls (desktop & tablets) */}
        {!isProLocked && numPages > 0 && (
          <div className="hidden sm:flex items-center gap-2">
            {/* Page Navigation */}
            <div className="flex items-center bg-[#262626] border border-neutral-700 rounded-btn px-1 py-0.5">
              <button
                type="button"
                onClick={() => scrollToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                className="p-1.5 rounded hover:bg-[#333] text-neutral-300 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                title="Предыдущая страница"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <form onSubmit={handlePageInputSubmit} className="flex items-center font-mono-med text-xs px-1">
                <input
                  type="text"
                  value={pageInput}
                  onChange={e => setPageInput(e.target.value)}
                  onBlur={() => setPageInput(String(currentPage))}
                  className="w-10 text-center bg-[#1A1A1A] border border-neutral-700 rounded text-white py-0.5 px-1 focus:outline-none focus:border-orange font-semibold"
                />
                <span className="text-neutral-400 mx-1.5">/</span>
                <span className="text-neutral-400 font-semibold">{numPages}</span>
              </form>

              <button
                type="button"
                onClick={() => scrollToPage(currentPage + 1)}
                disabled={currentPage >= numPages}
                className="p-1.5 rounded hover:bg-[#333] text-neutral-300 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                title="Следующая страница"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center bg-[#262626] border border-neutral-700 rounded-btn px-1 py-0.5">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={scale <= 0.6}
                className="p-1.5 rounded hover:bg-[#333] text-neutral-300 hover:text-white disabled:opacity-30 cursor-pointer"
                title="Уменьшить масштаб"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleZoom100}
                className="px-2 py-0.5 text-xs font-mono-med font-semibold text-neutral-300 hover:text-white"
                title="Масштаб 100%"
              >
                {Math.round(scale * 100)}%
              </button>

              <button
                type="button"
                onClick={handleZoomIn}
                disabled={scale >= 3.0}
                className="p-1.5 rounded hover:bg-[#333] text-neutral-300 hover:text-white disabled:opacity-30 cursor-pointer"
                title="Увеличить масштаб"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleZoomFitWidth}
                className={`text-[11px] font-mono-med px-2 py-1 rounded transition-colors cursor-pointer ${
                  fitWidth ? 'bg-orange/20 text-orange font-bold' : 'text-neutral-400 hover:text-white'
                }`}
                title="Вписать по ширине окна"
              >
                По ширине
              </button>
            </div>
          </div>
        )}

        {/* Right: Search, Download (if allowed), Fullscreen, Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isProLocked && numPages > 0 && (
            <>
              {/* Search Toggle */}
              <button
                type="button"
                onClick={() => setIsSearchOpen(prev => !prev)}
                className={`p-2 rounded-btn border text-neutral-300 hover:text-white transition-colors cursor-pointer ${
                  isSearchOpen ? 'bg-orange text-white border-orange' : 'bg-[#262626] border-neutral-700'
                }`}
                title="Поиск по тексту (Ctrl+F)"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Download button strictly when permitted by Admin siteSettings */}
              {siteSettings?.allowDownloads && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="p-2 rounded-btn bg-[#262626] border border-neutral-700 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                  title="Скачать оригинал PDF"
                >
                  <Download className="w-4 h-4" />
                </button>
              )}

              {/* Fullscreen Button */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2 rounded-btn bg-[#262626] border border-neutral-700 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer hidden md:flex items-center justify-center"
                title={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </>
          )}

          {/* Close Modal Button */}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-btn bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer"
            title="Закрыть просмотрщик (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* 2. SEARCH BAR (COLLAPSIBLE) */}
      {isSearchOpen && (
        <div className="bg-[#212121] border-b border-neutral-800 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 z-20">
          <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Поиск слова или термина в документе..."
                className="w-full bg-[#181818] border border-neutral-700 rounded-btn pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-orange font-sans"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold px-3 py-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSearching ? 'Поиск...' : 'Найти'}
            </button>
          </form>

          {/* Matches navigation */}
          {searchMatches.length > 0 ? (
            <div className="flex items-center gap-2 font-mono-med text-xs text-neutral-300">
              <span>
                {currentMatchIndex + 1} из {searchMatches.length} совпадений
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goToPrevMatch}
                  className="p-1 rounded bg-[#333] hover:bg-neutral-600 text-white cursor-pointer"
                  title="Предыдущее совпадение"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={goToNextMatch}
                  className="p-1 rounded bg-[#333] hover:bg-neutral-600 text-white cursor-pointer"
                  title="Следующее совпадение"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            searchQuery.trim() && !isSearching && (
              <span className="font-mono-med text-xs text-neutral-400">Ничего не найдено</span>
            )
          )}

          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="p-1.5 text-neutral-400 hover:text-white rounded cursor-pointer"
            title="Закрыть поиск"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. RESUMED LAST-PAGE TOAST NOTIFICATION */}
      {resumedPageNotice && (
        <div className="absolute top-20 right-4 z-40 bg-orange/90 backdrop-blur-md text-white px-4 py-2 rounded-btn shadow-lg font-mono-med text-xs flex items-center gap-2 animate-fade-in">
          <FileText className="w-4 h-4" />
          <span>Продолжаем чтение с {resumedPageNotice}-й страницы</span>
        </div>
      )}

      {/* 4. MAIN VIEWER WORKSPACE: OUTLINE DRAWER + PDF CANVAS LIST */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Table of Contents Drawer (Collapsible) */}
        {isOutlineOpen && outline.length > 0 && (
          <aside className="w-64 sm:w-72 bg-[#1B1B1B] border-r border-neutral-800 flex flex-col z-20 shrink-0">
            <div className="p-3 border-b border-neutral-800 flex items-center justify-between">
              <span className="font-mono-med text-xs font-bold uppercase tracking-wider text-neutral-400">
                Оглавление ({outline.length})
              </span>
              <button
                type="button"
                onClick={() => setIsOutlineOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {outline.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (item.pageNumber) {
                      scrollToPage(item.pageNumber);
                      if (window.innerWidth < 640) setIsOutlineOpen(false);
                    }
                  }}
                  className="w-full text-left p-2 rounded hover:bg-[#282828] text-xs text-neutral-300 hover:text-white flex items-center justify-between group transition-colors cursor-pointer"
                >
                  <span className="truncate pr-2">{item.title}</span>
                  {item.pageNumber && (
                    <span className="font-mono-med text-[10px] text-neutral-500 group-hover:text-orange">
                      стр. {item.pageNumber}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Scrollable Document Area */}
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overflow-x-auto p-3 sm:p-6 md:p-8 flex flex-col items-center bg-[#141414] relative scroll-smooth"
        >
          {/* Dynamic Watermark Overlay (Protective layer across pages) */}
          <WatermarkOverlay dark={true} opacity={0.065} className="z-10" />

          {/* Pro Paywall State */}
          {isProLocked && (
            <div className="my-auto max-w-md w-full bg-[#1F1F1F] border border-neutral-800 rounded-card p-6 sm:p-8 text-center space-y-4 shadow-xl z-20">
              <div className="w-14 h-14 rounded-full bg-orange/10 border border-orange/20 text-orange flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="font-serif-med text-lg sm:text-xl font-bold text-white">
                Материал доступен по подписке Pro
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                Полный банк экзаменационных билетов, разборы ситуационных задач и конспекты доступны студентам с активным тарифом <strong>MedLectures Pro</strong>.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openPaymentModal('year');
                  }}
                  className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold py-2.5 px-6 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Оформить тариф Pro</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-pill bg-[#2B2B2B] hover:bg-neutral-700 text-neutral-300 text-xs sm:text-sm font-medium py-2.5 px-4 cursor-pointer"
                >
                  Закрыть
                </button>
              </div>
            </div>
          )}

          {/* Loading Indicator */}
          {!isProLocked && isLoading && (
            <div className="my-auto max-w-sm w-full bg-[#1F1F1F] border border-neutral-800 rounded-card p-6 text-center space-y-4 shadow-xl z-20">
              <div className="w-12 h-12 rounded-full border-2 border-orange/30 border-t-orange animate-spin mx-auto" />
              <div>
                <h4 className="font-semibold text-sm text-white">Загрузка PDF-документа...</h4>
                <p className="font-mono-med text-xs text-neutral-400 mt-1">
                  Подготовка страниц и потоковая буферизация
                </p>
              </div>
              {/* Progress bar */}
              <div className="w-full bg-[#2A2A2A] h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-orange h-full transition-all duration-300 ease-out"
                  style={{ width: `${Math.max(5, loadingProgress)}%` }}
                />
              </div>
            </div>
          )}

          {/* Error State */}
          {!isProLocked && errorMessage && (
            <div className="my-auto max-w-md w-full bg-[#1F1F1F] border border-red-500/30 rounded-card p-6 text-center space-y-4 shadow-xl z-20">
              <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="font-serif-med text-base sm:text-lg font-bold text-white">
                {errorMessage}
              </h4>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Проверьте подключение к интернету или обратитесь к куратору курса.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => loadPdf()}
                  className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold py-2 px-4 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Повторить попытку</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-pill bg-[#2B2B2B] hover:bg-neutral-700 text-neutral-300 text-xs py-2 px-4 cursor-pointer"
                >
                  Закрыть
                </button>
              </div>
            </div>
          )}

          {/* Continuous Multi-Page Render List */}
          {!isProLocked && !isLoading && !errorMessage && pdfDoc && numPages > 0 && (
            <div className="space-y-4 sm:space-y-6 flex flex-col items-center w-full z-15">
              {Array.from({ length: numPages }, (_, i) => i + 1).map(pageNumber => (
                <PdfSinglePage
                  key={pageNumber}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNumber}
                  scale={scale}
                  onRef={(el) => {
                    if (el) {
                      pageRefs.current.set(pageNumber, el);
                    } else {
                      pageRefs.current.delete(pageNumber);
                    }
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5. MOBILE BOTTOM TOOLBAR (COMPACT CONTROLS ON PHONES) */}
      {!isProLocked && numPages > 0 && (
        <div className="sm:hidden h-12 bg-[#1B1B1B] border-t border-neutral-800 px-3 flex items-center justify-between z-30 shrink-0">
          {/* Prev / Page / Next */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1.5 rounded bg-[#262626] disabled:opacity-30 text-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono-med text-xs text-white">
              {currentPage} / {numPages}
            </span>
            <button
              type="button"
              onClick={() => scrollToPage(currentPage + 1)}
              disabled={currentPage >= numPages}
              className="p-1.5 rounded bg-[#262626] disabled:opacity-30 text-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Zoom controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1.5 rounded bg-[#262626] text-white"
              title="Уменьшить"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono-med text-xs text-neutral-300 px-1">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1.5 rounded bg-[#262626] text-white"
              title="Увеличить"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Lazy-rendered single PDF page component.
 * Uses IntersectionObserver so only pages in or near viewport are rendered into canvas,
 * maintaining high performance on 50+ page textbooks and mobile devices.
 */
interface PdfSinglePageProps {
  pdfDoc: any;
  pageNumber: number;
  scale: number;
  onRef: (el: HTMLDivElement | null) => void;
}

const PdfSinglePage: React.FC<PdfSinglePageProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  onRef
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const [isVisible, setIsVisible] = useState<boolean>(pageNumber <= 2);
  const [isRendered, setIsRendered] = useState<boolean>(false);
  const [pageDims, setPageDims] = useState<{ width: number; height: number }>({ width: 595, height: 842 });

  // Observe visibility
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      {
        rootMargin: '600px 0px 600px 0px', // Pre-render 600px ahead of scroll
        threshold: 0.01
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Render canvas when visible or scale changes
  useEffect(() => {
    if (!isVisible || !pdfDoc) return;

    let isCancelled = false;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (isCancelled) return;

        const viewport = page.getViewport({ scale });
        setPageDims({ width: viewport.width, height: viewport.height });

        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d', { alpha: false });
        if (!context) return;

        // Support Retina / High-DPI screens without distorting aspect ratio
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);

        // Pre-fill pure white background to prevent transparent black background bleed
        context.fillStyle = '#FFFFFF';
        context.fillRect(0, 0, canvas.width, canvas.height);

        // Cancel existing render if running
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {}
        }

        const renderContext = {
          canvasContext: context,
          viewport,
          transform: pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : null
        };

        const task = page.render(renderContext);
        renderTaskRef.current = task;
        await task.promise;

        if (!isCancelled) {
          setIsRendered(true);
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn(`Render error on page ${pageNumber}:`, err);
        }
      }
    };

    render();

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {}
      }
    };
  }, [isVisible, pdfDoc, pageNumber, scale]);

  return (
    <div
      ref={(el) => {
        containerRef.current = el;
        onRef(el);
      }}
      data-page-number={pageNumber}
      className="relative bg-white rounded-sm shadow-xl overflow-hidden transition-all duration-150 mx-auto select-none"
      style={{
        width: `${Math.round(pageDims.width)}px`,
        maxWidth: '100%',
        aspectRatio: `${pageDims.width} / ${pageDims.height}`,
      }}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full object-contain pointer-events-none"
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          backgroundColor: '#FFFFFF',
        }}
      />

      {/* Page number badge */}
      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[10px] font-mono-med text-neutral-300 pointer-events-none select-none">
        {pageNumber}
      </div>

      {/* Placeholder spinner until rendered */}
      {!isRendered && (
        <div className="absolute inset-0 flex items-center justify-center bg-white text-neutral-400">
          <div className="w-8 h-8 rounded-full border-2 border-orange/40 border-t-orange animate-spin" />
        </div>
      )}
    </div>
  );
};
