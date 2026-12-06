import {
  CollegeHoursConfig,
  DailyLog,
  DAYS_OF_WEEK,
  MaximizerState,
  RoutineBlock,
  StudyBucket,
  StudyTask,
  TimetableClass,
} from '../types';
import { getDateOffsetStr, getTodayDateStr } from './timeUtils';

export const DEFAULT_COLLEGE_HOURS: CollegeHoursConfig = {
  enabled: true,
  startTime: '08:50',
  endTime: '16:35',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
};

export function createDemoState(): MaximizerState {
  const today = getTodayDateStr();

  const timetable: TimetableClass[] = [
    // Monday
    {
      id: 'cls_mon_1',
      title: 'Operating Systems',
      code: 'CS301',
      day: 'Mon',
      startTime: '09:30',
      endTime: '11:00',
      location: 'LH-104',
      focusMode: 'active',
      color: '#5856D6',
    },
    {
      id: 'cls_mon_2',
      title: 'Engineering Ethics & Law',
      code: 'HS204',
      day: 'Mon',
      startTime: '11:30',
      endTime: '12:45',
      location: 'Room B-12',
      focusMode: 'quiet-study',
      color: '#FF9500',
    },
    {
      id: 'cls_mon_3',
      title: 'Machine Learning',
      code: 'CS410',
      day: 'Mon',
      startTime: '14:00',
      endTime: '15:30',
      location: 'AI Lab 2',
      focusMode: 'active',
      color: '#007AFF',
    },
    // Tuesday
    {
      id: 'cls_tue_1',
      title: 'Database Systems',
      code: 'CS305',
      day: 'Tue',
      startTime: '10:00',
      endTime: '11:30',
      location: 'LH-202',
      focusMode: 'active',
      color: '#30B0C7',
    },
    {
      id: 'cls_tue_2',
      title: 'Tech Communication Seminar',
      code: 'HS208',
      day: 'Tue',
      startTime: '14:00',
      endTime: '15:15',
      location: 'Auditorium',
      focusMode: 'quiet-study',
      color: '#FF9500',
    },
    // Wednesday
    {
      id: 'cls_wed_1',
      title: 'Operating Systems',
      code: 'CS301',
      day: 'Wed',
      startTime: '09:30',
      endTime: '11:00',
      location: 'LH-104',
      focusMode: 'active',
      color: '#5856D6',
    },
    {
      id: 'cls_wed_2',
      title: 'Algorithms & Complexity',
      code: 'CS302',
      day: 'Wed',
      startTime: '11:30',
      endTime: '13:00',
      location: 'LH-101',
      focusMode: 'active',
      color: '#AF52DE',
    },
    {
      id: 'cls_wed_3',
      title: 'Open Elective: Economics',
      code: 'EC201',
      day: 'Wed',
      startTime: '14:30',
      endTime: '16:00',
      location: 'Hall C-3',
      focusMode: 'quiet-study',
      color: '#FF9500',
    },
    // Thursday
    {
      id: 'cls_thu_1',
      title: 'Database Systems',
      code: 'CS305',
      day: 'Thu',
      startTime: '10:00',
      endTime: '11:30',
      location: 'LH-202',
      focusMode: 'active',
      color: '#30B0C7',
    },
    {
      id: 'cls_thu_2',
      title: 'Machine Learning Lab',
      code: 'CS410L',
      day: 'Thu',
      startTime: '14:00',
      endTime: '16:00',
      location: 'GPU Lab',
      focusMode: 'active',
      color: '#007AFF',
    },
    // Friday
    {
      id: 'cls_fri_1',
      title: 'Algorithms & Complexity',
      code: 'CS302',
      day: 'Fri',
      startTime: '09:30',
      endTime: '11:00',
      location: 'LH-101',
      focusMode: 'active',
      color: '#AF52DE',
    },
    {
      id: 'cls_fri_2',
      title: 'Engineering Ethics & Law',
      code: 'HS204',
      day: 'Fri',
      startTime: '11:30',
      endTime: '12:45',
      location: 'Room B-12',
      focusMode: 'quiet-study',
      color: '#FF9500',
    },
    // Saturday
    {
      id: 'cls_sat_1',
      title: 'Research Colloquium',
      code: 'CS499',
      day: 'Sat',
      startTime: '10:30',
      endTime: '12:00',
      location: 'Seminar Hall',
      focusMode: 'quiet-study',
      color: '#FF9500',
    },
    // Sunday
    {
      id: 'cls_sun_1',
      title: 'Peer Study Group (Optional)',
      code: 'SG101',
      day: 'Sun',
      startTime: '11:00',
      endTime: '12:15',
      location: 'Central Library',
      focusMode: 'quiet-study',
      color: '#FF9500',
    },
  ];

  const routines: RoutineBlock[] = [
    {
      id: 'rtn_lunch',
      name: 'Lunch & Recharge',
      category: 'meal',
      startTime: '13:00',
      endTime: '13:45',
      days: [...DAYS_OF_WEEK],
      enabled: true,
      color: '#34C759',
    },
    {
      id: 'rtn_gym',
      name: 'Gym & Strength Training',
      category: 'gym',
      startTime: '17:00',
      endTime: '18:30',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      enabled: true,
      color: '#FF3B30',
    },
    {
      id: 'rtn_dinner',
      name: 'Dinner, Shower & Decompress',
      category: 'reset',
      startTime: '19:30',
      endTime: '20:45',
      days: [...DAYS_OF_WEEK],
      enabled: true,
      color: '#30B0C7',
    },
  ];

  const buckets: StudyBucket[] = [
    {
      id: 'bkt_coursework',
      name: 'College Coursework',
      dailyTargetHours: 2.0,
      priority: 1,
      prefersDeepFocus: true,
      color: '#5856D6',
      description: 'Assignments, exam prep, OS & ML problem sets',
    },
    {
      id: 'bkt_outlier',
      name: 'Outlier AI Prep',
      dailyTargetHours: 1.5,
      priority: 2,
      prefersDeepFocus: false,
      color: '#FF9500',
      description: 'Rubric reviews, prompt evaluation drills & reasoning checks',
    },
    {
      id: 'bkt_llm',
      name: 'LLM From Scratch Course',
      dailyTargetHours: 1.0,
      priority: 3,
      prefersDeepFocus: true,
      color: '#007AFF',
      description: 'Attention mechanisms, PyTorch implementation & notebooks',
    },
    {
      id: 'bkt_projects',
      name: 'Personal Projects',
      dailyTargetHours: 1.0,
      priority: 4,
      prefersDeepFocus: true,
      color: '#34C759',
      description: 'Full-stack portfolio & open-source shipping',
    },
  ];

  const tasks: StudyTask[] = [
    {
      id: 'tsk_1',
      title: 'Implement Virtual Memory Paging Lab (CS301)',
      bucketId: 'bkt_coursework',
      estimatedMinutes: 90,
      dueDate: today,
      status: 'in_progress',
      notes: 'Finish LRU page replacement policy and run test suite.',
    },
    {
      id: 'tsk_2',
      title: 'Review Backprop & Regularization Lecture Notes',
      bucketId: 'bkt_coursework',
      estimatedMinutes: 45,
      dueDate: getDateOffsetStr(1),
      status: 'pending',
    },
    {
      id: 'tsk_3',
      title: 'Complete 5 Rubric Scoring Calibration Drills',
      bucketId: 'bkt_outlier',
      estimatedMinutes: 60,
      dueDate: today,
      status: 'pending',
      notes: 'Great fit for quiet in-class study windows.',
    },
    {
      id: 'tsk_4',
      title: 'Study Edge-Case Prompt Failure Modes Guide',
      bucketId: 'bkt_outlier',
      estimatedMinutes: 40,
      dueDate: getDateOffsetStr(2),
      status: 'pending',
    },
    {
      id: 'tsk_5',
      title: 'Code Multi-Head Causal Self-Attention in PyTorch',
      bucketId: 'bkt_llm',
      estimatedMinutes: 60,
      dueDate: today,
      status: 'pending',
      notes: 'Chapter 3 exercises + verify tensor shapes.',
    },
    {
      id: 'tsk_6',
      title: 'Build Real-Time Telemetry Chart for Side Project',
      bucketId: 'bkt_projects',
      estimatedMinutes: 60,
      dueDate: getDateOffsetStr(3),
      status: 'pending',
    },
    {
      id: 'tsk_7',
      title: 'Submit Database B+ Tree Quiz',
      bucketId: 'bkt_coursework',
      estimatedMinutes: 30,
      dueDate: today,
      status: 'completed',
      completedAt: new Date().toISOString(),
    },
  ];

  // Seed 6 days of realistic streak history so Apple Health rings & streaks shine immediately
  const dailyLogs: Record<string, DailyLog> = {};
  for (let i = 6; i >= 1; i--) {
    const dStr = getDateOffsetStr(-i);
    const completedMins = 260 + ((i * 23) % 90);
    dailyLogs[dStr] = {
      date: dStr,
      completedStudyMinutes: completedMins,
      targetStudyMinutes: 330,
      completedTasksCount: 3 + (i % 3),
      totalTasksCount: 5,
      completedRoutinesCount: 3,
      totalRoutinesCount: 3,
      completedBlockIds: [],
    };
  }

  return {
    version: 1,
    timetable,
    collegeHours: { ...DEFAULT_COLLEGE_HOURS, days: [...DEFAULT_COLLEGE_HOURS.days] },
    sleep: {
      wakeUpTime: '08:30',
      targetHours: 7.0,
    },
    routines,
    buckets,
    tasks,
    scheduleOverrides: {},
    dailyLogs,
    preferences: {
      theme: 'light',
      pomodoroMinutes: 25,
      shortBreakMinutes: 5,
      autoRolloverEnabled: true,
      studentName: 'Siddharth',
      onboardingDone: true,
    },
    lastActiveDate: today,
  };
}

