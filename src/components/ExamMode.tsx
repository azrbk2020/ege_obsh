import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { ALL_CARDS } from '../data';
import { CODIFIER_SECTIONS, getSectionById } from '../data/sections';
import type { ExamRecord, QuizQuestion, SectionId } from '../types/study';

interface ExamModeProps {
  weakSpotCodes: string[];
  examRecords: ExamRecord[];
  onRecordQuiz: (code: string, correct: boolean) => void;
  onSaveExamRecord: (rec: Omit<ExamRecord, 'id' | 'date'>) => void;
  onOpenCard: (code: string) => void;
}

interface ExamItem {
  code: string;
  sectionId: SectionId;
  keyTerm: string;
  question: QuizQuestion;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ExamMode: React.FC<ExamModeProps> = ({
  weakSpotCodes,
  examRecords,
  onRecordQuiz,
  onSaveExamRecord,
  onOpenCard,
}) => {
  const [selectedSections, setSelectedSections] = useState<SectionId[]>([1, 2, 3, 4, 5]);
  const [questionCount, setQuestionCount] = useState<5 | 10 | 20>(10);
  const [onlyWeakSpots, setOnlyWeakSpots] = useState(false);

  const [phase, setPhase] = useState<'setup' | 'running' | 'summary'>('setup');
  const [items, setItems] = useState<ExamItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [startedAt, setStartedAt] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(0);

  const availablePool = useMemo(() => {
    const filteredCards = ALL_CARDS.filter((c) => {
      if (onlyWeakSpots) return weakSpotCodes.includes(c.code);
      return selectedSections.includes(c.sectionId);
    });
    const list: ExamItem[] = [];
    for (const c of filteredCards) {
      for (const q of c.questions) {
        list.push({ code: c.code, sectionId: c.sectionId, keyTerm: c.keyTerm, question: q });
      }
    }
    return list;
  }, [selectedSections, onlyWeakSpots, weakSpotCodes]);

  const toggleSection = (id: SectionId) => {
    setOnlyWeakSpots(false);
    setSelectedSections((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((s) => s !== id) : prev;
      }
      return [...prev, id].sort() as SectionId[];
    });
  };

  const startExam = () => {
    if (availablePool.length === 0) return;
    const picked = shuffle(availablePool).slice(0, Math.min(questionCount, availablePool.length));
    setItems(picked);
    setCurrentIdx(0);
    setAnswers({});
    setStartedAt(Date.now());
    setPhase('running');
  };

