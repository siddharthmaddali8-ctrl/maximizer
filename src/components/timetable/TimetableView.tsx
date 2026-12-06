import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Edit3,
  Headphones,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMaximizer } from '../../context/MaximizerContext';
import {
  ClassFocusMode,
  DAYS_OF_WEEK,
  DayOfWeek,
  TimetableClass,
} from '../../types';
import { computeDailyAvailability } from '../../engine/scheduler';
import {
  formatDuration,
  formatHoursDecimal,
  formatTime12h,
  getDayOfWeekFromDate,
  toMinutes,
} from '../../engine/timeUtils';
import { Modal } from '../ui/Modal';
import { TimetableImporterModal } from './TimetableImporterModal';

const CLASS_COLORS = ['#5856D6', '#007AFF', '#30B0C7', '#AF52DE', '#FF2D55', '#34C759', '#FF9500'];

export const TimetableView: React.FC = () => {
  const {
    state,
    todayStr,
    addClass,
    updateClass,
    deleteClass,
    toggleClassFocusMode,
    updateCollegeHours,
  } = useMaximizer();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => getDayOfWeekFromDate(todayStr));
  const [showImporter, setShowImporter] = useState(false);
  const [editingClass, setEditingClass] = useState<TimetableClass | null>(null);
  const [showClassModal, setShowClassModal] = useState(false);

  // Class Form State
  const [formTitle, setFormTitle] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formDay, setFormDay] = useState<DayOfWeek>('Mon');
  const [formStart, setFormStart] = useState('09:30');
  const [formEnd, setFormEnd] = useState('11:00');
  const [formLocation, setFormLocation] = useState('');
  const [formFocusMode, setFormFocusMode] = useState<ClassFocusMode>('active');
  const [formColor, setFormColor] = useState('#5856D6');

  const openAddModal = (day: DayOfWeek = selectedDay) => {
    setEditingClass(null);
    setFormTitle('');
    setFormCode('');
    setFormDay(day);
    setFormStart('09:30');
    setFormEnd('11:00');
    setFormLocation('');
    setFormFocusMode('active');
    setFormColor('#5856D6');
    setShowClassModal(true);
  };

  const openEditModal = (cls: TimetableClass) => {
    setEditingClass(cls);
    setFormTitle(cls.title);
    setFormCode(cls.code);
    setFormDay(cls.day);
    setFormStart(cls.startTime);
    setFormEnd(cls.endTime);
    setFormLocation(cls.location || '');
    setFormFocusMode(cls.focusMode);
    setFormColor(cls.color);
    setShowClassModal(true);
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const payload = {
      title: formTitle.trim(),
      code: formCode.trim(),
      day: formDay,
      startTime: formStart,
      endTime: formEnd,
      location: formLocation.trim(),
      focusMode: formFocusMode,
      color: formFocusMode === 'quiet-study' ? '#FF9500' : formColor,
    };

    if (editingClass) {
      updateClass({ ...payload, id: editingClass.id });
    } else {
      addClass(payload);
    }
    setShowClassModal(false);
  };

  const selectedDayAvailability = useMemo(
    () =>
      computeDailyAvailability(
        selectedDay,
        state.timetable,
        state.routines,
        state.sleep,
        state.collegeHours
      ),
    [selectedDay, state.timetable, state.routines, state.sleep, state.collegeHours]
  );

  const toggleCollegeDay = (day: DayOfWeek) => {
    const exists = state.collegeHours.days.includes(day);
    const nextDays = exists
      ? state.collegeHours.days.filter((d) => d !== day)
      : [...state.collegeHours.days, day];
    updateCollegeHours({ ...state.collegeHours, days: nextDays });
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold tracking-tight">Weekly College Timetable</h3>
          <p className="text-xs text-[#8E8E93]">
            Toggle any lecture to <strong className="text-[#FF9500]">Quiet Study</strong> to
            reclaim low-focus class hours for reading & drills.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowImporter(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl apple-card text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#5856D6]" />
            Import Image / PDF / CSV
          </button>
          <button
            onClick={() => openAddModal(selectedDay)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#5856D6] text-white text-xs font-semibold shadow-sm hover:bg-[#4947c4] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Class
          </button>
        </div>
      </div>

      {/* Standard College Hours (Blocked from Deep Focus) */}
      <div className="apple-card rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-2xl bg-[#FF3B30]/12 text-[#FF3B30] flex items-center justify-center shrink-0 mt-0.5">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold tracking-tight">Standard College Hours</h4>
              <button
                type="button"
                onClick={() =>
                  updateCollegeHours({
                    ...state.collegeHours,
                    enabled: !state.collegeHours.enabled,
                  })
                }
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                  state.collegeHours.enabled
                    ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#34C759]'
                    : 'bg-black/10 dark:bg-white/10 text-[#8E8E93]'
                }`}
              >
                {state.collegeHours.enabled ? 'Blocking Active' : 'Off'}
              </button>
            </div>
            <p className="text-xs text-[#8E8E93] mt-0.5">
              Hours inside this window won&apos;t be flagged as free Deep Focus time — only{' '}
              <span className="text-[#FF9500] font-semibold">Quiet Study</span> classes count.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-[#F2F2F7] dark:bg-[#2C2C2E] px-2.5 py-1.5 rounded-2xl">
            <input
              type="time"
              value={state.collegeHours.startTime}
              onChange={(e) =>
                updateCollegeHours({ ...state.collegeHours, startTime: e.target.value })
              }
              className="bg-transparent text-xs font-bold tabular-nums outline-none"
            />
            <span className="text-xs text-[#8E8E93]">–</span>
            <input
              type="time"
              value={state.collegeHours.endTime}
              onChange={(e) =>
                updateCollegeHours({ ...state.collegeHours, endTime: e.target.value })
              }
              className="bg-transparent text-xs font-bold tabular-nums outline-none"
            />
          </div>

          <div className="flex items-center gap-1">
            {DAYS_OF_WEEK.map((d) => {
              const active = state.collegeHours.days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleCollegeDay(d)}
                  className={`px-2 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                    active && state.collegeHours.enabled
                      ? 'bg-[#5856D6] text-white'
                      : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#8E8E93]'
                  }`}
                >
                  {d.slice(0, 2)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive 7-Day Weekly Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
        {DAYS_OF_WEEK.map((day) => {
          const dayClasses = state.timetable
            .filter((c) => c.day === day)
            .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
          const avail = computeDailyAvailability(
            day,
            state.timetable,
            state.routines,
            state.sleep,
            state.collegeHours
          );
          const isSelected = selectedDay === day;

          return (
            <div
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`apple-card rounded-3xl p-3.5 flex flex-col transition-all cursor-pointer ${
                isSelected ? 'ring-2 ring-[#5856D6]' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-sm font-bold">{day}</span>
                  <div className="text-[10px] font-semibold text-[#34C759] tabular-nums">
                    {formatHoursDecimal(avail.totalAvailableStudyMinutes)} study
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openAddModal(day);
                  }}
                  aria-label={`Add class on ${day}`}
                  className="p-1.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#5856D6] hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2 flex-1">
                {dayClasses.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-[#8E8E93] rounded-2xl bg-[#F9F9FB] dark:bg-[#2C2C2E]/40">
                    No classes
                  </div>
                ) : (
                  dayClasses.map((cls) => {
                    const isQuiet = cls.focusMode === 'quiet-study';
                    return (
                      <div
                        key={cls.id}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2.5 rounded-2xl bg-[#F9F9FB] dark:bg-[#2C2C2E]/80 border border-black/5 dark:border-white/5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold tabular-nums text-[#8E8E93]">
                              {formatTime12h(cls.startTime)} – {formatTime12h(cls.endTime)}
                            </div>
                            <div className="text-xs font-bold leading-snug truncate mt-0.5">
                              {cls.title}
                            </div>
                            {(cls.code || cls.location) && (
                              <div className="text-[10px] text-[#8E8E93] truncate">
                                {[cls.code, cls.location].filter(Boolean).join(' • ')}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              onClick={() => openEditModal(cls)}
                              aria-label="Edit class"
                              className="p-1 rounded-lg text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => deleteClass(cls.id)}
                              aria-label="Delete class"
                              className="p-1 rounded-lg text-[#8E8E93] hover:text-[#FF3B30] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* One-Tap Active vs Quiet Study Toggle */}
                        <button
                          onClick={() => toggleClassFocusMode(cls.id)}
                          className={`w-full inline-flex items-center justify-center gap-1 py-1 px-2 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                            isQuiet
                              ? 'bg-[#FF9500]/18 text-[#FF9500]'
                              : 'bg-[#5856D6]/12 text-[#5856D6]'
                          }`}
                        >
                          {isQuiet ? (
                            <>
                              <Headphones className="w-3 h-3" /> Quiet Study
                            </>
                          ) : (
                            <>
                              <BookOpen className="w-3 h-3" /> Active Class
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Auto-Detected Free Windows for Selected Day */}
      <div className="apple-card rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#30B0C7]" />
            <h4 className="text-base font-bold tracking-tight">
              Detected Free & Study Windows — {selectedDay}
            </h4>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
            <span className="text-[#5856D6]">
              Deep Focus: {formatDuration(selectedDayAvailability.deepFocusMinutes)}
            </span>
            <span className="text-[#FF9500]">
              Quiet In-Class: {formatDuration(selectedDayAvailability.quietClassMinutes)}
            </span>
          </div>
        </div>

        {selectedDayAvailability.windows.length === 0 ? (
          <p className="text-xs text-[#8E8E93]">
            No free windows detected between wake-up and bedtime.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {selectedDayAvailability.windows.map((win, idx) => {
              const isQuiet = win.type === 'quiet-in-class';
              return (
                <div
                  key={`${win.startTime}_${idx}`}
                  className={`p-3.5 rounded-2xl border ${
                    isQuiet
                      ? 'bg-[#FF9500]/8 border-[#FF9500]/25'
                      : 'bg-[#30B0C7]/8 border-[#30B0C7]/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isQuiet ? 'text-[#FF9500]' : 'text-[#30B0C7]'
                      }`}
                    >
                      {isQuiet ? 'Quiet In-Class Slot' : 'Deep Focus Window'}
                    </span>
                    <span className="text-xs font-bold tabular-nums">
                      {formatDuration(win.durationMinutes)}
                    </span>
                  </div>
                  <div className="text-sm font-bold tabular-nums mt-1">
                    {formatTime12h(win.startTime)} – {formatTime12h(win.endTime)}
                  </div>
                  {win.label && (
                    <div className="text-[11px] text-[#8E8E93] truncate mt-0.5">{win.label}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Class Modal */}
      <Modal
        open={showClassModal}
        onClose={() => setShowClassModal(false)}
        title={editingClass ? 'Edit Class Slot' : 'Add College Class'}
      >
        <form onSubmit={handleSaveClass} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
                Course Title *
              </label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Operating Systems"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Code</label>
              <input
                type="text"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                placeholder="CS301"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Day</label>
              <select
                value={formDay}
                onChange={(e) => setFormDay(e.target.value as DayOfWeek)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Start</label>
              <input
                type="time"
                required
                value={formStart}
                onChange={(e) => setFormStart(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm tabular-nums outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">End</label>
              <input
                type="time"
                required
                value={formEnd}
                onChange={(e) => setFormEnd(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm tabular-nums outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Location</label>
            <input
              type="text"
              value={formLocation}
              onChange={(e) => setFormLocation(e.target.value)}
              placeholder="e.g., LH-104 or AI Lab"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
            />
          </div>

          {/* Zone-out / Quiet Study Mode */}
          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">
              Focus Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormFocusMode('active')}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  formFocusMode === 'active'
                    ? 'border-[#5856D6] bg-[#5856D6]/10'
                    : 'border-black/10 dark:border-white/10'
                }`}
              >
                <div className="text-xs font-bold text-[#5856D6]">Active Class</div>
                <div className="text-[11px] text-[#8E8E93] mt-0.5">
                  Requires full attention
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFormFocusMode('quiet-study')}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  formFocusMode === 'quiet-study'
                    ? 'border-[#FF9500] bg-[#FF9500]/10'
                    : 'border-black/10 dark:border-white/10'
                }`}
              >
                <div className="text-xs font-bold text-[#FF9500]">Quiet Study</div>
                <div className="text-[11px] text-[#8E8E93] mt-0.5">
                  Reclaim for reading / drills
                </div>
              </button>
            </div>
          </div>

          {formFocusMode === 'active' && (
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">Color</label>
              <div className="flex items-center gap-2">
                {CLASS_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFormColor(c)}
                    className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                      formColor === c ? 'scale-110 ring-2 ring-offset-2 ring-[#5856D6]' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-black/5 dark:border-white/10">
            <button
              type="button"
              onClick={() => setShowClassModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#8E8E93] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#5856D6] text-white text-xs font-bold hover:bg-[#4947c4] cursor-pointer"
            >
              {editingClass ? 'Save Changes' : 'Add to Timetable'}
            </button>
          </div>
        </form>
      </Modal>

      <TimetableImporterModal open={showImporter} onClose={() => setShowImporter(false)} />
    </div>
  );
};
