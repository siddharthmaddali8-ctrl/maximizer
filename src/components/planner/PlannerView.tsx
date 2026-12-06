import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Dumbbell,
  GripVertical,
  Lock,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
} from 'lucide-react';
import { useMaximizer } from '../../context/MaximizerContext';
import {
  DAYS_OF_WEEK,
  DayOfWeek,
  RoutineCategory,
  StudyBucket,
} from '../../types';
import {
  computeBedtime,
  formatDuration,
  formatHoursDecimal,
  formatTime12h,
  toMinutes,
} from '../../engine/timeUtils';
import { Modal } from '../ui/Modal';

const BUCKET_COLORS = ['#5856D6', '#FF9500', '#007AFF', '#34C759', '#AF52DE', '#FF3B30', '#30B0C7'];

export const PlannerView: React.FC = () => {
  const {
    state,
    todaySchedule,
    todayAvailability,
    updateSleep,
    addRoutine,
    deleteRoutine,
    toggleRoutineEnabled,
    addBucket,
    updateBucket,
    deleteBucket,
    moveBucketPriority,
    regenerateTodaySchedule,
    reoptimizeRemainingDay,
    toggleBlockLock,
    toggleBlockComplete,
    resizeBlock,
    reorderScheduleBlocks,
    linkTaskToBlock,
  } = useMaximizer();

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showBucketModal, setShowBucketModal] = useState(false);
  const [editingBucket, setEditingBucket] = useState<StudyBucket | null>(null);
  const [bName, setBName] = useState('');
  const [bHours, setBHours] = useState(1.5);
  const [bDeep, setBDeep] = useState(true);
  const [bColor, setBColor] = useState('#5856D6');
  const [bDesc, setBDesc] = useState('');

  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [rName, setRName] = useState('');
  const [rCategory, setRCategory] = useState<RoutineCategory>('custom');
  const [rStart, setRStart] = useState('16:00');
  const [rEnd, setREnd] = useState('17:00');
  const [rDays, setRDays] = useState<DayOfWeek[]>([...DAYS_OF_WEEK]);
  const [rColor, setRColor] = useState('#FF3B30');

  const bedtimeInfo = computeBedtime(state.sleep.wakeUpTime, state.sleep.targetHours);
  const totalTargetStudyMins = Math.round(
    state.buckets.reduce((acc, b) => acc + b.dailyTargetHours * 60, 0)
  );
  const totalSlottedStudyMins = todaySchedule
    .filter((b) => b.kind === 'study-deep' || b.kind === 'study-quiet')
    .reduce((acc, b) => acc + Math.max(0, toMinutes(b.endTime) - toMinutes(b.startTime)), 0);

  const openAddBucket = () => {
    setEditingBucket(null);
    setBName('');
    setBHours(1.0);
    setBDeep(true);
    setBColor('#5856D6');
    setBDesc('');
    setShowBucketModal(true);
  };

  const openEditBucket = (b: StudyBucket) => {
    setEditingBucket(b);
    setBName(b.name);
    setBHours(b.dailyTargetHours);
    setBDeep(b.prefersDeepFocus);
    setBColor(b.color);
    setBDesc(b.description || '');
    setShowBucketModal(true);
  };

  const handleSaveBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim()) return;
    if (editingBucket) {
      updateBucket({
        ...editingBucket,
        name: bName.trim(),
        dailyTargetHours: bHours,
        prefersDeepFocus: bDeep,
        color: bColor,
        description: bDesc.trim(),
      });
    } else {
      addBucket({
        name: bName.trim(),
        dailyTargetHours: bHours,
        prefersDeepFocus: bDeep,
        color: bColor,
        description: bDesc.trim(),
      });
    }
    setShowBucketModal(false);
  };

  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rName.trim()) return;
    addRoutine({
      name: rName.trim(),
      category: rCategory,
      startTime: rStart,
      endTime: rEnd,
      days: rDays.length > 0 ? rDays : [...DAYS_OF_WEEK],
      enabled: true,
      color: rColor,
    });
    setRName('');
    setShowRoutineModal(false);
  };

  const toggleRoutineDay = (d: DayOfWeek) => {
    setRDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  return (
    <div className="space-y-6">
      {/* Capacity KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="apple-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
            Total Study Capacity
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {formatHoursDecimal(todayAvailability.totalAvailableStudyMinutes)}
          </div>
          <div className="text-[11px] text-[#34C759] font-medium mt-0.5">
            Available today
          </div>
        </div>

        <div className="apple-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
            Deep Focus
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-[#5856D6]">
            {formatHoursDecimal(todayAvailability.deepFocusMinutes)}
          </div>
          <div className="text-[11px] text-[#8E8E93] mt-0.5">Home / hostel blocks</div>
        </div>

        <div className="apple-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
            Quiet In-Class
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-[#FF9500]">
            {formatHoursDecimal(todayAvailability.quietClassMinutes)}
          </div>
          <div className="text-[11px] text-[#8E8E93] mt-0.5">Low-focus lectures</div>
        </div>

        <div className="apple-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
            Slotted vs Target
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {formatHoursDecimal(totalSlottedStudyMins)}{' '}
            <span className="text-sm font-normal text-[#8E8E93]">
              / {formatHoursDecimal(totalTargetStudyMins)}
            </span>
          </div>
          <div className="text-[11px] text-[#30B0C7] font-medium mt-0.5">
            Auto-allocated
          </div>
        </div>
      </div>

      {/* Main Split: Left Configurators (Buckets + Sleep/Routines) | Right Interactive Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Study Buckets & Life Routines */}
        <div className="lg:col-span-5 space-y-6">
          {/* Study Buckets Card */}
          <div className="apple-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold tracking-tight">Study Buckets & Goals</h4>
                <p className="text-xs text-[#8E8E93]">
                  Priority order guides the Auto-Schedule Engine
                </p>
              </div>
              <button
                onClick={openAddBucket}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5856D6]/12 text-[#5856D6] text-xs font-bold hover:bg-[#5856D6]/20 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            <div className="space-y-2.5">
              {[...state.buckets]
                .sort((a, b) => a.priority - b.priority)
                .map((b, idx, arr) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#F9F9FB] dark:bg-[#2C2C2E]/80 border border-black/5 dark:border-white/5"
                  >
                    <div
                      className="w-2.5 h-10 rounded-full shrink-0"
                      style={{ backgroundColor: b.color }}
                    />
                    <div
                      onClick={() => openEditBucket(b)}
                      className="flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold truncate">{b.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 tabular-nums shrink-0">
                          {b.dailyTargetHours}h/day
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8E8E93] mt-0.5">
                        #{b.priority} • {b.prefersDeepFocus ? 'Deep Focus Preferred' : 'Quiet In-Class Friendly'}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={() => moveBucketPriority(b.id, 'up')}
                        disabled={idx === 0}
                        aria-label="Move priority up"
                        className="p-1.5 rounded-lg disabled:opacity-25 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => moveBucketPriority(b.id, 'down')}
                        disabled={idx === arr.length - 1}
                        aria-label="Move priority down"
                        className="p-1.5 rounded-lg disabled:opacity-25 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteBucket(b.id)}
                        disabled={arr.length <= 1}
                        aria-label="Delete bucket"
                        className="p-1.5 rounded-lg text-[#FF3B30] disabled:opacity-25 hover:bg-[#FF3B30]/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Sleep & Life Routines Configurator */}
          <div className="apple-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-[#FF3B30]" />
                <h4 className="text-base font-bold tracking-tight">Sleep & Non-Negotiables</h4>
              </div>
              <button
                onClick={() => setShowRoutineModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FF3B30]/12 text-[#FF3B30] text-xs font-bold hover:bg-[#FF3B30]/20 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Activity
              </button>
            </div>

            {/* Sleep Config */}
            <div className="p-3.5 rounded-2xl bg-[#5856D6]/8 border border-[#5856D6]/15 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5856D6]">
                  <Moon className="w-3.5 h-3.5" /> Sleep Schedule
                </span>
                <span className="text-xs font-bold tabular-nums text-[#5856D6]">
                  Bedtime {bedtimeInfo.bedtimeDisplay}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#8E8E93] mb-1">
                    Wake-Up
                  </label>
                  <input
                    type="time"
                    value={state.sleep.wakeUpTime}
                    onChange={(e) =>
                      updateSleep({ ...state.sleep, wakeUpTime: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#1C1C1E] text-xs font-semibold tabular-nums outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#8E8E93] mb-1">
                    Sleep ({state.sleep.targetHours.toFixed(1)} hrs)
                  </label>
                  <input
                    type="range"
                    min={5.5}
                    max={9.5}
                    step={0.5}
                    value={state.sleep.targetHours}
                    onChange={(e) =>
                      updateSleep({ ...state.sleep, targetHours: Number(e.target.value) })
                    }
                    className="w-full accent-[#5856D6] mt-1.5"
                  />
                </div>
              </div>
            </div>

            {/* Routine List */}
            <div className="space-y-2">
              {state.routines.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between gap-2 p-3 rounded-2xl border transition-opacity ${
                    r.enabled
                      ? 'bg-[#F9F9FB] dark:bg-[#2C2C2E]/80 border-black/5 dark:border-white/5'
                      : 'opacity-50 bg-[#F2F2F7] dark:bg-[#2C2C2E]/40 border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: r.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{r.name}</div>
                      <div className="text-[11px] text-[#8E8E93] tabular-nums">
                        {formatTime12h(r.startTime)} – {formatTime12h(r.endTime)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => toggleRoutineEnabled(r.id)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                        r.enabled
                          ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#34C759]'
                          : 'bg-black/10 dark:bg-white/10 text-[#8E8E93]'
                      }`}
                    >
                      {r.enabled ? 'On' : 'Off'}
                    </button>
                    <button
                      onClick={() => deleteRoutine(r.id)}
                      aria-label="Delete routine"
                      className="p-1 text-[#8E8E93] hover:text-[#FF3B30] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Auto-Scheduled Timeline with Drag, Resize, Lock & Task Link */}
        <div className="lg:col-span-7 apple-card rounded-3xl p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5856D6]" />
                <h4 className="text-base font-bold tracking-tight">Smart Day Schedule</h4>
              </div>
              <p className="text-xs text-[#8E8E93]">
                Drag to reorder, resize (+/- 15m), lock slots, or link exact tasks
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={regenerateTodaySchedule}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-bold hover:opacity-85 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5 text-[#5856D6]" />
                Auto-Slot Day
              </button>
              <button
                onClick={reoptimizeRemainingDay}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5856D6] text-white text-xs font-bold hover:bg-[#4947c4] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Re-optimize Remaining
              </button>
            </div>
          </div>

          <div className="space-y-2.5 flex-1">
            {todaySchedule.map((block) => {
              const dur = Math.max(0, toMinutes(block.endTime) - toMinutes(block.startTime));
              const isStudy = block.kind === 'study-deep' || block.kind === 'study-quiet';
              const bucketTasks = block.bucketId
                ? state.tasks.filter(
                    (t) => t.bucketId === block.bucketId && (t.status !== 'completed' || t.id === block.taskId)
                  )
                : [];

              return (
                <div
                  key={block.id}
                  draggable
                  onDragStart={() => setDraggedId(block.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedId && draggedId !== block.id) {
                      reorderScheduleBlocks(draggedId, block.id);
                    }
                    setDraggedId(null);
                  }}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    draggedId === block.id
                      ? 'opacity-50 scale-[0.99]'
                      : block.completed
                      ? 'bg-[#34C759]/8 border-[#34C759]/25'
                      : 'bg-[#F9F9FB] dark:bg-[#2C2C2E]/80 border-black/5 dark:border-white/5 hover:border-[#5856D6]/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      title="Drag to swap time slot"
                      className="pt-1 text-[#8E8E93] cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="w-4 h-4" />
                    </div>

                    <div
                      className="w-1 self-stretch rounded-full shrink-0"
                      style={{ backgroundColor: block.color }}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold tabular-nums text-[#8E8E93]">
                            {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 tabular-nums">
                            {formatDuration(dur)}
                          </span>
                        </div>

                        {/* Controls: Resize, Lock, Complete */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => resizeBlock(block.id, -15)}
                            title="Shorten by 15 min"
                            className="p-1 rounded-lg bg-white dark:bg-[#1C1C1E] border border-black/5 dark:border-white/10 hover:bg-black/5 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => resizeBlock(block.id, 15)}
                            title="Extend by 15 min"
                            className="p-1 rounded-lg bg-white dark:bg-[#1C1C1E] border border-black/5 dark:border-white/10 hover:bg-black/5 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => toggleBlockLock(block.id)}
                            title={block.locked ? 'Unlock block' : 'Lock block against re-optimization'}
                            className={`p-1 rounded-lg border cursor-pointer ${
                              block.locked
                                ? 'bg-[#FF9500]/15 border-[#FF9500]/30 text-[#FF9500]'
                                : 'bg-white dark:bg-[#1C1C1E] border-black/5 dark:border-white/10 text-[#8E8E93]'
                            }`}
                          >
                            {block.locked ? (
                              <Lock className="w-3 h-3" />
                            ) : (
                              <Unlock className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            onClick={() => toggleBlockComplete(block.id)}
                            title="Toggle completion"
                            className={`p-1 rounded-lg border cursor-pointer ${
                              block.completed
                                ? 'bg-[#34C759] border-[#34C759] text-white'
                                : 'bg-white dark:bg-[#1C1C1E] border-black/5 dark:border-white/10 text-[#8E8E93]'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-bold ${
                            block.completed ? 'line-through text-[#8E8E93]' : ''
                          }`}
                        >
                          {block.title}
                        </span>
                        <span
                          className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: `${block.color}1A`,
                            color: block.color,
                          }}
                        >
                          {block.kind === 'study-deep'
                            ? 'Deep Study'
                            : block.kind === 'study-quiet'
                            ? 'Quiet In-Class'
                            : block.kind === 'routine'
                            ? 'Routine'
                            : 'Class'}
                        </span>
                      </div>

                      {/* Linked Task Selector for Study Blocks */}
                      {isStudy ? (
                        <div className="mt-2">
                          <select
                            value={block.taskId || ''}
                            onChange={(e) =>
                              linkTaskToBlock(block.id, e.target.value || undefined)
                            }
                            className="w-full sm:w-auto max-w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-xs font-medium outline-none"
                          >
                            <option value="">No specific task linked (General study)</option>
                            {bucketTasks.map((t) => (
                              <option key={t.id} value={t.id}>
                                Task: {t.title} ({t.estimatedMinutes}m)
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        block.subtitle && (
                          <p className="text-xs text-[#8E8E93] mt-0.5">{block.subtitle}</p>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Study Bucket Modal */}
      <Modal
        open={showBucketModal}
        onClose={() => setShowBucketModal(false)}
        title={editingBucket ? 'Edit Study Bucket' : 'New Study Bucket'}
      >
        <form onSubmit={handleSaveBucket} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
              Bucket Name *
            </label>
            <input
              type="text"
              required
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="e.g., Outlier AI Prep"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
                Daily Target (hrs)
              </label>
              <input
                type="number"
                min={0.5}
                max={8}
                step={0.5}
                value={bHours}
                onChange={(e) => setBHours(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm tabular-nums outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
                Focus Requirement
              </label>
              <select
                value={bDeep ? 'deep' : 'quiet'}
                onChange={(e) => setBDeep(e.target.value === 'deep')}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
              >
                <option value="deep">Deep Focus (Home/Night)</option>
                <option value="quiet">Quiet In-Class Friendly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Description</label>
            <input
              type="text"
              value={bDesc}
              onChange={(e) => setBDesc(e.target.value)}
              placeholder="What kind of work belongs here?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">Accent Color</label>
            <div className="flex items-center gap-2">
              {BUCKET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBColor(c)}
                  className={`w-7 h-7 rounded-full cursor-pointer ${
                    bColor === c ? 'ring-2 ring-offset-2 ring-[#5856D6] scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-black/5 dark:border-white/10">
            <button
              type="button"
              onClick={() => setShowBucketModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#8E8E93] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#5856D6] text-white text-xs font-bold hover:bg-[#4947c4] cursor-pointer"
            >
              Save Bucket
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Routine Modal */}
      <Modal
        open={showRoutineModal}
        onClose={() => setShowRoutineModal(false)}
        title="Add Daily Routine / Non-Negotiable"
      >
        <form onSubmit={handleSaveRoutine} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
              Activity Name *
            </label>
            <input
              type="text"
              required
              value={rName}
              onChange={(e) => setRName(e.target.value)}
              placeholder="e.g., Evening Run, Commute, Guitar Practice"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Category</label>
              <select
                value={rCategory}
                onChange={(e) => setRCategory(e.target.value as RoutineCategory)}
                className="w-full px-2.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs outline-none"
              >
                <option value="gym">Gym / Health</option>
                <option value="meal">Meal</option>
                <option value="reset">Reset / Shower</option>
                <option value="commute">Commute</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Start</label>
              <input
                type="time"
                value={rStart}
                onChange={(e) => setRStart(e.target.value)}
                className="w-full px-2.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs tabular-nums outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">End</label>
              <input
                type="time"
                value={rEnd}
                onChange={(e) => setREnd(e.target.value)}
                className="w-full px-2.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs tabular-nums outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">Active Days</label>
            <div className="flex flex-wrap gap-1.5">
              {DAYS_OF_WEEK.map((d) => {
                const active = rDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleRoutineDay(d)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[#5856D6] text-white'
                        : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#8E8E93]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1.5">Color</label>
            <div className="flex items-center gap-2">
              {BUCKET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setRColor(c)}
                  className={`w-7 h-7 rounded-full cursor-pointer ${
                    rColor === c ? 'ring-2 ring-offset-2 ring-[#5856D6] scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-black/5 dark:border-white/10">
            <button
              type="button"
              onClick={() => setShowRoutineModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#8E8E93] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#FF3B30] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              Add Routine
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
