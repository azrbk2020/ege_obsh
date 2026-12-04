import React, { useState } from 'react';
import { Bell, Download, Moon, Smartphone, Sun, Trash2 } from 'lucide-react';
import { ALL_CARDS, runCompletenessAudit } from '../data';
import { CODIFIER_SECTIONS, NOTIFICATION_KIND_META } from '../data/sections';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type {
  NotificationInterval,
  NotificationKind,
  NotificationSettings,
  SectionId,
} from '../types/study';

interface SettingsAndExportProps {
  settings: NotificationSettings;
  onUpdateSettings: (patch: Partial<NotificationSettings>) => void;
  browserPermission: NotificationPermission;
  onRequestPermission: () => Promise<NotificationPermission>;
  onTestNotification: () => void;
  notificationSeenCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onResetProgress: () => void;
}

const INTERVALS: NotificationInterval[] = [15, 30, 60, 120];

const ALL_KINDS: NotificationKind[] = [
  'concept',
  'theory',
  'example',
  'legal_fact',
  'economic_law',
  'comparison',
  'selfcheck',
];

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildComplianceMarkdownReport(): string {
  const audit = runCompletenessAudit();
  const lines: string[] = [
    '# Отчёт о соответствии образовательной базы «Обществознание: 30 минут» кодификатору ЕГЭ-2027 (ФИПИ)',
    '',
    `- Разделов охвачено: **${audit.totalSections} / 5**`,
    `- Элементов кодификатора (1.1–5.20): **${audit.totalElements} / ${audit.expectedElements}**`,
    `- Типов учебных карточек (10 граней × 75 элементов): **${audit.totalFacets}**`,
    `- Проверенных контрольных вопросов (4 варианта ответа + объяснение): **${audit.totalQuestions}**`,
    `- Пропущенных кодов: **${audit.missingCodes.length}**`,
    `- Дубликатов кодов: **${audit.duplicateCodes.length}**`,
    `- Статус проверки полноты: **${audit.allPassed ? 'ПОЛНОЕ СООТВЕТСТВИЕ (100%)' : 'ТРЕБУЕТСЯ ДОРАБОТКА'}**`,
    '',
    '## Сводка по разделам',
    '| Раздел | Коды | Элементов | Вопросов ЕГЭ | Статус |',
    '| :--- | :--- | :---: | :---: | :---: |',
    ...audit.perSection.map(
      (s) =>
        `| ${s.title} | ${CODIFIER_SECTIONS.find((x) => x.id === s.sectionId)?.codeRange ?? ''} | ${s.actual}/${s.expected} | ${s.questionsCount} | ${s.complete ? 'OK' : 'НЕТ'} |`
    ),
    '',
    '## Полная таблица соответствия (1.1–5.20)',
    '| Код | Раздел | Ключевое понятие | Вопросов |',
    '| :--- | :---: | :--- | :---: |',
    ...ALL_CARDS.map((c) => `| ${c.code} | ${c.sectionId} | ${c.keyTerm} | ${c.questions.length} |`),
    '',
    '## Проверенные актуальные нормы законодательства РФ',
    '- Конституция РФ (с поправками 2020 г.: 11 судей КС РФ, 25 лет ценз оседлости Президента, единая система публичной власти).',
    '- Гражданство РФ: ФЗ № 138-ФЗ от 28.04.2023 (ст. 12 — актуальные основания приобретения гражданства).',
    '- Воинская обязанность: призывной возраст 18–30 лет (действует с 01.01.2024), срочная служба 12 мес., АГС — 21 мес. (18 мес. в организациях ВС РФ).',
    '- НК РФ (ст. 13–15): точное разграничение федеральных, региональных (3) и местных (3) налогов.',
    '- ТК РФ, СК РФ, ГК РФ, КоАП РФ, УК РФ, ГПК РФ, КАС РФ, УПК РФ, АПК РФ.',
  ];
  return lines.join('\n');
}

