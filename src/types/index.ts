export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export type ClassFocusMode = 'active' | 'quiet-study';

export interface TimetableClass {
  id: string;
  title: string;
  code: string;
  day: DayOfWeek;
  startTime: string; // "HH:MM" 24h
  endTime: string;   // "HH:MM" 24h
  location?: string;
  focusMode: ClassFocusMode;
  color: string;
}

export interface SleepConfig {
  wakeUpTime: string; // "HH:MM"
  targetHours: number; // e.g., 7.0
}

export interface CollegeHoursConfig {
  enabled: boolean;
  startTime: string; // "HH:MM", e.g., "08:50"
  endTime: string;   // "HH:MM", e.g., "16:35"
  days: DayOfWeek[];
}

export type RoutineCategory = 'gym' | 'meal' | 'reset' | 'commute' | 'custom';

export interface RoutineBlock {
  id: string;
  name: string;
  category: RoutineCategory;
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  days: DayOfWeek[];
  enabled: boolean;
  color: string;
}

export interface StudyBucket {
  id: string;
  name: string;
  dailyTargetHours: number;
  priority: number; // 1 = highest
  prefersDeepFocus: boolean;
  color: string;
  description?: string;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface StudyTask {
  id: string;
  title: string;
  bucketId: string;
  estimatedMinutes: number;
  dueDate: string; // "YYYY-MM-DD"
  status: TaskStatus;
  notes?: string;
  completedAt?: string;
  rolledOverCount?: number;
}

export type ScheduleBlockKind =
  | 'class-active'
  | 'class-quiet'
  | 'routine'
  | 'study-deep'
  | 'study-quiet'
  | 'free';

export interface ScheduledBlock {
  id: string;
  date: string; // "YYYY-MM-DD"
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  kind: ScheduleBlockKind;
  title: string;
  subtitle?: string;
  color: string;
  locked?: boolean;
  sourceId?: string;
  bucketId?: string;
  taskId?: string;
  completed?: boolean;
}

export interface FreeWindow {
  startMinutes: number;
  endMinutes: number;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  type: 'deep-focus' | 'quiet-in-class';
  label?: string;
  sourceClassId?: string;
}

export interface DailyAvailability {
  wakeUpTime: string;
  bedtime: string;
  deepFocusMinutes: number;
  quietClassMinutes: number;
  totalAvailableStudyMinutes: number;
  windows: FreeWindow[];
}

export interface DailyLog {
  date: string; // "YYYY-MM-DD"
  completedStudyMinutes: number;
  targetStudyMinutes: number;
  completedTasksCount: number;
  totalTasksCount: number;
  completedRoutinesCount: number;
  totalRoutinesCount: number;
  completedBlockIds: string[];
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  autoRolloverEnabled: boolean;
  studentName: string;
  onboardingDone: boolean;
}

export interface MaximizerState {
  version: number;
  timetable: TimetableClass[];
  collegeHours: CollegeHoursConfig;
  sleep: SleepConfig;
  routines: RoutineBlock[];
  buckets: StudyBucket[];
  tasks: StudyTask[];
  scheduleOverrides: Record<string, ScheduledBlock[]>;
  dailyLogs: Record<string, DailyLog>;
  preferences: UserPreferences;
  lastActiveDate: string;
}

export type ActiveTab = 'summary' | 'timetable' | 'planner' | 'tasks' | 'settings';
