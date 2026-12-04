export type SectionId = 1 | 2 | 3 | 4 | 5;

export type CardFacetType =
  | 'definition'
  | 'features'
  | 'classifications'
  | 'functions'
  | 'causality'
  | 'examples'
  | 'comparison'
  | 'theory'
  | 'practice'
  | 'selfcheck';

export type NotificationKind =
  | 'concept'
  | 'theory'
  | 'example'
  | 'legal_fact'
  | 'economic_law'
  | 'comparison'
  | 'selfcheck';

export type StudyMode = 'study' | 'ege' | 'review' | 'weakspots';

export type AppTab = 'learn' | 'codifier' | 'exam' | 'progress' | 'settings';

export type NotificationInterval = 15 | 30 | 60 | 120;

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  egeFocus: string;
}

export interface CodifierCard {
  /** Exact official FIPI ЕГЭ-2027 code, e.g. "1.1" through "5.20" */
  code: string;
  sectionId: SectionId;
  /** Official topic heading matching FIPI Codifier 2027 */
  topic: string;
  /** Core term(s) highlighted in the card */
  keyTerm: string;
  /** 1. Определение понятия */
  definition: string;
  /** 2. Основные признаки (3–4 критериальных признака для задания №18 ЕГЭ) */
  features: string[];
  /** 3. Классификации и виды */
  classifications: string[];
  /** 4. Функции и структура */
  functionsAndStructure: string[];
  /** 5. Причинно-следственные связи */
  causeAndEffect: string;
  /** 6. Конкретные примеры (развёрнутые модели для задания №19 ЕГЭ) */
  examples: string[];
  /** 7. Сравнение близких понятий */
  comparison: {
    pair: string;
    difference: string;
  };
  /** 8. Теоретические положения (для задания №20 и развёрнутого плана №24) */
  theoreticalStatements: string[];
  /** 9. Практическая ситуация (кейс) */
  practicalSituation: {
    scenario: string;
    analysis: string;
  };
  /** 10. Вопросы для самопроверки и режима «Экзамен» (минимум 2 на элемент) */
  questions: [QuizQuestion, QuizQuestion];
  /** Примечание по КИМ ЕГЭ-2027 и нормативной базе */
  egeNote?: string;
}

export interface CodifierSection {
  id: SectionId;
  shortTitle: string;
  officialTitle: string;
  codeRange: string;
  expectedCount: number;
  accentHex: string;
  accentClass: string;
  softBgClass: string;
  description: string;
}

export interface ElementProgress {
  code: string;
  views: number;
  knownCount: number;
  reviewCount: number;
  quizCorrect: number;
  quizWrong: number;
  lastStudiedAt: string | null;
}

export interface HistoryEntry {
  id: string;
  code: string;
  mode: StudyMode | 'exam' | 'notification';
  timestamp: string;
  outcome: 'viewed' | 'known' | 'needs_review' | 'quiz_correct' | 'quiz_wrong';
}

export interface NotificationSettings {
  enabled: boolean;
  intervalMinutes: NotificationInterval;
  startHour: number;
  endHour: number;
  activeSections: SectionId[];
  activeKinds: NotificationKind[];
}

export interface ActiveNotificationItem {
  id: string;
  code: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
}

export interface ExamRecord {
  id: string;
  date: string;
  sections: SectionId[];
  total: number;
  correct: number;
  durationSec: number;
}
