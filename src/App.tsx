import { useEffect, useState } from 'react';
import {
  ActivityCommand,
  ActivityTriggerType,
  DEFAULT_LAKE_SETTINGS,
  LakeSettings,
  NavTab,
  PromptEntry,
} from './types';
import { PromptComposer } from './components/PromptComposer';
import { TrickLabPanel } from './components/TrickLabPanel';
import { CustomizePanel } from './components/CustomizePanel';
import { HistoryPanel } from './components/HistoryPanel';
import { iceAudio } from './utils/skateAudio';

const SETTINGS_STORAGE_KEY = 'skatepad_lake_settings_v4';
const THEME_STORAGE_KEY = 'skatepad_theme_v1';
const HISTORY_STORAGE_KEY = 'skatepad_lake_history_v1';

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'prompt', label: 'Prompt' },
  { id: 'activities', label: 'Activities' },
  { id: 'customize', label: 'Customize' },
  { id: 'history', label: 'History' },
];

const QUICK_STARTERS = [
  'Outline a cozy winter weekend',
  'Write a calm evening reading list',
  'Plan a tiny cabin coffee menu',
];

const SWIRL_ACTIONS: ActivityTriggerType[] = [
  'slapshot',
  'kitegust',
  'catchfish',
  'buildigloo',
  'toastmallow',
  'lighttree',
  'movecamp',
  'flurry',
];

function loadSettings(): LakeSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_LAKE_SETTINGS;
    return { ...DEFAULT_LAKE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_LAKE_SETTINGS;
  }
}

function loadTheme(): boolean {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'dark') return true;
    if (raw === 'light') return false;
  } catch {
    // ignore storage failures
  }
  return true; // Default to twilight dark lake so the glowing frosted rim & ice cracks pop immediately!
}

function loadHistory(): PromptEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('prompt');
  const [settings, setSettings] = useState<LakeSettings>(loadSettings);
  const [isDark, setIsDark] = useState<boolean>(loadTheme);
  const [history, setHistory] = useState<PromptEntry[]>(loadHistory);
  const [draft, setDraft] = useState('');
  const [activityCommand, setActivityCommand] = useState<ActivityCommand | null>(null);
  const [celebrateTick, setCelebrateTick] = useState(0);
  const [lastMoment, setLastMoment] = useState<string | null>(null);
  const [threadCleared, setThreadCleared] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  const updateSettings = (partial: Partial<LakeSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const triggerActivity = (action: ActivityTriggerType) => {
    iceAudio.unlock();
    setActivityCommand({ id: Date.now() + Math.random(), action });
  };

  const handleHeaderAction = () => {
    const pick = SWIRL_ACTIONS[Math.floor(Math.random() * SWIRL_ACTIONS.length)];
    triggerActivity(pick);
  };

  const handleSubmitPrompt = (attachments: string[]) => {
    const trimmed = draft.trim();
    const newEntry: PromptEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: trimmed,
      attachments,
      createdAt: Date.now(),
      moment: lastMoment ?? 'Celebration',
    };
    setHistory((prev) => [newEntry, ...prev].slice(0, 40));
    setDraft('');
    setThreadCleared(false);
    setCelebrateTick((c) => c + 1);
  };

  const handleStarterClick = (starter: string) => {
    setDraft(starter);
    triggerActivity('flurry');
  };

  const handleReusePrompt = (text: string) => {
    setDraft(text);
    setActiveTab('prompt');
  };

  const handleDeleteEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
    setThreadCleared(true);
  };

  const visibleThread = threadCleared ? [] : history.slice(0, 3).reverse();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FA] text-[#0F172A] dark:bg-[#0B0F14] dark:text-[#F1F5F9] transition-colors duration-200">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-[#F4F7FA]/90 dark:bg-[#0B0F14]/90 backdrop-blur-md">
        <div className="max-w-[1160px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('prompt')}
            className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skatepad
          </button>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute left-0 right-0 -bottom-[2px] h-[1.5px] bg-slate-900 dark:bg-slate-100 rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleHeaderAction}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition-colors active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Slap shot
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col px-6 pb-16">
        {activeTab === 'prompt' ? (
          <div className="flex-1 flex flex-col justify-center max-w-[1040px] w-full mx-auto py-12">
            {visibleThread.length === 0 ? (
              <div className="text-center max-w-[600px] mx-auto mb-8">
                <h1
                  className="font-display font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.15]"
                  style={{
                    fontSize: 'clamp(1.9rem, 3.6vw, 2.75rem)',
                    textWrap: 'balance',
                  }}
                >
                  A quiet frozen pond while you think
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Leave the prompt box empty to watch seven winter friends play hockey, kite,
                  fish, build an igloo, toast marshmallows, and trim the tree—while fish glide
                  beneath the frosted glass.
                </p>
              </div>
            ) : (
              <div className="w-full max-w-[920px] mx-auto mb-5 space-y-3 animate-fade-up">
                <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 px-1">
                  <span>Recent drafts</span>
                  <button
                    type="button"
                    onClick={() => setThreadCleared(true)}
                    className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
                {visibleThread.map((msg) => (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl bg-slate-200/75 dark:bg-slate-800/80 px-4 py-2.5 text-[14.5px] leading-relaxed text-slate-900 dark:text-slate-100">
                      <p className="whitespace-pre-wrap break-words">
                        {msg.text || '(Attachments only)'}
                      </p>
                      {msg.attachments.length > 0 && (
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {msg.attachments.join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <PromptComposer
              value={draft}
              onChange={setDraft}
              onSubmit={handleSubmitPrompt}
              settings={settings}
              onUpdateSettings={updateSettings}
              isDark={isDark}
              onToggleDark={() => setIsDark((d) => !d)}
              activityCommand={activityCommand}
              celebrateTick={celebrateTick}
              onMoment={setLastMoment}
              compactControls
            />

            {draft.length === 0 && visibleThread.length === 0 && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                {QUICK_STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => handleStarterClick(starter)}
                    className="hover:text-slate-900 dark:hover:text-slate-100 underline decoration-slate-300 dark:decoration-slate-700 underline-offset-4 hover:decoration-slate-500 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="w-full max-w-[920px] mx-auto pt-8">
            <PromptComposer
              value={draft}
              onChange={setDraft}
              onSubmit={handleSubmitPrompt}
              settings={settings}
              onUpdateSettings={updateSettings}
              isDark={isDark}
              onToggleDark={() => setIsDark((d) => !d)}
              activityCommand={activityCommand}
              celebrateTick={celebrateTick}
              onMoment={setLastMoment}
              compactControls={false}
              placeholder="Tap the pond or try activities below…"
            />

            {activeTab === 'activities' && (
              <TrickLabPanel
                settings={settings}
                onUpdateSettings={updateSettings}
                onTriggerActivity={triggerActivity}
                lastMoment={lastMoment}
              />
            )}

            {activeTab === 'customize' && (
              <CustomizePanel
                settings={settings}
                onUpdateSettings={updateSettings}
                isDark={isDark}
                onToggleDark={() => setIsDark((d) => !d)}
              />
            )}

            {activeTab === 'history' && (
              <HistoryPanel
                entries={history}
                onReuse={handleReusePrompt}
                onDelete={handleDeleteEntry}
                onClearAll={handleClearHistory}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
