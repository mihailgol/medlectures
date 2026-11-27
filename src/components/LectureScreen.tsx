import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ChevronLeft, 
  FileText, 
  Check,
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  RefreshCw, 
  Award,
  BookOpen,
  Sparkles,
  Shield,
  ShieldCheck
} from 'lucide-react';
import { Question } from '../types';
import { resolveAssetUrl } from '../utils/assetUrl';
import { cleanFileName } from '../utils/cleanFileName';
import { WatermarkOverlay } from './WatermarkOverlay';

function renderInlineFormatting(text: string): React.ReactNode {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|<sub>[^<]+<\/sub>|<sup>[^<]+<\/sup>)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${k++}`} className="font-semibold text-dark">
          {renderInlineFormatting(token.slice(2, -2))}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`i-${k++}`} className="italic">
          {renderInlineFormatting(token.slice(1, -1))}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={`c-${k++}`} className="font-mono-med text-[0.9em] bg-neutral-100 border border-neutral-200 px-1.5 py-0.5 rounded text-dark">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('<sub>') && token.endsWith('</sub>')) {
      parts.push(
        <sub key={`sub-${k++}`} className="text-[0.75em] align-sub">
          {token.slice(5, -6)}
        </sub>
      );
    } else if (token.startsWith('<sup>') && token.endsWith('</sup>')) {
      parts.push(
        <sup key={`sup-${k++}`} className="text-[0.75em] align-super">
          {token.slice(5, -6)}
        </sup>
      );
    } else {
      parts.push(token);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length === 1 ? parts[0] : parts;
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map(cell => cell.trim());
}

/**
 * Publication-grade structured Markdown/note renderer for MedLectures.
 * Correctly parses section headers, subheadings, ordered/numbered lists,
 * bullet lists, Markdown tables and inline formulas/emphasis safely via React nodes.
 */
function renderFormattedNote(rawContent: string): React.ReactNode {
  const lines = rawContent.split('\n');
  const elements: React.ReactNode[] = [];
  let currentList: { type: 'ol' | 'ul'; items: string[] } | null = null;
  let keyIdx = 0;

  const flushList = () => {
    if (!currentList) return;
    if (currentList.type === 'ol') {
      elements.push(
        <ol key={`ol-${keyIdx++}`} className="space-y-2.5 my-3 pl-1 font-sans text-xs sm:text-sm md:text-base">
          {currentList.items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-3 leading-relaxed text-neutral-800">
              <span className="font-mono-med text-xs font-semibold text-orange-dark bg-orange/10 px-2 py-0.5 rounded shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="font-sans font-normal">{renderInlineFormatting(item)}</span>
            </li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`ul-${keyIdx++}`} className="space-y-2.5 my-3 pl-1 font-sans text-xs sm:text-sm md:text-base">
          {currentList.items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-3 leading-relaxed text-neutral-800">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-cta shrink-0 mt-2" />
              <span className="font-sans font-normal">{renderInlineFormatting(item)}</span>
            </li>
          ))}
        </ul>
      );
    }
    currentList = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      flushList();
      continue;
    }

    // Markdown table: | Header | Header | followed by | --- | --- |
    if (
      line.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s\-:|]+\|?$/.test(lines[i + 1].trim()) &&
      lines[i + 1].includes('-')
    ) {
      flushList();
      const headers = parseTableRow(line);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[j]));
        j++;
      }
      elements.push(
        <div key={`tbl-${keyIdx++}`} className="my-4 overflow-x-auto rounded-item border border-neutral-200 max-w-full">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-neutral-100 border-b border-neutral-200">
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 font-semibold text-dark whitespace-nowrap">
                    {renderInlineFormatting(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/80 bg-white">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-neutral-50/70">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-neutral-800 align-top">
                      {renderInlineFormatting(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      i = j - 1;
      continue;
    }

    // Header 2: ## Section Title
    if (line.startsWith('## ')) {
      flushList();
      const title = line.replace(/^##\s+/, '');
      elements.push(
        <h3 key={`h2-${keyIdx++}`} className="font-serif-med text-base sm:text-lg md:text-xl font-bold text-dark pt-5 pb-1.5 border-b border-neutral-200/90 flex items-center gap-2">
          <span>{renderInlineFormatting(title)}</span>
        </h3>
      );
      continue;
    }

    // Header 3: ### Sub-section / Formula block title
    if (line.startsWith('### ')) {
      flushList();
      const title = line.replace(/^###\s+/, '');
      elements.push(
        <div key={`h3-${keyIdx++}`} className="pt-4 pb-1">
          <span className="inline-block text-xs sm:text-sm font-semibold text-dark bg-neutral-100 border border-neutral-200/80 px-2.5 py-1 rounded-md">
            {renderInlineFormatting(title)}
          </span>
        </div>
      );
      continue;
    }

    // Ordered list item: 1. or 1)
    const olMatch = line.match(/^(\d+)[\.\)]\s+(.*)/);
    if (olMatch) {
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(olMatch[2]);
      continue;
    }

    // Bullet list item: - or * or •
    const ulMatch = line.match(/^[\-\*•]\s+(.*)/);
    if (ulMatch) {
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(ulMatch[1]);
      continue;
    }

    // Standard body paragraph
    flushList();
    elements.push(
      <p key={`p-${keyIdx++}`} className="leading-relaxed text-xs sm:text-sm md:text-base text-neutral-800 my-2 font-normal">
        {renderInlineFormatting(line)}
      </p>
    );
  }

  flushList();
  return elements;
}

export const LectureScreen: React.FC = () => {
  const { 
    activeDiscipline, 
    activeLecture, 
    activeExamSection, 
    activeQuiz, 
    activeQuizContext, 
    lectureStep, 
    setLectureStep, 
    navigateTo, 
    selectLecture, 
    selectExamSection,
    setDisciplineTab,
    submitQuizResult,
    markNoteViewed,
    profile,
    authToken,
    getNextLecture,
    startFinalCourseTest,
    startFinalExamTest,
    isItemProLocked,
    openPaymentModal,
    openPdfViewer
  } = useApp();

  const isProLocked = Boolean(
    activeDiscipline && isItemProLocked(activeDiscipline, activeLecture || undefined, activeExamSection || undefined)
  );

  // Test state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string[]>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [testResult, setTestResult] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
  } | null>(null);
  const [evaluatedAnswers, setEvaluatedAnswers] = useState<Record<string, { isCorrect: boolean; correctOptionIds: string[]; explanation: string }>>({});

  // Auto-mark note viewed when user visits step 1
  useEffect(() => {
    if (activeLecture && lectureStep === 1) {
      markNoteViewed(activeLecture.id);
    }
  }, [activeLecture, lectureStep]);

  // Load saved in-progress quiz state or reset on active quiz change
  useEffect(() => {
    if (!activeQuiz?.id) {
      setCurrentQuestionIndex(0);
      setSelectedAnswers({});
      setIsSubmitted(false);
      setTestResult(null);
      return;
    }

    try {
      const saved = sessionStorage.getItem(`quiz_progress_${activeQuiz.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const savedIdx = typeof parsed.currentQuestionIndex === 'number' ? parsed.currentQuestionIndex : 0;
          const maxIdx = Math.max(0, (activeQuiz.questions?.length || 1) - 1);
          setCurrentQuestionIndex(Math.min(savedIdx, maxIdx));
          setSelectedAnswers(parsed.selectedAnswers && typeof parsed.selectedAnswers === 'object' ? parsed.selectedAnswers : {});
          setIsSubmitted(false);
          setTestResult(null);
          return;
        }
      }
    } catch (e) {
      console.warn('Failed to restore quiz progress:', e);
    }

    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setIsSubmitted(false);
    setTestResult(null);
  }, [activeQuiz?.id]);

  // Persist in-progress quiz answers and question index to sessionStorage
  useEffect(() => {
    if (!activeQuiz?.id || isSubmitted) return;
    try {
      if (Object.keys(selectedAnswers).length > 0 || currentQuestionIndex > 0) {
        sessionStorage.setItem(
          `quiz_progress_${activeQuiz.id}`,
          JSON.stringify({
            currentQuestionIndex,
            selectedAnswers
          })
        );
      }
    } catch (e) {
      console.warn('Failed to persist quiz progress:', e);
    }
  }, [activeQuiz?.id, currentQuestionIndex, selectedAnswers, isSubmitted]);

  const clearQuizProgress = (quizId?: string) => {
    if (!quizId) return;
    try {
      sessionStorage.removeItem(`quiz_progress_${quizId}`);
    } catch (e) {
      console.warn('Failed to clear quiz progress:', e);
    }
  };

  if (!activeDiscipline) {
    return (
      <div className="w-full max-w-xl sm:max-w-3xl md:max-w-4xl lg:max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-12 text-center">
        <p className="text-neutral-500 mb-4">Материал не найден</p>
        <button
          onClick={() => navigateTo('home')}
          className="btn-pill bg-dark text-white text-xs sm:text-sm font-mono-med"
        >
          На главную
        </button>
      </div>
    );
  }

  // Determine current context metadata
  let titlePrefix = 'Лекция';
  let titleSuffix = '';
  let topTag = activeDiscipline.shortCode || activeDiscipline.title;
  let topStepTag = '';
  let material = activeLecture?.material || activeExamSection?.material;

  if (activeQuizContext === 'lecture' && activeLecture) {
    titlePrefix = `Лекция ${activeLecture.order}`;
    titleSuffix = activeLecture.title;
    topStepTag = `ЛЕКЦИЯ ${activeLecture.order}`;
  } else if (activeQuizContext === 'examSection' && activeExamSection) {
    titlePrefix = `Раздел ${activeExamSection.order}`;
    titleSuffix = activeExamSection.title;
    topStepTag = `РАЗДЕЛ ${activeExamSection.order}`;
  } else if (activeQuizContext === 'finalCourse') {
    titlePrefix = 'Финальный тест';
    titleSuffix = 'по всему лекционному курсу';
    topStepTag = 'ФИНАЛ КУРСА';
  } else if (activeQuizContext === 'finalExam') {
    titlePrefix = 'Государственный экзамен';
    titleSuffix = 'по всей дисциплине';
    topStepTag = 'ЭКЗАМЕН';
  }

  const fullItemTitle = `${titlePrefix}: ${titleSuffix}`;

  // Quiz handling
  const questions = activeQuiz?.questions || [];
  const currentQuestion: Question | undefined = questions[currentQuestionIndex];

  const handleOptionToggle = (optionId: string) => {
    if (isSubmitted || !currentQuestion) return;

    if (currentQuestion.type === 'single') {
      setSelectedAnswers(prev => ({
        ...prev,
        [currentQuestion.id]: [optionId]
      }));
    } else {
      const currentSelected = selectedAnswers[currentQuestion.id] || [];
      const updated = currentSelected.includes(optionId)
        ? currentSelected.filter(id => id !== optionId)
        : [...currentSelected, optionId];
      setSelectedAnswers(prev => ({
        ...prev,
        [currentQuestion.id]: updated
      }));
    }
  };

  const handleNextOrFinish = () => {
    if (!currentQuestion) return;
    const currentSelected = selectedAnswers[currentQuestion.id] || [];
    if (currentSelected.length === 0) return; // must select answer

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // Calculate score
      let score = 0;
      questions.forEach(q => {
        const userAnswers = selectedAnswers[q.id] || [];
        const userSet = new Set(userAnswers);
        const correctSet = new Set(q.correctOptionIds || []);
        const isCorrect =
          userSet.size === correctSet.size &&
          [...userSet].every(id => correctSet.has(id));
        if (isCorrect) score += 1;
      });

      if (activeQuiz) {
        // Evaluate on server to support stripped payloads and prevent cheating
        const adminToken = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('med_admin_token') : null;
        const effectiveToken = authToken || adminToken || profile.token;
        fetch('/api/quiz/evaluate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(effectiveToken ? { Authorization: `Bearer ${effectiveToken}` } : {})
          },
          body: JSON.stringify({
            disciplineId: activeDiscipline?.id,
            quizId: activeQuiz.id,
            answers: selectedAnswers
          })
        })
          .then(r => r.json())
          .then(data => {
            if (data.success && Array.isArray(data.questions)) {
              const mapped: Record<string, any> = {};
              data.questions.forEach((q: any) => {
                mapped[q.id] = q;
              });
              setEvaluatedAnswers(mapped);
              const res = submitQuizResult(activeQuiz.id, data.score, data.maxScore, selectedAnswers);
              setTestResult(res);
              setIsSubmitted(true);
              clearQuizProgress(activeQuiz.id);
            } else {
              throw new Error('Evaluation failed');
            }
          })
          .catch(() => {
            // Local fallback
            const res = submitQuizResult(activeQuiz.id, score, questions.length, selectedAnswers);
            setTestResult(res);
            setIsSubmitted(true);
            clearQuizProgress(activeQuiz.id);
          });
      }
    }
  };

  const restartTest = () => {
    if (activeQuiz?.id) {
      clearQuizProgress(activeQuiz.id);
    }
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setIsSubmitted(false);
    setTestResult(null);
  };

  return (
    <div
      className={`w-full ${
        lectureStep === 1
          ? 'max-w-xl sm:max-w-3xl md:max-w-4xl lg:max-w-5xl'
          : 'max-w-xl sm:max-w-2xl md:max-w-3xl'
      } mx-auto px-3 sm:px-6 lg:px-8 pb-16 space-y-4 sm:space-y-6 transition-all duration-200`}
    >
      {/* 1. Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateTo('discipline')}
          className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-mono-med flex items-center gap-1.5 shadow-med-soft uppercase"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{topTag}</span>
        </button>

        <span className="font-mono-med text-xs sm:text-sm tracking-wider text-neutral-600 uppercase font-bold">
          {topStepTag}
        </span>
      </div>

      {/* 2. Main Title */}
      <div className="px-1">
        <h1 className="font-serif-med text-2xl sm:text-3xl md:text-4xl font-bold text-dark leading-tight">
          {titlePrefix} · <span className="text-orange-dark italic font-normal">{titleSuffix}</span>
        </h1>
      </div>

      {/* 3. Steps Pill Indicator (1. Конспект / 2. Тест) */}
      {material && activeQuiz && (
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <button
            onClick={() => setLectureStep(1)}
            className={`btn-pill text-xs sm:text-sm font-mono-med font-bold tracking-wider uppercase transition-all py-2.5 sm:py-3 min-h-[44px] ${
              lectureStep === 1
                ? 'bg-dark text-white shadow-sm'
                : 'bg-white text-neutral-700 hover:text-dark border border-neutral-200 shadow-med-soft'
            }`}
          >
            1 · Конспект
          </button>

          <button
            onClick={() => setLectureStep(2)}
            className={`btn-pill text-xs sm:text-sm font-mono-med font-bold tracking-wider uppercase transition-all py-2.5 sm:py-3 min-h-[44px] ${
              lectureStep === 2
                ? 'bg-orange-cta text-white shadow-sm'
                : 'bg-white text-neutral-700 hover:text-dark border border-neutral-200 shadow-med-soft'
            }`}
          >
            2 · Тест
          </button>
        </div>
      )}

      {/* STEP 1: КОНСПЕКТ */}
      {lectureStep === 1 && material && (
        <div className="space-y-4 sm:space-y-6">
          {/* Pro Information Banner for Free Students */}
          {isProLocked && (
            <div className="bg-amber-50/90 border border-amber-200 rounded-card p-4 sm:p-5 flex items-start gap-3.5 shadow-xs">
              <div className="w-8 h-8 rounded-btn bg-amber-500/10 flex items-center justify-center text-amber-700 shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-orange" />
              </div>
              <div className="flex-1 text-xs sm:text-sm text-neutral-700 leading-relaxed">
                <span className="font-semibold text-dark block mb-1">
                  Учебный материал открыт для свободного онлайн-изучения
                </span>
                Интерактивное тестирование, проверка клинических ошибок и аккредитационная база вопросов входят в подписку <strong>MedLectures Pro</strong>.
              </div>
              <button
                type="button"
                onClick={() => openPaymentModal('year')}
                className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs font-semibold px-3.5 py-1.5 shrink-0 shadow-xs hidden sm:inline-flex items-center gap-1.5"
              >
                <span>Тариф Pro</span>
              </button>
            </div>
          )}

          {/* File Card (Page 5 mockup style) */}
          <div 
            onClick={() => {
              if (material.url) {
                openPdfViewer({
                  url: material.url,
                  title: `${titlePrefix} · ${titleSuffix || 'Конспект'}`,
                  fileName: material.name,
                  fileSize: material.size,
                  isProLocked
                });
              }
            }}
            className={`bg-white rounded-card p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-med-soft border border-neutral-100/60 transition-all ${
              material.url ? 'cursor-pointer hover:border-orange/50 hover:shadow-medium group' : ''
            }`}
            title={material.url ? 'Нажмите, чтобы открыть в интерактивном PDF-ридере' : undefined}
          >
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                <FileText className="w-6 h-6 sm:w-7 sm:h-7 text-orange" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-sm sm:text-base md:text-lg text-dark truncate group-hover:text-orange transition-colors">
                  {material.name ? cleanFileName(material.name) : 'Конспект лекции'}
                </h3>
                <div className="font-mono-med text-[11px] sm:text-xs text-neutral-400 uppercase tracking-wider mt-0.5">
                  ФАЙЛ · {material.format}, {material.size}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              {material.url ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openPdfViewer({
                      url: material.url!,
                      title: `${titlePrefix} · ${titleSuffix || 'Конспект'}`,
                      fileName: material.name,
                      fileSize: material.size,
                      isProLocked
                    });
                  }}
                  className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold py-2 sm:py-2.5 px-3.5 sm:px-4 flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
                  title="Открыть оригинальный конспект в интерактивном PDF-ридере"
                >
                  <BookOpen className="w-4 h-4 text-orange" />
                  <span>Читать PDF онлайн</span>
                </button>
              ) : (
                <div className="px-3 py-1.5 rounded-full bg-neutral-100 text-neutral-500 font-mono-med text-xs">
                  Файл загружается
                </div>
              )}

              {/* Protection Badge: Online-only viewing */}
              <div className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-600 font-mono-med text-xs shrink-0 shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                <span className="hidden sm:inline">Только онлайн-чтение</span>
                <span className="sm:hidden">Онлайн-ридер</span>
              </div>
            </div>
          </div>

          {/* Embedded Structured Reading View with Dynamic Watermark & Protection */}
          <div 
            onContextMenu={e => e.preventDefault()}
            className="relative overflow-hidden protected-learning-content bg-white rounded-card p-5 sm:p-8 lg:p-10 shadow-med-soft border border-neutral-100/60 space-y-5 sm:space-y-6"
          >
            {/* Dynamic Watermark Overlay */}
            <WatermarkOverlay />

            <div className="relative z-10 flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-orange" />
                <span className="font-mono-med text-xs sm:text-sm font-bold uppercase tracking-wider text-dark">
                  Учебный материал
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono-med text-neutral-500">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Защищённый ридер MedLectures</span>
                <span className="sm:hidden">Защищённый ридер</span>
              </div>
            </div>

            <div className="relative z-10 text-xs sm:text-sm md:text-base text-neutral-700 leading-relaxed space-y-4">
              <p className="font-medium text-dark bg-neutral-50 p-4 sm:p-5 rounded-item border border-neutral-100 max-w-prose">
                {material.summary}
              </p>

              {material.url && (
                <div 
                  onClick={() => openPdfViewer({
                    url: material.url!,
                    title: `${titlePrefix} · ${titleSuffix || 'Конспект'}`,
                    fileName: material.name,
                    fileSize: material.size,
                    isProLocked
                  })}
                  className="bg-gradient-to-r from-neutral-900 to-dark text-white rounded-btn p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md border border-neutral-700/50 cursor-pointer hover:border-orange/60 transition-all group"
                  title="Нажмите, чтобы открыть документ в полноэкранном ридере"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-orange/20 text-orange flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <BookOpen className="w-5 h-5 text-orange" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm sm:text-base text-white truncate group-hover:text-orange transition-colors">
                        {material.name ? cleanFileName(material.name) : 'Оригинальный конспект лекции'}
                      </div>
                      <div className="font-mono-med text-xs text-neutral-300 mt-0.5">
                        {material.format || 'PDF'} · {material.size} · Постраничное чтение, оглавление и поиск
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPdfViewer({
                        url: material.url!,
                        title: `${titlePrefix} · ${titleSuffix || 'Конспект'}`,
                        fileName: material.name,
                        fileSize: material.size,
                        isProLocked
                      });
                    }}
                    className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold py-2.5 px-4 flex items-center justify-center gap-2 shadow-sm shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Открыть ридер</span>
                  </button>
                </div>
              )}

              {material.fullContent && (
                <div className="space-y-2 pt-2 text-neutral-800 max-w-prose">
                  {renderFormattedNote(material.fullContent)}
                </div>
              )}
            </div>

            {/* Action CTA to Proceed to Test */}
            <div className="pt-3 border-t border-neutral-100">
              <button
                onClick={() => {
                  if (isProLocked) {
                    openPaymentModal('year');
                    return;
                  }
                  setLectureStep(2);
                }}
                className="w-full btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs sm:text-sm md:text-base font-semibold flex items-center justify-center gap-2 shadow-sm py-3 sm:py-3.5 min-h-[46px] cursor-pointer"
              >
                <span>{isProLocked ? 'Пройти тестирование (Тариф Pro)' : 'Перейти к тестированию по лекции'}</span>
                {isProLocked ? <Sparkles className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: ТЕСТ ПО ЛЕКЦИИ */}
      {lectureStep === 2 && (
        isProLocked ? (
          <div className="bg-white rounded-card p-6 sm:p-10 shadow-med-soft border border-neutral-100/60 text-center space-y-4 max-w-xl mx-auto my-6 animate-in fade-in duration-200">
            <div className="w-16 h-16 rounded-full bg-orange/10 text-orange-dark mx-auto flex items-center justify-center">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="font-serif-med text-xl sm:text-2xl font-bold text-dark">
              Интерактивное тестирование MedLectures Pro
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-md mx-auto">
              Тестирование по данной теме включает аккредитационную базу вопросов и ситуационные клинические задачи с подробным разбором каждого ответа.
            </p>
            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setLectureStep(1)}
                className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-300 text-xs sm:text-sm font-medium px-5 py-2.5 min-h-[44px] cursor-pointer"
              >
                Вернуться к конспекту
              </button>
              <button
                type="button"
                onClick={() => openPaymentModal('year')}
                className="btn-pill bg-orange-cta hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold px-6 py-2.5 min-h-[44px] shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Оформить тариф Pro</span>
              </button>
            </div>
          </div>
        ) : activeQuiz ? (
        <div className="space-y-4">
          {/* File Card at top of Step 2 (matching Page 5 mockup) */}
          {material && (
            <div className="bg-white rounded-card p-4 sm:p-5 flex items-center justify-between shadow-med-soft border border-neutral-100/60">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0 shadow-sm">
                  <FileText className="w-6 h-6 text-orange" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm sm:text-base text-dark truncate">
                    Конспект лекции
                  </h3>
                  <div className="font-mono-med text-[11px] text-neutral-600 uppercase tracking-wider mt-0.5">
                    ФАЙЛ · {material.format}, {material.size}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setLectureStep(1)}
                  className="btn-pill bg-neutral-100 hover:bg-dark hover:text-white text-dark border border-neutral-200 text-xs py-2 px-3.5 min-h-[44px] cursor-pointer flex items-center gap-1.5 transition-colors"
                  title="Открыть конспект"
                >
                  <BookOpen className="w-3.5 h-3.5 text-orange-dark" />
                  <span>Конспект</span>
                </button>
              </div>
            </div>
          )}

          {!isSubmitted ? (
            /* Active Test Card (28px radius, dark #1B1B1B) with Dynamic Watermark & Copy Protection */
            <>
              <div 
                onContextMenu={e => e.preventDefault()}
                className="relative overflow-hidden protected-learning-content bg-dark text-white rounded-hero p-5 sm:p-7 md:p-8 shadow-med-soft space-y-5 sm:space-y-6"
              >
                {/* Dynamic Watermark for dark quiz background */}
                <WatermarkOverlay dark={true} opacity={0.075} />

                {/* Header row */}
                <div className="relative z-10 flex items-center justify-between font-mono-med text-[11px] sm:text-xs">
                  <span className="text-orange font-bold uppercase tracking-wider">
                    {activeQuiz.title}
                  </span>
                  <span className="text-neutral-400 font-semibold tracking-wider">
                    ВОПРОС {currentQuestionIndex + 1} / {questions.length}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="relative z-10 w-full h-1.5 sm:h-2 bg-[#2C2C2C] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange transition-all duration-300 rounded-full"
                    style={{
                      width: `${((currentQuestionIndex + 1) / Math.max(1, questions.length)) * 100}%`
                    }}
                  />
                </div>

                {/* Question text */}
                {currentQuestion && (
                  <div className="relative z-10 space-y-4 sm:space-y-5">
                    <h2 className="text-sm sm:text-base md:text-lg font-bold leading-relaxed text-white">
                      {currentQuestion.text}
                    </h2>

                    {currentQuestion.type === 'multiple' && (
                      <p className="text-[11px] sm:text-xs font-mono-med text-neutral-400">
                        (Выберите все верные варианты ответа)
                      </p>
                    )}

                    {/* Options List */}
                    <div className="space-y-2.5 sm:space-y-3">
                      {currentQuestion.options.map(option => {
                        const isSelected = (selectedAnswers[currentQuestion.id] || []).includes(option.id);

                        return (
                          <button
                            key={option.id}
                            onClick={() => handleOptionToggle(option.id)}
                            className={`w-full text-left p-3.5 sm:p-4 md:p-5 rounded-item min-h-[48px] sm:min-h-[52px] flex items-center gap-3.5 sm:gap-4 transition-all cursor-pointer group ${
                              isSelected
                                ? 'bg-[#32231D] border-2 border-orange text-white shadow-sm'
                                : 'bg-[#262626] hover:bg-[#2F2F2F] border border-neutral-800 text-neutral-200 hover:border-neutral-700'
                            }`}
                          >
                            <div
                              className={`w-5 h-5 sm:w-6 sm:h-6 ${
                                currentQuestion.type === 'multiple' ? 'rounded-[6px]' : 'rounded-full'
                              } flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'border-2 border-orange bg-orange text-white'
                                  : 'border border-neutral-500 group-hover:border-neutral-400'
                              }`}
                            >
                              {isSelected && (
                                currentQuestion.type === 'multiple' ? (
                                  <Check className="w-3.5 h-3.5 stroke-[3] text-white" />
                                ) : (
                                  <div className="w-2 h-2 rounded-full bg-white" />
                                )
                              )}
                            </div>
                            <span className="text-xs sm:text-sm md:text-base font-medium leading-snug">
                              {option.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Submit / Next Button */}
                    <div className="pt-2">
                      <button
                        onClick={handleNextOrFinish}
                        disabled={!(selectedAnswers[currentQuestion.id]?.length > 0)}
                        className={`w-full btn-pill text-xs sm:text-sm md:text-base font-semibold flex items-center justify-center gap-2 shadow-sm py-3 sm:py-3.5 min-h-[46px] ${
                          selectedAnswers[currentQuestion.id]?.length > 0
                            ? 'bg-orange-cta hover:bg-orange-hover text-white'
                            : 'bg-[#2A2A2A] text-neutral-400 cursor-not-allowed border border-neutral-800'
                        }`}
                      >
                        <span>
                          {currentQuestionIndex < questions.length - 1 ? 'Ответить' : 'Завершить тест'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Informational card below active test (matching Page 5 mockup) */}
              <div className="bg-white rounded-card p-4 sm:p-5 shadow-med-soft border border-neutral-100/60 space-y-2">
                <div className="font-mono-med text-[10px] sm:text-[11px] font-bold text-neutral-600 uppercase tracking-wider">
                  После теста
                </div>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  Результат и разбор ошибок, затем переход к следующей лекции.
                </p>
                <button
                  onClick={() => {
                    if (activeQuizContext === 'examSection' || activeQuizContext === 'finalExam') {
                      setDisciplineTab('exam');
                    } else {
                      setDisciplineTab('lectures');
                    }
                    navigateTo('discipline');
                  }}
                  className="w-full btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs sm:text-sm font-medium py-2.5 min-h-[44px]"
                >
                  {activeQuizContext === 'examSection' || activeQuizContext === 'finalExam'
                    ? 'К экзаменационным билетам'
                    : 'К списку лекций'}
                </button>
              </div>
            </>
          ) : (
            /* Test Result Card (Page 5 mockup style) with Dynamic Watermark & Protection */
            <div className="space-y-4">
              <div 
                onContextMenu={e => e.preventDefault()}
                className="relative overflow-hidden protected-learning-content bg-white rounded-card p-5 sm:p-7 md:p-8 shadow-med-soft border border-neutral-100/60 space-y-4 sm:space-y-6"
              >
                {/* Dynamic Watermark Overlay */}
                <WatermarkOverlay />

                <div className="relative z-10 font-mono-med text-[10px] sm:text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                  После теста
                </div>

                <div className="relative z-10 flex items-center gap-4 sm:gap-5">
                  <div
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-btn flex items-center justify-center shrink-0 ${
                      testResult?.passed ? 'bg-orange text-white' : 'bg-neutral-800 text-white'
                    }`}
                  >
                    <Award className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <div>
                    <h3 className="font-serif-med text-xl sm:text-2xl md:text-3xl font-bold text-dark">
                      {testResult?.passed ? 'Тест успешно пройден!' : 'Тест не сдан'}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                      Результат: <strong className="text-dark">{testResult?.score}</strong> из{' '}
                      <strong>{testResult?.maxScore}</strong> ({testResult?.percentage}%)
                    </p>
                  </div>
                </div>

                <p className="relative z-10 text-xs sm:text-sm text-neutral-600 leading-relaxed bg-neutral-50 p-3.5 sm:p-4 rounded-item">
                  Результат и разбор ошибок сохранены в вашем профиле.
                </p>

                {/* Review Questions Breakdown with option details */}
                <div className="relative z-10 space-y-3 pt-2">
                  <h4 className="font-mono-med text-xs sm:text-sm font-bold uppercase tracking-wider text-dark">
                    Разбор вопросов по эталонам:
                  </h4>
                  {questions.map((q, idx) => {
                    const userAns = selectedAnswers[q.id] || [];
                    const evaluated = evaluatedAnswers[q.id];
                    const userSet = new Set(userAns);
                    const correctSet = new Set(q.correctOptionIds || []);
                    const isCorrect = evaluated !== undefined ? evaluated.isCorrect : (
                      userSet.size === correctSet.size &&
                      [...userSet].every(id => correctSet.has(id))
                    );
                    const explanation = evaluated?.explanation || q.explanation;
                    const correctList = evaluated?.correctOptionIds || q.correctOptionIds || [];

                    return (
                      <div
                        key={q.id}
                        className={`p-4 sm:p-5 rounded-item border text-xs sm:text-sm space-y-2.5 ${
                          isCorrect
                            ? 'bg-green-50/50 border-green-200'
                            : 'bg-red-50/50 border-red-200'
                        }`}
                      >
                        <div className="flex items-start gap-2 sm:gap-2.5">
                          {isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <div className="font-semibold text-dark text-xs sm:text-sm md:text-base">
                            Вопрос {idx + 1}: {q.text}
                          </div>
                        </div>

                        {/* Options review */}
                        <div className="pl-6 sm:pl-7 space-y-1 font-mono-med text-[11px] sm:text-xs">
                          {q.options.map(opt => {
                            const isUserSelected = userAns.includes(opt.id);
                            const isTargetCorrect = correctList.includes(opt.id);

                            let badgeStyle = 'text-neutral-500';
                            let prefix = '• ';
                            if (isTargetCorrect) {
                              badgeStyle = 'text-green-700 font-semibold';
                              prefix = '✓ [Эталонный ответ] ';
                            } else if (isUserSelected && !isTargetCorrect) {
                              badgeStyle = 'text-red-600 font-semibold line-through';
                              prefix = '✗ [Ваш ответ] ';
                            }

                            return (
                              <div key={opt.id} className={badgeStyle}>
                                {prefix}{opt.text}
                              </div>
                            );
                          })}
                        </div>

                        {explanation ? (
                          <div className="pl-6 sm:pl-7 text-[11px] sm:text-xs text-neutral-600 leading-normal bg-white/70 p-3 rounded-btn border border-neutral-200/50">
                            <strong className="text-neutral-700">Пояснение:</strong> {explanation}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Transition to next lecture or final test */}
                {(() => {
                  if (activeLecture && activeDiscipline) {
                    const nextLecture = getNextLecture(activeDiscipline.id, activeLecture.id);
                    if (testResult?.passed && nextLecture) {
                      return (
                        <div className="pt-2">
                          <button
                            onClick={() => selectLecture(activeDiscipline!.id, nextLecture.id, 1)}
                            className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm md:text-base font-semibold flex items-center justify-center gap-2 shadow-sm py-3 sm:py-3.5 min-h-[46px]"
                          >
                            <span>Перейти к следующей лекции {nextLecture.order}: {nextLecture.title}</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    } else if (testResult?.passed && !nextLecture) {
                      return (
                        <div className="pt-2">
                          <button
                            onClick={() => startFinalCourseTest(activeDiscipline!.id)}
                            className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm md:text-base font-semibold flex items-center justify-center gap-2 shadow-sm py-3 sm:py-3.5 min-h-[46px]"
                          >
                            <Award className="w-4 h-4" />
                            <span>Все лекции завершены! Начать итоговый тест курса</span>
                          </button>
                        </div>
                      );
                    }
                  } else if (activeExamSection && activeDiscipline) {
                    const nextSection = activeDiscipline.examSections.find(s => s.order === activeExamSection.order + 1);
                    if (testResult?.passed && nextSection) {
                      return (
                        <div className="pt-2">
                          <button
                            onClick={() => selectExamSection(activeDiscipline!.id, nextSection.id, 1)}
                            className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm md:text-base font-semibold flex items-center justify-center gap-2 shadow-sm py-3 sm:py-3.5 min-h-[46px]"
                          >
                            <span>К следующему билету #{nextSection.order}: {nextSection.title}</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    } else if (testResult?.passed && !nextSection) {
                      return (
                        <div className="pt-2">
                          <button
                            onClick={() => startFinalExamTest(activeDiscipline!.id)}
                            className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm md:text-base font-semibold flex items-center justify-center gap-2 shadow-sm py-3 sm:py-3.5 min-h-[46px]"
                          >
                            <Award className="w-4 h-4" />
                            <span>Все экзаменационные разделы сданы! Начать итоговый экзамен</span>
                          </button>
                        </div>
                      );
                    }
                  }
                  return null;
                })()}

                {/* Bottom Action Buttons */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-4 pt-3 border-t border-neutral-100">
                  <button
                    onClick={() => {
                      if (activeQuizContext === 'examSection' || activeQuizContext === 'finalExam') {
                        setDisciplineTab('exam');
                      } else {
                        setDisciplineTab('lectures');
                      }
                      navigateTo('discipline');
                    }}
                    className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark border border-neutral-200 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 py-2.5 min-h-[44px]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>
                      {activeQuizContext === 'examSection' || activeQuizContext === 'finalExam'
                        ? 'К билетам'
                        : 'К лекциям'}
                    </span>
                  </button>

                  <button
                    onClick={restartTest}
                    className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 py-2.5 min-h-[44px]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Пройти заново</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          </div>
        ) : null
      )}
    </div>
  );
};
