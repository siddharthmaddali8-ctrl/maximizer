import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Edit3,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMaximizer } from '../../context/MaximizerContext';
import { StudyTask, TaskStatus } from '../../types';
import { formatDuration } from '../../engine/timeUtils';
import { Modal } from '../ui/Modal';

export const TasksView: React.FC = () => {
  const {
    state,
    todayStr,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    setTaskStatus,
    scheduleTaskNow,
    rolloverUnfinishedTasks,
  } = useMaximizer();

  const [bucketFilter, setBucketFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);

  const [tTitle, setTTitle] = useState('');
  const [tBucketId, setTBucketId] = useState(state.buckets[0]?.id || '');
  const [tMinutes, setTMinutes] = useState(45);
  const [tDueDate, setTDueDate] = useState(todayStr);
  const [tStatus, setTStatus] = useState<TaskStatus>('pending');
  const [tNotes, setTNotes] = useState('');

  const filteredTasks = useMemo(() => {
    return state.tasks
      .filter((t) => {
        if (bucketFilter !== 'all' && t.bucketId !== bucketFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (search.trim() && !t.title.toLowerCase().includes(search.toLowerCase())) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (b.status === 'completed' && a.status !== 'completed') return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [state.tasks, bucketFilter, statusFilter, search]);

  const openAdd = () => {
    setEditingTask(null);
    setTTitle('');
    setTBucketId(state.buckets[0]?.id || '');
    setTMinutes(45);
    setTDueDate(todayStr);
    setTStatus('pending');
    setTNotes('');
    setShowModal(true);
  };

  const openEdit = (task: StudyTask) => {
    setEditingTask(task);
    setTTitle(task.title);
    setTBucketId(task.bucketId);
    setTMinutes(task.estimatedMinutes);
    setTDueDate(task.dueDate);
    setTStatus(task.status);
    setTNotes(task.notes || '');
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return;
    const payload = {
      title: tTitle.trim(),
      bucketId: tBucketId || state.buckets[0]?.id || '',
      estimatedMinutes: Math.max(10, tMinutes),
      dueDate: tDueDate,
      status: tStatus,
      notes: tNotes.trim() || undefined,
    };
    if (editingTask) {
      updateTask({ ...editingTask, ...payload });
    } else {
      addTask(payload);
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Header & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold tracking-tight">Study Task Backlog</h3>
          <p className="text-xs text-[#8E8E93]">
            Tag tasks by bucket and link them directly into today&apos;s hourly blocks
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => rolloverUnfinishedTasks()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl apple-card text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-[#FF9500]" />
            Roll Over Due
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#5856D6] text-white text-xs font-semibold shadow-sm hover:bg-[#4947c4] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Task
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="apple-card rounded-3xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search study tasks..."
            className="w-full pl-9 pr-3.5 py-2 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
            className="px-3 py-2 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-semibold outline-none"
          >
            <option value="all">All Buckets</option>
            {state.buckets.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <div className="inline-flex p-1 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]">
            {(['all', 'pending', 'in_progress', 'completed'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white dark:bg-[#1C1C1E] shadow-sm text-[#1C1C1E] dark:text-white'
                    : 'text-[#8E8E93]'
                }`}
              >
                {st === 'all'
                  ? 'All'
                  : st === 'in_progress'
                  ? 'In Progress'
                  : st === 'pending'
                  ? 'Pending'
                  : 'Done'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {filteredTasks.length === 0 ? (
          <div className="apple-card rounded-3xl py-12 text-center text-sm text-[#8E8E93]">
            No matching study tasks. Create one to start filling your daily blocks.
          </div>
        ) : (
          filteredTasks.map((task) => {
            const bucket = state.buckets.find((b) => b.id === task.bucketId);
            const isDone = task.status === 'completed';
            const isOverdue = !isDone && task.dueDate < todayStr;

            return (
              <div
                key={task.id}
                className={`apple-card rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 transition-opacity ${
                  isDone ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    onClick={() => toggleTaskComplete(task.id)}
                    aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                    className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition-colors cursor-pointer ${
                      isDone
                        ? 'bg-[#34C759] border-[#34C759] text-white'
                        : 'border-black/20 dark:border-white/25 hover:border-[#34C759] text-transparent hover:text-[#34C759]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-sm font-bold ${
                          isDone ? 'line-through text-[#8E8E93]' : ''
                        }`}
                      >
                        {task.title}
                      </span>
                      {bucket && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: `${bucket.color}1A`,
                            color: bucket.color,
                          }}
                        >
                          {bucket.name}
                        </span>
                      )}
                      {(task.rolledOverCount ?? 0) > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF9500]/15 text-[#FF9500]">
                          Rolled Over ×{task.rolledOverCount}
                        </span>
                      )}
                    </div>

                    {task.notes && (
                      <p className="text-xs text-[#8E8E93] mt-1 line-clamp-2">{task.notes}</p>
                    )}

                    <div className="flex items-center gap-3 mt-2 text-[11px] text-[#8E8E93] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(task.estimatedMinutes)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          isOverdue ? 'text-[#FF3B30] font-semibold' : ''
                        }`}
                      >
                        <Calendar className="w-3 h-3" />
                        Due {task.dueDate === todayStr ? 'Today' : task.dueDate}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                  {!isDone && (
                    <select
                      value={task.status}
                      onChange={(e) => setTaskStatus(task.id, e.target.value as TaskStatus)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[11px] font-bold outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  )}
                  {!isDone && (
                    <button
                      onClick={() => scheduleTaskNow(task.id)}
                      title="Link into today's schedule"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#5856D6]/12 text-[#5856D6] text-[11px] font-bold hover:bg-[#5856D6]/20 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Slot Today
                    </button>
                  )}
                  <button
                    onClick={() => openEdit(task)}
                    aria-label="Edit task"
                    className="p-2 rounded-xl text-[#8E8E93] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete task"
                    className="p-2 rounded-xl text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Task Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editingTask ? 'Edit Study Task' : 'New Study Task'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder="e.g., Implement Multi-Head Attention in PyTorch"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
                Study Bucket
              </label>
              <select
                value={tBucketId}
                onChange={(e) => setTBucketId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
              >
                {state.buckets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Status</label>
              <select
                value={tStatus}
                onChange={(e) => setTStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">
                Estimated Duration (min)
              </label>
              <input
                type="number"
                min={10}
                max={360}
                step={5}
                value={tMinutes}
                onChange={(e) => setTMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm tabular-nums outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Due Date</label>
              <input
                type="date"
                value={tDueDate}
                onChange={(e) => setTDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm tabular-nums outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8E8E93] mb-1">Notes</label>
            <textarea
              rows={2}
              value={tNotes}
              onChange={(e) => setTNotes(e.target.value)}
              placeholder="Optional checklist, chapter numbers, or links..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-black/5 dark:border-white/10">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#8E8E93] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#5856D6] text-white text-xs font-bold hover:bg-[#4947c4] cursor-pointer"
            >
              {editingTask ? 'Save Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