function buildAndroidStarterBundle(): string {
  return `/*
 * Android Kotlin / Jetpack Compose / WorkManager / GitHub Actions Starter Kit
 * Приложение: «Обществознание: 30 минут» (ЕГЭ-2027)
 * Package name: ru.obshchestvo30.ege2027
 * Поместите скачанный файл ege2027_cards_database.json в app/src/main/assets/
 */

// 1. Data Model (Room Entity / Kotlinx Serialization)
package ru.obshchestvo30.ege2027.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "codifier_cards")
data class CodifierCardEntity(
    @PrimaryKey val code: String,
    val sectionId: Int,
    val topic: String,
    val keyTerm: String,
    val definition: String,
    val featuresJson: String,
    val classificationsJson: String,
    val examplesJson: String,
    val comparisonPair: String,
    val comparisonDiff: String,
    val questionsJson: String,
    val isFavorite: Boolean = false,
    val quizCorrect: Int = 0,
    val quizWrong: Int = 0,
    val seenInCycle: Boolean = false
)

// 2. Periodic 30-Minute Notification Worker (WorkManager)
package ru.obshchestvo30.ege2027.notifications

import android.content.Context
import androidx.work.*
import java.util.Calendar
import java.util.concurrent.TimeUnit

class StudyNotificationWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences("obshchestvo30_prefs", Context.MODE_PRIVATE)
        val startHour = prefs.getInt("start_hour", 8)
        val endHour = prefs.getInt("end_hour", 22)
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        if (hour < startHour || hour >= endHour) return Result.success()

        // Выборка непоказанной карточки из Room (seenInCycle == false);
        // если база пройдена — сброс флага seenInCycle для всех доступных карточек.
        // Отправка NotificationCompat с PendingIntent, открывающим CardDetailScreen(code).
        return Result.success()
    }

    companion object {
        private const val WORK_NAME = "obshchestvo30_periodic_card"

        fun schedule(context: Context, intervalMinutes: Long = 30L) {
            val request = PeriodicWorkRequestBuilder<StudyNotificationWorker>(
                intervalMinutes.coerceAtLeast(15L),
                TimeUnit.MINUTES
            ).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.UPDATE,
                request
            )
        }
    }
}

// 3. BootReceiver (восстановление уведомлений после перезагрузки Android)
package ru.obshchestvo30.ege2027.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootCompletedReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            val prefs = context.getSharedPreferences("obshchestvo30_prefs", Context.MODE_PRIVATE)
            if (prefs.getBoolean("notifications_enabled", true)) {
                val interval = prefs.getLong("interval_minutes", 30L)
                StudyNotificationWorker.schedule(context, interval)
            }
        }
    }
}

/*
// 4. GitHub Actions Workflow (.github/workflows/android-build.yml)
name: Build Android APK — Obshchestvoznanie 30 min

on:
  push:
    branches: [ "main" ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - name: Grant execute permission for gradlew
        run: chmod +x gradlew
      - name: Build Debug & Release APK
        run: ./gradlew assembleDebug
      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: obshchestvoznanie-30min-ege2027-apk
          path: app/build/outputs/apk/debug/*.apk
*/
`;
}

