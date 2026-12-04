import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Share2,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { ALL_CARDS } from '../data';
import { CARD_FACET_META, CODIFIER_SECTIONS, getSectionById } from '../data/sections';
import { computeMasteryPercent } from '../hooks/useStudyStore';
import type {
  CardFacetType,
  CodifierCard,
  ElementProgress,
  NotificationSettings,
  SectionId,
  StudyMode,
} from '../types/study';

interface CardStudyViewProps {
  card: CodifierCard;
  studyMode: StudyMode;
  onChangeStudyMode: (mode: StudyMode) => void;
  sectionFilter: SectionId | 'all';
  onChangeSectionFilter: (sec: SectionId | 'all') => void;
  progress: Record<string, ElementProgress>;
  isFavorite: boolean;
  onToggleFavorite: (code: string) => void;
  onMarkKnown: (code: string) => void;
  onMarkReview: (code: string) => void;
  onRecordQuiz: (code: string, correct: boolean) => void;
  onNextCard: () => void;
  onOpenCard: (code: string) => void;
  weakSpotCodes: string[];
  studiedCount: number;
  studySeenCount: number;
  secondsUntilNextNotification: number;
  notificationSettings: NotificationSettings;
  onTriggerNotificationNow: () => void;
}

const MODE_OPTIONS: { id: StudyMode; label: string; description: string }[] = [
  { id: 'study', label: 'Изучение', description: 'Случайные карточки без повторений до конца базы' },
  { id: 'ege', label: 'ЕГЭ-2027', description: 'Признаки №18, примеры №19, аргументы №20 и разбор ловушек' },
  { id: 'review', label: 'Повторение', description: 'Ранее изученные темы и карточки с отметкой «Повторить»' },
  { id: 'weakspots', label: 'Слабые места', description: 'Темы кодификатора, где чаще допускаются ошибки' },
];

