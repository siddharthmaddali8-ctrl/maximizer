import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActiveTab,
  CollegeHoursConfig,
  DailyAvailability,
  DailyLog,
  MaximizerState,
  RoutineBlock,
  ScheduledBlock,
  SleepConfig,
  StudyBucket,
  StudyTask,
  TaskStatus,
  TimetableClass,
  UserPreferences,
} from '../types';
import { computeDailyAvailability, generateDaySchedule } from '../engine/scheduler';
import { createDemoState, createFreshState, DEFAULT_COLLEGE_HOURS } from '../engine/seedData';
import {
  fromMinutes,
  generateId,
  getCurrentMinutesOfDay,
  getDateOffsetStr,
  getDayOfWeekFromDate,
  getTodayDateStr,
  toMinutes,
} from '../engine/timeUtils';

const STORAGE_KEY = 'maximizer_state_v1';

interface PomodoroState {
  activeBlockId: string | null;
  mode: 'focus' | 'break';
  secondsLeft: number;
  running: boolean;
}

interface MaximizerContextValue {
  state: MaximizerState;
  todayStr: string;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  todaySchedule: ScheduledBlock[];
  todayAvailability: DailyAvailability;
  todayLog: DailyLog;
  streakDays: number;
  pomodoro: PomodoroState;
  showSetupWizard: boolean;
  setShowSetupWizard: (v: boolean) => void;

  // Timetable actions
  addClass: (cls: Omit<TimetableClass, 'id'>) => void;
  updateClass: (cls: TimetableClass) => void;
  deleteClass: (id: string) => void;
  toggleClassFocusMode: (id: string) => void;
  importClasses: (classes: Omit<TimetableClass, 'id'>[], replaceExisting?: boolean) => void;
  updateCollegeHours: (collegeHours: CollegeHoursConfig) => void;

  // Sleep & Routine actions
  updateSleep: (sleep: SleepConfig) => void;
  addRoutine: (routine: Omit<RoutineBlock, 'id'>) => void;
  updateRoutine: (routine: RoutineBlock) => void;
  deleteRoutine: (id: string) => void;
  toggleRoutineEnabled: (id: string) => void;

  // Study Buckets actions
  addBucket: (bucket: Omit<StudyBucket, 'id' | 'priority'>) => void;
  updateBucket: (bucket: StudyBucket) => void;
  deleteBucket: (id: string) => void;
  moveBucketPriority: (id: string, direction: 'up' | 'down') => void;

  // Task actions
  addTask: (task: Omit<StudyTask, 'id'>) => void;
  updateTask: (task: StudyTask) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  rolloverUnfinishedTasks: () => number;

  // Schedule actions
  regenerateTodaySchedule: () => void;
  reoptimizeRemainingDay: () => void;
  toggleBlockLock: (blockId: string) => void;
  toggleBlockComplete: (blockId: string) => void;
  resizeBlock: (blockId: string, deltaMinutes: number) => void;
  reorderScheduleBlocks: (sourceId: string, targetId: string) => void;
  linkTaskToBlock: (blockId: string, taskId: string | undefined) => void;
  scheduleTaskNow: (taskId: string) => void;

  // Pomodoro actions
  startPomodoroForBlock: (blockId: string | null) => void;
  togglePomodoroRunning: () => void;
  resetPomodoro: (mode?: 'focus' | 'break') => void;

  // Settings / Backup actions
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetToDemoData: () => void;
  applyFreshWizardSetup: (payload: {
    studentName: string;
    sleep: SleepConfig;
    routines: RoutineBlock[];
    buckets: StudyBucket[];
  }) => void;
  exportStateJson: () => string;
  importStateJson: (raw: string) => { ok: boolean; error?: string };
}

const MaximizerContext = createContext<MaximizerContextValue | null>(null);