export const SettingsAndExport: React.FC<SettingsAndExportProps> = ({
  settings,
  onUpdateSettings,
  browserPermission,
  onRequestPermission,
  onTestNotification,
  notificationSeenCount,
  theme,
  onToggleTheme,
  onResetProgress,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleSection = (id: SectionId) => {
    const exists = settings.activeSections.includes(id);
    if (exists && settings.activeSections.length === 1) return;
    const next = exists
      ? settings.activeSections.filter((s) => s !== id)
      : ([...settings.activeSections, id].sort() as SectionId[]);
    onUpdateSettings({ activeSections: next });
  };

  const toggleKind = (kind: NotificationKind) => {
    const exists = settings.activeKinds.includes(kind);
    if (exists && settings.activeKinds.length === 1) return;
    const next = exists
      ? settings.activeKinds.filter((k) => k !== kind)
      : [...settings.activeKinds, kind];
    onUpdateSettings({ activeKinds: next });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Расписание уведомлений, офлайн-установка PWA и экспорт базы ЕГЭ-2027
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Настройки и экспорт материалов
        </h1>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Notification Schedule Settings */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-base font-bold text-slate-900 dark:text-white">
                  Образовательные уведомления
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Карточки не повторяются до полного прохождения выбранной базы (показано{' '}
                  <span className="font-mono-num font-semibold">{notificationSeenCount}</span> из{' '}
                  {ALL_CARDS.length}).
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(e) => onUpdateSettings({ enabled: e.target.checked })}
                  className="h-4 w-4 accent-[#1E3A5F]"
                />
                Включены
              </label>
            </div>

            {/* Interval Selector */}
            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Интервал отправки карточек
              </p>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {INTERVALS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateSettings({ intervalMinutes: mins })}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition-colors sm:text-sm ${
                      settings.intervalMinutes === mins
                        ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {mins} мин
                  </button>
                ))}
              </div>
            </div>

            {/* Quiet Hours / Active Time Window */}
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div>
                <label
                  htmlFor="start-hour"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Начало уведомлений
                </label>
                <select
                  id="start-hour"
                  value={settings.startHour}
                  onChange={(e) => onUpdateSettings({ startHour: Number(e.target.value) })}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="end-hour"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Окончание уведомлений
                </label>
                <select
                  id="end-hour"
                  value={settings.endHour}
                  onChange={(e) => onUpdateSettings({ endHour: Number(e.target.value) })}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Sections for Notifications */}
            <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Тематические разделы в уведомлениях
              </p>
              <div className="mt-2.5 space-y-2">
                {CODIFIER_SECTIONS.map((sec) => (
                  <label
                    key={sec.id}
                    className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={settings.activeSections.includes(sec.id)}
                      onChange={() => toggleSection(sec.id)}
                      className="h-4 w-4 accent-[#1E3A5F]"
                    />
                    <span>
                      Раздел {sec.id}. {sec.shortTitle}{' '}
                      <span className="font-mono-num text-xs text-slate-500">({sec.codeRange})</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Active Notification Card Types */}
            <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Варианты содержимого уведомлений
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ALL_KINDS.map((kind) => (
                  <label
                    key={kind}
                    className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-xs text-slate-800 dark:text-slate-200 sm:text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={settings.activeKinds.includes(kind)}
                      onChange={() => toggleKind(kind)}
                      className="h-4 w-4 accent-[#1E3A5F]"
                    />
                    <span>{NOTIFICATION_KIND_META[kind].label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* System Permission & Test Trigger */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <button
                type="button"
                onClick={onTestNotification}
                className="flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C49] dark:bg-sky-500 dark:text-slate-950"
              >
                <Bell className="h-4 w-4" />
                Отправить тестовое уведомление
              </button>

              {browserPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={onRequestPermission}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Разрешить системные уведомления
                </button>
              )}
              {browserPermission === 'granted' && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Системные уведомления разрешены
                </span>
              )}
            </div>
          </section>
        </div>

        {/* Right: Appearance, PWA Install & Android/Codifier Export Kit */}
        <div className="space-y-6 lg:col-span-5">
          {/* Theme & Offline PWA Install */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-base font-bold text-slate-900 dark:text-white">
              Оформление и установка на смартфон
            </h2>

            <div className="mt-4 flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Тема интерфейса</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {theme === 'dark' ? 'Тёмная тема для вечерних занятий' : 'Светлая дневная тема'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === 'dark' ? 'Светлая' : 'Тёмная'}
              </button>
            </div>

            <div className="mt-4">
              <div className="flex items-start gap-3">
                <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A5F] dark:text-sky-400" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Автономное приложение (PWA)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Все 75 элементов кодификатора, 150 вопросов и статистика хранятся локально и
                    работают без постоянного интернета.
                  </p>
                </div>
              </div>

              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={install}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49] dark:bg-sky-500 dark:text-slate-950"
                >
                  <Download className="h-4 w-4" />
                  Установить приложение на устройство
                </button>
              )}

              {!isInstalled && !isInstallable && isIOS && (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(true)}
                  className="mt-4 min-h-[44px] w-full rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Инструкция установки на iPhone / iPad
                </button>
              )}

              {isInstalled && (
                <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Приложение уже установлено в автономном режиме.
                </p>
              )}
            </div>
          </section>

          {/* Export for Android Kotlin / GitHub Actions & Compliance Report */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-base font-bold text-slate-900 dark:text-white">
              Экспорт базы для Android и отчёт ФИПИ
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Скачайте полную проверенную базу в JSON, отчёт о соответствии кодификатору ЕГЭ-2027
              и стартовый Kotlin / WorkManager / GitHub Actions модуль для сборки APK.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'ege2027_cards_database.json',
                    JSON.stringify(ALL_CARDS, null, 2),
                    'application/json;charset=utf-8'
                  )
                }
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span>Скачать полную JSON-базу (75 тем, 150 вопросов)</span>
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'otchet_codifier_ege2027.md',
                    buildComplianceMarkdownReport(),
                    'text/markdown;charset=utf-8'
                  )
                }
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span>Скачать отчёт соответствия кодификатору ЕГЭ-2027 (.md)</span>
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'Obshchestvo30_Android_Kotlin_Starter.kt',
                    buildAndroidStarterBundle(),
                    'text/plain;charset=utf-8'
                  )
                }
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span>Скачать Kotlin Room + WorkManager + GitHub Actions (.kt)</span>
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            </div>
          </section>

          {/* Reset Progress */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
              Сброс локальной статистики
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Очистит историю просмотров, результаты тестов и счётчик цикла (избранное сохранится).
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-3 flex min-h-[40px] items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-4 w-4" />
                Сбросить прогресс
              </button>
            ) : (
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="min-h-[40px] rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Подтвердить сброс
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Отмена
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* iOS Install Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <h3 className="font-sans text-base font-bold text-slate-900 dark:text-white">
              Установка на iPhone / iPad
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              1. Нажмите кнопку <strong>Поделиться</strong> в нижней панели Safari.
              <br />
              2. Пролистайте меню и выберите <strong>На экран «Домой»</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#1E3A5F] py-2.5 text-sm font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
