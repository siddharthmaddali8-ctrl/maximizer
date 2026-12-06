import React, { useState } from 'react';
import { Sparkles, Moon, Dumbbell, BookOpen, Check, Plus, Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { useMaximizer } from '../../context/MaximizerContext';
import { DAYS_OF_WEEK, RoutineBlock, StudyBucket } from '../../types';
import { computeBedtime, generateId } from '../../engine/timeUtils';

export const SetupWizardModal: React.FC = () => {
  const { showSetupWizard, setShowSetupWizard, applyFreshWizardSetup } = useMaximizer();
  const [step, setStep] = useState(1);

  const [studentName, setStudentName] = useState('Student');
  const [wakeUpTime, setWakeUpTime] = useState('08:30');
  const [targetHours, setTargetHours] = useState(7.0);

  const [routines, setRoutines] = useState<RoutineBlock[]>([
    {
      id: generateId('wiz_r'),
      name: 'Lunch',
      category: 'meal',
      startTime: '13:00',
      endTime: '13:45',
      days: [...DAYS_OF_WEEK],
      enabled: true,
      color: '#34C759',
    },
    {
      id: generateId('wiz_r'),
      name: 'Gym / Workout',
      category: 'gym',
      startTime: '17:00',
      endTime: '18:30',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      enabled: true,
      color: '#FF3B30',
    },
    {
      id: generateId('wiz_r'),
      name: 'Dinner & Decompress',
      category: 'reset',
      startTime: '19:30',
      endTime: '20:30',
      days: [...DAYS_OF_WEEK],
      enabled: true,
      color: '#30B0C7',
    },
  ]);

  const [buckets, setBuckets] = useState<StudyBucket[]>([
    {
      id: generateId('wiz_b'),
      name: 'College Coursework',
      dailyTargetHours: 2.0,
      priority: 1,
      prefersDeepFocus: true,
      color: '#5856D6',
    },
    {
      id: generateId('wiz_b'),
      name: 'Interview / Skill Prep',
      dailyTargetHours: 1.5,
      priority: 2,
      prefersDeepFocus: false,
      color: '#FF9500',
    },
    {
      id: generateId('wiz_b'),
      name: 'Personal Projects',
      dailyTargetHours: 1.0,
      priority: 3,
      prefersDeepFocus: true,
      color: '#34C759',
    },
  ]);

  const bedtimeInfo = computeBedtime(wakeUpTime, targetHours);

  const handleFinish = () => {
    applyFreshWizardSetup({
      studentName: studentName.trim() || 'Student',
      sleep: { wakeUpTime, targetHours },
      routines,
      buckets: buckets.map((b, i) => ({ ...b, priority: i + 1 })),
    });
    setStep(1);
  };

  return (
    <Modal
      open={showSetupWizard}
      onClose={() => setShowSetupWizard(false)}
      title="Start Fresh — Setup Wizard"
      subtitle={`Step ${step} of 3 • Configure your clean personal Maximizer`}
      maxWidthClass="max-w-xl"
    >
      {/* Progress Pills */}
      <div className="flex items-center gap-2 mb-6">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              s <= step ? 'bg-[#5856D6]' : 'bg-black/10 dark:bg-white/10'
            }`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-5">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#5856D6]/10 text-[#5856D6]">
            <Moon className="w-5 h-5 shrink-0" />
            <div className="text-xs leading-relaxed">
              Starting fresh clears sample classes & tasks so you can build your own schedule from scratch.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#8E8E93] mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g., Alex"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-transparent focus:border-[#5856D6] outline-none text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8E8E93] mb-1.5">
                Wake-Up Time
              </label>
              <input
                type="time"
                value={wakeUpTime}
                onChange={(e) => setWakeUpTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] outline-none text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8E8E93] mb-1.5">
                Target Sleep ({targetHours.toFixed(1)} hrs)
              </label>
              <input
                type="range"
                min={5.5}
                max={9.5}
                step={0.5}
                value={targetHours}
                onChange={(e) => setTargetHours(Number(e.target.value))}
                className="w-full accent-[#5856D6] mt-2"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-between">
            <span className="text-sm text-[#8E8E93]">Auto-Calculated Ideal Bedtime</span>
            <span className="text-base font-bold tabular-nums text-[#5856D6]">
              {bedtimeInfo.bedtimeDisplay}
            </span>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Dumbbell className="w-4 h-4 text-[#FF3B30]" />
              Daily Non-Negotiables
            </div>
            <button
              type="button"
              onClick={() =>
                setRoutines((prev) => [
                  ...prev,
                  {
                    id: generateId('wiz_r'),
                    name: 'Custom Routine',
                    category: 'custom',
                    startTime: '16:00',
                    endTime: '16:45',
                    days: [...DAYS_OF_WEEK],
                    enabled: true,
                    color: '#AF52DE',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5856D6] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Routine
            </button>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {routines.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]"
              >
                <input
                  type="text"
                  value={r.name}
                  onChange={(e) =>
                    setRoutines((prev) =>
                      prev.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x))
                    )
                  }
                  className="flex-1 min-w-[120px] bg-white dark:bg-[#1C1C1E] px-2.5 py-1.5 rounded-lg text-sm outline-none"
                />
                <input
                  type="time"
                  value={r.startTime}
                  onChange={(e) =>
                    setRoutines((prev) =>
                      prev.map((x) => (x.id === r.id ? { ...x, startTime: e.target.value } : x))
                    )
                  }
                  className="bg-white dark:bg-[#1C1C1E] px-2 py-1.5 rounded-lg text-xs tabular-nums"
                />
                <span className="text-xs text-[#8E8E93]">–</span>
                <input
                  type="time"
                  value={r.endTime}
                  onChange={(e) =>
                    setRoutines((prev) =>
                      prev.map((x) => (x.id === r.id ? { ...x, endTime: e.target.value } : x))
                    )
                  }
                  className="bg-white dark:bg-[#1C1C1E] px-2 py-1.5 rounded-lg text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setRoutines((prev) => prev.filter((x) => x.id !== r.id))}
                  className="p-1.5 text-[#FF3B30] hover:bg-[#FF3B30]/10 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <BookOpen className="w-4 h-4 text-[#5856D6]" />
              Daily Study Buckets
            </div>
            <button
              type="button"
              onClick={() =>
                setBuckets((prev) => [
                  ...prev,
                  {
                    id: generateId('wiz_b'),
                    name: 'New Study Goal',
                    dailyTargetHours: 1.0,
                    priority: prev.length + 1,
                    prefersDeepFocus: true,
                    color: '#007AFF',
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5856D6] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Bucket
            </button>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {buckets.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]"
              >
                <input
                  type="text"
                  value={b.name}
                  onChange={(e) =>
                    setBuckets((prev) =>
                      prev.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x))
                    )
                  }
                  className="flex-1 min-w-[130px] bg-white dark:bg-[#1C1C1E] px-2.5 py-1.5 rounded-lg text-sm outline-none"
                />
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0.5}
                    max={8}
                    step={0.5}
                    value={b.dailyTargetHours}
                    onChange={(e) =>
                      setBuckets((prev) =>
                        prev.map((x) =>
                          x.id === b.id ? { ...x, dailyTargetHours: Math.max(0.5, Number(e.target.value)) } : x
                        )
                      )
                    }
                    className="w-16 bg-white dark:bg-[#1C1C1E] px-2 py-1.5 rounded-lg text-xs tabular-nums text-center"
                  />
                  <span className="text-xs text-[#8E8E93]">hrs</span>
                </div>
                <button
                  type="button"
                  onClick={() => setBuckets((prev) => prev.filter((x) => x.id !== b.id))}
                  disabled={buckets.length <= 1}
                  className="p-1.5 text-[#FF3B30] disabled:opacity-30 hover:bg-[#FF3B30]/10 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mt-6 pt-4 border-t border-black/5 dark:border-white/10">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white cursor-pointer"
          >
            Back
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowSetupWizard(false)}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="px-5 py-2.5 rounded-xl bg-[#5856D6] text-white text-sm font-semibold hover:bg-[#4947c4] transition-colors cursor-pointer"
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#34C759] text-white text-sm font-semibold hover:bg-[#2db64f] transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Launch Fresh Workspace
          </button>
        )}
      </div>
    </Modal>
  );
};

export const WizardTriggerBadge: React.FC = () => {
  const { setShowSetupWizard } = useMaximizer();
  return (
    <button
      onClick={() => setShowSetupWizard(true)}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#5856D6]/10 text-[#5856D6] hover:bg-[#5856D6]/15 transition-colors cursor-pointer"
    >
      <Sparkles className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">Setup Wizard</span>
    </button>
  );
};