function loadInitialState(): MaximizerState {
  const today = getTodayDateStr();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MaximizerState;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.buckets)) {
        const hasCollegeHours = Boolean(parsed.collegeHours);
        const collegeHours: CollegeHoursConfig = parsed.collegeHours ?? {
          ...DEFAULT_COLLEGE_HOURS,
          days: [...DEFAULT_COLLEGE_HOURS.days],
        };
        const scheduleOverrides = hasCollegeHours ? parsed.scheduleOverrides : {};

        // Automatic daily rollover if date advanced and autoRolloverEnabled
        if (parsed.lastActiveDate && parsed.lastActiveDate < today && parsed.preferences?.autoRolloverEnabled) {
          const rolledTasks = parsed.tasks.map((t) => {
            if (t.status !== 'completed' && t.dueDate < today) {
              return {
                ...t,
                dueDate: today,
                rolledOverCount: (t.rolledOverCount || 0) + 1,
              };
            }
            return t;
          });
          return {
            ...parsed,
            collegeHours,
            scheduleOverrides,
            tasks: rolledTasks,
            lastActiveDate: today,
          };
        }
        return { ...parsed, collegeHours, scheduleOverrides, lastActiveDate: today };
      }
    }
  } catch {
    // Fallback to demo state
  }
  return createDemoState();
}

