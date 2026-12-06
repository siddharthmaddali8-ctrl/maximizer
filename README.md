# Maximizer

An intelligent student daily schedule optimizer and study task tracker inspired by Apple Health's design system.

## Features
- **Summary ("Today") Dashboard**: Apple Health-style concentric Activity Rings (Study Hours, Tasks Checked Off, Routine Adherence), Deep Focus vs. Quiet In-Class study capacity breakdown, streak tracker, live Pomodoro session timer, vertical hour-by-hour timeline, and End-of-Day rollover summary.
- **Interactive Weekly Timetable (Mon–Sun)**: Manual add/edit/delete class slots, one-tap `Active Class` vs. `Quiet Study` toggle to reclaim low-focus lectures, automatic Free Window detection, and a Smart Timetable Importer supporting pasted text, CSV/JSON, and Image/PDF upload with slot mapping.
- **Smart Day Planner & Routines Configurator**: Configure wake-up time & sleep target (auto-calculating ideal bedtime), daily non-negotiables (Gym, Meals, Reset, Custom), and priority-weighted Study Buckets. Auto-Schedule Engine slots deep coding into uninterrupted home/night blocks and review drills into quiet in-class windows, with drag-and-drop reordering, +/- 15m resizing, locking, task linking, and **Re-optimize Remaining Day**.
- **Study Task Manager**: Persistent backlog tagged by Study Bucket, estimated duration, due date, and status (`Pending`, `In Progress`, `Completed`) with one-tap check-off and automatic rollover.
- **Persistence & Backup**: Instant `localStorage` auto-save, Dark/Light mode toggle, Export/Import JSON backup, Reset to Demo Data, and Start Fresh / Setup Wizard.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
