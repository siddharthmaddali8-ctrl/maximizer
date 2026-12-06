import React from 'react';
import {
  Activity,
  CalendarDays,
  CheckSquare,
  Flame,
  Moon,
  Pause,
  Play,
  Settings,
  Sliders,
  Sun,
} from 'lucide-react';
import { useMaximizer } from '../../context/MaximizerContext';
import { ActiveTab } from '../../types';
import { formatFriendlyDate } from '../../engine/timeUtils';
import { SetupWizardModal, WizardTriggerBadge } from '../ui/SetupWizardModal';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'summary', label: 'Summary', icon: Activity },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays },
  { id: 'planner', label: 'Planner', icon: Sliders },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    todayStr,
    activeTab,
    setActiveTab,
    streakDays,
    pomodoro,
    togglePomodoroRunning,
    updatePreferences,
  } = useMaximizer();

  const isDark = state.preferences.theme === 'dark';
  const mins = Math.floor(pomodoro.secondsLeft / 60);
  const secs = pomodoro.secondsLeft % 60;
  const formattedTimer = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-[#F2F2F7] transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 border-r border-black/5 dark:border-white/10 bg-white/80 dark:bg-[#1C1C1E]/85 backdrop-blur-xl sticky top-0 h-screen p-5">
        <div className="flex items-center gap-3 px-2 mb-8">
          <img
            src="/maximizer-logo.svg"
            alt="Maximizer logo"
            className="w-10 h-10 rounded-2xl shadow-md shadow-[#5856D6]/20 shrink-0"
          />
          <div>
            <h1 className="text-lg font-bold tracking-tight leading-none">Maximizer</h1>
            <p className="text-[11px] font-medium text-[#8E8E93] mt-1">
              Student Schedule OS
            </p>
          </div>
        </div>

        <nav className="space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#5856D6] text-white shadow-sm shadow-[#5856D6]/25'
                    : 'text-[#1C1C1E]/75 dark:text-[#F2F2F7]/75 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Streak Pill */}
        <div className="mt-4 p-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-black/5 dark:border-white/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8E8E93]">Study Streak</span>
            <Flame className="w-4 h-4 text-[#FF9500]" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tabular-nums">{streakDays}</span>
            <span className="text-xs font-medium text-[#8E8E93]">
              {streakDays === 1 ? 'day active' : 'days in a row'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-8">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 frosted-bar border-b border-black/5 dark:border-white/10 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/maximizer-logo.svg"
                alt="Maximizer"
                className="md:hidden w-8 h-8 rounded-xl shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
                  {formatFriendlyDate(todayStr)}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
                  {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Live Mini Pomodoro Pill */}
              {pomodoro.running && (
                <button
                  onClick={togglePomodoroRunning}
                  title="Pause or resume active Pomodoro"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF3B30]/12 text-[#FF3B30] text-xs font-bold tabular-nums cursor-pointer"
                >
                  {pomodoro.running ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{formattedTimer}</span>
                </button>
              )}

              <WizardTriggerBadge />

              <button
                onClick={() => updatePreferences({ theme: isDark ? 'light' : 'dark' })}
                aria-label="Toggle dark mode"
                className="p-2 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-[#FF9500]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#5856D6]" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Frosted Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 frosted-bar border-t border-black/10 dark:border-white/10 px-2 py-2 pb-safe">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  active ? 'text-[#5856D6]' : 'text-[#8E8E93]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <SetupWizardModal />
    </div>
  );
};
