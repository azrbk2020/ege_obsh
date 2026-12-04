import type { CardFacetType, CodifierSection, NotificationKind } from '../types/study';

export const CODIFIER_SECTIONS: CodifierSection[] = [
  {
    id: 1,
    shortTitle: 'Человек и культура',
    officialTitle: 'Раздел 1. Человек в обществе. Духовная культура',
    codeRange: '1.1–1.15',
    expectedCount: 15,
    accentHex: '#3730A3',
    accentClass: 'text-indigo-800 dark:text-indigo-300',
    softBgClass: 'bg-indigo-50/70 dark:bg-indigo-950/40',
    description: 'Биосоциальная природа человека, деятельность, познание и истина, системное строение общества, духовная культура, мораль, наука, образование, религия и искусство.',
  },
  {
    id: 2,
    shortTitle: 'Экономика',
    officialTitle: 'Раздел 2. Экономическая жизнь общества. Введение в экономику',
    codeRange: '2.1–2.18',
    expectedCount: 18,
    accentHex: '#047857',
    accentClass: 'text-emerald-800 dark:text-emerald-300',
    softBgClass: 'bg-emerald-50/70 dark:bg-emerald-950/40',
    description: 'Экономические системы, рынок, спрос и предложение, конкуренция, рынок труда, фирма и издержки, Банк России, инфляция, бюджет, налоги, ВВП и мировая экономика.',
  },
  {
    id: 3,
    shortTitle: 'Социальная сфера',
    officialTitle: 'Раздел 3. Социальная сфера. Введение в социологию',
    codeRange: '3.1–3.10',
    expectedCount: 10,
    accentHex: '#B45309',
    accentClass: 'text-amber-800 dark:text-amber-300',
    softBgClass: 'bg-amber-50/70 dark:bg-amber-950/40',
    description: 'Социальная стратификация, этносы и нации, молодёжь, статусы и мобильность, семья, социализация, девиантное поведение, конфликты и социальная политика РФ.',
  },
  {
    id: 4,
    shortTitle: 'Политика',
    officialTitle: 'Раздел 4. Политическая сфера. Введение в политологию',
    codeRange: '4.1–4.12',
    expectedCount: 12,
    accentHex: '#9F1239',
    accentClass: 'text-rose-800 dark:text-rose-300',
    softBgClass: 'bg-rose-50/70 dark:bg-rose-950/40',
    description: 'Политическая власть и система, государство и его форма, федеративное устройство и органы власти РФ, госуправление, политическая культура, партии, выборы, элиты и СМИ.',
  },
  {
    id: 5,
    shortTitle: 'Право',
    officialTitle: 'Раздел 5. Правовое регулирование общественных отношений в РФ. Введение в правоведение',
    codeRange: '5.1–5.20',
    expectedCount: 20,
    accentHex: '#1D4ED8',
    accentClass: 'text-blue-800 dark:text-blue-300',
    softBgClass: 'bg-blue-50/70 dark:bg-blue-950/40',
    description: 'Теория права, Конституция и гражданство РФ, гражданское, семейное, трудовое, налоговое, образовательное, административное, экологическое, уголовное и процессуальное право.',
  },
];

export const CARD_FACET_META: { id: CardFacetType; label: string; shortLabel: string }[] = [
  { id: 'definition', label: '1. Определение понятия', shortLabel: 'Определение' },
  { id: 'features', label: '2. Основные признаки', shortLabel: 'Признаки' },
  { id: 'classifications', label: '3. Классификации и виды', shortLabel: 'Виды' },
  { id: 'functions', label: '4. Функции и структура', shortLabel: 'Структура' },
  { id: 'causality', label: '5. Причинно-следственные связи', shortLabel: 'Связи' },
  { id: 'examples', label: '6. Конкретные примеры', shortLabel: 'Примеры' },
  { id: 'comparison', label: '7. Сравнение близких понятий', shortLabel: 'Сравнение' },
  { id: 'theory', label: '8. Теоретические положения', shortLabel: 'Теория' },
  { id: 'practice', label: '9. Практическая ситуация', shortLabel: 'Кейс' },
  { id: 'selfcheck', label: '10. Самопроверка', shortLabel: 'Проверка' },
];

export const NOTIFICATION_KIND_META: Record<NotificationKind, { label: string; short: string }> = {
  concept: { label: 'Понятие', short: 'Понятие' },
  theory: { label: 'Теоретическое положение', short: 'Теория' },
  example: { label: 'Пример из общественной жизни', short: 'Пример' },
  legal_fact: { label: 'Правовой факт', short: 'Правовой факт' },
  economic_law: { label: 'Экономическая закономерность', short: 'Закономерность' },
  comparison: { label: 'Сравнение понятий', short: 'Сравнение' },
  selfcheck: { label: 'Вопрос для самопроверки', short: 'Вопрос' },
};

export function getSectionById(id: number): CodifierSection {
  return CODIFIER_SECTIONS.find((s) => s.id === id) ?? CODIFIER_SECTIONS[0];
}
