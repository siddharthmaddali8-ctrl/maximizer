import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Upload,
} from 'lucide-react';
import { useMaximizer } from '../../context/MaximizerContext';

export const SettingsView: React.FC = () => {
  const {
    state,
    updatePreferences,
    resetToDemoData,
    setShowSetupWizard,
    exportStateJson,
    importStateJson,
  } = useMaximizer();

  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleExport = () => {
    const json = exportStateJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maximizer-backup-${state.lastActiveDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('ok', 'Backup JSON downloaded successfully.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importStateJson(String(reader.result || ''));
      if (res.ok) {
        showNotice('ok', 'Backup restored successfully!');
      } else {
        showNotice('err', res.error || 'Import failed.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    resetToDemoData();
    showNotice('ok', 'Restored realistic student demo data.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      {statusMsg && (
        <div
          className={`px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-2 ${
            statusMsg.type === 'ok'
              ? 'bg-[#34C759]/12 text-[#248A3D] dark:text-[#34C759]'
              : 'bg-[#FF3B30]/12 text-[#FF3B30]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Profile & Appearance */}
      <div className="apple-card rounded-3xl p-6 space-y-5">
        <h3 className="text-base font-bold tracking-tight">Profile & Appearance</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={state.preferences.studentName}
              onChange={(e) => updatePreferences({ studentName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">Theme</label>
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]">
              <button
                onClick={() => updatePreferences({ theme: 'light' })}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  state.preferences.theme === 'light'
                    ? 'bg-white text-[#1C1C1E] shadow-sm'
                    : 'text-[#8E8E93]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" /> Light
              </button>
              <button
                onClick={() => updatePreferences({ theme: 'dark' })}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  state.preferences.theme === 'dark'
                    ? 'bg-[#1C1C1E] text-white shadow-sm'
                    : 'text-[#8E8E93]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" /> Dark
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Focus Timer & Rollover */}
      <div className="apple-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-[#FF3B30]" />
          <h3 className="text-base font-bold tracking-tight">Focus Timer & Automation</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">
              Pomodoro Focus (minutes)
            </label>
            <input
              type="number"
              min={10}
              max={90}
              value={state.preferences.pomodoroMinutes}
              onChange={(e) =>
                updatePreferences({ pomodoroMinutes: Math.max(10, Number(e.target.value)) })
              }
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm tabular-nums outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">
              Short Break (minutes)
            </label>
            <input
              type="number"
              min={3}
              max={30}
              value={state.preferences.shortBreakMinutes}
              onChange={(e) =>
                updatePreferences({ shortBreakMinutes: Math.max(3, Number(e.target.value)) })
              }
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm tabular-nums outline-none"
            />
          </div>
        </div>

        <label className="flex items-center justify-between p-4 rounded-2xl bg-[#F9F9FB] dark:bg-[#2C2C2E] cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Automatic Daily Task Rollover</div>
            <div className="text-xs text-[#8E8E93]">
              Carry unfinished due tasks forward automatically on a new day
            </div>
          </div>
          <input
            type="checkbox"
            checked={state.preferences.autoRolloverEnabled}
            onChange={(e) => updatePreferences({ autoRolloverEnabled: e.target.checked })}
            className="w-5 h-5 accent-[#5856D6]"
          />
        </label>
      </div>

      {/* Data Backup & Reset */}
      <div className="apple-card rounded-3xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold tracking-tight">Data, Backup & Reset</h3>
          <p className="text-xs text-[#8E8E93]">
            All schedules, routines, tasks, and completion logs auto-save locally in your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={handleExport}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold hover:opacity-85 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#5856D6]" />
            Export JSON Backup
          </button>

          <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold hover:opacity-85 cursor-pointer">
            <Upload className="w-4 h-4 text-[#30B0C7]" />
            Import JSON Backup
            <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
          </label>

          <button
            onClick={handleResetDemo}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#FF9500]/12 text-[#FF9500] text-sm font-semibold hover:bg-[#FF9500]/20 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Demo Data
          </button>

          <button
            onClick={() => setShowSetupWizard(true)}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#5856D6] text-white text-sm font-semibold hover:bg-[#4947c4] cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Start Fresh / Setup Wizard
          </button>
        </div>
      </div>
    </div>
  );
};