  const handleChooseOption = (optIdx: number) => {
    if (answers[currentIdx] !== undefined) return;
    const item = items[currentIdx];
    const isCorrect = optIdx === item.question.correctIndex;
    setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }));
    onRecordQuiz(item.code, isCorrect);
  };

  const handleNextOrFinish = () => {
    if (currentIdx + 1 < items.length) {
      setCurrentIdx((i) => i + 1);
    } else {
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      setDurationSec(elapsed);
      const correctCount = items.reduce(
        (acc, it, idx) => acc + (answers[idx] === it.question.correctIndex ? 1 : 0),
        0
      );
      const usedSections = Array.from(new Set(items.map((it) => it.sectionId))).sort() as SectionId[];
      onSaveExamRecord({
        sections: usedSections,
        total: items.length,
        correct: correctCount,
        durationSec: elapsed,
      });
      setPhase('summary');
    }
  };

  if (phase === 'running' && items[currentIdx]) {
    const item = items[currentIdx];
    const chosen = answers[currentIdx];
    const isAnswered = chosen !== undefined;
    const sec = getSectionById(item.sectionId);

    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
            Вопрос {currentIdx + 1} из {items.length}
          </span>
          <span className={sec.accentClass}>
            Код {item.code} · {sec.shortTitle}
          </span>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-[#1E3A5F] transition-all dark:bg-sky-400"
            style={{ width: `${Math.round(((currentIdx + 1) / items.length) * 100)}%` }}
          />
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {item.question.egeFocus}
          </p>
          <h1 className="mt-2 font-sans text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
            {item.question.question}
          </h1>

          <div className="mt-5 space-y-2.5">
            {item.question.options.map((opt, idx) => {
              const isCorrectOption = idx === item.question.correctIndex;
              const isSelected = idx === chosen;
              let style =
                'border-slate-200 bg-white text-slate-800 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200';
              if (isAnswered && isCorrectOption) {
                style =
                  'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
              } else if (isAnswered && isSelected && !isCorrectOption) {
                style =
                  'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleChooseOption(idx)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${style}`}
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

          {isAnswered && (
            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
              <p className="font-semibold text-slate-900 dark:text-white">
                {chosen === item.question.correctIndex ? 'Правильный ответ' : 'Допущена ошибка'}
              </p>
              <p className="mt-1">{item.question.explanation}</p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="min-h-[40px] text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Прервать тест
            </button>
            <button
              type="button"
              disabled={!isAnswered}
              onClick={handleNextOrFinish}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] disabled:opacity-40 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {currentIdx + 1 < items.length ? 'Далее' : 'Завершить экзамен'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const correctCount = items.reduce(
      (acc, it, idx) => acc + (answers[idx] === it.question.correctIndex ? 1 : 0),
      0
    );
    const percent = Math.round((correctCount / Math.max(1, items.length)) * 100);
    const missed = items.filter((it, idx) => answers[idx] !== it.question.correctIndex);

    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Итоги мини-экзамена · Время: {durationSec} сек
          </p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Результат: <span className="font-mono-num">{percent}%</span>
            </h1>
            <span className="font-mono-num text-sm font-semibold text-slate-600 dark:text-slate-300">
              {correctCount} из {items.length} верно
            </span>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={startExam}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49] dark:bg-sky-500 dark:text-slate-950"
            >
              <RotateCcw className="h-4 w-4" />
              Новый вариант
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Изменить разделы
            </button>
          </div>

          {missed.length > 0 && (
            <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
              <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
                Разбор допущенных ошибок ({missed.length})
              </h2>
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {missed.map((it) => (
                  <div key={it.question.id} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-semibold text-rose-700 dark:text-rose-400">
                        Код {it.code} · {it.keyTerm}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenCard(it.code)}
                        className="text-xs font-semibold text-[#1E3A5F] underline underline-offset-4 dark:text-sky-400"
                      >
                        Открыть карточку для повторения
                      </button>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-900 dark:text-white">
                      {it.question.question}
                    </p>
                    <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                      Верный ответ: {it.question.options[it.question.correctIndex]}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {it.question.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Режим «Экзамен» · 150 проверенных вопросов по всем 75 элементам кодификатора
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Мини-тесты ЕГЭ-2027 по разделам
        </h1>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Setup Panel */}
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
              1. Выберите разделы кодификатора
            </h2>

            <div className="mt-4 divide-y divide-slate-100 border-y border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {CODIFIER_SECTIONS.map((sec) => {
                const checked = !onlyWeakSpots && selectedSections.includes(sec.id);
                return (
                  <label
                    key={sec.id}
                    className="flex min-h-[52px] cursor-pointer items-center justify-between gap-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSection(sec.id)}
                        className="h-4 w-4 rounded border-slate-300 accent-[#1E3A5F]"
                      />
                      <div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          Раздел {sec.id}. {sec.shortTitle}
                        </span>
                        <span className="font-mono-num ml-2 text-xs text-slate-500 dark:text-slate-400">
                          {sec.codeRange}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                      {sec.expectedCount * 2} вопр.
                    </span>
                  </label>
                );
              })}

              <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-4 py-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={onlyWeakSpots}
                    disabled={weakSpotCodes.length === 0}
                    onChange={(e) => setOnlyWeakSpots(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-rose-600 disabled:opacity-40"
                  />
                  <div>
                    <span className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                      Только слабые места (ошибки и трудные темы)
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {weakSpotCodes.length > 0
                        ? `Доступно ${weakSpotCodes.length} тем для отработки`
                        : 'Пока нет отмеченных ошибок — пройдите первый тест'}
                    </p>
                  </div>
                </div>
              </label>
            </div>

            <div className="mt-6">
              <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
                2. Количество вопросов в мини-тесте
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {([5, 10, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`min-h-[42px] rounded-xl border px-5 py-2 text-sm font-semibold transition-colors ${
                      questionCount === cnt
                        ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {cnt} вопросов
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                В выборке доступно{' '}
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {availablePool.length}
                </span>{' '}
                вопросов с четырьмя вариантами ответа.
              </p>
              <button
                type="button"
                disabled={availablePool.length === 0}
                onClick={startExam}
                className="flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] disabled:opacity-40 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                Начать мини-экзамен
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Past Attempts Rail */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
              Последние попытки
            </h2>
            {examRecords.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Здесь сохраняются результаты ваших мини-тестов. Все ошибки автоматически
                попадают в режим «Слабые места».
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {examRecords.slice(0, 8).map((rec) => {
                  const pct = Math.round((rec.correct / Math.max(1, rec.total)) * 100);
                  return (
                    <div key={rec.id} className="flex items-center justify-between py-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Разделы: {rec.sections.join(', ')}
                        </p>
                        <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {new Date(rec.date).toLocaleDateString('ru-RU', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                          {pct}%
                        </p>
                        <p className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                          {rec.correct}/{rec.total}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
