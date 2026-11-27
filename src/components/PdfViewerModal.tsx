import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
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
  ArrowRight,
  Highlighter,
  StickyNote,
  PenTool,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Check,
  Cloud,
  CloudOff,
  MousePointer,
  Edit3
} from 'lucide-react';
import { pdfjsLib } from '../utils/pdfWorker';
import { useApp } from '../context/AppContext';
import { WatermarkOverlay } from './WatermarkOverlay';
import { resolveAssetUrl } from '../utils/assetUrl';
import { cleanFileName } from '../utils/cleanFileName';

export type AnnotationTool = 'cursor' | 'highlight' | 'note' | 'drawing' | 'eraser';

export interface AnnotationItem {
  id: string;
  userId?: string;
  documentId: string;
  documentVersion?: number | string;
  pageNumber: number;
  type: 'highlight' | 'note' | 'drawing';
  color: string;
  coordinates?: { x: number; y: number; width: number; height: number }; // normalized [0..1]
  text?: string;
  points?: Array<{ x: number; y: number }>; // normalized [0..1]
  strokeWidth?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const ANNOTATION_COLORS = [
  { id: 'yellow', label: 'Жёлтый', hex: '#FEF08A', dot: '#FACC15', bg: '#FEF9C3' },
  { id: 'green', label: 'Зелёный', hex: '#BBF7D0', dot: '#4ADE80', bg: '#DCFCE7' },
  { id: 'blue', label: 'Синий', hex: '#BAE6FD', dot: '#38BDF8', bg: '#E0F2FE' },
  { id: 'pink', label: 'Розовый', hex: '#FBCFE8', dot: '#F472B6', bg: '#FCE7F3' },
  { id: 'orange', label: 'Оранжевый', hex: '#FED7AA', dot: '#FB923C', bg: '#FFEDD5' }
];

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
  const { siteSettings, openPaymentModal, profile, authToken, isAdmin, setIsProfileOpen, setProfileModalTab } = useApp();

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

