import type { CodifierCard, NotificationKind, SectionId } from '../types/study';
import { SECTION_1_CARDS } from './section1';
import { SECTION_2_CARDS } from './section2';
import { SECTION_3_CARDS } from './section3';
import { SECTION_4_CARDS } from './section4';
import { SECTION_5_CARDS } from './section5';
import { CODIFIER_SECTIONS, NOTIFICATION_KIND_META } from './sections';

export const ALL_CARDS: CodifierCard[] = [
  ...SECTION_1_CARDS,
  ...SECTION_2_CARDS,
  ...SECTION_3_CARDS,
  ...SECTION_4_CARDS,
  ...SECTION_5_CARDS,
];

export const CARDS_BY_CODE: Record<string, CodifierCard> = Object.fromEntries(
  ALL_CARDS.map((card) => [card.code, card])
);

export function getCardByCode(code: string): CodifierCard | undefined {
  return CARDS_BY_CODE[code];
}

export function getCardsBySection(sectionId: SectionId): CodifierCard[] {
  return ALL_CARDS.filter((c) => c.sectionId === sectionId);
}

export function searchCards(query: string, sectionFilter: SectionId | 'all' = 'all'): CodifierCard[] {
  const q = query.trim().toLowerCase();
  return ALL_CARDS.filter((card) => {
    if (sectionFilter !== 'all' && card.sectionId !== sectionFilter) return false;
    if (!q) return true;
    const haystack = [
      card.code,
      card.topic,
      card.keyTerm,
      card.definition,
      ...card.features,
      ...card.classifications,
      ...card.examples,
      card.comparison.pair,
      card.comparison.difference,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function buildNotificationPreview(
  card: CodifierCard,
  requestedKinds: NotificationKind[]
): { kind: NotificationKind; title: string; body: string } {
  const eligible: NotificationKind[] = requestedKinds.filter((kind) => {
    if (kind === 'legal_fact') return card.sectionId === 5 || card.sectionId === 4;
    if (kind === 'economic_law') return card.sectionId === 2;
    return true;
  });

  const pool = eligible.length > 0 ? eligible : (['concept', 'theory', 'example', 'comparison', 'selfcheck'] as NotificationKind[]);
  const kind = pool[Math.floor(Math.random() * pool.length)];
  const kindLabel = NOTIFICATION_KIND_META[kind].label;

  let body = card.definition;
  switch (kind) {
    case 'concept':
      body = card.definition;
      break;
    case 'theory':
      body = card.theoreticalStatements[0] || card.causeAndEffect;
      break;
    case 'example':
      body = card.examples[0] || card.practicalSituation.scenario;
      break;
    case 'legal_fact':
      body = card.egeNote || card.theoreticalStatements[0] || card.features[0];
      break;
    case 'economic_law':
      body = card.causeAndEffect || card.features[0];
      break;
    case 'comparison':
      body = `${card.comparison.pair}: ${card.comparison.difference}`;
      break;
    case 'selfcheck':
      body = `Вопрос: ${card.questions[0].question}`;
      break;
  }

  return {
    kind,
    title: `${kindLabel} · Код ${card.code} — ${card.keyTerm}`,
    body: body.length > 210 ? `${body.slice(0, 207)}…` : body,
  };
}

export interface CompletenessAuditReport {
  totalSections: number;
  totalElements: number;
  expectedElements: number;
  totalQuestions: number;
  totalFacets: number;
  missingCodes: string[];
  duplicateCodes: string[];
  elementsWithoutQuiz: string[];
  allPassed: boolean;
  perSection: {
    sectionId: SectionId;
    title: string;
    expected: number;
    actual: number;
    questionsCount: number;
    complete: boolean;
  }[];
}

export function runCompletenessAudit(): CompletenessAuditReport {
  const expectedCodes: string[] = [];
  CODIFIER_SECTIONS.forEach((sec) => {
    for (let i = 1; i <= sec.expectedCount; i += 1) {
      expectedCodes.push(`${sec.id}.${i}`);
    }
  });

  const seen = new Set<string>();
  const duplicateCodes: string[] = [];
  const elementsWithoutQuiz: string[] = [];

  for (const card of ALL_CARDS) {
    if (seen.has(card.code)) duplicateCodes.push(card.code);
    seen.add(card.code);
    if (!card.questions || card.questions.length < 2) {
      elementsWithoutQuiz.push(card.code);
    }
  }

  const missingCodes = expectedCodes.filter((code) => !seen.has(code));

  const perSection = CODIFIER_SECTIONS.map((sec) => {
    const cards = ALL_CARDS.filter((c) => c.sectionId === sec.id);
    const questionsCount = cards.reduce((acc, c) => acc + c.questions.length, 0);
    return {
      sectionId: sec.id,
      title: sec.officialTitle,
      expected: sec.expectedCount,
      actual: cards.length,
      questionsCount,
      complete: cards.length === sec.expectedCount,
    };
  });

  const totalQuestions = ALL_CARDS.reduce((acc, c) => acc + c.questions.length, 0);

  return {
    totalSections: CODIFIER_SECTIONS.length,
    totalElements: ALL_CARDS.length,
    expectedElements: expectedCodes.length,
    totalQuestions,
    totalFacets: ALL_CARDS.length * 10,
    missingCodes,
    duplicateCodes,
    elementsWithoutQuiz,
    allPassed:
      missingCodes.length === 0 &&
      duplicateCodes.length === 0 &&
      elementsWithoutQuiz.length === 0 &&
      ALL_CARDS.length === expectedCodes.length,
    perSection,
  };
}
