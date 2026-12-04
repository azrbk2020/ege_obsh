import { useCallback, useState } from 'react';
import { CardStudyView } from './components/CardStudyView';
import { CodifierExplorer } from './components/CodifierExplorer';
import { ExamMode } from './components/ExamMode';
import { Header } from './components/Header';
import { NotificationBanner } from './components/NotificationBanner';
import { ProgressAnalytics } from './components/ProgressAnalytics';
import { SettingsAndExport } from './components/SettingsAndExport';
import { ALL_CARDS, getCardByCode } from './data';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useStudyStore } from './hooks/useStudyStore';
import type { AppTab, SectionId, StudyMode } from './types/study';

export default function App() {
  const store = useStudyStore();
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<AppTab>('learn');
  const [studyMode, setStudyMode] = useState<StudyMode>('study');
  const [sectionFilter, setSectionFilter] = useState<SectionId | 'all'>('all');
  const [currentCode, setCurrentCode] = useState<string>('3.4');

  const activeCard = getCardByCode(currentCode) ?? ALL_CARDS[0];

  const handleOpenCard = useCallback((code: string) => {
    setCurrentCode(code);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNextCard = useCallback(() => {
    const nextCode = store.pickNextNonRepeatingCode(studyMode, sectionFilter, currentCode);
    setCurrentCode(nextCode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [store, studyMode, sectionFilter, currentCode]);

  const handleChangeStudyMode = useCallback(
    (mode: StudyMode) => {
      setStudyMode(mode);
      const nextCode = store.pickNextNonRepeatingCode(mode, sectionFilter);
      setCurrentCode(nextCode);
    },
    [store, sectionFilter]
  );

  const handleChangeSectionFilter = useCallback(
    (sec: SectionId | 'all') => {
      setSectionFilter(sec);
      const nextCode = store.pickNextNonRepeatingCode(studyMode, sec);
      setCurrentCode(nextCode);
    },
    [store, studyMode]
  );

  const handleStartWeakSpotsDrill = useCallback(() => {
    setStudyMode('weakspots');
    setSectionFilter('all');
    const nextCode = store.pickNextNonRepeatingCode('weakspots', 'all');
    setCurrentCode(nextCode);
    setActiveTab('learn');
  }, [store]);

  return (
    <div className="min-h-screen bg-[#F8F9FB] pb-20 text-slate-900 transition-colors dark:bg-[#0B1120] dark:text-slate-100 md:pb-10">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onTriggerCardNow={() => store.triggerStudyNotification(true)}
      />

      {!isOnline && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
          Автономный режим — все 75 тем кодификатора и сохранённый прогресс доступны без интернета.
        </div>
      )}

      <main>
        {activeTab === 'learn' && (
          <CardStudyView
            card={activeCard}
            studyMode={studyMode}
            onChangeStudyMode={handleChangeStudyMode}
            sectionFilter={sectionFilter}
            onChangeSectionFilter={handleChangeSectionFilter}
            progress={store.progress}
            isFavorite={store.favorites.includes(activeCard.code)}
            onToggleFavorite={store.toggleFavorite}
            onMarkKnown={(code) => store.markCardOutcome(code, 'known', studyMode)}
            onMarkReview={(code) => store.markCardOutcome(code, 'needs_review', studyMode)}
            onRecordQuiz={(code, correct) => store.recordQuizAnswer(code, correct, studyMode)}
            onNextCard={handleNextCard}
            onOpenCard={handleOpenCard}
            weakSpotCodes={store.weakSpotCodes}
            studiedCount={store.studiedCount}
            studySeenCount={store.studySeenCount}
            secondsUntilNextNotification={store.secondsUntilNextNotification}
            notificationSettings={store.notificationSettings}
            onTriggerNotificationNow={() => store.triggerStudyNotification(true)}
          />
        )}

        {activeTab === 'codifier' && (
          <CodifierExplorer
            progress={store.progress}
            favorites={store.favorites}
            onToggleFavorite={store.toggleFavorite}
            onOpenCard={handleOpenCard}
          />
        )}

        {activeTab === 'exam' && (
          <ExamMode
            weakSpotCodes={store.weakSpotCodes}
            examRecords={store.examRecords}
            onRecordQuiz={(code, correct) => store.recordQuizAnswer(code, correct, 'exam')}
            onSaveExamRecord={store.saveExamRecord}
            onOpenCard={handleOpenCard}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressAnalytics
            progress={store.progress}
            favorites={store.favorites}
            history={store.history}
            examRecords={store.examRecords}
            weakSpotCodes={store.weakSpotCodes}
            studiedCount={store.studiedCount}
            overallMastery={store.overallMastery}
            onOpenCard={handleOpenCard}
            onStartWeakSpotsDrill={handleStartWeakSpotsDrill}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsAndExport
            settings={store.notificationSettings}
            onUpdateSettings={store.updateNotificationSettings}
            browserPermission={store.browserPermission}
            onRequestPermission={store.requestNotificationPermission}
            onTestNotification={() => store.triggerStudyNotification(true)}
            notificationSeenCount={store.notificationSeenCount}
            theme={store.theme}
            onToggleTheme={store.toggleTheme}
            onResetProgress={store.resetProgress}
          />
        )}
      </main>

      <NotificationBanner
        notification={store.activeNotification}
        onOpenCard={handleOpenCard}
        onDismiss={store.dismissNotification}
      />
    </div>
  );
}
