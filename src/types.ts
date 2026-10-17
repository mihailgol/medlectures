export type QuestionType = 'single' | 'multiple';

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options: QuestionOption[];
  correctOptionIds: string[];
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  passingScorePercent: number;
  questions: Question[];
}

export interface LectureMaterial {
  name: string;
  format: 'PDF' | 'DOCX' | 'HTML';
  size: string;
  url?: string;
  summary: string;
  fullContent?: string;
}

export interface Lecture {
  id: string;
  order: number;
  title: string;
  subtitle?: string;
  durationMinutes: number;
  material: LectureMaterial;
  quiz: Quiz;
}

export interface ExamSection {
  id: string;
  order: number;
  title: string;
  description: string;
  material: LectureMaterial;
  quiz: Quiz;
}

export interface Discipline {
  id: string;
  slug: string;
  title: string;
  shortCode?: string;
  iconName: 'heart-pulse' | 'microscope' | 'stetho' | 'pill' | 'dna' | 'bone' | 'cells' | 'virus' | 'book';
  description: string;
  academicDepartment: string;
  lectures: Lecture[];
  examSections: ExamSection[];
  finalCourseQuiz: Quiz;
  finalExamQuiz: Quiz;
}

export interface QuizAttemptResult {
  quizId: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  selectedAnswers: Record<string, string[]>;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  date: string;
  isRead: boolean;
  disciplineId?: string;
}

export interface UserProfile {
  name: string;
  avatarUrl?: string;
  university: string;
  faculty: string;
  course: number;
  group: string;
  unlockedLectures: string[]; // lecture IDs
  viewedNotes: string[]; // lecture IDs
  completedQuizzes: Record<string, QuizAttemptResult>;
  strictLocking: boolean; // if true, lectures unlock sequentially
  notifications?: NotificationItem[];
}
