import { DayOfWeek, DAYS_OF_WEEK } from '../types';

export function toMinutes(time: string): number {
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  return h * 60 + m;
}

export function fromMinutes(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(time: string): string {
  const mins = toMinutes(time);
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatHoursDecimal(minutes: number): string {
  const hrs = minutes / 60;
  return hrs % 1 === 0 ? `${hrs.toFixed(0)}h` : `${hrs.toFixed(1)}h`;
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDateOffsetStr(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDayOfWeekFromDate(dateStr: string): DayOfWeek {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const jsDay = dt.getDay(); // 0 = Sun, 1 = Mon...
  const idx = jsDay === 0 ? 6 : jsDay - 1;
  return DAYS_OF_WEEK[idx];
}

export function formatFriendlyDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Given wakeUpTime ("08:30") and targetHours (7.0),
 * returns bedtime string ("01:30") and dayEndMinutes relative to midnight (e.g., 25:30 -> 1530, or clamped to 23:55 for same-day scheduling).
 */
export function computeBedtime(wakeUpTime: string, targetHours: number): {
  bedtimeStr: string;
  bedtimeDisplay: string;
  scheduleEndMinutes: number;
} {
  const wakeMins = toMinutes(wakeUpTime);
  const sleepMins = Math.round(targetHours * 60);
  // Ideal bedtime = wakeUpTime - sleepMins (mod 1440)
  const rawBedtime = ((wakeMins - sleepMins) % 1440 + 1440) % 1440;
  const bedtimeStr = fromMinutes(rawBedtime);
  // For daily timeline planning, if bedtime wraps past midnight (e.g., 01:30),
  // schedule up to 24:00 (1440) or if before midnight (e.g., 23:00), up to rawBedtime.
  const scheduleEndMinutes = rawBedtime <= wakeMins ? 1440 : rawBedtime;
  return {
    bedtimeStr,
    bedtimeDisplay: formatTime12h(bedtimeStr),
    scheduleEndMinutes,
  };
}

export function getCurrentMinutesOfDay(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface TimeInterval {
  start: number;
  end: number;
}

export function subtractIntervals(
  base: TimeInterval,
  busy: TimeInterval[]
): TimeInterval[] {
  const sorted = busy
    .map((b) => ({
      start: Math.max(base.start, b.start),
      end: Math.min(base.end, b.end),
    }))
    .filter((b) => b.end > b.start)
    .sort((a, b) => a.start - b.start);

  const merged: TimeInterval[] = [];
  for (const iv of sorted) {
    if (merged.length === 0 || iv.start > merged[merged.length - 1].end) {
      merged.push({ ...iv });
    } else {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, iv.end);
    }
  }

  const free: TimeInterval[] = [];
  let cursor = base.start;
  for (const b of merged) {
    if (b.start > cursor) {
      free.push({ start: cursor, end: b.start });
    }
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < base.end) {
    free.push({ start: cursor, end: base.end });
  }
  return free;
}
