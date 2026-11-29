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
  format: 'PDF' | 'DOCX' | 'HTML' | 'MD' | 'JPG' | 'PNG' | 'WEBP' | 'ZIP' | string;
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

export type SubscriptionTier = 'free' | 'premium';

export type PaymentPlanId = 'semester' | 'year' | 'lifetime';

export interface PaymentPlan {
  id: PaymentPlanId;
  title: string;
  durationMonths: number;
  price: number;
  oldPrice?: number;
  popular?: boolean;
  badge?: string;
  description: string;
}

export interface PaymentRecord {
  id: string;
  planId: PaymentPlanId;
  planTitle: string;
  amount: number;
  currency: string;
  method: 'sbp' | 'card' | 'tpay';
  timestamp: string;
  status: 'succeeded' | 'pending' | 'failed';
  receiptUrl?: string;
}

export interface Discipline {
  id: string;
  slug: string;
  title: string;
  shortCode?: string;
  iconName: 
    | 'heart-pulse' 
    | 'microscope' 
    | 'stetho' 
    | 'pill' 
    | 'dna' 
    | 'bone' 
    | 'cells' 
    | 'virus' 
    | 'book' 
    | 'shield' 
    | 'flask' 
    | 'activity' 
    | 'scissors' 
    | 'languages';
  description: string;
  academicDepartment: string;
  lectures: Lecture[];
  examSections: ExamSection[];
  examMaterial?: LectureMaterial;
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

export type NotificationType = 'quiz_pass' | 'quiz_fail' | 'note' | 'pro' | 'system' | 'welcome';

export interface NotificationItem {
  id: string;
  title: string;
  message?: string;
  date: string;
  timestamp?: number;
  isRead: boolean;
  type?: NotificationType;
  disciplineId?: string;
  lectureId?: string;
  examSectionId?: string;
  step?: 1 | 2;
  actionUrl?: string;
  actionLabel?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  university: string;
  faculty: string;
  course: number;
  group: string;
  subscriptionTier: SubscriptionTier;
  subscriptionPlan?: PaymentPlanId;
  subscriptionExpiresAt?: string;
  paymentHistory: PaymentRecord[];
  unlockedLectures: string[]; // lecture IDs
  viewedNotes: string[]; // lecture IDs
  completedQuizzes: Record<string, QuizAttemptResult>;
  strictLocking: boolean; // if true, lectures unlock sequentially
  notifications?: NotificationItem[];
  token?: string;
  telegramId?: string | number;
  telegramUsername?: string;
  vkId?: string | number;
  authProvider?: 'email' | 'telegram' | 'vk' | 'guest';
}
