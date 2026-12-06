import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Headphones,
  Moon,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useMaximizer } from '../../context/MaximizerContext';
import { ActivityRings } from '../ui/ActivityRings';
import {
  computeBedtime,
  formatDuration,
  formatHoursDecimal,
  formatTime12h,
  getCurrentMinutesOfDay,
  toMinutes,
} from '../../engine/timeUtils';
import { Modal } from '../ui/Modal';

export const SummaryView: React.FC = () => {
  const {
    state,
    todaySchedule,
    todayAvailability,
    todayLog,
    streakDays,
    pomodoro,
    setActiveTab,
    toggleBlockComplete,
    reoptimizeRemainingDay,
    rolloverUnfinishedTasks,
    startPomodoroForBlock,
    togglePomodoroRunning,
    resetPomodoro,
  } = useMaximizer();

  const [showEodModal, setShowEodModal] = useState(false);
  const [rolloverBanner, setRolloverBanner] = useState<string | null>(null);

  const nowMins = getCurrentMinutesOfDay();
  const bedtimeInfo = computeBedtime(state.sleep.wakeUpTime, state.sleep.targetHours);

  const currentOrNextBlock = useMemo(() => {
    const active = todaySchedule.find(
      (b) => toMinutes(b.startTime) <= nowMins && toMinutes(b.endTime) > nowMins
    );
    if (active) return active;
    return (
      todaySchedule.find((b) => toMinutes(b.startTime) > nowMins && !b.completed) ||
      todaySchedule.find((b) => !b.completed) ||
      null
    );
  }, [todaySchedule, nowMins]);

  const focusedBlock =
    todaySchedule.find((b) => b.id === pomodoro.activeBlockId) || currentOrNextBlock;

  const minsLeft = Math.floor(pomodoro.secondsLeft / 60);
  const secsLeft = pomodoro.secondsLeft % 60;
  const timerDisplay = `${String(minsLeft).padStart(2, '0')}:${String(secsLeft).padStart(2, '0')}`;

  const unfinishedTodayCount = state.tasks.filter(
    (t) => t.status !== 'completed' && t.dueDate <= todayLog.date
  ).length;

  const handleRollover = () => {
    const count = rolloverUnfinishedTasks();
    setRolloverBanner(
      count > 0
        ? `Rolled over ${count} unfinished task${count === 1 ? '' : 's'} to tomorrow.`
        : 'All due tasks are already completed!'
    );
    window.setTimeout(() => setRolloverBanner(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg sm:text-xl font-bold tracking-tight">
            Good day, {state.preferences.studentName}
          </h3>
          <p className="text-sm text-[#8E8E93]">
            Wake {formatTime12h(state.sleep.wakeUpTime)} • Target bedtime{' '}
            <span className="font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              {bedtimeInfo.bedtimeDisplay}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={reoptimizeRemainingDay}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#5856D6] text-white text-xs font-semibold shadow-sm hover:bg-[#4947c4] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-optimize Remaining Day
          </button>
          <button
            onClick={() => setShowEodModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl apple-card text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#34C759]" />
            End-of-Day Summary
          </button>
        </div>
      </div>

      {rolloverBanner && (
        <div className="px-4 py-3 rounded-2xl bg-[#34C759]/12 border border-[#34C759]/25 text-[#248A3D] dark:text-[#34C759] text-sm font-medium flex items-center justify-between">
          <span>{rolloverBanner}</span>
          <button onClick={() => setRolloverBanner(null)} className="text-xs font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Top Grid: Activity Rings Hero + Metric Squircles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Activity Rings Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-7 apple-card rounded-3xl p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h4 className="text-base font-bold tracking-tight">Daily Study Rings</h4>
              <p className="text-xs text-[#8E8E93]">
                Real-time completion across study, tasks, and routines
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FF9500]/12 text-[#FF9500] tabular-nums">
              <Flame className="w-3.5 h-3.5" />
              {streakDays}d streak
            </span>
          </div>

          <ActivityRings
            rings={[
              {
                label: 'Study Hours',
                valueText: formatDuration(todayLog.completedStudyMinutes),
                targetText: formatDuration(todayLog.targetStudyMinutes),
                progress: todayLog.completedStudyMinutes / Math.max(1, todayLog.targetStudyMinutes),
                color: '#5856D6',
                trackColor: 'rgba(88, 86, 214, 0.14)',
              },
              {
                label: 'Tasks Checked Off',
                valueText: `${todayLog.completedTasksCount}`,
                targetText: `${todayLog.totalTasksCount} tasks`,
                progress: todayLog.completedTasksCount / Math.max(1, todayLog.totalTasksCount),
                color: '#34C759',
                trackColor: 'rgba(52, 199, 89, 0.16)',
              },
              {
                label: 'Routine Adherence',
                valueText: `${todayLog.completedRoutinesCount}`,
                targetText: `${todayLog.totalRoutinesCount} blocks`,
                progress:
                  todayLog.completedRoutinesCount / Math.max(1, todayLog.totalRoutinesCount),
                color: '#FF3B30',
                trackColor: 'rgba(255, 59, 48, 0.15)',
              },
            ]}
          />
        </motion.div>

        {/* Right Column: Study Capacity Breakdown + Live Pomodoro */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Available Study Hours Breakdown */}
          <div className="grid grid-cols-2 gap-4">
            <div className="apple-card rounded-3xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#5856D6]">Deep Focus</span>
                <BookOpen className="w-4 h-4 text-[#5856D6]" />
              </div>
              <div className="text-2xl font-bold tabular-nums tracking-tight">
                {formatHoursDecimal(todayAvailability.deepFocusMinutes)}
              </div>
              <p className="text-[11px] text-[#8E8E93] mt-1">
                Home / hostel uninterrupted
              </p>
            </div>

            <div className="apple-card rounded-3xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#FF9500]">Quiet In-Class</span>
                <Headphones className="w-4 h-4 text-[#FF9500]" />
              </div>
              <div className="text-2xl font-bold tabular-nums tracking-tight">
                {formatHoursDecimal(todayAvailability.quietClassMinutes)}
              </div>
              <p className="text-[11px] text-[#8E8E93] mt-1">
                Reading / rubrics in lectures
              </p>
            </div>
          </div>

          {/* Live Focus / Pomodoro Card */}
          <div className="apple-card rounded-3xl p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#FF3B30]/12 text-[#FF3B30] flex items-center justify-center">
                  <Timer className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                    {pomodoro.mode === 'focus' ? 'Focus Session' : 'Short Break'}
                  </div>
                  <div className="text-xs font-semibold truncate max-w-[180px]">
                    {focusedBlock ? focusedBlock.title : 'Ready to focus'}
                  </div>
                </div>
              </div>
              <div className="text-3xl font-extrabold tabular-nums tracking-tight">
                {timerDisplay}
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={togglePomodoroRunning}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-[#1C1C1E] dark:bg-white text-white dark:text-[#1C1C1E] text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                {pomodoro.running ? (
                  <>
                    <Pause className="w-3.5 h-3.5" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" /> Start Timer
                  </>
                )}
              </button>
              <button
                onClick={() => resetPomodoro(pomodoro.mode === 'focus' ? 'break' : 'focus')}
                className="px-3.5 py-2.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-semibold hover:opacity-85 cursor-pointer"
                title="Switch between Focus and Break"
              >
                {pomodoro.mode === 'focus' ? 'Break' : 'Focus'}
              </button>
              <button
                onClick={() => resetPomodoro(pomodoro.mode)}
                aria-label="Reset timer"
                className="p-2.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:opacity-85 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Today's Vertical Timeline + Study Buckets Quick Glance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Vertical Hour-by-Hour Timeline */}
        <div className="lg:col-span-8 apple-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h4 className="text-base font-bold tracking-tight">Today&apos;s Timeline</h4>
              <p className="text-xs text-[#8E8E93]">
                {todaySchedule.length} scheduled blocks • Tap checkmarks as you finish
              </p>
            </div>
            <button
              onClick={() => setActiveTab('planner')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5856D6] hover:underline cursor-pointer"
            >
              Customize Plan <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todaySchedule.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#8E8E93]">
              No blocks scheduled yet. Add classes in Timetable or study goals in Planner.
            </div>
          ) : (
            <div className="space-y-2.5">
              {todaySchedule.map((block) => {
                const dur = Math.max(0, toMinutes(block.endTime) - toMinutes(block.startTime));
                const isStudy = block.kind === 'study-deep' || block.kind === 'study-quiet';
                const isRoutine = block.kind === 'routine';
                const canCheck = isStudy || isRoutine;
                const linkedTask = block.taskId
                  ? state.tasks.find((t) => t.id === block.taskId)
                  : undefined;

                return (
                  <div
                    key={block.id}
                    className={`group flex items-stretch gap-3 sm:gap-4 p-3.5 rounded-2xl border transition-all ${
                      block.completed
                        ? 'bg-[#34C759]/8 border-[#34C759]/20 opacity-80'
                        : 'bg-[#F9F9FB] dark:bg-[#2C2C2E]/70 border-black/5 dark:border-white/5 hover:border-black/10 dark:hover:border-white/15'
                    }`}
                  >
                    {/* Time Column */}
                    <div className="w-16 sm:w-20 shrink-0 flex flex-col justify-center">
                      <span className="text-xs font-bold tabular-nums">
                        {formatTime12h(block.startTime)}
                      </span>
                      <span className="text-[11px] text-[#8E8E93] tabular-nums">
                        {formatDuration(dur)}
                      </span>
                    </div>

                    {/* Color Accent Pill */}
                    <div
                      className="w-1 rounded-full shrink-0"
                      style={{ backgroundColor: block.color }}
                    />

                    {/* Content */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-semibold truncate ${
                            block.completed ? 'line-through text-[#8E8E93]' : ''
                          }`}
                        >
                          {block.title}
                        </span>
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: `${block.color}18`,
                            color: block.color,
                          }}
                        >
                          {block.kind === 'study-deep'
                            ? 'Deep Study'
                            : block.kind === 'study-quiet'
                            ? 'Quiet In-Class'
                            : block.kind === 'class-active'
                            ? 'Active Class'
                            : block.kind === 'class-quiet'
                            ? 'Quiet Class'
                            : 'Routine'}
                        </span>
                      </div>
                      <p className="text-xs text-[#8E8E93] truncate mt-0.5">
                        {linkedTask ? `Task: ${linkedTask.title}` : block.subtitle}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isStudy && !block.completed && (
                        <button
                          onClick={() => startPomodoroForBlock(block.id)}
                          title="Start Pomodoro for this block"
                          className="p-2 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/5 dark:border-white/10 text-[#5856D6] hover:bg-[#5856D6] hover:text-white transition-colors cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canCheck && (
                        <button
                          onClick={() => toggleBlockComplete(block.id)}
                          aria-label={block.completed ? 'Mark incomplete' : 'Mark complete'}
                          className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                            block.completed
                              ? 'bg-[#34C759] border-[#34C759] text-white'
                              : 'border-black/15 dark:border-white/20 hover:border-[#34C759] text-transparent hover:text-[#34C759]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sidebar: Study Buckets Allocation & Sleep Summary */}
        <div className="lg:col-span-4 space-y-5">
          <div className="apple-card rounded-3xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold tracking-tight">Study Buckets Today</h4>
              <span className="text-xs font-semibold text-[#8E8E93] tabular-nums">
                {formatHoursDecimal(todayAvailability.totalAvailableStudyMinutes)} avail
              </span>
            </div>

            <div className="space-y-3.5">
              {[...state.buckets]
                .sort((a, b) => a.priority - b.priority)
                .map((bucket) => {
                  const allocatedMins = todaySchedule
                    .filter((b) => b.bucketId === bucket.id)
                    .reduce((acc, b) => acc + Math.max(0, toMinutes(b.endTime) - toMinutes(b.startTime)), 0);
                  const completedMins = todaySchedule
                    .filter((b) => b.bucketId === bucket.id && b.completed)
                    .reduce((acc, b) => acc + Math.max(0, toMinutes(b.endTime) - toMinutes(b.startTime)), 0);
                  const targetMins = Math.round(bucket.dailyTargetHours * 60);
                  const pct = Math.min(100, Math.round((completedMins / Math.max(1, targetMins)) * 100));

                  return (
                    <div key={bucket.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold truncate pr-2">{bucket.name}</span>
                        <span className="tabular-nums text-[#8E8E93] shrink-0">
                          {formatDuration(completedMins)} / {formatDuration(targetMins)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(pct, allocatedMins > 0 ? 6 : 0)}%`,
                            backgroundColor: bucket.color,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#8E8E93]">
                        <span>{bucket.prefersDeepFocus ? 'Deep Focus' : 'Quiet-Friendly'}</span>
                        <span className="tabular-nums">
                          {formatDuration(allocatedMins)} slotted
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Sleep & Recovery Card */}
          <div className="apple-card rounded-3xl p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-2xl bg-[#5856D6]/12 text-[#5856D6] flex items-center justify-center">
                <Moon className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold tracking-tight">Sleep Target</h4>
                <p className="text-xs text-[#8E8E93]">
                  {state.sleep.targetHours.toFixed(1)} hrs nightly recovery
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="p-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]">
                <div className="text-[11px] text-[#8E8E93]">Wake Up</div>
                <div className="text-sm font-bold tabular-nums mt-0.5">
                  {formatTime12h(state.sleep.wakeUpTime)}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]">
                <div className="text-[11px] text-[#8E8E93]">Ideal Bedtime</div>
                <div className="text-sm font-bold tabular-nums mt-0.5 text-[#5856D6]">
                  {bedtimeInfo.bedtimeDisplay}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* End-of-Day Summary Modal */}
      <Modal
        open={showEodModal}
        onClose={() => setShowEodModal(false)}
        title="End-of-Day Summary"
        subtitle="Review today's momentum and roll over unfinished tasks cleanly"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#5856D6]/10 text-center">
              <Clock className="w-4 h-4 text-[#5856D6] mx-auto mb-1" />
              <div className="text-lg font-bold tabular-nums">
                {formatDuration(todayLog.completedStudyMinutes)}
              </div>
              <div className="text-[11px] text-[#8E8E93]">Studied</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#34C759]/10 text-center">
              <CheckCircle2 className="w-4 h-4 text-[#34C759] mx-auto mb-1" />
              <div className="text-lg font-bold tabular-nums">
                {todayLog.completedTasksCount}/{todayLog.totalTasksCount}
              </div>
              <div className="text-[11px] text-[#8E8E93]">Tasks Done</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FF9500]/10 text-center">
              <Flame className="w-4 h-4 text-[#FF9500] mx-auto mb-1" />
              <div className="text-lg font-bold tabular-nums">{streakDays}d</div>
              <div className="text-[11px] text-[#8E8E93]">Streak</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm">
            {unfinishedTodayCount > 0 ? (
              <p>
                You have <strong>{unfinishedTodayCount}</strong> unfinished task
                {unfinishedTodayCount === 1 ? '' : 's'} due today. Roll them over to tomorrow so
                your morning schedule auto-prioritizes them.
              </p>
            ) : (
              <p className="text-[#248A3D] dark:text-[#34C759] font-medium">
                Outstanding! Every task due today is checked off.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              onClick={() => setShowEodModal(false)}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-[#8E8E93] cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={() => {
                handleRollover();
                setShowEodModal(false);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#5856D6] text-white text-sm font-semibold hover:bg-[#4947c4] cursor-pointer"
            >
              Roll Over Unfinished to Tomorrow
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