  // Annotations State
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([]);
  const [activeTool, setActiveTool] = useState<AnnotationTool>('cursor');
  const [activeColor, setActiveColor] = useState<string>('#FEF08A');
  const [activeStrokeWidth, setActiveStrokeWidth] = useState<number>(3);
  const [isWritingMode, setIsWritingMode] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'offline' | 'error'>('saved');
  const [undoStack, setUndoStack] = useState<AnnotationItem[][]>([]);
  const [redoStack, setRedoStack] = useState<AnnotationItem[][]>([]);
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [docVersionWarning, setDocVersionWarning] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);

  // Active stroke / highlight in progress across pages
  const [activeAnnotationPage, setActiveAnnotationPage] = useState<number | null>(null);

  // Containers
  const modalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const renderedPagesRef = useRef<Set<number>>(new Set());
  const renderTasksRef = useRef<Map<number, any>>(new Map());

  // Determine active session/admin token for protected PDF streaming
  const sessionToken = useMemo(() => {
    if (authToken) return authToken;
    if (isAdmin && typeof sessionStorage !== 'undefined') {
      const adminTok = sessionStorage.getItem('med_admin_token');
      if (adminTok) return adminTok;
    }
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('med_auth_token');
      if (stored) return stored;
    }
    return null;
  }, [authToken, isAdmin]);

  // Clean document identifier for notes persistence
  const cleanDocId = useMemo(() => {
    return cleanFileName(url);
  }, [url]);

  // Load user annotations from server & offline localStorage
  useEffect(() => {
    if (!isOpen || !cleanDocId || !sessionToken) return;

    let isMounted = true;

    // Load from local storage immediately for zero-delay instant rendering
    const localKey = `med_notes_${cleanDocId}`;
    try {
      const stored = localStorage.getItem(localKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAnnotations(parsed);
        }
      }
    } catch {}

    // Fetch from server
    const fetchServerNotes = async () => {
      try {
        const res = await fetch(`/api/annotations?documentId=${encodeURIComponent(cleanDocId)}`, {
          headers: {
            Authorization: `Bearer ${sessionToken}`
          }
        });
        if (!res.ok) return;
        const json = await res.json();
        if (isMounted && json.success && Array.isArray(json.annotations)) {
          setAnnotations(json.annotations);
          localStorage.setItem(localKey, JSON.stringify(json.annotations));
          setSaveStatus('saved');
          // Check version mismatch
          const prevVersion = localStorage.getItem(`med_doc_ver_${cleanDocId}`);
          if (prevVersion && json.documentVersion && String(prevVersion) !== String(json.documentVersion)) {
            setDocVersionWarning('Документ обновлён, положение пометок могло измениться.');
          }
          if (json.documentVersion) {
            localStorage.setItem(`med_doc_ver_${cleanDocId}`, String(json.documentVersion));
          }
        }
      } catch (e) {
        console.warn('[Annotations Offline Load Warning]', e);
        if (isMounted) setSaveStatus('offline');
      }
    };

    fetchServerNotes();

    return () => {
      isMounted = false;
    };
  }, [isOpen, cleanDocId, sessionToken]);

  // Debounced auto-save (1.5s)
  const saveTimeoutRef = useRef<any>(null);

  const saveAnnotationsToServer = useCallback(async (currentNotes: AnnotationItem[]) => {
    if (!cleanDocId || !sessionToken) return;
    setSaveStatus('saving');
    try {
      const res = await fetch('/api/annotations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          documentId: cleanDocId,
          annotations: currentNotes
        })
      });
      if (res.ok) {
        setSaveStatus('saved');
      } else {
        setSaveStatus('offline');
      }
    } catch (e) {
      setSaveStatus('offline');
    }
  }, [cleanDocId, sessionToken]);

  const scheduleSave = useCallback((newNotes: AnnotationItem[]) => {
    try {
      localStorage.setItem(`med_notes_${cleanDocId}`, JSON.stringify(newNotes));
    } catch {}

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    setSaveStatus('saving');
    saveTimeoutRef.current = setTimeout(() => {
      saveAnnotationsToServer(newNotes);
    }, 1500);
  }, [cleanDocId, saveAnnotationsToServer]);

  // Online listener to retry pending save
  useEffect(() => {
    const handleOnline = () => {
      if (saveStatus === 'offline') {
        saveAnnotationsToServer(annotations);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [annotations, saveStatus, saveAnnotationsToServer]);

  // History & Mutation helpers
  const updateAnnotationsWithHistory = useCallback((updater: (prev: AnnotationItem[]) => AnnotationItem[]) => {
    setAnnotations(prev => {
      const next = updater(prev);
      setUndoStack(u => [...u.slice(-30), prev]);
      setRedoStack([]);
      scheduleSave(next);
      return next;
    });
  }, [scheduleSave]);

  const handleUndo = useCallback(() => {
    setUndoStack(u => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      const remainingUndo = u.slice(0, -1);
      setAnnotations(curr => {
        setRedoStack(r => [...r, curr]);
        scheduleSave(previous);
        return previous;
      });
      return remainingUndo;
    });
  }, [scheduleSave]);

  const handleRedo = useCallback(() => {
    setRedoStack(r => {
      if (r.length === 0) return r;
      const nextState = r[r.length - 1];
      const remainingRedo = r.slice(0, -1);
      setAnnotations(curr => {
        setUndoStack(u => [...u, curr]);
        scheduleSave(nextState);
        return nextState;
      });
      return remainingRedo;
    });
  }, [scheduleSave]);

  const handleAddAnnotation = useCallback((item: AnnotationItem) => {
    updateAnnotationsWithHistory(prev => [...prev, item]);
  }, [updateAnnotationsWithHistory]);

  const handleUpdateAnnotation = useCallback((item: AnnotationItem) => {
    updateAnnotationsWithHistory(prev => prev.map(a => a.id === item.id ? item : a));
  }, [updateAnnotationsWithHistory]);

  const handleDeleteAnnotation = useCallback((id: string) => {
    updateAnnotationsWithHistory(prev => prev.filter(a => a.id !== id));
  }, [updateAnnotationsWithHistory]);

  const handleClearAllNotes = useCallback(async () => {
    if (!cleanDocId || !sessionToken) return;
    setUndoStack(u => [...u, annotations]);
    setAnnotations([]);
    try {
      localStorage.removeItem(`med_notes_${cleanDocId}`);
      await fetch(`/api/annotations?documentId=${encodeURIComponent(cleanDocId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` }
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('offline');
    }
    setShowClearConfirm(false);
  }, [cleanDocId, sessionToken, annotations]);

  // Resolved safe URL with embedded auth query token if authenticated
  const resolvedUrl = useMemo(() => {
    if (!url) return '';
    let resolved = resolveAssetUrl(url);
    if (resolved.startsWith('http://') || resolved.startsWith('https://') || resolved.startsWith('blob:')) {
      resolved = encodeURI(decodeURI(resolved));
    }
    if (sessionToken && !resolved.includes('token=')) {
      const sep = resolved.includes('?') ? '&' : '?';
      resolved = `${resolved}${sep}token=${encodeURIComponent(sessionToken)}`;
    }
    return resolved;
  }, [url, sessionToken]);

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

    if (!sessionToken) {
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
        httpHeaders: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {},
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
  }, [isOpen, resolvedUrl, isProLocked, sessionToken, storageKey, calculateFitScale]);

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

      {/* DOCUMENT VERSION MISMATCH WARNING */}
      {docVersionWarning && (
        <div className="bg-amber-950/80 border-b border-amber-800/60 px-4 py-2 flex items-center justify-between text-xs text-amber-200 z-20">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{docVersionWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setDocVersionWarning(null)}
            className="text-amber-400 hover:text-white ml-2 p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ANNOTATIONS SUB-TOOLBAR */}
      {!isProLocked && numPages > 0 && (
        <div className="bg-[#212121] border-b border-neutral-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 z-20 text-xs">
          {/* Left: Tool Selection */}
          <div className="flex items-center space-x-1">
            <button
              type="button"
              onClick={() => { setActiveTool('cursor'); }}
              className={`p-1.5 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer ${
                activeTool === 'cursor' ? 'bg-[#333] text-white font-bold' : 'text-neutral-400 hover:text-white hover:bg-[#2A2A2A]'
              }`}
              title="Режим просмотра и прокрутки"
            >
              <MousePointer className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[11px]">Просмотр</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTool('highlight'); setIsWritingMode(true); }}
              className={`p-1.5 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer ${
                activeTool === 'highlight' ? 'bg-orange/20 text-orange border border-orange/40 font-bold' : 'text-neutral-400 hover:text-white hover:bg-[#2A2A2A]'
              }`}
              title="Маркер (выделение цветом)"
            >
              <Highlighter className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[11px]">Маркер</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTool('note'); setIsWritingMode(true); }}
              className={`p-1.5 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer ${
                activeTool === 'note' ? 'bg-orange/20 text-orange border border-orange/40 font-bold' : 'text-neutral-400 hover:text-white hover:bg-[#2A2A2A]'
              }`}
              title="Заметка (стикер на странице)"
            >
              <StickyNote className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[11px]">Заметка</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTool('drawing'); setIsWritingMode(true); }}
              className={`p-1.5 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer ${
                activeTool === 'drawing' ? 'bg-orange/20 text-orange border border-orange/40 font-bold' : 'text-neutral-400 hover:text-white hover:bg-[#2A2A2A]'
              }`}
              title="Рисование пальцем или стилусом"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[11px]">Рисовать</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTool('eraser'); setIsWritingMode(true); }}
              className={`p-1.5 rounded-lg flex items-center space-x-1.5 transition-colors cursor-pointer ${
                activeTool === 'eraser' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 font-bold' : 'text-neutral-400 hover:text-white hover:bg-[#2A2A2A]'
              }`}
              title="Ластик (нажмите на пометку для удаления)"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[11px]">Ластик</span>
            </button>
          </div>

          {/* Center: Color Palette & Stroke Width */}
          <div className="flex items-center space-x-3">
            {activeTool !== 'eraser' && activeTool !== 'cursor' && (
              <div className="flex items-center space-x-1.5 bg-[#1A1A1A] px-2 py-1 rounded-lg border border-neutral-800">
                {ANNOTATION_COLORS.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveColor(c.hex)}
                    style={{ backgroundColor: c.dot }}
                    className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                      activeColor === c.hex ? 'scale-125 ring-2 ring-white shadow-xs' : 'opacity-80 hover:opacity-100 hover:scale-110'
                    }`}
                    title={c.label}
                  />
                ))}
              </div>
            )}

            {activeTool === 'drawing' && (
              <div className="flex items-center space-x-1 bg-[#1A1A1A] p-0.5 rounded-lg border border-neutral-800 text-[10px] text-neutral-300">
                {[
                  { w: 2, label: 'Тонкая' },
                  { w: 4, label: 'Средняя' },
                  { w: 6, label: 'Толстая' }
                ].map(s => (
                  <button
                    key={s.w}
                    type="button"
                    onClick={() => setActiveStrokeWidth(s.w)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${
                      activeStrokeWidth === s.w ? 'bg-neutral-700 text-white font-bold' : 'hover:bg-neutral-800'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Undo / Redo, Mobile toggle, Delete all, Save status */}
          <div className="flex items-center space-x-2">
            {/* Mobile Mode «Писать» toggle */}
            <button
              type="button"
              onClick={() => {
                setIsWritingMode(!isWritingMode);
                if (isWritingMode) setActiveTool('cursor');
                else if (activeTool === 'cursor') setActiveTool('highlight');
              }}
              className={`sm:hidden px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                isWritingMode
                  ? 'bg-orange text-white shadow-xs'
                  : 'bg-[#2A2A2A] text-neutral-300 border border-neutral-700'
              }`}
            >
              <Edit3 className="w-3 h-3" />
              <span>{isWritingMode ? 'Писать' : 'Скролл'}</span>
            </button>

            {/* Undo / Redo */}
            <div className="flex items-center space-x-0.5 bg-[#1A1A1A] p-0.5 rounded-lg border border-neutral-800">
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-25 cursor-pointer"
                title="Отменить действие (Undo)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-25 cursor-pointer"
                title="Повторить действие (Redo)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Delete All Notes Button */}
            {annotations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="p-1 rounded text-neutral-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
                title="Удалить все мои пометки в документе"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Save status indicator */}
            <div className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[#1A1A1A] text-[10px] border border-neutral-800 text-neutral-400 select-none">
              {saveStatus === 'saved' && (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400 font-semibold hidden md:inline">Сохранено</span>
                </>
              )}
              {saveStatus === 'saving' && (
                <>
                  <div className="w-2.5 h-2.5 rounded-full border border-amber-400 border-t-transparent animate-spin" />
                  <span className="text-amber-400 font-semibold hidden md:inline">Сохранение...</span>
                </>
              )}
              {saveStatus === 'offline' && (
                <>
                  <CloudOff className="w-3 h-3 text-amber-500" />
                  <span className="text-amber-400 font-semibold hidden md:inline">Офлайн</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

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

          {/* Unauthenticated State (Prompt to login/register to view protected documents) */}
          {!isProLocked && !sessionToken && (
            <div className="my-auto max-w-md w-full bg-[#1F1F1F] border border-neutral-800 rounded-card p-6 sm:p-8 text-center space-y-4 shadow-xl z-20">
              <div className="w-14 h-14 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="font-serif-med text-lg sm:text-xl font-bold text-white">
                Вход для онлайн-чтения
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                Для защиты авторских материалов и изучения пособий в онлайн-ридере выполните бесплатный вход или зарегистрируйтесь.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setIsProfileOpen(true);
                    setProfileModalTab('profile');
                  }}
                  className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold py-2.5 px-6 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Войти / Регистрация</span>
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
          {!isProLocked && sessionToken && isLoading && (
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
          {!isProLocked && sessionToken && errorMessage && (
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
                  cleanDocId={cleanDocId}
                  pageAnnotations={annotations.filter(a => a.pageNumber === pageNumber)}
                  activeTool={activeTool}
                  activeColor={activeColor}
                  activeStrokeWidth={activeStrokeWidth}
                  isWritingMode={isWritingMode}
                  onAddAnnotation={handleAddAnnotation}
                  onUpdateAnnotation={handleUpdateAnnotation}
                  onDeleteAnnotation={handleDeleteAnnotation}
                  expandedNoteId={expandedNoteId}
                  setExpandedNoteId={setExpandedNoteId}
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

      {/* Clear Notes Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-neutral-700 rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-semibold text-base text-white">Удалить все пометки?</h4>
              <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
                Все маркеры, стикеры и рукописные заметки в этом документе будут безвозвратно удалены.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="btn-pill bg-[#2B2B2B] hover:bg-neutral-700 text-neutral-300 text-xs py-2 px-4 cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleClearAllNotes}
                className="btn-pill bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold py-2 px-4 shadow-sm cursor-pointer"
              >
                Удалить всё
              </button>
            </div>
          </div>
        </div>
      )}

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
 * Lazy-rendered single PDF page component with high-fidelity annotations overlay.
 * Uses IntersectionObserver so only pages in or near viewport are rendered into canvas,
 * maintaining high performance on 50+ page textbooks and mobile devices.
 * Coordinates are normalized [0..1] to ensure exact positioning across all viewport scales.
 */
interface PdfSinglePageProps {
  pdfDoc: any;
  pageNumber: number;
  scale: number;
  cleanDocId: string;
  pageAnnotations: AnnotationItem[];
  activeTool: AnnotationTool;
  activeColor: string;
  activeStrokeWidth: number;
  isWritingMode: boolean;
  onAddAnnotation: (item: AnnotationItem) => void;
  onUpdateAnnotation: (item: AnnotationItem) => void;
  onDeleteAnnotation: (id: string) => void;
  expandedNoteId: string | null;
  setExpandedNoteId: (id: string | null) => void;
  onRef: (el: HTMLDivElement | null) => void;
}

const PdfSinglePage: React.FC<PdfSinglePageProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  cleanDocId,
  pageAnnotations,
  activeTool,
  activeColor,
  activeStrokeWidth,
  isWritingMode,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  expandedNoteId,
  setExpandedNoteId,
  onRef
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);
  const [isVisible, setIsVisible] = useState<boolean>(pageNumber <= 2);
  const [isRendered, setIsRendered] = useState<boolean>(false);
  const [pageDims, setPageDims] = useState<{ width: number; height: number }>({ width: 595, height: 842 });

  // In-progress interactions
  const [currentStroke, setCurrentStroke] = useState<Array<{ x: number; y: number }> | null>(null);
  const [highlightBox, setHighlightBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Mobile mode check: On small screens, drawing only captures touches when isWritingMode is toggled ON
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const canInteract = activeTool !== 'cursor' && (!isMobile || isWritingMode);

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

  // Coordinate normalizer [0..1]
  const getNormalizedCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const x = Math.max(0, Math.min(1, rawX / rect.width));
    const y = Math.max(0, Math.min(1, rawY / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canInteract) return;
    e.preventDefault();
    try {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {}

    const coords = getNormalizedCoords(e);

    if (activeTool === 'eraser') {
      // Hit-test for highlights
      const hitHighlight = pageAnnotations.find(a => {
        if (a.type === 'highlight' && a.coordinates) {
          const c = a.coordinates;
          return coords.x >= c.x && coords.x <= c.x + c.width && coords.y >= c.y && coords.y <= c.y + c.height;
        }
        return false;
      });
      if (hitHighlight) {
        onDeleteAnnotation(hitHighlight.id);
        return;
      }

      // Hit-test for drawings
      const hitDrawing = pageAnnotations.find(a => {
        if (a.type === 'drawing' && a.points) {
          const aspect = pageDims.height / pageDims.width;
          return a.points.some(pt => Math.hypot(pt.x - coords.x, (pt.y - coords.y) * aspect) < 0.025);
        }
        return false;
      });
      if (hitDrawing) {
        onDeleteAnnotation(hitDrawing.id);
        return;
      }
      return;
    }

    if (activeTool === 'drawing') {
      isDrawingRef.current = true;
      setCurrentStroke([coords]);
      return;
    }

    if (activeTool === 'highlight') {
      dragStartRef.current = coords;
      setHighlightBox({ x: coords.x, y: coords.y, width: 0, height: 0 });
      return;
    }

    if (activeTool === 'note') {
      const newNoteId = `ann_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newAnnotation: AnnotationItem = {
        id: newNoteId,
        documentId: cleanDocId,
        documentVersion: 1,
        pageNumber,
        type: 'note',
        color: activeColor,
        coordinates: {
          x: Math.min(0.92, Math.max(0.04, coords.x)),
          y: Math.min(0.92, Math.max(0.04, coords.y)),
          width: 0,
          height: 0
        },
        text: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      onAddAnnotation(newAnnotation);
      setExpandedNoteId(newNoteId);
      return;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canInteract) return;
    const coords = getNormalizedCoords(e);

    if (activeTool === 'drawing' && isDrawingRef.current) {
      setCurrentStroke(prev => (prev ? [...prev, coords] : [coords]));
      return;
    }

    if (activeTool === 'highlight' && dragStartRef.current) {
      const start = dragStartRef.current;
      const x = Math.min(start.x, coords.x);
      const y = Math.min(start.y, coords.y);
      const width = Math.abs(coords.x - start.x);
      const height = Math.abs(coords.y - start.y);
      setHighlightBox({ x, y, width, height });
      return;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canInteract) return;
    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {}

    if (activeTool === 'drawing' && isDrawingRef.current && currentStroke && currentStroke.length > 0) {
      const newAnnotation: AnnotationItem = {
        id: `ann_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        documentId: cleanDocId,
        documentVersion: 1,
        pageNumber,
        type: 'drawing',
        color: activeColor,
        strokeWidth: activeStrokeWidth,
        points: currentStroke,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      onAddAnnotation(newAnnotation);
      isDrawingRef.current = false;
      setCurrentStroke(null);
      return;
    }

    if (activeTool === 'highlight' && dragStartRef.current && highlightBox) {
      if (highlightBox.width > 0.005 || highlightBox.height > 0.005) {
        const newAnnotation: AnnotationItem = {
          id: `ann_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          documentId: cleanDocId,
          documentVersion: 1,
          pageNumber,
          type: 'highlight',
          color: activeColor,
          coordinates: {
            x: highlightBox.x,
            y: highlightBox.y,
            width: Math.max(0.01, highlightBox.width),
            height: Math.max(0.01, highlightBox.height)
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        onAddAnnotation(newAnnotation);
      }
      dragStartRef.current = null;
      setHighlightBox(null);
      return;
    }
  };

  const handlePointerCancel = () => {
    isDrawingRef.current = false;
    setCurrentStroke(null);
    dragStartRef.current = null;
    setHighlightBox(null);
  };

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
      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[10px] font-mono-med text-neutral-300 pointer-events-none select-none z-10">
        {pageNumber}
      </div>

      {/* Placeholder spinner until rendered */}
      {!isRendered && (
        <div className="absolute inset-0 flex items-center justify-center bg-white text-neutral-400 z-5">
          <div className="w-8 h-8 rounded-full border-2 border-orange/40 border-t-orange animate-spin" />
        </div>
      )}

      {/* SVG ANNOTATIONS LAYER (Highlights, Hand-drawn Lines) */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        viewBox={`0 0 ${pageDims.width} ${pageDims.height}`}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Render Highlights */}
        {pageAnnotations
          .filter(a => a.type === 'highlight' && a.coordinates)
          .map(a => {
            const c = a.coordinates!;
            return (
              <rect
                key={a.id}
                x={c.x * pageDims.width}
                y={c.y * pageDims.height}
                width={c.width * pageDims.width}
                height={c.height * pageDims.height}
                fill={a.color}
                fillOpacity={0.4}
                rx={2}
                ry={2}
                style={{ mixBlendMode: 'multiply' }}
                pointerEvents={activeTool === 'eraser' ? 'auto' : 'none'}
                className={activeTool === 'eraser' ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}
                onClick={(e) => {
                  if (activeTool === 'eraser') {
                    e.stopPropagation();
                    onDeleteAnnotation(a.id);
                  }
                }}
              />
            );
          })}

        {/* Render Drawings */}
        {pageAnnotations
          .filter(a => a.type === 'drawing' && a.points && a.points.length > 0)
          .map(a => {
            const pts = a.points!.map(p => `${p.x * pageDims.width},${p.y * pageDims.height}`).join(' ');
            return (
              <polyline
                key={a.id}
                points={pts}
                stroke={a.color}
                strokeWidth={(a.strokeWidth || 3) * (scale >= 1 ? 1 : 0.8)}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                pointerEvents={activeTool === 'eraser' ? 'stroke' : 'none'}
                className={activeTool === 'eraser' ? 'cursor-pointer hover:stroke-rose-500 transition-colors' : ''}
                onClick={(e) => {
                  if (activeTool === 'eraser') {
                    e.stopPropagation();
                    onDeleteAnnotation(a.id);
                  }
                }}
              />
            );
          })}

        {/* In-progress drawing preview */}
        {currentStroke && currentStroke.length > 0 && (
          <polyline
            points={currentStroke.map(p => `${p.x * pageDims.width},${p.y * pageDims.height}`).join(' ')}
            stroke={activeColor}
            strokeWidth={activeStrokeWidth * (scale >= 1 ? 1 : 0.8)}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}

        {/* In-progress highlight box preview */}
        {highlightBox && (
          <rect
            x={highlightBox.x * pageDims.width}
            y={highlightBox.y * pageDims.height}
            width={highlightBox.width * pageDims.width}
            height={highlightBox.height * pageDims.height}
            fill={activeColor}
            fillOpacity={0.45}
            stroke={activeColor}
            strokeWidth={1}
            strokeDasharray="4 2"
            rx={2}
            ry={2}
            style={{ mixBlendMode: 'multiply' }}
          />
        )}
      </svg>

      {/* STICKY NOTES LAYER (HTML Pins & Expandable Cards) */}
      {pageAnnotations
        .filter(a => a.type === 'note' && a.coordinates)
        .map(a => {
          const isExpanded = expandedNoteId === a.id;
          const leftPct = (a.coordinates?.x ?? 0.5) * 100;
          const topPct = (a.coordinates?.y ?? 0.5) * 100;

          return (
            <div
              key={a.id}
              className="absolute z-20"
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'auto'
              }}
            >
              {/* Note Pin Icon */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (activeTool === 'eraser') {
                    onDeleteAnnotation(a.id);
                  } else {
                    setExpandedNoteId(isExpanded ? null : a.id);
                  }
                }}
                style={{ backgroundColor: a.color }}
                className={`p-1.5 rounded-full shadow-md text-neutral-900 border border-neutral-700/40 cursor-pointer transition-transform duration-150 hover:scale-125 ${
                  isExpanded ? 'ring-2 ring-white scale-110' : ''
                } ${activeTool === 'eraser' ? 'hover:bg-rose-500 hover:text-white' : ''}`}
                title={activeTool === 'eraser' ? 'Удалить заметку' : a.text ? a.text.slice(0, 50) : 'Открыть заметку'}
              >
                <StickyNote className="w-3.5 h-3.5" />
              </button>

              {/* Note Card Popover */}
              {isExpanded && (
                <div
                  className="absolute z-40 w-64 bg-[#1E1E1E] border border-neutral-700 rounded-xl shadow-2xl p-3 text-left space-y-2"
                  style={{
                    left: leftPct > 65 ? '-220px' : leftPct < 30 ? '0px' : '-110px',
                    top: topPct > 70 ? '-170px' : '26px'
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-neutral-800 pb-1.5">
                    <div className="flex items-center space-x-1.5">
                      <StickyNote className="w-3.5 h-3.5" style={{ color: a.color }} />
                      <span className="text-[11px] font-semibold text-neutral-300">Стикер (стр. {pageNumber})</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => onDeleteAnnotation(a.id)}
                        className="p-1 text-neutral-400 hover:text-rose-400 rounded cursor-pointer"
                        title="Удалить стикер"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedNoteId(null)}
                        className="p-1 text-neutral-400 hover:text-white rounded cursor-pointer"
                        title="Закрыть"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={a.text || ''}
                    onChange={(e) => {
                      onUpdateAnnotation({
                        ...a,
                        text: e.target.value,
                        updatedAt: new Date().toISOString()
                      });
                    }}
                    placeholder="Введите текст заметки..."
                    rows={3}
                    className="w-full bg-[#141414] border border-neutral-700 rounded-lg p-2 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-orange resize-none font-sans"
                    autoFocus
                  />

                  {/* Quick color change */}
                  <div className="flex items-center justify-between pt-0.5 text-[10px] text-neutral-400">
                    <div className="flex items-center space-x-1.5">
                      {ANNOTATION_COLORS.map(c => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onUpdateAnnotation({
                              ...a,
                              color: c.hex,
                              updatedAt: new Date().toISOString()
                            });
                          }}
                          style={{ backgroundColor: c.dot }}
                          className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${
                            a.color === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono-med text-[9px] text-neutral-500">
                      {(a.text || '').length} зн.
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

      {/* INTERACTIVE POINTER CAPTURE OVERLAY */}
      {canInteract && (
        <div
          className="absolute inset-0 z-15"
          style={{
            cursor: activeTool === 'eraser' ? 'crosshair' : activeTool === 'note' ? 'copy' : 'crosshair',
            touchAction: 'none'
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        />
      )}
    </div>
  );
};
