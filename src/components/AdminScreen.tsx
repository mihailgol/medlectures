import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Plus, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Save, 
  HelpCircle, 
  FileText, 
  RotateCcw,
  BookOpen,
  CheckCircle2,
  Settings,
  Award,
  Sparkles,
  Check,
  Download,
  Upload,
  Copy,
  Info,
  Lock,
  Unlock,
  LogOut,
  Key,
  Eye,
  EyeOff,
  ShieldCheck,
  Pencil,
  Edit2,
  X,
  ListOrdered,
  ExternalLink,
  Archive,
  RotateCw,
  BarChart3
} from 'lucide-react';
import { Discipline, Lecture, ExamSection, Question } from '../types';
import { cleanFileName } from '../utils/cleanFileName';
import { resolveAssetUrl } from '../utils/assetUrl';
import { AdminAnalyticsDashboard } from './AdminAnalyticsDashboard';

export const AdminScreen: React.FC = () => {
  const { 
    disciplines, 
    addDiscipline, 
    updateDiscipline, 
    deleteDiscipline, 
    addLecture, 
    updateLecture,
    deleteLecture, 
    reorderLectures, 
    addExamSection,
    updateExamSection,
    deleteExamSection,
    reorderExamSections,
    generateFinalCourseQuiz,
    addQuestionToQuiz, 
    updateQuestionInQuiz,
    deleteQuestionFromQuiz,
    importDisciplines,
    resetToDefaults,
    navigateTo,
    isCloudConnected,
    updateDisciplineExamMaterial,
    setIsAdmin,
    setIsStudentPreviewMode,
    siteSettings,
    updateSiteSettings
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lectureFileRef = useRef<HTMLInputElement>(null);
  const disciplineExamFileRef = useRef<HTMLInputElement>(null);
  const [isUploadingDisciplineExam, setIsUploadingDisciplineExam] = useState(false);
  const [disciplineExamUploadSuccess, setDisciplineExamUploadSuccess] = useState<string | null>(null);
  const [disciplineExamUploadError, setDisciplineExamUploadError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showSyncGuide, setShowSyncGuide] = useState(false);

  // Platform settings and Upload progress
  const [adminTab, setAdminTab] = useState<'analytics' | 'courses' | 'settings'>('analytics');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ percent: number; loadedMB: string; totalMB: string } | null>(null);

  // Automated Backups & Restore Verification state
  const [backupStatus, setBackupStatus] = useState<any>(null);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [runningBackup, setRunningBackup] = useState(false);
  const [verifyingBackup, setVerifyingBackup] = useState(false);

  const fetchBackupStatus = async () => {
    setLoadingBackups(true);
    try {
      const adminToken = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/backups/status', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {}
      });
      if (res.ok) {
        const json = await res.json();
        setBackupStatus(json);
      }
    } catch (err) {
      console.error('[BackupStatus Error]', err);
    } finally {
      setLoadingBackups(false);
    }
  };

  useEffect(() => {
    if (adminTab === 'settings') {
      fetchBackupStatus();
    }
  }, [adminTab]);

  const recordAdminAudit = async (action: string, details: string) => {
    try {
      const adminToken = sessionStorage.getItem('med_admin_token');
      await fetch('/api/admin/audit-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {})
        },
        body: JSON.stringify({ action, details })
      });
    } catch {}
  };

  const handleRunBackupNow = async () => {
    setRunningBackup(true);
    try {
      const adminToken = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/backups/run', {
        method: 'POST',
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {}
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Ошибка создания бэкапа');
      await fetchBackupStatus();
    } catch (err: any) {
      alert(err.message || 'Не удалось создать бэкап');
    } finally {
      setRunningBackup(false);
    }
  };

  const handleVerifyBackupNow = async () => {
    setVerifyingBackup(true);
    try {
      const adminToken = sessionStorage.getItem('med_admin_token');
      const res = await fetch('/api/admin/backups/verify', {
        method: 'POST',
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {}
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Ошибка проверки восстановления');
      await fetchBackupStatus();
    } catch (err: any) {
      alert(err.message || 'Ошибка проверки восстановления');
    } finally {
      setVerifyingBackup(false);
    }
  };

  const handleDownloadBackupFile = async (filename: string) => {
    try {
      const adminToken = sessionStorage.getItem('med_admin_token');
      const res = await fetch(`/api/admin/backups/download/${encodeURIComponent(filename)}`, {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {}
      });
      if (!res.ok) throw new Error('Не удалось скачать архив');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Ошибка скачивания архива');
    }
  };

  const uploadFileWithProgress = (
    file: File,
    adminToken: string | null,
    onProgress?: (percent: number, loaded: number, total: number) => void
  ): Promise<any> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/upload');
      if (adminToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${adminToken}`);
      }
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
          setUploadProgress({
            percent,
            loadedMB: (event.loaded / (1024 * 1024)).toFixed(1),
            totalMB: (event.total / (1024 * 1024)).toFixed(1)
          });
          if (onProgress) onProgress(percent, event.loaded, event.total);
        }
      };
      xhr.onload = () => {
        setUploadProgress(null);
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            reject(new Error('Некорректный ответ сервера'));
          }
        } else {
          try {
            const err = JSON.parse(xhr.responseText);
            reject(new Error(err.error || `Ошибка сервера: ${xhr.status}`));
          } catch {
            reject(new Error(`Ошибка сервера: ${xhr.status}`));
          }
        }
      };
      xhr.onerror = () => {
        setUploadProgress(null);
        reject(new Error('Сетевая ошибка при загрузке файла. Проверьте подключение.'));
      };
      xhr.ontimeout = () => {
        setUploadProgress(null);
        reject(new Error('Превышен таймаут загрузки файла.'));
      };
      const formData = new FormData();
      formData.append('file', file);
      xhr.send(formData);
    });
  };

  // Admin Master-Password Authentication Gate
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('med_admin_auth') === 'true' && Boolean(sessionStorage.getItem('med_admin_token'));
    } catch {
      return false;
    }
  });
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem('med_admin_token');
    if (token) {
      fetch('/api/admin/verify', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) {
            sessionStorage.removeItem('med_admin_auth');
            sessionStorage.removeItem('med_admin_token');
            setIsAdminUnlocked(false);
            setIsAdmin(false);
          } else {
            setIsAdmin(true);
          }
        })
        .catch(() => {});
    } else {
      setIsAdminUnlocked(false);
    }
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPasswordInput.trim()) return;

    setIsAuthenticating(true);
    setAdminAuthError(null);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPasswordInput })
      });

      const data = await res.json();
      if (res.ok && data.success && data.token) {
        sessionStorage.setItem('med_admin_auth', 'true');
        sessionStorage.setItem('med_admin_token', data.token);
        setIsAdminUnlocked(true);
        setIsAdmin(true);
        setAdminPasswordInput('');
      } else {
        setAdminAuthError(data.error || 'Неверный мастер-пароль администратора.');
      }
    } catch {
      setAdminAuthError('Сервер недоступен. Для входа в панель администратора требуется подключение к серверу.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem('med_admin_auth');
    sessionStorage.removeItem('med_admin_token');
    setIsAdminUnlocked(false);
    setIsAdmin(false);
    setAdminPasswordInput('');
  };

  const handleUploadDisciplineExamFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDiscipline) return;

    setIsUploadingDisciplineExam(true);
    setDisciplineExamUploadError(null);
    setDisciplineExamUploadSuccess(null);

    const adminToken = sessionStorage.getItem('med_admin_token');

    try {
      const data = await uploadFileWithProgress(file, adminToken);
      updateDisciplineExamMaterial(activeDiscipline.id, {
        name: data.name || file.name,
        url: data.url,
        size: data.size,
        format: data.format || 'PDF',
        summary: `Экзаменационные билеты и методическая программа (${data.format || 'PDF'})`
      });

      setDisciplineExamUploadSuccess(`Файл «${file.name}» успешно загружен и прикреплен к экзамену!`);
      setTimeout(() => setDisciplineExamUploadSuccess(null), 5000);
    } catch (err: any) {
      setDisciplineExamUploadError(err.message || 'Не удалось загрузить файл на сервер.');
      setTimeout(() => setDisciplineExamUploadError(null), 6000);
    } finally {
      setIsUploadingDisciplineExam(false);
      if (disciplineExamFileRef.current) disciplineExamFileRef.current.value = '';
    }
  };

  // File Upload State for Lectures
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileSize, setUploadedFileSize] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string>(disciplines[0]?.id || '');
  const activeDiscipline = disciplines.find(d => d.id === selectedDisciplineId);

  // Forms state
  const [newDisciplineTitle, setNewDisciplineTitle] = useState('');
  const [newDisciplineDept, setNewDisciplineDept] = useState('');
  const [showAddDisciplineModal, setShowAddDisciplineModal] = useState(false);

  // New Lecture Form
  const [showAddLectureModal, setShowAddLectureModal] = useState(false);
  const [lectureTitle, setLectureTitle] = useState('');
  const [lectureSummary, setLectureSummary] = useState('');
  const [lectureFileFormat, setLectureFileFormat] = useState<'PDF' | 'DOCX' | 'HTML'>('PDF');

  // New Exam Section Form
  const [showAddExamSectionModal, setShowAddExamSectionModal] = useState(false);
  const [sectionTitle, setSectionTitle] = useState('');
  const [sectionDescription, setSectionDescription] = useState('');
  const [examUploadedFileName, setExamUploadedFileName] = useState<string | null>(null);
  const [examUploadedFileSize, setExamUploadedFileSize] = useState<string | null>(null);
  const [examUploadedFileUrl, setExamUploadedFileUrl] = useState<string | null>(null);
  const [examUploadedFormat, setExamUploadedFormat] = useState<string>('PDF');
  const [isExamUploading, setIsExamUploading] = useState(false);
  const examSectionFileRef = useRef<HTMLInputElement>(null);

  // New Question Form
  const [showAddQuestionModal, setShowAddQuestionModal] = useState(false);
  const [targetQuizId, setTargetQuizId] = useState<string>('');
  const [questionText, setQuestionText] = useState('');
  const [questionExplanation, setQuestionExplanation] = useState('');
  const [questionType, setQuestionType] = useState<'single' | 'multiple'>('single');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [opt4, setOpt4] = useState('');
  const [correctOptIndex, setCorrectOptIndex] = useState(0);
  const [selectedCorrectOptions, setSelectedCorrectOptions] = useState<string[]>(['opt-1']);

  // Manage Quiz Questions Modal
  const [manageQuizId, setManageQuizId] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Edit Lecture Modal
  const [showEditLectureModal, setShowEditLectureModal] = useState(false);
  const [editingLecture, setEditingLecture] = useState<Lecture | null>(null);
  const [editLectureTitle, setEditLectureTitle] = useState('');
  const [editLectureSummary, setEditLectureSummary] = useState('');
  const [editLectureFormat, setEditLectureFormat] = useState<string>('PDF');
  const [editUploadedFileUrl, setEditUploadedFileUrl] = useState<string | null>(null);
  const [editUploadedFileName, setEditUploadedFileName] = useState<string | null>(null);
  const [editUploadedFileSize, setEditUploadedFileSize] = useState<string | null>(null);
  const editLectureFileRef = useRef<HTMLInputElement>(null);

  // Edit Exam Section Modal
  const [showEditExamSectionModal, setShowEditExamSectionModal] = useState(false);
  const [editingExamSection, setEditingExamSection] = useState<ExamSection | null>(null);
  const [editExamSectionTitle, setEditExamSectionTitle] = useState('');
  const [editExamSectionSummary, setEditExamSectionSummary] = useState('');
  const [editExamSectionFormat, setEditExamSectionFormat] = useState<string>('PDF');
  const [editExamUploadedFileUrl, setEditExamUploadedFileUrl] = useState<string | null>(null);
  const [editExamUploadedFileName, setEditExamUploadedFileName] = useState<string | null>(null);
  const [editExamUploadedFileSize, setEditExamUploadedFileSize] = useState<string | null>(null);
  const [isEditExamUploading, setIsEditExamUploading] = useState(false);
  const editExamSectionFileRef = useRef<HTMLInputElement>(null);

  const handleCreateDiscipline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDisciplineTitle.trim()) return;

    const newId = 'disc-' + Date.now();
    const created: Discipline = {
      id: newId,
      slug: newDisciplineTitle.toLowerCase().replace(/\s+/g, '-'),
      title: newDisciplineTitle,
      shortCode: newDisciplineTitle.slice(0, 12).toUpperCase(),
      iconName: 'book',
      description: 'Новая дисциплина образовательного портала MedLectures.',
      academicDepartment: newDisciplineDept || 'Терапия',
      lectures: [
        {
          id: `l-${Date.now()}-1`,
          order: 1,
          title: 'Вводная лекция',
          subtitle: 'Основные положения и методология',
          durationMinutes: 45,
          material: {
            name: 'Конспект_Вводный.pdf',
            format: 'PDF',
            size: '1.2 МБ',
            url: '/materials/OD_palpation_mechnikov.pdf',
            summary: 'Вводные материалы по дисциплине.',
            fullContent: 'Материалы лекции для студентов.'
          },
          quiz: {
            id: `q-${Date.now()}-1`,
            title: 'Тест к вводной лекции',
            passingScorePercent: 75,
            questions: [
              {
                id: `qn-${Date.now()}-1`,
                text: 'Основная цель изучения данной дисциплины?',
                type: 'single',
                options: [
                  { id: 'o1', text: 'Освоение фундаментальных клинических компетенций' },
                  { id: 'o2', text: 'Формальная сдача отчетности' }
                ],
                correctOptionIds: ['o1'],
                explanation: 'Дисциплина направлена на формирование фундаментальных клинических знаний.'
              }
            ]
          }
        }
      ],
      examSections: [
        {
          id: `es-${Date.now()}-1`,
          order: 1,
          title: 'Экзаменационный раздел 1',
          description: 'Вопросы билетов №1-10',
          material: {
            name: 'Билеты_Экзамен.pdf',
            format: 'PDF',
            size: '2.1 МБ',
            url: '/materials/OD_palpation_mechnikov.pdf',
            summary: 'Материалы подготовки к устному ответу.'
          },
          quiz: {
            id: `eq-${Date.now()}-1`,
            title: 'Тест по разделу 1',
            passingScorePercent: 80,
            questions: []
          }
        }
      ],
      finalCourseQuiz: {
        id: `fcq-${Date.now()}`,
        title: `Итоговый тест по курсу ${newDisciplineTitle}`,
        passingScorePercent: 80,
        questions: []
      },
      finalExamQuiz: {
        id: `feq-${Date.now()}`,
        title: `Итоговый экзаменационный тест (${newDisciplineTitle})`,
        passingScorePercent: 85,
        questions: []
      }
    };

    addDiscipline(created);
    setSelectedDisciplineId(newId);
    setNewDisciplineTitle('');
    setNewDisciplineDept('');
    setShowAddDisciplineModal(false);
  };

  const handleLectureFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const adminToken = sessionStorage.getItem('med_admin_token');

    try {
      const data = await uploadFileWithProgress(file, adminToken);
      setUploadedFileUrl(data.url);
      setUploadedFileName(data.name);
      setUploadedFileSize(data.size);
      if (data.format === 'PDF' || data.format === 'DOCX' || data.format === 'HTML') {
        setLectureFileFormat(data.format);
      }
    } catch {
      // Offline fallback
      setUploadedFileName(file.name);
      setUploadedFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} МБ`);
      setUploadedFileUrl(`/materials/${file.name}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateLecture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDiscipline || !lectureTitle.trim()) return;

    const newOrder = activeDiscipline.lectures.length + 1;
    const lectureId = `${activeDiscipline.id}-l${Date.now()}`;
    const quizId = `quiz-${lectureId}`;

    const newLecture: Lecture = {
      id: lectureId,
      order: newOrder,
      title: lectureTitle,
      subtitle: 'Учебная тема',
      durationMinutes: 45,
      material: {
        name: uploadedFileName || `Конспект_${lectureTitle.replace(/\s+/g, '_')}.${lectureFileFormat.toLowerCase()}`,
        format: lectureFileFormat,
        size: uploadedFileSize || '1.5 МБ',
        url: uploadedFileUrl || '/materials/OD_palpation_mechnikov.pdf',
        summary: lectureSummary || 'Конспект лекции.',
        fullContent: `## ${lectureTitle}\n\n${lectureSummary}\n\nМатериал подготовлен для самостоятельной работы студентов.`
      },
      quiz: {
        id: quizId,
        title: `Тест: ${lectureTitle}`,
        passingScorePercent: 75,
        questions: [
          {
            id: `q-${Date.now()}`,
            text: `Контрольный вопрос по теме: «${lectureTitle}»`,
            type: 'single',
            options: [
              { id: 'opt-a', text: 'Правильный эталонный ответ' },
              { id: 'opt-b', text: 'Дистрактор (неверный вариант)' }
            ],
            correctOptionIds: ['opt-a'],
            explanation: 'Эталонный ответ основан на клинических рекомендациях.'
          }
        ]
      }
    };

    addLecture(activeDiscipline.id, newLecture);
    setLectureTitle('');
    setLectureSummary('');
    setUploadedFileUrl(null);
    setUploadedFileName(null);
    setUploadedFileSize(null);
    setShowAddLectureModal(false);
  };

  const handleExamSectionFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExamUploading(true);
    const adminToken = sessionStorage.getItem('med_admin_token');

    try {
      const data = await uploadFileWithProgress(file, adminToken);
      setExamUploadedFileUrl(data.url);
      setExamUploadedFileName(data.name);
      setExamUploadedFileSize(data.size);
      setExamUploadedFormat(data.format || 'PDF');
    } catch {
      setExamUploadedFileName(file.name);
      setExamUploadedFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} МБ`);
      setExamUploadedFileUrl(`/materials/${file.name}`);
    } finally {
      setIsExamUploading(false);
    }
  };

  const handleCreateExamSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDiscipline || !sectionTitle.trim()) return;

    const newOrder = activeDiscipline.examSections.length + 1;
    const sectionId = `${activeDiscipline.id}-es${Date.now()}`;
    const quizId = `quiz-${sectionId}`;

    const newSection: ExamSection = {
      id: sectionId,
      order: newOrder,
      title: sectionTitle,
      description: sectionDescription || 'Экзаменационные вопросы и клинические задачи',
      material: {
        name: examUploadedFileName || `Билеты_${sectionTitle.replace(/\s+/g, '_')}.${examUploadedFormat.toLowerCase()}`,
        format: examUploadedFormat as any,
        size: examUploadedFileSize || '1.8 МБ',
        url: examUploadedFileUrl || '/materials/OD_palpation_mechnikov.pdf',
        summary: sectionDescription || 'Учебный материал к экзамену.'
      },
      quiz: {
        id: quizId,
        title: `Экзаменационный тест: ${sectionTitle}`,
        passingScorePercent: 80,
        questions: [
          {
            id: `eq-${Date.now()}`,
            text: `Экзаменационный вопрос по теме: «${sectionTitle}»`,
            type: 'single',
            options: [
              { id: 'opt-a', text: 'Эталонный ответ' },
              { id: 'opt-b', text: 'Неверный вариант ответа' }
            ],
            correctOptionIds: ['opt-a'],
            explanation: 'Ответ регламентирован критериями экзаменационной программы.'
          }
        ]
      }
    };

    addExamSection(activeDiscipline.id, newSection);
    setSectionTitle('');
    setSectionDescription('');
    setExamUploadedFileName(null);
    setExamUploadedFileSize(null);
    setExamUploadedFileUrl(null);
    setShowAddExamSectionModal(false);
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetQuizId || !questionText.trim() || !opt1.trim() || !opt2.trim()) return;

    const options = [
      { id: 'opt-1', text: opt1 },
      { id: 'opt-2', text: opt2 },
      ...(opt3.trim() ? [{ id: 'opt-3', text: opt3 }] : []),
      ...(opt4.trim() ? [{ id: 'opt-4', text: opt4 }] : [])
    ];

    let finalCorrect: string[] = [];
    if (questionType === 'single') {
      const correctId = options[correctOptIndex]?.id || 'opt-1';
      finalCorrect = [correctId];
    } else {
      finalCorrect = selectedCorrectOptions.filter(id => options.some(o => o.id === id));
      if (finalCorrect.length === 0) finalCorrect = ['opt-1'];
    }

    if (editingQuestion) {
      const updatedQ: Question = {
        ...editingQuestion,
        text: questionText,
        type: questionType,
        options,
        correctOptionIds: finalCorrect,
        explanation: questionExplanation || 'Правильный ответ подтвержден эталоном.'
      };
      updateQuestionInQuiz(targetQuizId, updatedQ);
    } else {
      const newQ: Question = {
        id: `q-custom-${Date.now()}`,
        text: questionText,
        type: questionType,
        options,
        correctOptionIds: finalCorrect,
        explanation: questionExplanation || 'Правильный ответ подтвержден эталоном.'
      };
      addQuestionToQuiz(targetQuizId, newQ);
    }

    setQuestionText('');
    setQuestionExplanation('');
    setOpt1('');
    setOpt2('');
    setOpt3('');
    setOpt4('');
    setCorrectOptIndex(0);
    setSelectedCorrectOptions(['opt-1']);
    setQuestionType('single');
    setEditingQuestion(null);
    setShowAddQuestionModal(false);
  };

  const findQuizById = (quizId: string) => {
    if (!activeDiscipline) return null;
    for (const l of activeDiscipline.lectures) {
      if (l.quiz.id === quizId) return { quiz: l.quiz, parentTitle: `Лекция #${l.order}: ${l.title}` };
    }
    for (const s of activeDiscipline.examSections) {
      if (s.quiz.id === quizId) return { quiz: s.quiz, parentTitle: `Экзаменационный раздел #${s.order}: ${s.title}` };
    }
    if (activeDiscipline.finalCourseQuiz.id === quizId) {
      return { quiz: activeDiscipline.finalCourseQuiz, parentTitle: 'Итоговый зачет по курсу' };
    }
    if (activeDiscipline.finalExamQuiz.id === quizId) {
      return { quiz: activeDiscipline.finalExamQuiz, parentTitle: 'Экзаменационный итоговый тест' };
    }
    return null;
  };

  const handleOpenEditQuestion = (q: Question) => {
    if (manageQuizId) {
      setTargetQuizId(manageQuizId);
    } else if (activeDiscipline) {
      const allQuizzes = [
        ...activeDiscipline.lectures.map(l => l.quiz),
        ...activeDiscipline.examSections.map(s => s.quiz),
        activeDiscipline.finalCourseQuiz,
        activeDiscipline.finalExamQuiz
      ];
      const ownerQuiz = allQuizzes.find(qz => qz?.questions.some(item => item.id === q.id));
      if (ownerQuiz) {
        setTargetQuizId(ownerQuiz.id);
      }
    }
    setEditingQuestion(q);
    setQuestionText(q.text);
    setQuestionExplanation(q.explanation || '');
    setQuestionType(q.type);
    setOpt1(q.options[0]?.text || '');
    setOpt2(q.options[1]?.text || '');
    setOpt3(q.options[2]?.text || '');
    setOpt4(q.options[3]?.text || '');
    if (q.type === 'single') {
      const idx = q.options.findIndex(o => q.correctOptionIds.includes(o.id));
      setCorrectOptIndex(idx >= 0 ? idx : 0);
    } else {
      setSelectedCorrectOptions(q.correctOptionIds);
    }
    setShowAddQuestionModal(true);
  };

  const handleOpenEditExamSection = (section: ExamSection) => {
    setEditingExamSection(section);
    setEditExamSectionTitle(section.title);
    setEditExamSectionSummary(section.material.summary || '');
    setEditExamSectionFormat(section.material.format);
    setEditExamUploadedFileUrl(section.material.url || null);
    setEditExamUploadedFileName(section.material.name);
    setEditExamUploadedFileSize(section.material.size);
    setShowEditExamSectionModal(true);
  };

  const handleEditExamSectionFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsEditExamUploading(true);
    const adminToken = sessionStorage.getItem('med_admin_token');

    try {
      const data = await uploadFileWithProgress(file, adminToken);
      setEditExamUploadedFileUrl(data.url);
      setEditExamUploadedFileName(data.name);
      setEditExamUploadedFileSize(data.size);
      setEditExamSectionFormat(data.format || 'PDF');
    } catch {
      setEditExamUploadedFileName(file.name);
      setEditExamUploadedFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} МБ`);
      setEditExamUploadedFileUrl(`/materials/${file.name}`);
    } finally {
      setIsEditExamUploading(false);
    }
  };

  const handleSaveEditExamSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDiscipline || !editingExamSection || !editExamSectionTitle.trim()) return;

    updateExamSection(activeDiscipline.id, editingExamSection.id, {
      title: editExamSectionTitle.trim(),
      material: {
        ...editingExamSection.material,
        name: editExamUploadedFileName || editingExamSection.material.name,
        format: (editExamSectionFormat as any) || editingExamSection.material.format,
        size: editExamUploadedFileSize || editingExamSection.material.size,
        url: editExamUploadedFileUrl || editingExamSection.material.url,
        summary: editExamSectionSummary.trim()
      },
      quiz: {
        ...editingExamSection.quiz,
        title: `Экзаменационный тест: ${editExamSectionTitle.trim()}`
      }
    });

    setShowEditExamSectionModal(false);
    setEditingExamSection(null);
  };

  const handleOpenEditLecture = (lecture: Lecture) => {
    setEditingLecture(lecture);
    setEditLectureTitle(lecture.title);
    setEditLectureSummary(lecture.material.summary || '');
    setEditLectureFormat(lecture.material.format);
    setEditUploadedFileUrl(lecture.material.url || null);
    setEditUploadedFileName(lecture.material.name);
    setEditUploadedFileSize(lecture.material.size);
    setShowEditLectureModal(true);
  };

  const handleEditLectureFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const adminToken = sessionStorage.getItem('med_admin_token');

    try {
      const data = await uploadFileWithProgress(file, adminToken);
      setEditUploadedFileUrl(data.url);
      setEditUploadedFileName(data.name);
      setEditUploadedFileSize(data.size);
      if (data.format === 'PDF' || data.format === 'DOCX' || data.format === 'HTML') {
        setEditLectureFormat(data.format);
      }
    } catch {
      setEditUploadedFileName(file.name);
      setEditUploadedFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} МБ`);
      setEditUploadedFileUrl(`/materials/${file.name}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveEditLecture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDiscipline || !editingLecture || !editLectureTitle.trim()) return;

    const updatedLecture: Lecture = {
      ...editingLecture,
      title: editLectureTitle.trim(),
      material: {
        ...editingLecture.material,
        name: editUploadedFileName || editingLecture.material.name,
        format: editLectureFormat,
        size: editUploadedFileSize || editingLecture.material.size,
        url: editUploadedFileUrl || editingLecture.material.url,
        summary: editLectureSummary.trim() || editingLecture.material.summary
      }
    };

    updateLecture(activeDiscipline.id, updatedLecture);
    setShowEditLectureModal(false);
    setEditingLecture(null);
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(disciplines, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `medlectures-data-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm(`Импортировать дисциплины из файла «${file.name}»? Перед выполнением будет создан автоматический бэкап.`)) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id && parsed[0].lectures) {
          const adminToken = sessionStorage.getItem('med_admin_token');
          await fetch('/api/admin/backups/run', {
            method: 'POST',
            headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {}
          }).catch(() => {});
          importDisciplines(parsed);
          await recordAdminAudit('IMPORT_JSON', `Импорт JSON (${file.name}): ${parsed.length} дисциплин с пред-бэкапом`);
          alert(`Успешно импортировано дисциплин: ${parsed.length}`);
        } else {
          alert('Ошибка: файл не содержит корректную структуру дисциплин MedLectures.');
        }
      } catch (err) {
        alert('Ошибка при чтении JSON-файла: ' + (err as Error).message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const [isExportingFullBackup, setIsExportingFullBackup] = useState(false);

  const handleExportFullBackup = async () => {
    setIsExportingFullBackup(true);
    const adminToken = sessionStorage.getItem('med_admin_token');
    try {
      const res = await fetch('/api/admin/backup/full', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {}
      });
      if (!res.ok) {
        throw new Error('Не удалось сформировать архив бэкапа.');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medlectures-full-backup-${new Date().toISOString().slice(0, 10)}.tar.gz`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Ошибка скачивания архива.');
    } finally {
      setIsExportingFullBackup(false);
    }
  };

  const handleCopyInitialData = () => {
    const tsCode = JSON.stringify(disciplines, null, 2);
    navigator.clipboard.writeText(tsCode).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    }).catch(err => {
      console.error('Clipboard copy failed:', err);
    });
  };

  // Master Password Lock Screen Gate
  if (!isAdminUnlocked) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-12 sm:py-20">
        <div className="bg-white rounded-card p-6 sm:p-8 shadow-med-soft border border-neutral-200/80 space-y-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange/10 border border-orange/20 flex items-center justify-center mx-auto text-orange">
            <Lock className="w-8 h-8 text-orange" />
          </div>

          <div>
            <h2 className="font-serif-med text-2xl font-bold text-dark">
              Вход для преподавателя
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1.5">
              Для добавления тестов, лекций и методичек введите мастер-пароль доступа к платформе.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4 text-left">
            <div>
              <label className="text-xs font-mono-med uppercase text-neutral-500 font-semibold block mb-1.5">
                Мастер-пароль:
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  value={adminPasswordInput}
                  onChange={e => {
                    setAdminPasswordInput(e.target.value);
                    if (adminAuthError) setAdminAuthError(null);
                  }}
                  placeholder="Введите пароль администратора"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-3 pr-10 text-sm text-dark focus:border-orange focus:outline-none min-h-[46px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-dark p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {adminAuthError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-btn text-xs text-red-600 font-medium">
                {adminAuthError}
              </div>
            )}

            <button
              type="submit"
              disabled={isAuthenticating}
              className="w-full btn-pill bg-orange hover:bg-orange-hover text-white text-sm font-semibold py-3 min-h-[46px] shadow-sm flex items-center justify-center gap-2"
            >
              <Key className="w-4 h-4" />
              <span>{isAuthenticating ? 'Проверка...' : 'Войти в панель'}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-400">
            <span className="flex items-center gap-1 font-mono-med">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Защищенная сессия
            </span>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="text-orange hover:underline font-medium"
            >
              На главную
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full mx-auto px-3 sm:px-6 lg:px-8 pb-16 space-y-4 sm:space-y-6 ${adminTab === 'analytics' ? 'max-w-7xl' : 'max-w-xl sm:max-w-3xl md:max-w-5xl lg:max-w-6xl'}`}>
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0">
            <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-orange" />
          </div>
          <div>
            <h1 className="font-serif-med text-xl sm:text-2xl md:text-3xl font-bold text-dark leading-tight">
              Панель преподавателя
            </h1>
            <p className="font-mono-med text-[10px] sm:text-xs text-neutral-400 uppercase tracking-wider">
              Управление учебными курсами и материалами
            </p>
            <div className="flex items-center gap-2 mt-1">
              {isCloudConnected ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono-med bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  База онлайн: правки сохраняются для всех студентов
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono-med bg-neutral-100 text-neutral-600 border border-neutral-200">
                  <span className="w-2 h-2 rounded-full bg-neutral-400" />
                  Автономный режим (сохранение в браузере)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Student Preview Mode Toggle */}
          <button
            onClick={() => {
              setIsStudentPreviewMode(true);
              navigateTo('home');
            }}
            className="btn-pill bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px] border border-amber-300"
            title="Открыть сайт в режиме студента"
          >
            <Eye className="w-3.5 h-3.5 text-amber-600" />
            <span>Вид студента</span>
          </button>

          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportJSON}
            accept=".json,application/json"
            className="hidden"
          />

          <button
            onClick={() => setShowSyncGuide(!showSyncGuide)}
            className="btn-pill bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px] border border-blue-200"
            title="Инструкция по сохранению базы для деплоя"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Инструкция</span>
          </button>

          <button
            onClick={handleExportJSON}
            className="btn-pill bg-white hover:bg-neutral-100 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px] border border-neutral-300 shadow-sm"
            title="Скачать все курсы и тесты файлом .json"
          >
            <Download className="w-3.5 h-3.5 text-orange" />
            <span>Экспорт JSON</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-pill bg-white hover:bg-neutral-100 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px] border border-neutral-300 shadow-sm"
            title="Загрузить курсы из файла .json"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            <span>Импорт JSON</span>
          </button>

          <button
            onClick={handleExportFullBackup}
            disabled={isExportingFullBackup}
            className="btn-pill bg-white hover:bg-neutral-100 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px] border border-neutral-300 shadow-sm disabled:opacity-50"
            title="Скачать полный архив сервера: все лекции, тесты, пользователи и загруженные PDF-файлы"
          >
            <Archive className="w-3.5 h-3.5 text-purple-600" />
            <span>{isExportingFullBackup ? 'Архивация...' : 'Полный архив (БД + файлы)'}</span>
          </button>

          <button
            onClick={handleCopyInitialData}
            className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px]"
            title="Скопировать JSON в буфер для src/data/initialData.ts"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-400" />
                <span className="text-green-400">Скопировано!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-orange" />
                <span>Код базы</span>
              </>
            )}
          </button>

          <button
            onClick={async () => {
              if (!confirm('Сбросить все изменения к исходным данным? Перед сбросом будет создан автоматический бэкап.')) return;
              const adminToken = sessionStorage.getItem('med_admin_token');
              await fetch('/api/admin/backups/run', {
                method: 'POST',
                headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {}
              }).catch(() => {});
              await recordAdminAudit('RESET_TO_DEFAULTS', 'Выполнен сброс базы дисциплин к исходным данным с пред-бэкапом');
              resetToDefaults();
            }}
            className="btn-pill bg-neutral-200 hover:bg-neutral-300 text-neutral-700 text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px]"
            title="Сброс к исходным настройкам"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Сброс</span>
          </button>

          <button
            onClick={handleAdminLogout}
            className="btn-pill bg-red-50 hover:bg-red-100 text-red-700 text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 min-h-[40px] border border-red-200"
            title="Выйти из режима администратора"
          >
            <LogOut className="w-3.5 h-3.5 text-red-600" />
            <span>Выйти</span>
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs - Grid 3 cols (Zero Horizontal Scroll on Mobile & Desktop) */}
      <div className="grid grid-cols-3 gap-1 sm:gap-2 p-1.5 bg-neutral-100/90 rounded-card border border-neutral-200/80">
        <button
          type="button"
          onClick={() => setAdminTab('analytics')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-btn text-xs sm:text-sm font-mono-med font-bold transition-all text-center min-h-[44px] cursor-pointer ${
            adminTab === 'analytics'
              ? 'bg-dark text-white shadow-sm'
              : 'text-neutral-600 hover:text-dark hover:bg-white/60'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-orange shrink-0" />
          <span className="hidden sm:inline">Дашборд аналитики</span>
          <span className="sm:hidden">Аналитика</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse ml-0.5 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('courses')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-btn text-xs sm:text-sm font-mono-med font-bold transition-all text-center min-h-[44px] cursor-pointer ${
            adminTab === 'courses'
              ? 'bg-dark text-white shadow-sm'
              : 'text-neutral-600 hover:text-dark hover:bg-white/60'
          }`}
        >
          <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
          <span className="hidden sm:inline">Курсы и материалы</span>
          <span className="sm:hidden">Материалы</span>
          <span className="px-1.5 py-0.2 rounded-full bg-neutral-200 text-neutral-800 text-[10px] font-bold shrink-0">
            {disciplines.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('settings')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-btn text-xs sm:text-sm font-mono-med font-bold transition-all text-center min-h-[44px] cursor-pointer ${
            adminTab === 'settings'
              ? 'bg-dark text-white shadow-sm'
              : 'text-neutral-600 hover:text-dark hover:bg-white/60'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="hidden sm:inline">Защита и бэкапы</span>
          <span className="sm:hidden">Настройки</span>
        </button>
      </div>

      {/* View 1: Analytics Dashboard */}
      {adminTab === 'analytics' && (
        <AdminAnalyticsDashboard />
      )}

      {/* View 2: Platform Settings & Backups */}
      {adminTab === 'settings' && (
        <>
      {/* Platform Settings: Downloads & Content Protection */}
      <div className="bg-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono-med text-[10px] text-orange uppercase font-bold tracking-wider bg-orange/10 px-2 py-0.5 rounded-pill border border-orange/20">
                Защита контента
              </span>
              <span className="text-xs text-neutral-400 font-mono-med">PDF & Материалы курса</span>
            </div>
            <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark">
              Настройки доступа и защиты учебных файлов
            </h3>
            <p className="text-xs text-neutral-600 max-w-2xl leading-relaxed">
              Управляйте политикой скачивания оригиналов лекций и экзаменационных билетов. При отключенном скачивании файлы доступны исключительно через встроенный просмотрщик PDF.js с персональным водяным знаком.
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              setIsSavingSettings(true);
              setSettingsSaved(false);
              const nextVal = !siteSettings?.allowDownloads;
              const ok = await updateSiteSettings({ allowDownloads: nextVal });
              if (ok) {
                await recordAdminAudit('UPDATE_PROTECTION_SETTINGS', `Режим скачивания PDF изменён: ${nextVal ? 'РАЗРЕШЕНО' : 'ЗАПРЕЩЕНО'}`);
              }
              setIsSavingSettings(false);
              if (ok) {
                setSettingsSaved(true);
                setTimeout(() => setSettingsSaved(false), 4000);
              }
            }}
            disabled={isSavingSettings}
            className={`btn-pill text-xs font-semibold px-4 py-2.5 flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto shrink-0 shadow-sm ${
              siteSettings?.allowDownloads
                ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {siteSettings?.allowDownloads 
                ? 'Скачивание РАЗРЕШЕНО (Нажмите, чтобы запретить)' 
                : 'Только онлайн-чтение (Скачивание ЗАПРЕЩЕНО)'}
            </span>
          </button>
        </div>

        {settingsSaved && (
          <div className="bg-emerald-50 text-emerald-800 text-xs px-3.5 py-2.5 rounded-btn font-mono-med flex items-center gap-2 border border-emerald-200">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Настройки защиты успешно сохранены на сервере!</span>
          </div>
        )}

        {/* Global Upload Progress Bar */}
        {uploadProgress && (
          <div className="bg-orange/10 border border-orange/30 p-3.5 rounded-btn space-y-2 font-mono-med text-xs">
            <div className="flex items-center justify-between text-dark font-semibold">
              <span className="flex items-center gap-2 text-orange">
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                Загрузка файла на сервер: {uploadProgress.percent}%
              </span>
              <span className="text-neutral-500">
                {uploadProgress.loadedMB} МБ из {uploadProgress.totalMB} МБ
              </span>
            </div>
            <div className="w-full bg-neutral-200 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-orange h-full transition-all duration-150"
                style={{ width: `${uploadProgress.percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Sync Guide Banner */}
      {showSyncGuide && (
        <div className="bg-blue-50/70 border border-blue-200 rounded-card p-4 sm:p-5 text-dark space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-950 font-bold text-sm sm:text-base">
              <Info className="w-5 h-5 text-blue-600 shrink-0" />
              <span>Как работает сохранение и публикация материалов:</span>
            </div>
            <button
              onClick={() => setShowSyncGuide(false)}
              className="text-xs text-neutral-400 hover:text-dark px-2 py-1 rounded cursor-pointer"
            >
              ✕ Закрыть
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm text-neutral-700">
            <div className="bg-white p-3.5 rounded-lg border border-blue-100 space-y-1">
              <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">1</span>
                <span>Мгновенное сохранение в облаке</span>
              </div>
              <p className="text-neutral-600 leading-relaxed">
                Все созданные дисциплины, лекции, тесты и экзаменационные разделы сразу отправляются в центральную базу данных сервера. Никаких ручных коммитов в Git или правок в коде не требуется.
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-blue-100 space-y-1">
              <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">2</span>
                <span>Прямая загрузка файлов (до 250 МБ)</span>
              </div>
              <p className="text-neutral-600 leading-relaxed">
                При создании лекций или экзаменационных разделов нажимайте <em>«Выбрать файл с устройства»</em>. Поддерживаются PDF, DOCX, фотографии конспектов (JPG, PNG) и ZIP-архивы. Файлы сохраняются прямо на сервере.
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-blue-100 space-y-1">
              <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">3</span>
                <span>Автосинхронизация у студентов</span>
              </div>
              <p className="text-neutral-600 leading-relaxed">
                Студенты на любом устройстве видят обновлённые материалы автоматически — при входе на сайт или при переключении между вкладками портала.
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-blue-100 space-y-1">
              <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">4</span>
                <span>Резервная копия (бэкап)</span>
              </div>
              <p className="text-neutral-600 leading-relaxed">
                Кнопка <em>«Полный архив (БД + файлы)»</em> скачивает архив .tar.gz со всеми курсами, тестами, зарегистрированными пользователями и всеми загруженными PDF-файлами. Кнопки <em>«Экспорт JSON»</em> и <em>«Импорт JSON»</em> служат для быстрого сохранения и восстановления курсов в браузере.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Automated Backups & Restore Integrity Card */}
      <div className="bg-white rounded-card p-5 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-med text-[10px] text-emerald-700 uppercase font-bold tracking-wider bg-emerald-50 px-2 py-0.5 rounded-pill border border-emerald-200">
                Автобэкапы (хранение ≥ 14 дней)
              </span>
              {backupStatus?.staleAlert && (
                <span className="font-mono-med text-[10px] text-rose-700 uppercase font-bold tracking-wider bg-rose-50 px-2 py-0.5 rounded-pill border border-rose-200">
                  ⚠️ Требуется свежий бэкап (&gt; 36ч)
                </span>
              )}
            </div>
            <h3 className="font-serif-med text-base sm:text-lg font-bold text-dark mt-1">
              Регулярное резервное копирование и проверка восстановления
            </h3>
            <p className="text-xs text-neutral-600">
              Ежедневный архив БД (<code className="font-mono bg-neutral-100 px-1 py-0.5 rounded text-[11px]">server/data/</code>) + файлов (<code className="font-mono bg-neutral-100 px-1 py-0.5 rounded text-[11px]">/uploads</code>), контрольные суммы SHA-256 критических таблиц платежей и тест разворачивания во временную среду.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunBackupNow}
              disabled={runningBackup}
              className="btn-pill bg-dark hover:bg-neutral-800 text-white text-xs font-semibold px-4 py-2 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Archive className="w-3.5 h-3.5 text-orange" />
              <span>{runningBackup ? 'Создание...' : 'Сделать бэкап сейчас'}</span>
            </button>
            <button
              type="button"
              onClick={handleVerifyBackupNow}
              disabled={verifyingBackup}
              className="btn-pill bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold px-3.5 py-2 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{verifyingBackup ? 'Проверка...' : 'Проверить восстановление'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/70 space-y-1">
            <span className="text-[11px] font-semibold text-neutral-500 block">Последний бэкап</span>
            {backupStatus?.lastBackup ? (
              <>
                <div className="font-bold text-dark">{backupStatus.lastBackup.createdAtMsk}</div>
                <div className="text-[11px] text-neutral-500 font-mono">
                  {Math.round(backupStatus.lastBackup.sizeBytes / 1024).toLocaleString('ru-RU')} КБ · {backupStatus.lastBackup.status === 'success' ? '✓ Успешно' : '⚠️ Предупреждение'}
                </div>
              </>
            ) : (
              <div className="text-neutral-500">{loadingBackups ? 'Загрузка...' : 'Автоматических бэкапов ещё не запускалось'}</div>
            )}
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/70 space-y-1">
            <span className="text-[11px] font-semibold text-neutral-500 block">Проверка восстановления</span>
            {backupStatus?.lastVerification ? (
              <>
                <div className={`font-bold ${backupStatus.lastVerification.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {backupStatus.lastVerification.ok ? '✓ Целостность подтверждена' : '✕ Ошибка сверки'}
                </div>
                <div className="text-[11px] text-neutral-500">
                  {backupStatus.lastVerification.checkedAtMsk} · Польз.: {backupStatus.lastVerification.restoredCounts?.users}, Опер.: {backupStatus.lastVerification.restoredCounts?.operations}, Дисц.: {backupStatus.lastVerification.restoredCounts?.disciplines}
                </div>
              </>
            ) : (
              <div className="text-neutral-500">Ещё не проверялось</div>
            )}
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/70 space-y-1">
            <span className="text-[11px] font-semibold text-neutral-500 block">Внешнее хранилище</span>
            <div className={`font-bold ${backupStatus?.remoteConfigured ? 'text-emerald-700' : 'text-amber-700'}`}>
              {backupStatus?.remoteConfigured ? '✓ Настроен off-site sync' : 'Локальный диск (настройте BACKUP_REMOTE_SYNC_CMD в .env)'}
            </div>
            <div className="text-[11px] text-neutral-500">
              Защита PDF.js: {siteSettings?.watermarkEnabled !== false ? 'водяной знак активен' : 'выкл.'}
            </div>
          </div>
        </div>

        {backupStatus?.files && backupStatus.files.length > 0 && (
          <div className="overflow-x-auto border border-neutral-200/80 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500">
                <tr>
                  <th className="px-3.5 py-2 font-semibold">Архив</th>
                  <th className="px-3.5 py-2 font-semibold">Дата (МСК)</th>
                  <th className="px-3.5 py-2 font-semibold">Размер</th>
                  <th className="px-3.5 py-2 font-semibold text-right">Скачать</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {backupStatus.files.slice(0, 8).map((f: any) => (
                  <tr key={f.filename}>
                    <td className="px-3.5 py-2 font-mono text-dark">{f.filename}</td>
                    <td className="px-3.5 py-2 text-neutral-600">{f.modifiedAtMsk}</td>
                    <td className="px-3.5 py-2 font-mono text-neutral-600">
                      {(f.sizeBytes / (1024 * 1024)).toFixed(2)} МБ
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadBackupFile(f.filename)}
                        className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-dark rounded-lg text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Скачать</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </>
      )}

      {/* View 3: Courses, Lectures & Exam Management */}
      {adminTab === 'courses' && (
        <>
      {/* Select Discipline Card */}
      <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <label className="font-mono-med text-xs sm:text-sm font-bold uppercase tracking-wider text-dark">
            Выберите дисциплину:
          </label>
          <button
            onClick={() => setShowAddDisciplineModal(true)}
            className="text-xs sm:text-sm text-orange hover:underline font-medium inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Добавить дисциплину</span>
          </button>
        </div>

        <select
          value={selectedDisciplineId}
          onChange={e => setSelectedDisciplineId(e.target.value)}
          className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-3 text-xs sm:text-sm text-dark font-medium focus:outline-none focus:border-orange min-h-[44px] sm:min-h-[48px]"
        >
          {disciplines.map(d => (
            <option key={d.id} value={d.id}>
              {d.title} ({d.lectures.length} лекций)
            </option>
          ))}
        </select>
      </div>

      {/* Discipline Exam Material Card (Билеты и методические пособия к экзамену) */}
      {activeDiscipline && (
        <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-mono-med text-[10px] sm:text-[11px] uppercase text-orange font-bold tracking-wider">
                Экзаменационный фонд
              </div>
              <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
                Файл билетов и методичка к экзамену ({activeDiscipline.shortCode || activeDiscipline.title})
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Основной экзаменационный документ, доступный студентам во вкладке «Экзамен».
              </p>
            </div>

            {/* Hidden Input & Upload Button */}
            <div className="flex items-center gap-2">
              <input
                type="file"
                ref={disciplineExamFileRef}
                onChange={handleUploadDisciplineExamFile}
                accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => disciplineExamFileRef.current?.click()}
                disabled={isUploadingDisciplineExam}
                className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 py-2 px-3 sm:px-4 min-h-[44px] cursor-pointer shadow-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploadingDisciplineExam ? 'Загрузка...' : 'Загрузить файл билетов'}</span>
              </button>
            </div>
          </div>

          {disciplineExamUploadSuccess && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-btn text-xs text-green-700 font-medium">
              ✓ {disciplineExamUploadSuccess}
            </div>
          )}

          {disciplineExamUploadError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-btn text-xs text-red-600 font-medium">
              {disciplineExamUploadError}
            </div>
          )}

          {activeDiscipline.examMaterial ? (
            <div className="bg-neutral-50 border border-neutral-200/80 rounded-item p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-btn bg-dark flex items-center justify-center text-orange shrink-0 shadow-sm">
                  <FileText className="w-5 h-5 text-orange" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-semibold text-dark truncate">
                    {cleanFileName(activeDiscipline.examMaterial.name)}
                  </h4>
                  <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-neutral-400 font-mono-med mt-0.5">
                    <span className="uppercase font-bold text-orange">{activeDiscipline.examMaterial.format}</span>
                    <span>·</span>
                    <span>{activeDiscipline.examMaterial.size}</span>
                    {activeDiscipline.examMaterial.url && (
                      <>
                        <span>·</span>
                        <span className="text-neutral-500 truncate max-w-[220px]">{activeDiscipline.examMaterial.url}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={resolveAssetUrl(activeDiscipline.examMaterial.url)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-pill bg-white hover:bg-neutral-100 text-dark border border-neutral-200 text-xs font-medium py-2 px-3.5 min-h-[38px] flex items-center gap-1.5 shadow-sm"
                  title="Открыть и просмотреть текущий файл"
                >
                  <Eye className="w-3.5 h-3.5 text-orange" />
                  <span>Открыть файл</span>
                </a>
                <button
                  type="button"
                  onClick={() => disciplineExamFileRef.current?.click()}
                  className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium py-2 px-3 min-h-[38px] flex items-center gap-1 border border-neutral-200 cursor-pointer"
                  title="Заменить файл на сервере"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Заменить</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-neutral-50 border border-dashed border-neutral-300 rounded-item p-5 text-center text-xs text-neutral-500 space-y-1">
              <p className="font-medium text-neutral-700">Файл экзаменационных билетов пока не прикреплен к этой дисциплине.</p>
              <p className="text-[11px] text-neutral-400">Нажмите кнопку «Загрузить файл билетов» (до 250 МБ, PDF, DOCX или ZIP).</p>
            </div>
          )}
        </div>
      )}

      {/* Lectures Management */}
      {activeDiscipline && (
        <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              Лекции дисциплины ({activeDiscipline.lectures.length})
            </h3>
            <button
              onClick={() => setShowAddLectureModal(true)}
              className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 py-2 px-3 sm:px-4 min-h-[44px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Добавить лекцию</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3">
            {activeDiscipline.lectures.map((lecture, idx) => (
              <div
                key={lecture.id}
                className="bg-neutral-50 border border-neutral-200/80 rounded-item p-3.5 sm:p-4 flex items-center justify-between gap-2.5 hover:border-neutral-300 transition-colors"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <span className="font-mono-med text-xs sm:text-sm font-bold text-orange shrink-0">
                    #{lecture.order}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-semibold text-dark truncate">
                      {lecture.title}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-neutral-500 font-mono-med mt-0.5">
                      <span className="text-neutral-400">Тест: {lecture.quiz.questions.length} вопр.</span>
                      <span>·</span>
                      <span className="uppercase font-bold text-orange">{lecture.material.format}</span>
                      <span>·</span>
                      <span className="truncate max-w-[130px] text-neutral-600" title={cleanFileName(lecture.material.name)}>
                        {cleanFileName(lecture.material.name)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Open / Preview File */}
                  {lecture.material?.url && (
                    <a
                      href={resolveAssetUrl(lecture.material.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-badge bg-white border border-neutral-200 text-orange hover:bg-orange-light flex items-center gap-1 text-[11px] font-mono-med px-2"
                      title={`Открыть файл: ${cleanFileName(lecture.material.name)} (${lecture.material.size})`}
                    >
                      <Eye className="w-3.5 h-3.5 text-orange" />
                      <span className="hidden sm:inline">Файл</span>
                    </a>
                  )}

                  {/* Reorder Buttons */}
                  <button
                    disabled={idx === 0}
                    onClick={() => reorderLectures(activeDiscipline.id, 'up', idx)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-neutral-600 disabled:opacity-30 hover:bg-neutral-100"
                    title="Переместить выше"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={idx === activeDiscipline.lectures.length - 1}
                    onClick={() => reorderLectures(activeDiscipline.id, 'down', idx)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-neutral-600 disabled:opacity-30 hover:bg-neutral-100"
                    title="Переместить ниже"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  {/* Edit Lecture */}
                  <button
                    onClick={() => handleOpenEditLecture(lecture)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-blue-600 hover:bg-blue-50"
                    title="Редактировать название и конспект"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  {/* Manage / Edit Questions in this Quiz */}
                  <button
                    onClick={() => setManageQuizId(lecture.quiz.id)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-orange hover:bg-orange-light flex items-center gap-1 text-[11px] font-mono-med px-2"
                    title="Управление вопросами теста (просмотр, редактирование, удаление)"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Тест ({lecture.quiz.questions.length})</span>
                  </button>

                  {/* Delete Lecture */}
                  <button
                    onClick={() => {
                      if (confirm(`Удалить лекцию "${lecture.title}"?`)) {
                        deleteLecture(activeDiscipline.id, lecture.id);
                      }
                    }}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-red-500 hover:bg-red-50"
                    title="Удалить лекцию"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exam Sections Management (TZ Section 6: порядок разделов можно менять) */}
      {activeDiscipline && (
        <div className="bg-white rounded-card p-4 sm:p-6 shadow-med-soft border border-neutral-100/60 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              Экзаменационные разделы ({activeDiscipline.examSections.length})
            </h3>
            <button
              onClick={() => setShowAddExamSectionModal(true)}
              className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 py-2 px-3 sm:px-4 min-h-[44px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Добавить раздел</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3">
            {activeDiscipline.examSections.map((section, idx) => (
              <div
                key={section.id}
                className="bg-neutral-50 border border-neutral-200/80 rounded-item p-3.5 sm:p-4 flex items-center justify-between gap-2.5 hover:border-neutral-300 transition-colors"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <span className="font-mono-med text-xs sm:text-sm font-bold text-orange shrink-0">
                    #{section.order}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-semibold text-dark truncate">
                      {section.title}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-neutral-500 font-mono-med mt-0.5">
                      <span className="text-neutral-400">Тест: {section.quiz.questions.length} вопр.</span>
                      <span>·</span>
                      <span className="uppercase font-bold text-orange">{section.material.format}</span>
                      <span>·</span>
                      <span className="truncate max-w-[130px] text-neutral-600" title={cleanFileName(section.material.name)}>
                        {cleanFileName(section.material.name)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Open / Preview File */}
                  {section.material?.url && (
                    <a
                      href={resolveAssetUrl(section.material.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-badge bg-white border border-neutral-200 text-orange hover:bg-orange-light flex items-center gap-1 text-[11px] font-mono-med px-2"
                      title={`Открыть файл: ${cleanFileName(section.material.name)} (${section.material.size})`}
                    >
                      <Eye className="w-3.5 h-3.5 text-orange" />
                      <span className="hidden sm:inline">Файл</span>
                    </a>
                  )}

                  {/* Reorder Buttons */}
                  <button
                    disabled={idx === 0}
                    onClick={() => reorderExamSections(activeDiscipline.id, 'up', idx)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-neutral-600 disabled:opacity-30 hover:bg-neutral-100"
                    title="Переместить выше"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    disabled={idx === activeDiscipline.examSections.length - 1}
                    onClick={() => reorderExamSections(activeDiscipline.id, 'down', idx)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-neutral-600 disabled:opacity-30 hover:bg-neutral-100"
                    title="Переместить ниже"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  {/* Manage Questions in this Exam Quiz */}
                  <button
                    onClick={() => setManageQuizId(section.quiz.id)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-orange hover:bg-orange-light flex items-center gap-1 text-[11px] font-mono-med px-2"
                    title="Управление вопросами раздела"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Тест ({section.quiz.questions.length})</span>
                  </button>

                  {/* Edit Section */}
                  <button
                    onClick={() => handleOpenEditExamSection(section)}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-neutral-600 hover:text-dark hover:bg-neutral-100"
                    title="Редактировать раздел"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  {/* Delete Section */}
                  <button
                    onClick={() => {
                      if (confirm(`Удалить экзаменационный раздел "${section.title}"?`)) {
                        deleteExamSection(activeDiscipline.id, section.id);
                      }
                    }}
                    className="p-1.5 rounded-badge bg-white border border-neutral-200 text-red-500 hover:bg-red-50"
                    title="Удалить раздел"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Final Course Quiz Management (TZ Section 6: выбор вопросов итогового теста) */}
      {activeDiscipline && (
        <div className="bg-dark text-white rounded-hero p-5 sm:p-7 lg:p-8 shadow-med-soft space-y-3.5 sm:space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-med text-[10px] sm:text-[11px] font-bold text-orange uppercase tracking-wider">
              ФИНАЛЬНЫЙ ТЕСТ КУРСА (ТЗ РАЗДЕЛ 6)
            </span>
            <span className="font-mono-med text-xs sm:text-sm text-neutral-400">
              {activeDiscipline.finalCourseQuiz.questions.length} вопросов
            </span>
          </div>

          <h3 className="font-serif-med text-lg sm:text-xl md:text-2xl font-bold leading-snug">
            {activeDiscipline.finalCourseQuiz.title}
          </h3>

          <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-3xl">
            Вы можете сформировать итоговый тест автоматически из всех вопросов лекционного курса или добавить индивидуальные экзаменационные вопросы.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1">
            <button
              onClick={() => {
                generateFinalCourseQuiz(activeDiscipline.id);
                alert(`Итоговый тест сформирован! Всего вопросов: ${activeDiscipline.lectures.flatMap(l => l.quiz.questions).length}`);
              }}
              className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm py-2.5 sm:py-3 flex-1 min-h-[44px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>Объединить все вопросы лекций</span>
            </button>

            <button
              onClick={() => setManageQuizId(activeDiscipline.finalCourseQuiz.id)}
              className="btn-pill bg-neutral-800 hover:bg-neutral-700 text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 border border-neutral-700 py-2.5 sm:py-3 flex-1 min-h-[44px]"
            >
              <HelpCircle className="w-4 h-4 text-orange" />
              <span>Вопросы теста ({activeDiscipline.finalCourseQuiz.questions.length})</span>
            </button>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modal: Add Discipline */}
      {showAddDisciplineModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-card p-6 sm:p-8 w-full max-w-md sm:max-w-lg shadow-float space-y-4 sm:space-y-5">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              Новая дисциплина
            </h3>
            <form onSubmit={handleCreateDiscipline} className="space-y-3 sm:space-y-4">
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Название:</label>
                <input
                  type="text"
                  required
                  value={newDisciplineTitle}
                  onChange={e => setNewDisciplineTitle(e.target.value)}
                  placeholder="например, Эндокринология"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Направление / Специализация:</label>
                <input
                  type="text"
                  value={newDisciplineDept}
                  onChange={e => setNewDisciplineDept(e.target.value)}
                  placeholder="например, Терапия"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                />
              </div>

              <div className="flex gap-2 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDisciplineModal(false)}
                  className="flex-1 btn-pill bg-neutral-200 text-dark text-xs sm:text-sm font-medium py-2.5 min-h-[44px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-pill bg-orange text-white text-xs sm:text-sm font-semibold py-2.5 min-h-[44px]"
                >
                  Создать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Lecture */}
      {showAddLectureModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-card p-6 sm:p-8 w-full max-w-md sm:max-w-lg md:max-w-xl shadow-float space-y-4 sm:space-y-5 max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              Добавить лекцию в курс
            </h3>
            <form onSubmit={handleCreateLecture} className="space-y-3 sm:space-y-4">
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Название темы:</label>
                <input
                  type="text"
                  required
                  value={lectureTitle}
                  onChange={e => setLectureTitle(e.target.value)}
                  placeholder="например, Острая сердечная недостаточность"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Краткий конспект / тезисы:</label>
                <textarea
                  rows={3}
                  value={lectureSummary}
                  onChange={e => setLectureSummary(e.target.value)}
                  placeholder="Основные патогенетические механизмы, критерии диагностики и клинические проявления..."
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Формат файла:</label>
                <select
                  value={lectureFileFormat}
                  onChange={e => setLectureFileFormat(e.target.value as any)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                >
                  <option value="PDF">PDF (рекомендуется)</option>
                  <option value="DOCX">DOCX</option>
                  <option value="HTML">HTML</option>
                </select>
              </div>

              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">
                  Файл конспекта / методички:
                </label>
                <div className="mt-1 flex flex-col gap-2">
                  <input
                    type="file"
                    ref={lectureFileRef}
                    onChange={handleLectureFileUpload}
                    accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip"
                    className="hidden"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => lectureFileRef.current?.click()}
                      disabled={isUploading}
                      className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 border border-neutral-300"
                    >
                      <Upload className="w-3.5 h-3.5 text-orange" />
                      <span>{isUploading ? 'Загрузка...' : 'Выбрать файл с устройства'}</span>
                    </button>
                    {uploadedFileName && (
                      <span className="text-xs text-green-700 font-mono-med bg-green-50 px-2 py-1 rounded border border-green-200 truncate">
                        ✓ {uploadedFileName} ({uploadedFileSize})
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    {uploadedFileUrl
                      ? `Файл загружен на сервер: ${uploadedFileUrl}`
                      : 'Разрешены PDF, DOCX, фото конспектов (JPG, PNG) и ZIP-архивы до 250 МБ.'}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddLectureModal(false)}
                  className="flex-1 btn-pill bg-neutral-200 text-dark text-xs sm:text-sm font-medium py-2.5 min-h-[44px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-pill bg-orange text-white text-xs sm:text-sm font-semibold py-2.5 min-h-[44px]"
                >
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Exam Section */}
      {showAddExamSectionModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-card p-6 sm:p-8 w-full max-w-md sm:max-w-lg md:max-w-xl shadow-float space-y-4 sm:space-y-5 max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              Добавить экзаменационный раздел
            </h3>
            <form onSubmit={handleCreateExamSection} className="space-y-3 sm:space-y-4">
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Название раздела:</label>
                <input
                  type="text"
                  required
                  value={sectionTitle}
                  onChange={e => setSectionTitle(e.target.value)}
                  placeholder="например, Патология миокарда и сосудов"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Описание / билеты:</label>
                <textarea
                  rows={3}
                  value={sectionDescription}
                  onChange={e => setSectionDescription(e.target.value)}
                  placeholder="Билеты №1-15, типовые клинические кейсы и ситуационные задачи..."
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">
                  Файл экзаменационных материалов / билетов:
                </label>
                <div className="mt-1 flex flex-col gap-2">
                  <input
                    type="file"
                    ref={examSectionFileRef}
                    onChange={handleExamSectionFileUpload}
                    accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip"
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => examSectionFileRef.current?.click()}
                      disabled={isExamUploading}
                      className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 border border-neutral-300"
                    >
                      <Upload className="w-3.5 h-3.5 text-orange" />
                      <span>{isExamUploading ? 'Загрузка...' : 'Выбрать файл с устройства'}</span>
                    </button>
                    {examUploadedFileName && (
                      <span className="text-xs text-green-700 font-mono-med bg-green-50 px-2 py-1 rounded border border-green-200 truncate">
                        ✓ {examUploadedFileName} ({examUploadedFileSize})
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    {examUploadedFileUrl
                      ? `Файл загружен на сервер: ${examUploadedFileUrl}`
                      : 'Разрешены PDF, DOCX, фото билетов (JPG, PNG) и архивы до 250 МБ.'}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddExamSectionModal(false)}
                  className="flex-1 btn-pill bg-neutral-200 text-dark text-xs sm:text-sm font-medium py-2.5 min-h-[44px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-pill bg-orange text-white text-xs sm:text-sm font-semibold py-2.5 min-h-[44px]"
                >
                  Создать раздел
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Question to Quiz */}
      {showAddQuestionModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-card p-6 sm:p-8 w-full max-w-md sm:max-w-xl md:max-w-2xl shadow-float space-y-4 sm:space-y-5 max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              {editingQuestion ? 'Редактировать вопрос' : 'Добавить вопрос к тестированию'}
            </h3>
            <form onSubmit={handleAddQuestion} className="space-y-3 sm:space-y-4">
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Тип вопроса:</label>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionType('single');
                      setSelectedCorrectOptions(['opt-1']);
                    }}
                    className={`btn-pill py-2.5 sm:py-3 text-xs sm:text-sm font-medium min-h-[44px] ${
                      questionType === 'single' ? 'bg-orange text-white' : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    Один верный ответ
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionType('multiple')}
                    className={`btn-pill py-2.5 sm:py-3 text-xs sm:text-sm font-medium min-h-[44px] ${
                      questionType === 'multiple' ? 'bg-orange text-white' : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    Несколько ответов
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Формулировка вопроса:</label>
                <textarea
                  required
                  rows={2}
                  value={questionText}
                  onChange={e => setQuestionText(e.target.value)}
                  placeholder="Какой фактор вызывает..."
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">
                  Варианты ответов ({questionType === 'single' ? 'отметьте радиокнопкой верный' : 'отметьте чекбоксами верные'}):
                </label>
                <div className="space-y-2 sm:space-y-2.5 mt-1">
                  {[
                    { id: 'opt-1', val: opt1, setVal: setOpt1, ph: 'Вариант 1 (обязательно)' },
                    { id: 'opt-2', val: opt2, setVal: setOpt2, ph: 'Вариант 2 (обязательно)' },
                    { id: 'opt-3', val: opt3, setVal: setOpt3, ph: 'Вариант 3 (необязательно)' },
                    { id: 'opt-4', val: opt4, setVal: setOpt4, ph: 'Вариант 4 (необязательно)' }
                  ].map((opt, i) => (
                    <div key={opt.id} className="flex items-center gap-2.5 sm:gap-3">
                      {questionType === 'single' ? (
                        <input
                          type="radio"
                          name="correct-opt"
                          checked={correctOptIndex === i}
                          onChange={() => setCorrectOptIndex(i)}
                          className="w-4 h-4 sm:w-5 sm:h-5 text-orange focus:ring-orange"
                        />
                      ) : (
                        <input
                          type="checkbox"
                          checked={selectedCorrectOptions.includes(opt.id)}
                          onChange={() => {
                            setSelectedCorrectOptions(prev =>
                              prev.includes(opt.id)
                                ? prev.filter(x => x !== opt.id)
                                : [...prev, opt.id]
                            );
                          }}
                          className="w-4 h-4 sm:w-5 sm:h-5 text-orange rounded focus:ring-orange"
                        />
                      )}
                      <input
                        type="text"
                        required={i < 2}
                        placeholder={opt.ph}
                        value={opt.val}
                        onChange={e => opt.setVal(e.target.value)}
                        className="flex-1 bg-neutral-50 border border-neutral-200 rounded-btn p-2 sm:p-2.5 text-xs sm:text-sm text-dark focus:border-orange focus:outline-none min-h-[38px] sm:min-h-[42px]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Пояснение к ответу:</label>
                <input
                  type="text"
                  value={questionExplanation}
                  onChange={e => setQuestionExplanation(e.target.value)}
                  placeholder="Объяснение для разбора ошибок..."
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                />
              </div>

              <div className="flex gap-2 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestion(null);
                    setShowAddQuestionModal(false);
                  }}
                  className="flex-1 btn-pill bg-neutral-200 text-dark text-xs sm:text-sm font-medium py-2.5 min-h-[44px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-pill bg-orange text-white text-xs sm:text-sm font-semibold py-2.5 min-h-[44px]"
                >
                  {editingQuestion ? 'Сохранить вопрос' : 'Добавить вопрос'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Exam Section */}
      {showEditExamSectionModal && editingExamSection && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-card p-6 sm:p-8 w-full max-w-md sm:max-w-lg md:max-w-xl shadow-float space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              Редактировать экзаменационный раздел #{editingExamSection.order}
            </h3>
            <form onSubmit={handleSaveEditExamSection} className="space-y-3 sm:space-y-4">
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Название билета / раздела:</label>
                <input
                  type="text"
                  required
                  value={editExamSectionTitle}
                  onChange={e => setEditExamSectionTitle(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Описание / вопросы билета:</label>
                <textarea
                  rows={3}
                  value={editExamSectionSummary}
                  onChange={e => setEditExamSectionSummary(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Формат материала:</label>
                <select
                  value={editExamSectionFormat}
                  onChange={e => setEditExamSectionFormat(e.target.value as any)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                >
                  <option value="PDF">PDF</option>
                  <option value="DOCX">DOCX</option>
                  <option value="HTML">HTML</option>
                </select>
              </div>

              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">
                  Файл экзаменационного материала:
                </label>
                <div className="mt-1 flex flex-col gap-2">
                  <input
                    type="file"
                    ref={editExamSectionFileRef}
                    onChange={handleEditExamSectionFileUpload}
                    accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip"
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => editExamSectionFileRef.current?.click()}
                      disabled={isEditExamUploading}
                      className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 border border-neutral-300 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-orange" />
                      <span>{isEditExamUploading ? 'Загрузка...' : 'Заменить файл'}</span>
                    </button>
                    {(editExamUploadedFileUrl || editingExamSection.material.url) && (
                      <a
                        href={resolveAssetUrl(editExamUploadedFileUrl || editingExamSection.material.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-pill bg-white hover:bg-neutral-100 text-orange border border-neutral-200 text-xs py-2 px-3 flex items-center gap-1.5 shadow-sm"
                        title="Открыть текущий файл"
                      >
                        <Eye className="w-3.5 h-3.5 text-orange" />
                        <span>Открыть файл</span>
                      </a>
                    )}
                    {editExamUploadedFileName && (
                      <span className="text-xs text-green-700 font-mono-med bg-green-50 px-2 py-1 rounded border border-green-200 truncate">
                        ✓ {editExamUploadedFileName} ({editExamUploadedFileSize})
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    {editExamUploadedFileUrl
                      ? `Текущий URL файла: ${editExamUploadedFileUrl}`
                      : `Прикреплен: ${editingExamSection.material.name}`}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditExamSectionModal(false);
                    setEditingExamSection(null);
                  }}
                  className="flex-1 btn-pill bg-neutral-200 text-dark text-xs sm:text-sm font-medium py-2.5 min-h-[44px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-pill bg-orange text-white text-xs sm:text-sm font-semibold py-2.5 min-h-[44px]"
                >
                  Сохранить раздел
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditLectureModal && editingLecture && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-card p-6 sm:p-8 w-full max-w-md sm:max-w-lg md:max-w-xl shadow-float space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
              Редактировать лекцию #{editingLecture.order}
            </h3>
            <form onSubmit={handleSaveEditLecture} className="space-y-3 sm:space-y-4">
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Название темы:</label>
                <input
                  type="text"
                  required
                  value={editLectureTitle}
                  onChange={e => setEditLectureTitle(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Краткий конспект / тезисы:</label>
                <textarea
                  rows={3}
                  value={editLectureSummary}
                  onChange={e => setEditLectureSummary(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">Формат файла:</label>
                <select
                  value={editLectureFormat}
                  onChange={e => setEditLectureFormat(e.target.value as any)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-btn p-2.5 sm:p-3 text-xs sm:text-sm text-dark mt-1 focus:border-orange focus:outline-none min-h-[42px]"
                >
                  <option value="PDF">PDF</option>
                  <option value="DOCX">DOCX</option>
                  <option value="HTML">HTML</option>
                </select>
              </div>

              <div>
                <label className="text-xs sm:text-sm font-mono-med text-neutral-500 uppercase">
                  Файл методички / конспекта:
                </label>
                <div className="mt-1 flex flex-col gap-2">
                  <input
                    type="file"
                    ref={editLectureFileRef}
                    onChange={handleEditLectureFileUpload}
                    accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip"
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => editLectureFileRef.current?.click()}
                      disabled={isUploading}
                      className="btn-pill bg-neutral-100 hover:bg-neutral-200 text-dark text-xs font-mono-med flex items-center gap-1.5 py-2 px-3 border border-neutral-300 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-orange" />
                      <span>{isUploading ? 'Загрузка...' : 'Заменить файл'}</span>
                    </button>
                    {(editUploadedFileUrl || editingLecture.material.url) && (
                      <a
                        href={resolveAssetUrl(editUploadedFileUrl || editingLecture.material.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-pill bg-white hover:bg-neutral-100 text-orange border border-neutral-200 text-xs py-2 px-3 flex items-center gap-1.5 shadow-sm"
                        title="Открыть текущий файл"
                      >
                        <Eye className="w-3.5 h-3.5 text-orange" />
                        <span>Открыть файл</span>
                      </a>
                    )}
                    {editUploadedFileName && (
                      <span className="text-xs text-green-700 font-mono-med bg-green-50 px-2 py-1 rounded border border-green-200 truncate">
                        ✓ {editUploadedFileName} ({editUploadedFileSize})
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    {editUploadedFileUrl
                      ? `Текущий URL файла: ${editUploadedFileUrl}`
                      : `Прикреплен: ${editingLecture.material.name}`}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditLectureModal(false);
                    setEditingLecture(null);
                  }}
                  className="flex-1 btn-pill bg-neutral-200 text-dark text-xs sm:text-sm font-medium py-2.5 min-h-[44px]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-pill bg-orange text-white text-xs sm:text-sm font-semibold py-2.5 min-h-[44px]"
                >
                  Сохранить изменения
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Manage Quiz Questions */}
      {manageQuizId && (() => {
        const managed = findQuizById(manageQuizId);
        if (!managed) return null;
        const { quiz, parentTitle } = managed;

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
            <div className="bg-white rounded-card p-5 sm:p-7 w-full max-w-2xl lg:max-w-3xl shadow-float space-y-4 max-h-[90vh] flex flex-col">
              <div className="flex items-start justify-between border-b border-neutral-200 pb-3 shrink-0">
                <div>
                  <span className="font-mono-med text-[10px] text-orange uppercase font-bold tracking-wider">
                    {parentTitle}
                  </span>
                  <h3 className="font-serif-med text-lg sm:text-xl font-bold text-dark">
                    {quiz.title} ({quiz.questions.length} вопросов)
                  </h3>
                </div>
                <button
                  onClick={() => setManageQuizId(null)}
                  className="p-1 rounded-full text-neutral-400 hover:text-dark hover:bg-neutral-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Questions List */}
              <div className="overflow-y-auto space-y-3 pr-1 flex-1">
                {quiz.questions.length === 0 ? (
                  <p className="text-sm text-neutral-400 py-8 text-center">
                    В этом тесте пока нет вопросов. Нажмите кнопку ниже, чтобы добавить первый вопрос.
                  </p>
                ) : (
                  quiz.questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="p-3.5 bg-neutral-50 rounded-item border border-neutral-200 space-y-2 hover:border-neutral-300 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2">
                          <span className="font-mono-med text-xs font-bold text-orange shrink-0 pt-0.5">
                            #{qIdx + 1}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-dark">
                            {q.text}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleOpenEditQuestion(q)}
                            className="p-1.5 rounded-badge bg-white border border-neutral-200 text-blue-600 hover:bg-blue-50"
                            title="Редактировать вопрос"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Удалить вопрос #${qIdx + 1}?`)) {
                                deleteQuestionFromQuiz(manageQuizId, q.id);
                              }
                            }}
                            className="p-1.5 rounded-badge bg-white border border-neutral-200 text-red-500 hover:bg-red-50"
                            title="Удалить вопрос"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                        {q.options.map(opt => {
                          const isCorrect = q.correctOptionIds.includes(opt.id);
                          return (
                            <div
                              key={opt.id}
                              className={`text-xs p-2 rounded border flex items-center gap-1.5 ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                                  : 'bg-white border-neutral-200 text-neutral-600'
                              }`}
                            >
                              <span className="shrink-0 text-[10px] font-mono-med">
                                {isCorrect ? '✓' : '•'}
                              </span>
                              <span className="truncate">{opt.text}</span>
                            </div>
                          );
                        })}
                      </div>

                      {q.explanation && (
                        <p className="text-[11px] text-neutral-500 bg-white p-2 rounded border border-neutral-100">
                          <span className="font-semibold text-dark">Пояснение:</span> {q.explanation}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-neutral-200 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setTargetQuizId(manageQuizId);
                    setEditingQuestion(null);
                    setQuestionText('');
                    setQuestionExplanation('');
                    setOpt1('');
                    setOpt2('');
                    setOpt3('');
                    setOpt4('');
                    setCorrectOptIndex(0);
                    setSelectedCorrectOptions(['opt-1']);
                    setQuestionType('single');
                    setShowAddQuestionModal(true);
                  }}
                  className="btn-pill bg-orange hover:bg-orange-hover text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 py-2 px-4"
                >
                  <Plus className="w-4 h-4" />
                  <span>Добавить новый вопрос</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManageQuizId(null)}
                  className="btn-pill bg-neutral-200 text-dark text-xs sm:text-sm font-medium py-2 px-4"
                >
                  Закрыть
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
