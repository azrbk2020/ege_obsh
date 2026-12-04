import React from 'react';
import { ArrowRight, Bell, X } from 'lucide-react';
import type { ActiveNotificationItem } from '../types/study';

interface NotificationBannerProps {
  notification: ActiveNotificationItem | null;
  onOpenCard: (code: string) => void;
  onDismiss: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  notification,
  onOpenCard,
  onDismiss,
}) => {
  if (!notification) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 right-4 left-4 z-50 mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900 md:bottom-6 md:left-auto md:right-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-sky-500/15 dark:text-sky-300">
            <Bell className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#1E3A5F] dark:text-sky-300">
              {notification.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {notification.body}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Закрыть уведомление"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          Позже
        </button>
        <button
          type="button"
          onClick={() => {
            onOpenCard(notification.code);
            onDismiss();
          }}
          className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#162C49] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          Открыть полную карточку
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
