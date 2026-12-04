import React, { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, ChevronRight, Search } from 'lucide-react';
import { ALL_CARDS, runCompletenessAudit, searchCards } from '../data';
import { CODIFIER_SECTIONS, getSectionById } from '../data/sections';
import { computeMasteryPercent, isWeakElement } from '../hooks/useStudyStore';
import type { ElementProgress, SectionId } from '../types/study';

interface CodifierExplorerProps {
  progress: Record<string, ElementProgress>;
  favorites: string[];
  onToggleFavorite: (code: string) => void;
  onOpenCard: (code: string) => void;
}

type FilterMode = 'all' | 'favorites' | 'weak' | 'unstudied';

export const CodifierExplorer: React.FC<CodifierExplorerProps> = ({
  progress,
  favorites,
  onToggleFavorite,
  onOpenCard,
}) => {
  const [query, setQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<SectionId | 'all'>('all');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [showAuditMatrix, setShowAuditMatrix] = useState(false);

  const audit = useMemo(() => runCompletenessAudit(), []);

  const filteredCards = useMemo(() => {
    const base = searchCards(query, sectionFilter);
    return base.filter((card) => {
      if (filterMode === 'favorites') return favorites.includes(card.code);
      if (filterMode === 'weak') return isWeakElement(progress[card.code]);
      if (filterMode === 'unstudied') return (progress[card.code]?.views ?? 0) === 0;
      return true;
    });
  }, [query, sectionFilter, filterMode, favorites, progress]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Heading & Audit Toggle */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Официальная структура ФИПИ · Разделы 1–5 · Коды 1.1–5.20
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Кодификатор ЕГЭ-2027 по обществознанию
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAuditMatrix((v) => !v)}
          className="flex min-h-[42px] items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:self-auto"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          {showAuditMatrix
            ? 'Скрыть таблицу контроля полноты'
            : `Контроль полноты: ${audit.totalElements}/${audit.expectedElements}`}
        </button>
      </div>

      {/* Completeness Control Table (Requirement §9) */}
      {showAuditMatrix && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-base font-bold text-slate-900 dark:text-white">
                Таблица соответствия официальному кодификатору ЕГЭ-2027
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Проверено разделов: {audit.totalSections}/5 · Элементов: {audit.totalElements}/
                {audit.expectedElements} · Типов карточек: {audit.totalFacets} · Вопросов самопроверки:{' '}
                {audit.totalQuestions} · Пропусков: {audit.missingCodes.length} · Дублей:{' '}
                {audit.duplicateCodes.length}
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {audit.allPassed ? 'Соответствие 100 % подтверждено' : 'Требуется проверка'}
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Раздел кодификатора</th>
                  <th className="py-2.5 px-3 font-semibold">Коды</th>
                  <th className="py-2.5 px-3 text-right font-semibold">Элементов</th>
                  <th className="py-2.5 px-3 text-right font-semibold">Граней карточек</th>
                  <th className="py-2.5 px-3 text-right font-semibold">Вопросов ЕГЭ</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {audit.perSection.map((row) => {
                  const secMeta = getSectionById(row.sectionId);
                  return (
                    <tr key={row.sectionId} className="text-slate-800 dark:text-slate-200">
                      <td className="py-3 pr-4 font-medium">{row.title}</td>
                      <td className="font-mono-num py-3 px-3 text-slate-500 dark:text-slate-400">
                        {secMeta.codeRange}
                      </td>
                      <td className="font-mono-num py-3 px-3 text-right">
                        {row.actual} / {row.expected}
                      </td>
                      <td className="font-mono-num py-3 px-3 text-right">{row.actual * 10}</td>
                      <td className="font-mono-num py-3 px-3 text-right">{row.questionsCount}</td>
                      <td className="py-3 pl-3 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                        {row.complete ? 'Полный охват' : 'Неполный'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по коду (например, 3.4 или 5.10), понятию или термину..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {(
            [
              { id: 'all', label: `Все (${ALL_CARDS.length})` },
              { id: 'favorites', label: `Избранное (${favorites.length})` },
              { id: 'weak', label: 'Слабые места' },
              { id: 'unstudied', label: 'Не изучены' },
            ] as { id: FilterMode; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filterMode === f.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section Filter Tabs */}
      <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSectionFilter('all')}
          className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            sectionFilter === 'all'
              ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
              : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Все разделы
        </button>
        {CODIFIER_SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSectionFilter(s.id)}
            className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              sectionFilter === s.id
                ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Раздел {s.id}: {s.shortTitle} ({s.codeRange})
          </button>
        ))}
      </div>

      {/* Results List Grouped Cleanly */}
      <div className="mt-6">
        {filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111827]">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              По выбранным параметрам карточки не найдены.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSectionFilter('all');
                setFilterMode('all');
              }}
              className="mt-3 text-xs font-semibold text-[#1E3A5F] underline underline-offset-4 dark:text-sky-400"
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredCards.map((card) => {
                const sec = getSectionById(card.sectionId);
                const mastery = computeMasteryPercent(progress[card.code]);
                const fav = favorites.includes(card.code);
                const weak = isWeakElement(progress[card.code]);

                return (
                  <div
                    key={card.code}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40 sm:px-6"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenCard(card.code)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className={`font-mono-num font-semibold ${sec.accentClass}`}>
                            {card.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{sec.shortTitle}</span>
                          {weak && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-rose-600 dark:text-rose-400">
                                Слабое место
                              </span>
                            </>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white sm:text-[15px]">
                          {card.keyTerm}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {card.topic}
                        </p>
                      </div>

                      <div className="hidden w-28 shrink-0 flex-col items-end sm:flex">
                        <span className="font-mono-num text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {mastery}%
                        </span>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#1E3A5F] dark:bg-sky-400"
                            style={{ width: `${mastery}%` }}
                          />
                        </div>
                      </div>

                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(card.code)}
                      aria-label={fav ? 'Удалить из избранного' : 'В избранное'}
                      className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg transition-colors ${
                        fav
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-300 hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