function formatCountdown(totalSec: number): string {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CardStudyView: React.FC<CardStudyViewProps> = ({
  card,
  studyMode,
  onChangeStudyMode,
  sectionFilter,
  onChangeSectionFilter,
  progress,
  isFavorite,
  onToggleFavorite,
  onMarkKnown,
  onMarkReview,
  onRecordQuiz,
  onNextCard,
  onOpenCard,
  weakSpotCodes,
  studiedCount,
  studySeenCount,
  secondsUntilNextNotification,
  notificationSettings,
  onTriggerNotificationNow,
}) => {
  const [viewLayout, setViewLayout] = useState<'full' | CardFacetType>('full');
  const [selectedQuestionIdx, setSelectedQuestionIdx] = useState<0 | 1>(0);
  const [chosenOption, setChosenOption] = useState<number | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const section = getSectionById(card.sectionId);
  const elemProgress = progress[card.code];
  const mastery = computeMasteryPercent(elemProgress);

  // Reset local quiz state when card changes
  React.useEffect(() => {
    setChosenOption(null);
    setSelectedQuestionIdx(0);
  }, [card.code]);

  const activeQuestion = card.questions[selectedQuestionIdx];

  const handleSelectAnswer = (optionIdx: number) => {
    if (chosenOption !== null) return;
    setChosenOption(optionIdx);
    onRecordQuiz(card.code, optionIdx === activeQuestion.correctIndex);
  };

  const handleShare = async () => {
    const shareText = [
      `Обществознание: 30 минут (ЕГЭ-2027) — Код ${card.code}`,
      `Тема: ${card.topic}`,
      `Определение: ${card.definition}`,
      `Признаки: ${card.features.slice(0, 3).join('; ')}`,
      `Пример: ${card.examples[0]}`,
      `Контрольный вопрос: ${card.questions[0].question}`,
      `Ответ: ${card.questions[0].options[card.questions[0].correctIndex]}`,
    ].join('\n\n');

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Код ${card.code} — ${card.keyTerm}`,
          text: shareText,
        });
        setShareFeedback('Карточка отправлена');
      } else {
        await navigator.clipboard.writeText(shareText);
        setShareFeedback('Скопировано в буфер');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareText);
        setShareFeedback('Скопировано в буфер');
      } catch {
        setShareFeedback('Не удалось скопировать');
      }
    }
    window.setTimeout(() => setShareFeedback(null), 2400);
  };

  const neighborCards = useMemo(() => {
    const idx = ALL_CARDS.findIndex((c) => c.code === card.code);
    return {
      prev: idx > 0 ? ALL_CARDS[idx - 1] : null,
      next: idx < ALL_CARDS.length - 1 ? ALL_CARDS[idx + 1] : null,
    };
  }, [card.code]);

  const showFacet = (facet: CardFacetType) => viewLayout === 'full' || viewLayout === facet;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Mode & Section Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {MODE_OPTIONS.map((m) => {
            const active = studyMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeStudyMode(m.id)}
                className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors sm:text-sm ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {m.label}
                {m.id === 'weakspots' && weakSpotCodes.length > 0 && (
                  <span className="font-mono-num ml-1.5 text-rose-600 dark:text-rose-400">
                    {weakSpotCodes.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => onChangeSectionFilter('all')}
            className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              sectionFilter === 'all'
                ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Все 5 разделов
          </button>
          {CODIFIER_SECTIONS.map((s) => {
            const active = sectionFilter === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSectionFilter(s.id)}
                className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {s.id}. {s.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Dominant Column: Educational Card Stage */}
        <article className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
            {/* Quiet Unboxed Metadata Line (Zero-Pill Discipline) */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className={`font-mono-num font-semibold ${section.accentClass}`}>
                  Код {card.code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{section.shortTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">Освоено {mastery}%</span>
                {studyMode === 'ege' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1E3A5F] dark:text-sky-300">
                      Формат КИМ ЕГЭ-2027
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(card.code)}
                  aria-label={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
                  className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border transition-colors ${
                    isFavorite
                      ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Поделиться карточкой"
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Share2 className="h-4 w-4" />
                  <span className="hidden sm:inline">{shareFeedback ?? 'Поделиться'}</span>
                </button>
              </div>
            </div>

            {/* Card Title & Official Topic */}
            <h1 className="mt-4 font-display text-2xl font-bold leading-tight text-slate-900 dark:text-white sm:text-3xl">
              {card.keyTerm}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Элемент кодификатора {card.code}: {card.topic}
            </p>

            {/* 10 Card Facet Selector */}
            <div className="mt-5 flex items-center gap-1.5 overflow-x-auto border-y border-slate-100 py-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setViewLayout('full')}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  viewLayout === 'full'
                    ? 'bg-[#1E3A5F] text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                Полная карточка (10/10)
              </button>
              {CARD_FACET_META.map((facet) => (
                <button
                  key={facet.id}
                  type="button"
                  onClick={() => setViewLayout(facet.id)}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    viewLayout === facet.id
                      ? 'bg-[#1E3A5F] text-white dark:bg-sky-500 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {facet.shortLabel}
                </button>
              ))}
            </div>

            {/* Structured Content Sections (Hairline Dividers, Zero Nested Card Boxes) */}
            <div className="mt-6 space-y-7">
              {showFacet('definition') && (
                <section>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    01. Определение понятия
                  </h2>
                  <p className="mt-2 text-base leading-relaxed text-slate-900 dark:text-slate-100">
                    {card.definition}
                  </p>
                  {card.egeNote && (
                    <p className="mt-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                      <span className="font-semibold text-[#1E3A5F] dark:text-sky-300">
                        Акцент ЕГЭ-2027:{' '}
                      </span>
                      {card.egeNote}
                    </p>
                  )}
                </section>
              )}

              {showFacet('features') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    02. Основные признаки (для задания №18 ЕГЭ)
                  </h2>
                  <ul className="mt-3 space-y-2.5">
                    {card.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                        <span className="font-mono-num mt-0.5 text-xs font-semibold text-[#1E3A5F] dark:text-sky-400">
                          {i + 1}.
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {showFacet('classifications') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    03. Классификации и виды
                  </h2>
                  <ul className="mt-3 space-y-2.5">
                    {card.classifications.map((cls, i) => (
                      <li key={i} className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                        {cls}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {showFacet('functions') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    04. Функции и структура
                  </h2>
                  <ul className="mt-3 space-y-2.5">
                    {card.functionsAndStructure.map((fn, i) => (
                      <li key={i} className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                        {fn}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {showFacet('causality') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    05. Причинно-следственные связи
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                    {card.causeAndEffect}
                  </p>
                </section>
              )}

              {showFacet('examples') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    06. Конкретные примеры (для задания №19 ЕГЭ)
                  </h2>
                  <div className="mt-3 space-y-3">
                    {card.examples.map((ex, i) => (
                      <p key={i} className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                        <span className="font-semibold text-slate-900 dark:text-white">Пример {i + 1}. </span>
                        {ex}
                      </p>
                    ))}
                  </div>
                </section>
              )}

              {showFacet('comparison') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    07. Сравнение близких понятий
                  </h2>
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white sm:text-[15px]">
                    {card.comparison.pair}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-[15px]">
                    {card.comparison.difference}
                  </p>
                </section>
              )}

              {showFacet('theory') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    08. Теоретические положения (для задания №20 и плана №24)
                  </h2>
                  <ul className="mt-3 space-y-2.5">
                    {card.theoreticalStatements.map((st, i) => (
                      <li key={i} className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                        {st}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {showFacet('practice') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-100 pt-6 dark:border-slate-800' : ''}>
                  <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                    09. Практическая ситуация (кейс)
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
                    <span className="font-semibold text-slate-900 dark:text-white">Ситуация: </span>
                    {card.practicalSituation.scenario}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-[15px]">
                    <span className="font-semibold text-[#1E3A5F] dark:text-sky-300">Разбор: </span>
                    {card.practicalSituation.analysis}
                  </p>
                </section>
              )}

              {showFacet('selfcheck') && (
                <section className={viewLayout === 'full' ? 'border-t border-slate-200 pt-6 dark:border-slate-700' : ''}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-sans text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                      10. Вопрос для самопроверки · {activeQuestion.egeFocus}
                    </h2>
                    <div className="flex items-center gap-1">
                      {([0, 1] as const).map((qIdx) => (
                        <button
                          key={qIdx}
                          type="button"
                          onClick={() => {
                            setSelectedQuestionIdx(qIdx);
                            setChosenOption(null);
                          }}
                          className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                            selectedQuestionIdx === qIdx
                              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          Вопрос {qIdx + 1}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="mt-3 text-base font-semibold leading-snug text-slate-900 dark:text-white">
                    {activeQuestion.question}
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {activeQuestion.options.map((opt, idx) => {
                      const isAnswered = chosenOption !== null;
                      const isCorrectOption = idx === activeQuestion.correctIndex;
                      const isSelected = idx === chosenOption;

                      let btnStyle =
                        'border-slate-200 bg-white text-slate-800 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-slate-500';
                      if (isAnswered && isCorrectOption) {
                        btnStyle =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                      } else if (isAnswered && isSelected && !isCorrectOption) {
                        btnStyle =
                          'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleSelectAnswer(idx)}
                          className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${btnStyle}`}
                        >
                          <span>
                            <span className="font-mono-num mr-2.5 text-xs font-semibold opacity-65">
                              {idx + 1})
                            </span>
                            {opt}
                          </span>
                          {isAnswered && isCorrectOption && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {isAnswered && isSelected && !isCorrectOption && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {chosenOption !== null && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {chosenOption === activeQuestion.correctIndex
                          ? 'Верно. Результат записан в прогресс.'
                          : 'Есть ошибка. Тема отмечена для повторения в «Слабых местах».'}
                      </p>
                      <p className="mt-1.5">{activeQuestion.explanation}</p>
                    </div>
                  )}
                </section>
              )}
            </div>

            {/* Card Footer Actions */}
            <div className="mt-8 flex flex-col gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onMarkKnown(card.code);
                    onNextCard();
                  }}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <Check className="h-4 w-4" />
                  Знаю уверенно
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMarkReview(card.code);
                    onNextCard();
                  }}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4" />
                  Повторить позже
                </button>
              </div>

              <button
                type="button"
                onClick={onNextCard}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <Shuffle className="h-4 w-4" />
                Следующая карточка
              </button>
            </div>
          </div>
        </article>

        {/* Right Companion Rail: 30-Minute Rhythm, Cycle Queue & Quick Jumps */}
        <aside className="space-y-6 lg:col-span-4">
          {/* 30-Minute Interval Timer Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Ритм «30 минут»
              </span>
              <Clock className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400" />
            </div>
            <p className="font-mono-num mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {notificationSettings.enabled
                ? formatCountdown(secondsUntilNextNotification)
                : 'Пауза'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Интервал: каждые {notificationSettings.intervalMinutes} мин · окно{' '}
              {String(notificationSettings.startHour).padStart(2, '0')}:00–
              {String(notificationSettings.endHour).padStart(2, '0')}:00
            </p>
            <button
              type="button"
              onClick={onTriggerNotificationNow}
              className="mt-4 min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Показать уведомление с карточкой сейчас
            </button>
          </div>

          {/* Non-Repeating Study Cycle & Mode Context */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-sm font-semibold text-slate-900 dark:text-white">
              Текущий режим: {MODE_OPTIONS.find((m) => m.id === studyMode)?.label}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {MODE_OPTIONS.find((m) => m.id === studyMode)?.description}
            </p>

            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Пройдено в текущем цикле</span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {studySeenCount} / {ALL_CARDS.length}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#1E3A5F] transition-all dark:bg-sky-400"
                  style={{ width: `${Math.round((studySeenCount / ALL_CARDS.length) * 100)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-600 dark:text-slate-400">Изучено элементов кодификатора</span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {studiedCount} / {ALL_CARDS.length}
                </span>
              </div>
            </div>

            {/* Neighbor Codes Navigation */}
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                disabled={!neighborCards.prev}
                onClick={() => neighborCards.prev && onOpenCard(neighborCards.prev.code)}
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:hover:bg-slate-800/70"
              >
                <span className="block text-[11px] text-slate-500">Предыдущий</span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {neighborCards.prev ? `Код ${neighborCards.prev.code}` : '—'}
                </span>
              </button>
              <button
                type="button"
                disabled={!neighborCards.next}
                onClick={() => neighborCards.next && onOpenCard(neighborCards.next.code)}
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 py-2 text-right text-xs transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:hover:bg-slate-800/70"
              >
                <span className="block text-[11px] text-slate-500">Следующий</span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {neighborCards.next ? `Код ${neighborCards.next.code}` : '—'}
                </span>
              </button>
            </div>
          </div>

          {/* Weak Spots Quick List */}
          {weakSpotCodes.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-sm font-semibold text-slate-900 dark:text-white">
                  Требуют повторения
                </h2>
                <span className="font-mono-num text-xs font-semibold text-rose-700 dark:text-rose-400">
                  {weakSpotCodes.length} тем
                </span>
              </div>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {weakSpotCodes.slice(0, 4).map((wCode) => {
                  const wCard = ALL_CARDS.find((c) => c.code === wCode);
                  if (!wCard) return null;
                  return (
                    <button
                      key={wCode}
                      type="button"
                      onClick={() => onOpenCard(wCode)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 py-2.5 text-left hover:text-[#1E3A5F] dark:hover:text-sky-300"
                    >
                      <span className="truncate text-xs text-slate-700 dark:text-slate-300">
                        <span className="font-mono-num mr-2 font-semibold">{wCode}</span>
                        {wCard.keyTerm}
                      </span>
                      <span className="font-mono-num shrink-0 text-xs text-rose-600 dark:text-rose-400">
                        {computeMasteryPercent(progress[wCode])}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