export const MaximizerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MaximizerState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<ActiveTab>('summary');
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  const todayStr = getTodayDateStr();
  const todayDay = getDayOfWeekFromDate(todayStr);

  const [pomodoro, setPomodoro] = useState<PomodoroState>(() => ({
    activeBlockId: null,
    mode: 'focus',
    secondsLeft: state.preferences.pomodoroMinutes * 60,
    running: false,
  }));

  // Persist to localStorage instantly on any state change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Apply dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.preferences.theme]);

  // Pomodoro countdown tick
  useEffect(() => {
    if (!pomodoro.running) return;
    const timer = window.setInterval(() => {
      setPomodoro((prev) => {
        if (prev.secondsLeft <= 1) {
          const nextMode = prev.mode === 'focus' ? 'break' : 'focus';
          const nextSecs =
            (nextMode === 'focus'
              ? state.preferences.pomodoroMinutes
              : state.preferences.shortBreakMinutes) * 60;
          return {
            ...prev,
            mode: nextMode,
            secondsLeft: nextSecs,
            running: false,
          };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pomodoro.running, state.preferences.pomodoroMinutes, state.preferences.shortBreakMinutes]);

  const todayAvailability = useMemo(
    () =>
      computeDailyAvailability(
        todayDay,
        state.timetable,
        state.routines,
        state.sleep,
        state.collegeHours
      ),
    [todayDay, state.timetable, state.routines, state.sleep, state.collegeHours]
  );

  // Compute or retrieve today's schedule
  const todaySchedule = useMemo(() => {
    const override = state.scheduleOverrides[todayStr];
    if (override && override.length > 0) {
      return override;
    }
    return generateDaySchedule({
      date: todayStr,
      timetable: state.timetable,
      collegeHours: state.collegeHours,
      routines: state.routines,
      sleep: state.sleep,
      buckets: state.buckets,
      tasks: state.tasks,
    });
  }, [
    state.scheduleOverrides,
    todayStr,
    state.timetable,
    state.collegeHours,
    state.routines,
    state.sleep,
    state.buckets,
    state.tasks,
  ]);

  // Derive live Today Log for Activity Rings
  const todayLog = useMemo<DailyLog>(() => {
    const studyBlocks = todaySchedule.filter(
      (b) => b.kind === 'study-deep' || b.kind === 'study-quiet'
    );
    const routineBlocks = todaySchedule.filter((b) => b.kind === 'routine');

    const completedStudyMinutes = studyBlocks
      .filter((b) => b.completed)
      .reduce((acc, b) => acc + Math.max(0, toMinutes(b.endTime) - toMinutes(b.startTime)), 0);

    const targetStudyMinutes = Math.max(
      60,
      Math.round(state.buckets.reduce((acc, b) => acc + b.dailyTargetHours * 60, 0))
    );

    const todayOrCompletedTasks = state.tasks.filter(
      (t) => t.dueDate <= todayStr || t.status === 'completed'
    );
    const completedTasksCount = todayOrCompletedTasks.filter((t) => t.status === 'completed').length;
    const totalTasksCount = Math.max(1, todayOrCompletedTasks.length);

    const completedRoutinesCount = routineBlocks.filter((b) => b.completed).length;
    const totalRoutinesCount = Math.max(1, routineBlocks.length);

    return {
      date: todayStr,
      completedStudyMinutes,
      targetStudyMinutes,
      completedTasksCount,
      totalTasksCount,
      completedRoutinesCount,
      totalRoutinesCount,
      completedBlockIds: todaySchedule.filter((b) => b.completed).map((b) => b.id),
    };
  }, [todaySchedule, state.buckets, state.tasks, todayStr]);

  // Calculate consecutive streak days
  const streakDays = useMemo(() => {
    let streak = 0;
    // Count today if any study or task completed
    if (todayLog.completedStudyMinutes > 0 || todayLog.completedTasksCount > 0) {
      streak += 1;
    }
    for (let i = 1; i <= 365; i++) {
      const d = getDateOffsetStr(-i);
      const log = state.dailyLogs[d];
      if (log && (log.completedStudyMinutes >= 60 || log.completedTasksCount >= 1)) {
        streak += 1;
      } else {
        break;
      }
    }
    return streak;
  }, [state.dailyLogs, todayLog]);

  // Helper to clear today's schedule override when structural inputs change
  const clearTodayOverride = (prev: MaximizerState): Record<string, ScheduledBlock[]> => {
    const next = { ...prev.scheduleOverrides };
    delete next[todayStr];
    return next;
  };

  // --- Timetable CRUD ---
  const addClass = (cls: Omit<TimetableClass, 'id'>) => {
    setState((prev) => ({
      ...prev,
      timetable: [...prev.timetable, { ...cls, id: generateId('cls') }],
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const updateClass = (cls: TimetableClass) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((c) => (c.id === cls.id ? cls : c)),
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const deleteClass = (id: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((c) => c.id !== id),
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const toggleClassFocusMode = (id: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((c) =>
        c.id === id
          ? {
              ...c,
              focusMode: c.focusMode === 'active' ? 'quiet-study' : 'active',
              color: c.focusMode === 'active' ? '#FF9500' : '#5856D6',
            }
          : c
      ),
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const importClasses = (classes: Omit<TimetableClass, 'id'>[], replaceExisting = false) => {
    const withIds = classes.map((c) => ({ ...c, id: generateId('cls') }));
    setState((prev) => ({
      ...prev,
      timetable: replaceExisting ? withIds : [...prev.timetable, ...withIds],
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const updateCollegeHours = (collegeHours: CollegeHoursConfig) => {
    setState((prev) => ({
      ...prev,
      collegeHours,
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  // --- Sleep & Routines ---
  const updateSleep = (sleep: SleepConfig) => {
    setState((prev) => ({
      ...prev,
      sleep,
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const addRoutine = (routine: Omit<RoutineBlock, 'id'>) => {
    setState((prev) => ({
      ...prev,
      routines: [...prev.routines, { ...routine, id: generateId('rtn') }],
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const updateRoutine = (routine: RoutineBlock) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => (r.id === routine.id ? routine : r)),
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const deleteRoutine = (id: string) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.filter((r) => r.id !== id),
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const toggleRoutineEnabled = (id: string) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  // --- Study Buckets ---
  const addBucket = (bucket: Omit<StudyBucket, 'id' | 'priority'>) => {
    setState((prev) => ({
      ...prev,
      buckets: [
        ...prev.buckets,
        { ...bucket, id: generateId('bkt'), priority: prev.buckets.length + 1 },
      ],
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const updateBucket = (bucket: StudyBucket) => {
    setState((prev) => ({
      ...prev,
      buckets: prev.buckets.map((b) => (b.id === bucket.id ? bucket : b)),
      scheduleOverrides: clearTodayOverride(prev),
    }));
  };

  const deleteBucket = (id: string) => {
    setState((prev) => {
      const remaining = prev.buckets
        .filter((b) => b.id !== id)
        .sort((a, b) => a.priority - b.priority)
        .map((b, idx) => ({ ...b, priority: idx + 1 }));
      return {
        ...prev,
        buckets: remaining,
        scheduleOverrides: clearTodayOverride(prev),
      };
    });
  };

  const moveBucketPriority = (id: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const sorted = [...prev.buckets].sort((a, b) => a.priority - b.priority);
      const idx = sorted.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev;
      [sorted[idx], sorted[swapIdx]] = [sorted[swapIdx], sorted[idx]];
      const reindexed = sorted.map((b, i) => ({ ...b, priority: i + 1 }));
      return {
        ...prev,
        buckets: reindexed,
        scheduleOverrides: clearTodayOverride(prev),
      };
    });
  };

  // --- Tasks ---
  const addTask = (task: Omit<StudyTask, 'id'>) => {
    setState((prev) => ({
      ...prev,
      tasks: [{ ...task, id: generateId('tsk') }, ...prev.tasks],
    }));
  };

  const updateTask = (task: StudyTask) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === task.id ? task : t)),
    }));
  };

  const deleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const toggleTaskComplete = (id: string) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nextStatus: TaskStatus = target.status === 'completed' ? 'pending' : 'completed';
      const updatedTasks = prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === 'completed' ? new Date().toISOString() : undefined,
            }
          : t
      );
      return { ...prev, tasks: updatedTasks };
    });
  };

  const setTaskStatus = (id: string, status: TaskStatus) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              status,
              completedAt: status === 'completed' ? new Date().toISOString() : undefined,
            }
          : t
      ),
    }));
  };

  const rolloverUnfinishedTasks = (): number => {
    const tomorrow = getDateOffsetStr(1);
    let count = 0;
    setState((prev) => {
      const updated = prev.tasks.map((t) => {
        if (t.status !== 'completed' && t.dueDate <= todayStr) {
          count += 1;
          return {
            ...t,
            dueDate: tomorrow,
            rolledOverCount: (t.rolledOverCount || 0) + 1,
          };
        }
        return t;
      });
      return { ...prev, tasks: updated };
    });
    return count;
  };

  // --- Schedule Overrides & Optimization ---
  const commitTodayBlocks = (blocks: ScheduledBlock[]) => {
    setState((prev) => ({
      ...prev,
      scheduleOverrides: {
        ...prev.scheduleOverrides,
        [todayStr]: blocks,
      },
    }));
  };

  const regenerateTodaySchedule = () => {
    const fresh = generateDaySchedule({
      date: todayStr,
      timetable: state.timetable,
      collegeHours: state.collegeHours,
      routines: state.routines,
      sleep: state.sleep,
      buckets: state.buckets,
      tasks: state.tasks,
      existingBlocks: todaySchedule.filter((b) => b.locked || b.completed),
    });
    commitTodayBlocks(fresh);
  };

  const reoptimizeRemainingDay = () => {
    const nowMins = getCurrentMinutesOfDay();
    const reoptimized = generateDaySchedule({
      date: todayStr,
      timetable: state.timetable,
      collegeHours: state.collegeHours,
      routines: state.routines,
      sleep: state.sleep,
      buckets: state.buckets,
      tasks: state.tasks,
      existingBlocks: todaySchedule,
      fromMinutesOfDay: nowMins,
    });
    commitTodayBlocks(reoptimized);
  };

  const toggleBlockLock = (blockId: string) => {
    const updated = todaySchedule.map((b) =>
      b.id === blockId ? { ...b, locked: !b.locked } : b
    );
    commitTodayBlocks(updated);
  };

  const toggleBlockComplete = (blockId: string) => {
    const target = todaySchedule.find((b) => b.id === blockId);
    const nextCompleted = !target?.completed;
    const updated = todaySchedule.map((b) =>
      b.id === blockId ? { ...b, completed: nextCompleted } : b
    );

    setState((prev) => {
      // Also sync linked task completion if this block had a linked task
      const updatedTasks =
        target?.taskId && nextCompleted
          ? prev.tasks.map((t) =>
              t.id === target.taskId
                ? { ...t, status: 'completed' as TaskStatus, completedAt: new Date().toISOString() }
                : t
            )
          : prev.tasks;

      return {
        ...prev,
        tasks: updatedTasks,
        scheduleOverrides: {
          ...prev.scheduleOverrides,
          [todayStr]: updated,
        },
      };
    });
  };

  const resizeBlock = (blockId: string, deltaMinutes: number) => {
    const updated = todaySchedule.map((b) => {
      if (b.id !== blockId) return b;
      const start = toMinutes(b.startTime);
      const end = toMinutes(b.endTime);
      const nextEnd = Math.min(23 * 60 + 55, Math.max(start + 15, end + deltaMinutes));
      return { ...b, endTime: fromMinutes(nextEnd), locked: true };
    });
    commitTodayBlocks(updated);
  };

  const reorderScheduleBlocks = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const list = [...todaySchedule];
    const srcIdx = list.findIndex((b) => b.id === sourceId);
    const tgtIdx = list.findIndex((b) => b.id === targetId);
    if (srcIdx === -1 || tgtIdx === -1) return;

    // Swap their time slots (preserving each block's duration or swapping cleanly)
    const src = list[srcIdx];
    const tgt = list[tgtIdx];

    const srcDur = toMinutes(src.endTime) - toMinutes(src.startTime);
    const tgtDur = toMinutes(tgt.endTime) - toMinutes(tgt.startTime);

    const newSrcStart = toMinutes(tgt.startTime);
    const newTgtStart = toMinutes(src.startTime);

    list[srcIdx] = {
      ...src,
      startTime: fromMinutes(newSrcStart),
      endTime: fromMinutes(Math.min(1435, newSrcStart + srcDur)),
      locked: true,
    };
    list[tgtIdx] = {
      ...tgt,
      startTime: fromMinutes(newTgtStart),
      endTime: fromMinutes(Math.min(1435, newTgtStart + tgtDur)),
      locked: true,
    };

    list.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    commitTodayBlocks(list);
  };

  const linkTaskToBlock = (blockId: string, taskId: string | undefined) => {
    const task = state.tasks.find((t) => t.id === taskId);
    const updated = todaySchedule.map((b) => {
      if (b.id !== blockId) return b;
      return {
        ...b,
        taskId,
        subtitle: task ? task.title : b.kind === 'study-quiet' ? 'Quiet In-Class Study' : 'Deep Focus Session',
        locked: true,
      };
    });
    commitTodayBlocks(updated);
  };

  const scheduleTaskNow = (taskId: string) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const bucket = state.buckets.find((b) => b.id === task.bucketId);
    // Try linking to an existing unlinked study block of the same bucket, or append a locked block
    const existingSlot = todaySchedule.find(
      (b) =>
        (b.kind === 'study-deep' || b.kind === 'study-quiet') &&
        b.bucketId === task.bucketId &&
        !b.completed
    );

    if (existingSlot) {
      linkTaskToBlock(existingSlot.id, task.id);
      setActiveTab('planner');
      return;
    }

    const startMins = Math.min(22 * 60, Math.ceil(getCurrentMinutesOfDay() / 15) * 15);
    const endMins = Math.min(23 * 60 + 45, startMins + Math.max(30, Math.min(120, task.estimatedMinutes)));

    const newBlock: ScheduledBlock = {
      id: generateId('blk'),
      date: todayStr,
      startTime: fromMinutes(startMins),
      endTime: fromMinutes(endMins),
      kind: 'study-deep',
      title: bucket?.name || 'Focused Study',
      subtitle: task.title,
      color: bucket?.color || '#5856D6',
      bucketId: task.bucketId,
      taskId: task.id,
      locked: true,
    };

    const next = [...todaySchedule, newBlock].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime)
    );
    commitTodayBlocks(next);
    setActiveTab('planner');
  };

  // --- Pomodoro ---
  const startPomodoroForBlock = (blockId: string | null) => {
    setPomodoro({
      activeBlockId: blockId,
      mode: 'focus',
      secondsLeft: state.preferences.pomodoroMinutes * 60,
      running: true,
    });
  };

  const togglePomodoroRunning = () => {
    setPomodoro((prev) => ({ ...prev, running: !prev.running }));
  };

  const resetPomodoro = (mode: 'focus' | 'break' = 'focus') => {
    setPomodoro((prev) => ({
      ...prev,
      mode,
      secondsLeft:
        (mode === 'focus'
          ? state.preferences.pomodoroMinutes
          : state.preferences.shortBreakMinutes) * 60,
      running: false,
    }));
  };

  // --- Preferences & Backup ---
  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  };

  const resetToDemoData = () => {
    const demo = createDemoState();
    setState(demo);
  };

  const applyFreshWizardSetup = (payload: {
    studentName: string;
    sleep: SleepConfig;
    routines: RoutineBlock[];
    buckets: StudyBucket[];
  }) => {
    const fresh = createFreshState(payload.studentName);
    setState({
      ...fresh,
      sleep: payload.sleep,
      routines: payload.routines,
      buckets: payload.buckets,
    });
    setShowSetupWizard(false);
    setActiveTab('summary');
  };

  const exportStateJson = (): string => JSON.stringify(state, null, 2);

  const importStateJson = (raw: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(raw) as MaximizerState;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.buckets) || !Array.isArray(parsed.timetable)) {
        return { ok: false, error: 'Invalid Maximizer backup file format.' };
      }
      setState({
        ...parsed,
        collegeHours: parsed.collegeHours ?? {
          ...DEFAULT_COLLEGE_HOURS,
          days: [...DEFAULT_COLLEGE_HOURS.days],
        },
        lastActiveDate: todayStr,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON. Please check the file contents.' };
    }
  };

  const value: MaximizerContextValue = {
    state,
    todayStr,
    activeTab,
    setActiveTab,
    todaySchedule,
    todayAvailability,
    todayLog,
    streakDays,
    pomodoro,
    showSetupWizard,
    setShowSetupWizard,
    addClass,
    updateClass,
    deleteClass,
    toggleClassFocusMode,
    importClasses,
    updateCollegeHours,
    updateSleep,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    toggleRoutineEnabled,
    addBucket,
    updateBucket,
    deleteBucket,
    moveBucketPriority,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    setTaskStatus,
    rolloverUnfinishedTasks,
    regenerateTodaySchedule,
    reoptimizeRemainingDay,
    toggleBlockLock,
    toggleBlockComplete,
    resizeBlock,
    reorderScheduleBlocks,
    linkTaskToBlock,
    scheduleTaskNow,
    startPomodoroForBlock,
    togglePomodoroRunning,
    resetPomodoro,
    updatePreferences,
    resetToDemoData,
    applyFreshWizardSetup,
    exportStateJson,
    importStateJson,
  };

  return <MaximizerContext.Provider value={value}>{children}</MaximizerContext.Provider>;
};

export function useMaximizer(): MaximizerContextValue {
  const ctx = useContext(MaximizerContext);
  if (!ctx) throw new Error('useMaximizer must be used within MaximizerProvider');
  return ctx;
}