export function createFreshState(studentName = 'Student'): MaximizerState {
  const today = getTodayDateStr();
  return {
    version: 1,
    timetable: [],
    collegeHours: { ...DEFAULT_COLLEGE_HOURS, days: [...DEFAULT_COLLEGE_HOURS.days] },
    sleep: {
      wakeUpTime: '08:00',
      targetHours: 7.5,
    },
    routines: [
      {
        id: 'rtn_lunch_fresh',
        name: 'Lunch',
        category: 'meal',
        startTime: '13:00',
        endTime: '13:45',
        days: [...DAYS_OF_WEEK],
        enabled: true,
        color: '#34C759',
      },
      {
        id: 'rtn_gym_fresh',
        name: 'Gym / Workout',
        category: 'gym',
        startTime: '17:00',
        endTime: '18:30',
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        enabled: true,
        color: '#FF3B30',
      },
    ],
    buckets: [
      {
        id: 'bkt_core_fresh',
        name: 'Core Coursework',
        dailyTargetHours: 2.0,
        priority: 1,
        prefersDeepFocus: true,
        color: '#5856D6',
      },
    ],
    tasks: [],
    scheduleOverrides: {},
    dailyLogs: {},
    preferences: {
      theme: 'light',
      pomodoroMinutes: 25,
      shortBreakMinutes: 5,
      autoRolloverEnabled: true,
      studentName,
      onboardingDone: true,
    },
    lastActiveDate: today,
  };
}
