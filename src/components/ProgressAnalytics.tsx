import React from 'react';
import { ALL_CARDS, getCardByCode } from '../data';
import { CODIFIER_SECTIONS } from '../data/sections';
import { computeMasteryPercent, isWeakElement } from '../hooks/useStudyStore';
import type { ElementProgress, ExamRecord, HistoryEntry } from '../types/study';

interface ProgressAnalyticsProps {
  progress: Record<string, ElementProgress>;
  favorites: string[];
  history: HistoryEntry[];
  examRecords: ExamRecord[];
  weakSpotCodes: string[];
  studiedCount: number;
  overallMastery: number;
  onOpenCard: (code: string) => void;
  onStartWeakSpotsDrill: () => void;
}

const OUTCOME_LABEL: Record<HistoryEntry['outcome'], string> = {
  viewed: 'Просмотрено',
  known: 'Знаю уверенно',
  needs_review: 'На повторение',
  quiz_correct: 'Верный ответ',
  quiz_wrong: 'Ошибка в тесте',
};

export const ProgressAnalytics: React.FC<ProgressAnalyticsProps> = ({
  progress,
  favorites,
  history,
  examRecords,
  weakSpotCodes,
  studiedCount,
  overallMastery,
  onOpenCard,
  onStartWeakSpotsDrill,
}) => {
  const totalQuizAnswers = Object.values(progress).reduce(
    (acc, p) => acc + p.quizCorrect + p.quizWrong,
    0
  );
  const totalQuizCorrect = Object.values(progress).reduce((acc, p) => acc + p.quizCorrect, 0);
  const quizAccuracy =
    totalQuizAnswers > 0 ? Math.round((totalQuizCorrect / totalQuizAnswers) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Аналитика освоения · Все 5 разделов и 75 элементов кодификатора ЕГЭ-2027
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Прогресс подготовки и слабые места
        </h1>
      </div>

      {/* Top 4-Column KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Общее освоение базы</p>
          <p className="font-mono-num mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {overallMastery}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Средний балл по 75 элементам
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Изучено тем кодификатора</p>
          <p className="font-mono-num mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {studiedCount}
            <span className="text-lg font-normal text-slate-400"> / {ALL_CARDS.length}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            В избранном: {favorites.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Точность самопроверки</p>
          <p className="font-mono-num mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {quizAccuracy}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ответов: {totalQuizAnswers} · Мини-тестов: {examRecords.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Слабые места</p>
          <p className="font-mono-num mt-2 text-3xl font-bold text-rose-700 dark:text-rose-400">
            {weakSpotCodes.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {weakSpotCodes.length > 0 ? 'Рекомендуется повторить' : 'Проблемных тем пока нет'}
          </p>
        </div>
      </div>

      {/* Section-by-Section Mastery + 75-Element Interactive Matrix */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-base font-bold text-slate-900 dark:text-white">
              Освоение по пяти разделам и каждому коду (1.1–5.20)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Нажмите на любой код кодификатора, чтобы открыть полную карточку.
            </p>

            <div className="mt-6 space-y-7">
              {CODIFIER_SECTIONS.map((sec) => {
                const secCards = ALL_CARDS.filter((c) => c.sectionId === sec.id);
                const secMastery = Math.round(
                  secCards.reduce((acc, c) => acc + computeMasteryPercent(progress[c.code]), 0) /
                    secCards.length
                );

                return (
                  <div key={sec.id} className="border-t border-slate-100 pt-5 first:border-t-0 first:pt-0 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
                          {sec.officialTitle}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Коды {sec.codeRange} · {secCards.length} элементов
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                        {secMastery}%
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${secMastery}%`, backgroundColor: sec.accentHex }}
                      />
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
                      {secCards.map((c) => {
                        const m = computeMasteryPercent(progress[c.code]);
                        const weak = isWeakElement(progress[c.code]);
                        let cellClass =
                          'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300';
                        if (weak) {
                          cellClass =
                            'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300';
                        } else if (m >= 75) {
                          cellClass =
                            'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300';
                        } else if (m > 0) {
                          cellClass =
                            'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300';
                        }

                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => onOpenCard(c.code)}
                            title={`${c.code}: ${c.keyTerm} — освоено ${m}%`}
                            className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-1 py-1.5 transition-colors ${cellClass}`}
                          >
                            <span className="font-mono-num text-xs font-semibold">{c.code}</span>
                            <span className="font-mono-num text-[10px] opacity-75">{m}%</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Weak Spots & History Log */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
                Слабые места
              </h2>
              {weakSpotCodes.length > 0 && (
                <button
                  type="button"
                  onClick={onStartWeakSpotsDrill}
                  className="text-xs font-semibold text-[#1E3A5F] underline underline-offset-4 dark:text-sky-400"
                >
                  Отработать все
                </button>
              )}
            </div>

            {weakSpotCodes.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Приложение автоматически отслеживает ошибки в самопроверке и мини-экзаменах, а
                также карточки с отметкой «Повторить позже».
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {weakSpotCodes.map((code) => {
                  const card = getCardByCode(code);
                  const p = progress[code];
                  if (!card) return null;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onOpenCard(code)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2.5 text-left hover:text-[#1E3A5F] dark:hover:text-sky-300"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          <span className="font-mono-num mr-1.5 text-rose-600 dark:text-rose-400">
                            {code}
                          </span>
                          {card.keyTerm}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Ошибок: {p?.quizWrong ?? 0} · На повторе: {p?.reviewCount ?? 0}
                        </p>
                      </div>
                      <span className="font-mono-num shrink-0 text-xs font-semibold text-rose-700 dark:text-rose-400">
                        {computeMasteryPercent(p)}%
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
              История изученных карточек
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                История начнёт заполняться сразу после изучения первых карточек или ответов на
                вопросы самопроверки.
              </p>
            ) : (
              <div className="mt-3 max-h-[380px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {history.slice(0, 25).map((entry) => {
                  const card = getCardByCode(entry.code);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onOpenCard(entry.code)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                          <span className="font-mono-num mr-1.5">{entry.code}</span>
                          {card?.keyTerm}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {OUTCOME_LABEL[entry.outcome]} ·{' '}
                          {new Date(entry.timestamp).toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
