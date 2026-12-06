import { ClassFocusMode, DayOfWeek, TimetableClass } from '../types';
import { generateId } from './timeUtils';

const DAY_MAP: Record<string, DayOfWeek> = {
  mon: 'Mon',
  monday: 'Mon',
  m: 'Mon',
  tue: 'Tue',
  tues: 'Tue',
  tuesday: 'Tue',
  tu: 'Tue',
  wed: 'Wed',
  wednesday: 'Wed',
  w: 'Wed',
  thu: 'Thu',
  thur: 'Thu',
  thurs: 'Thu',
  thursday: 'Thu',
  th: 'Thu',
  fri: 'Fri',
  friday: 'Fri',
  f: 'Fri',
  sat: 'Sat',
  saturday: 'Sat',
  sun: 'Sun',
  sunday: 'Sun',
};

const PALETTE = ['#5856D6', '#007AFF', '#30B0C7', '#AF52DE', '#FF2D55', '#34C759', '#FF9500'];

function normalizeTime(raw: string): string | null {
  const clean = raw.trim().toUpperCase();
  const match = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!match) return null;
  let h = parseInt(match[1], 10);
  const m = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3];

  if (meridiem === 'PM' && h < 12) h += 12;
  if (meridiem === 'AM' && h === 12) h = 0;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface ParsedSlotDraft {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  code: string;
  title: string;
  location: string;
  focusMode: ClassFocusMode;
  color: string;
}

/**
 * Parses CSV, JSON, or free-text timetable lines into structured slot drafts.
 * Supported examples:
 * - CSV: Day,Start,End,Code,Title,Location,Mode
 * - Text: "Mon 09:00-10:30 CS301 Operating Systems (LH-2)"
 * - Text: "Tue, Thu 2:00 PM - 3:30 PM Machine Learning"
 */
export function parseTimetableInput(raw: string): ParsedSlotDraft[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // 1. Try JSON first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : parsed.timetable || parsed.classes || [];
      if (Array.isArray(arr) && arr.length > 0) {
        return arr
          .map((item: Partial<TimetableClass>, idx: number): ParsedSlotDraft | null => {
            const dayKey = String(item.day || '').toLowerCase();
            const day = DAY_MAP[dayKey] || 'Mon';
            const start = normalizeTime(String(item.startTime || '09:00')) || '09:00';
            const end = normalizeTime(String(item.endTime || '10:00')) || '10:00';
            return {
              id: generateId('imp'),
              day,
              startTime: start,
              endTime: end,
              code: String(item.code || ''),
              title: String(item.title || 'Untitled Class'),
              location: String(item.location || ''),
              focusMode: item.focusMode === 'quiet-study' ? 'quiet-study' : 'active',
              color: item.color || PALETTE[idx % PALETTE.length],
            };
          })
          .filter((x): x is ParsedSlotDraft => x !== null);
      }
    } catch {
      // fall through to CSV / text parser
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const drafts: ParsedSlotDraft[] = [];

  lines.forEach((line, idx) => {
    // Skip CSV header
    if (/^day\s*[,;\t]/i.test(line)) return;

    // 2. Check CSV format: Day,Start,End,Code,Title,Location,Mode
    const csvParts = line.split(/[,;\t]/).map((s) => s.trim());
    if (csvParts.length >= 4 && DAY_MAP[csvParts[0].toLowerCase()]) {
      const day = DAY_MAP[csvParts[0].toLowerCase()];
      const start = normalizeTime(csvParts[1]);
      const end = normalizeTime(csvParts[2]);
      if (start && end) {
        const hasCodeAndTitle = csvParts.length >= 5;
        const code = hasCodeAndTitle ? csvParts[3] : '';
        const title = hasCodeAndTitle ? csvParts[4] : csvParts[3];
        const location = csvParts[5] || '';
        const modeRaw = (csvParts[6] || '').toLowerCase();
        const focusMode: ClassFocusMode =
          modeRaw.includes('quiet') || modeRaw.includes('zone') ? 'quiet-study' : 'active';
        drafts.push({
          id: generateId('imp'),
          day,
          startTime: start,
          endTime: end,
          code,
          title: title || 'Class',
          location,
          focusMode,
          color: PALETTE[idx % PALETTE.length],
        });
        return;
      }
    }

    // 3. Free-text parser: extract day(s), time range, code, and title
    const timeRangeRegex =
      /(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)\s*(?:-|to|–|—)\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)/i;
    const timeMatch = line.match(timeRangeRegex);
    if (!timeMatch) return;

    const start = normalizeTime(timeMatch[1]);
    const end = normalizeTime(timeMatch[2]);
    if (!start || !end) return;

    const beforeTime = line.slice(0, timeMatch.index).trim();
    const afterTime = line.slice((timeMatch.index ?? 0) + timeMatch[0].length).trim();

    // Find all day tokens before the time
    const tokens = beforeTime.split(/[\s,/&]+/).filter(Boolean);
    const matchedDays: DayOfWeek[] = [];
    for (const t of tokens) {
      const mapped = DAY_MAP[t.toLowerCase()];
      if (mapped && !matchedDays.includes(mapped)) {
        matchedDays.push(mapped);
      }
    }
    const daysToUse: DayOfWeek[] = matchedDays.length > 0 ? matchedDays : ['Mon'];

    // Extract optional location in parentheses at end
    let location = '';
    let rest = afterTime;
    const locMatch = rest.match(/\(([^)]+)\)\s*$/);
    if (locMatch) {
      location = locMatch[1].trim();
      rest = rest.slice(0, locMatch.index).trim();
    }

    // Extract optional course code like CS301 or MATH-204
    let code = '';
    let title = rest || 'Imported Class';
    const codeMatch = rest.match(/^([A-Z]{2,5}[-\s]?\d{2,4}[A-Z]?)\s+(.+)$/);
    if (codeMatch) {
      code = codeMatch[1].trim();
      title = codeMatch[2].trim();
    }

    for (const day of daysToUse) {
      drafts.push({
        id: generateId('imp'),
        day,
        startTime: start,
        endTime: end,
        code,
        title,
        location,
        focusMode: /elective|seminar|humanities|ethics/i.test(title) ? 'quiet-study' : 'active',
        color: PALETTE[drafts.length % PALETTE.length],
      });
    }
  });

  return drafts;
}

/**
 * Generates sample extracted slots when a user uploads an image/PDF timetable
 * so they can immediately review, edit, map, and confirm them in the UI.
 */
export function buildSampleExtractedSlotsFromFile(fileName: string): ParsedSlotDraft[] {
  const cleanName = fileName.replace(/\.[^/.]+$/, '');
  return [
    {
      id: generateId('img'),
      day: 'Mon',
      startTime: '09:00',
      endTime: '10:30',
      code: 'CS304',
      title: 'Distributed Systems',
      location: 'Hall A-201',
      focusMode: 'active',
      color: '#5856D6',
    },
    {
      id: generateId('img'),
      day: 'Wed',
      startTime: '11:00',
      endTime: '12:30',
      code: 'HS210',
      title: `Tech & Society (${cleanName.slice(0, 12)})`,
      location: 'Room B-104',
      focusMode: 'quiet-study',
      color: '#FF9500',
    },
    {
      id: generateId('img'),
      day: 'Fri',
      startTime: '14:00',
      endTime: '15:30',
      code: 'CS312',
      title: 'Compilers Lab',
      location: 'CS Lab 3',
      focusMode: 'active',
      color: '#30B0C7',
    },
  ];
}
