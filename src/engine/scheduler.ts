import {
  CollegeHoursConfig,
  DailyAvailability,
  DayOfWeek,
  FreeWindow,
  RoutineBlock,
  ScheduledBlock,
  SleepConfig,
  StudyBucket,
  StudyTask,
  TimetableClass,
} from '../types';
import {
  computeBedtime,
  fromMinutes,
  generateId,
  getDayOfWeekFromDate,
  subtractIntervals,
  TimeInterval,
  toMinutes,
} from './timeUtils';

/**
 * Computes exact Free Windows (Deep Focus vs Quiet In-Class) for a given day of week.
 */
export function computeDailyAvailability(
  day: DayOfWeek,
  timetable: TimetableClass[],
  routines: RoutineBlock[],
  sleep: SleepConfig,
  collegeHours?: CollegeHoursConfig
): DailyAvailability {
  const wakeMins = toMinutes(sleep.wakeUpTime);
  const { bedtimeStr, scheduleEndMinutes } = computeBedtime(sleep.wakeUpTime, sleep.targetHours);

  const dayClasses = timetable.filter((c) => c.day === day);
  const dayRoutines = routines.filter((r) => r.enabled && r.days.includes(day));

  // Busy intervals that CANNOT be used for deep focus (college hours window + all classes + routines)
  const occupiedForDeepFocus: TimeInterval[] = [
    ...dayClasses.map((c) => ({ start: toMinutes(c.startTime), end: toMinutes(c.endTime) })),
    ...dayRoutines.map((r) => ({ start: toMinutes(r.startTime), end: toMinutes(r.endTime) })),
  ];

  if (collegeHours?.enabled && collegeHours.days.includes(day)) {
    const cStart = toMinutes(collegeHours.startTime);
    const cEnd = toMinutes(collegeHours.endTime);
    if (cEnd > cStart) {
      occupiedForDeepFocus.push({ start: cStart, end: cEnd });
    }
  }

  const rawFreeDeep = subtractIntervals(
    { start: wakeMins, end: scheduleEndMinutes },
    occupiedForDeepFocus
  ).filter((iv) => iv.end - iv.start >= 25); // minimum 25 min usable study block

  const deepWindows: FreeWindow[] = rawFreeDeep.map((iv) => ({
    startMinutes: iv.start,
    endMinutes: iv.end,
    startTime: fromMinutes(iv.start),
    endTime: fromMinutes(iv.end),
    durationMinutes: iv.end - iv.start,
    type: 'deep-focus',
    label: iv.start >= 18 * 60 ? 'Evening / Night Deep Focus' : 'Open Deep Focus Window',
  }));

  const quietWindows: FreeWindow[] = dayClasses
    .filter((c) => c.focusMode === 'quiet-study')
    .map((c) => {
      const start = toMinutes(c.startTime);
      const end = toMinutes(c.endTime);
      return {
        startMinutes: start,
        endMinutes: end,
        startTime: c.startTime,
        endTime: c.endTime,
        durationMinutes: Math.max(0, end - start),
        type: 'quiet-in-class' as const,
        label: `Quiet Study during ${c.code || c.title}`,
        sourceClassId: c.id,
      };
    })
    .filter((w) => w.durationMinutes >= 20);

  const windows = [...deepWindows, ...quietWindows].sort(
    (a, b) => a.startMinutes - b.startMinutes
  );

  const deepFocusMinutes = deepWindows.reduce((acc, w) => acc + w.durationMinutes, 0);
  const quietClassMinutes = quietWindows.reduce((acc, w) => acc + w.durationMinutes, 0);

  return {
    wakeUpTime: sleep.wakeUpTime,
    bedtime: bedtimeStr,
    deepFocusMinutes,
    quietClassMinutes,
    totalAvailableStudyMinutes: deepFocusMinutes + quietClassMinutes,
    windows,
  };
}

