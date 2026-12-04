import React from 'react';
import { BarChart3, BookOpen, CheckSquare, Layers, Settings } from 'lucide-react';
import type { AppTab } from '../types/study';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onTriggerCardNow: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'learn', label: 'Обучение', shortLabel: 'Учить', icon: BookOpen },
  { id: 'codifier', label: 'Кодификатор', shortLabel: 'База', icon: Layers },
  { id: 'exam', label: 'Экзамен', shortLabel: 'Экзамен', icon: CheckSquare },
  { id: 'progress', label: 'Прогресс', shortLabel: 'Прогресс', icon: BarChart3 },
  { id: 'settings', label: 'Настройки', shortLabel: 'Настр.', icon: Settings },
];

export const Header: React.FC<HeaderProps> = ({ activeTab, onSelectTab, onTriggerCardNow }) => {
  return (
    <>
      {/* Desktop & Tablet Top Bar — Strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0F172A]/95">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('learn')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F] dark:text-slate-50 lg:text-xl"
          >
            Обществознание: 30 минут
          </button>

          {/* Zone 2: 5 clean single-line text nav links (Desktop) */}
          <nav
            aria-label="Основная навигация"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F] ${
                    active
                      ? 'text-[#1E3A5F] font-semibold dark:text-sky-300'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#1E3A5F] dark:bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onTriggerCardNow}
              className="min-h-[40px] rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162C49] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 sm:text-sm"
            >
              Карточка сейчас
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (ergonomic thumb zone, <= 15% aggregate sticky height) */}
      <nav
        aria-label="Мобильная навигация"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe dark:border-slate-800 dark:bg-[#0F172A]/95 md:hidden"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  active
                    ? 'text-[#1E3A5F] dark:text-sky-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium leading-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