interface SchedulerInput {
  date: string;
  timetable: TimetableClass[];
  collegeHours?: CollegeHoursConfig;
  routines: RoutineBlock[];
  sleep: SleepConfig;
  buckets: StudyBucket[];
  tasks: StudyTask[];
  existingBlocks?: ScheduledBlock[];
  fromMinutesOfDay?: number; // used by "Re-optimize Remaining Day"
}

/**
 * Intelligent Auto-Schedule Engine.
 * - Preserves locked/completed blocks (and past blocks when re-optimizing remaining day).
 * - Places fixed active classes & enabled routines.
 * - Allocates Study Buckets by priority:
 *   - `prefersDeepFocus: true` buckets prioritize uninterrupted Deep Focus windows (evening/night or long gaps).
 *   - `prefersDeepFocus: false` buckets prioritize Quiet In-Class windows first, then remaining Deep Focus slots.
 * - Links concrete pending/in-progress StudyTasks from each bucket into the scheduled blocks.
 */
export function generateDaySchedule(input: SchedulerInput): ScheduledBlock[] {
  const {
    date,
    timetable,
    collegeHours,
    routines,
    sleep,
    buckets,
    tasks,
    existingBlocks = [],
    fromMinutesOfDay,
  } = input;

  const day = getDayOfWeekFromDate(date);
  const wakeMins = toMinutes(sleep.wakeUpTime);
  const { scheduleEndMinutes } = computeBedtime(sleep.wakeUpTime, sleep.targetHours);

  // 1. Keep blocks that are locked, completed, or in the past (if re-optimizing remaining day)
  const preservedBlocks: ScheduledBlock[] = existingBlocks.filter((b) => {
    if (b.locked || b.completed) return true;
    if (fromMinutesOfDay !== undefined && toMinutes(b.endTime) <= fromMinutesOfDay) {
      return true;
    }
    return false;
  });

  const preservedIds = new Set(preservedBlocks.map((b) => b.sourceId).filter(Boolean));
  const preservedIntervals: TimeInterval[] = preservedBlocks.map((b) => ({
    start: toMinutes(b.startTime),
    end: toMinutes(b.endTime),
  }));

  const result: ScheduledBlock[] = [...preservedBlocks];

  // 2. Add fixed active classes & enabled routines that aren't already preserved
  const dayClasses = timetable.filter((c) => c.day === day);
  const dayRoutines = routines.filter((r) => r.enabled && r.days.includes(day));

  for (const cls of dayClasses) {
    if (preservedIds.has(cls.id)) continue;
    const start = toMinutes(cls.startTime);
    const end = toMinutes(cls.endTime);
    if (fromMinutesOfDay !== undefined && end <= fromMinutesOfDay) continue;

    if (cls.focusMode === 'active') {
      result.push({
        id: generateId('blk'),
        date,
        startTime: cls.startTime,
        endTime: cls.endTime,
        kind: 'class-active',
        title: cls.title,
        subtitle: [cls.code, cls.location].filter(Boolean).join(' • ') || 'Active Lecture',
        color: cls.color,
        sourceId: cls.id,
      });
      preservedIntervals.push({ start, end });
    }
  }

  for (const r of dayRoutines) {
    if (preservedIds.has(r.id)) continue;
    const start = toMinutes(r.startTime);
    const end = toMinutes(r.endTime);
    if (fromMinutesOfDay !== undefined && end <= fromMinutesOfDay) continue;

    result.push({
      id: generateId('blk'),
      date,
      startTime: r.startTime,
      endTime: r.endTime,
      kind: 'routine',
      title: r.name,
      subtitle: 'Daily Non-Negotiable',
      color: r.color,
      sourceId: r.id,
    });
    preservedIntervals.push({ start, end });
  }

  // 3. Determine remaining target minutes per bucket (subtracting already preserved study blocks)
  const sortedBuckets = [...buckets].sort((a, b) => a.priority - b.priority);
  const remainingByBucket = new Map<string, number>();

  for (const b of sortedBuckets) {
    const alreadyAllocated = preservedBlocks
      .filter((blk) => blk.bucketId === b.id)
      .reduce((acc, blk) => acc + Math.max(0, toMinutes(blk.endTime) - toMinutes(blk.startTime)), 0);
    const targetMins = Math.round(b.dailyTargetHours * 60);
    remainingByBucket.set(b.id, Math.max(0, targetMins - alreadyAllocated));
  }

  // Track which tasks are already linked in preserved blocks
  const usedTaskIds = new Set(preservedBlocks.map((b) => b.taskId).filter(Boolean));
  const pickNextTaskForBucket = (bucketId: string): StudyTask | undefined => {
    const candidates = tasks
      .filter((t) => t.bucketId === bucketId && t.status !== 'completed')
      .sort((a, b) => {
        // Prioritize in_progress, then earliest due date
        if (a.status === 'in_progress' && b.status !== 'in_progress') return -1;
        if (b.status === 'in_progress' && a.status !== 'in_progress') return 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    const unused = candidates.find((t) => !usedTaskIds.has(t.id));
    if (unused) {
      usedTaskIds.add(unused.id);
      return unused;
    }
    return candidates[0];
  };

  // 4. Build Quiet In-Class study slots first
  const quietClasses = dayClasses
    .filter((c) => c.focusMode === 'quiet-study' && !preservedIds.has(c.id))
    .map((c) => ({
      cls: c,
      start: Math.max(toMinutes(c.startTime), fromMinutesOfDay ?? 0),
      end: toMinutes(c.endTime),
    }))
    .filter((q) => q.end - q.start >= 20);

  // Add quiet class windows to occupied intervals so deep-focus doesn't overlap them
  const quietClassIntervals: TimeInterval[] = dayClasses
    .filter((c) => c.focusMode === 'quiet-study')
    .map((c) => ({ start: toMinutes(c.startTime), end: toMinutes(c.endTime) }));

  // Prioritize quiet-friendly buckets (prefersDeepFocus === false) for Quiet In-Class slots
  const quietBucketOrder = [
    ...sortedBuckets.filter((b) => !b.prefersDeepFocus),
    ...sortedBuckets.filter((b) => b.prefersDeepFocus),
  ];

  for (const q of quietClasses) {
    let cursor = q.start;
    let assignedAny = false;

    for (const bucket of quietBucketOrder) {
      if (q.end - cursor < 25) break;
      const rem = remainingByBucket.get(bucket.id) ?? 0;
      if (rem < 20) continue;

      const slice = Math.min(rem, q.end - cursor, 90);
      if (slice < 20) continue;

      const task = pickNextTaskForBucket(bucket.id);
      result.push({
        id: generateId('blk'),
        date,
        startTime: fromMinutes(cursor),
        endTime: fromMinutes(cursor + slice),
        kind: 'study-quiet',
        title: bucket.name,
        subtitle: task
          ? `Quiet in ${q.cls.code || q.cls.title} • ${task.title}`
          : `Quiet Study during ${q.cls.code || q.cls.title}`,
        color: '#FF9500',
        sourceId: q.cls.id,
        bucketId: bucket.id,
        taskId: task?.id,
      });

      remainingByBucket.set(bucket.id, rem - slice);
      cursor += slice;
      assignedAny = true;
    }

    if (!assignedAny) {
      result.push({
        id: generateId('blk'),
        date,
        startTime: fromMinutes(q.start),
        endTime: fromMinutes(q.end),
        kind: 'class-quiet',
        title: q.cls.title,
        subtitle: `${q.cls.code ? q.cls.code + ' • ' : ''}Quiet Study Window`,
        color: '#FF9500',
        sourceId: q.cls.id,
      });
    }
  }

  // 5. Block standard College Hours (e.g., 8:50 AM - 4:35 PM) from Deep Focus scheduling
  const collegeBusyIntervals: TimeInterval[] = [];
  if (collegeHours?.enabled && collegeHours.days.includes(day)) {
    const cStart = toMinutes(collegeHours.startTime);
    const cEnd = toMinutes(collegeHours.endTime);
    if (cEnd > cStart) {
      collegeBusyIntervals.push({ start: cStart, end: cEnd });

      // Show unmapped college gaps as "College Classes" blocks in the timeline
      const unmappedCollegeGaps = subtractIntervals(
        { start: Math.max(cStart, fromMinutesOfDay ?? cStart), end: cEnd },
        [...preservedIntervals, ...quietClassIntervals]
      ).filter((iv) => iv.end - iv.start >= 15);

      for (const gap of unmappedCollegeGaps) {
        result.push({
          id: generateId('blk'),
          date,
          startTime: fromMinutes(gap.start),
          endTime: fromMinutes(gap.end),
          kind: 'class-active',
          title: 'College Classes',
          subtitle: 'Standard College Hours (Blocked from Deep Focus)',
          color: '#636366',
        });
      }
    }
  }

  // 6. Compute Deep Focus windows from wakeUp (or fromMinutesOfDay) to bedtime
  const startBoundary = Math.max(wakeMins, fromMinutesOfDay ?? wakeMins);
  // Round up to nearest 15 mins if re-optimizing mid-day
  const alignedStart =
    fromMinutesOfDay !== undefined ? Math.ceil(startBoundary / 15) * 15 : startBoundary;

  const deepFreeIntervals = subtractIntervals(
    { start: alignedStart, end: scheduleEndMinutes },
    [...preservedIntervals, ...quietClassIntervals, ...collegeBusyIntervals]
  ).filter((iv) => iv.end - iv.start >= 30);

  // Sort deep windows: prefer evening/night & longer uninterrupted windows for deep coding buckets
  const scoredDeepWindows = deepFreeIntervals.map((iv) => ({
    ...iv,
    cursor: iv.start,
    score: (iv.end - iv.start) + (iv.start >= 18 * 60 ? 60 : 0),
  }));

  // Deep-focus buckets first, then any remaining quiet-friendly buckets
  const deepBucketOrder = [
    ...sortedBuckets.filter((b) => b.prefersDeepFocus),
    ...sortedBuckets.filter((b) => !b.prefersDeepFocus),
  ];

  // Fill deep windows cleanly in chronological order (with evening preference for deep focus)
  for (const bucket of deepBucketOrder) {
    let rem = remainingByBucket.get(bucket.id) ?? 0;
    if (rem < 25) continue;

    // Order candidate windows: if prefersDeepFocus, prefer highest score (evening/long); else chronological
    const candidates = [...scoredDeepWindows].sort((a, b) =>
      bucket.prefersDeepFocus ? b.score - a.score : a.cursor - b.cursor
    );

    for (const win of candidates) {
      if (rem < 25) break;
      const available = win.end - win.cursor;
      if (available < 30) continue;

      // Split into clean 60–90 min focused blocks if window is large
      const chunk = Math.min(rem, available, 90);
      if (chunk < 25) continue;

      const task = pickNextTaskForBucket(bucket.id);
      result.push({
        id: generateId('blk'),
        date,
        startTime: fromMinutes(win.cursor),
        endTime: fromMinutes(win.cursor + chunk),
        kind: 'study-deep',
        title: bucket.name,
        subtitle: task ? task.title : bucket.description || 'Deep Focus Session',
        color: bucket.color,
        bucketId: bucket.id,
        taskId: task?.id,
      });

      win.cursor += chunk;
      rem -= chunk;
      remainingByBucket.set(bucket.id, rem);

      // Small 10-minute breather if more time remains in this window
      if (win.end - win.cursor >= 40) {
        win.cursor += 10;
      }
    }
  }

  return result.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
}
