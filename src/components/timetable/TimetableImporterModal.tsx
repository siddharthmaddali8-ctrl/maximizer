import React, { useState } from 'react';
import { FileText, Image as ImageIcon, Plus, Trash2, Upload, Check } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { DAYS_OF_WEEK, DayOfWeek } from '../../types';
import {
  buildSampleExtractedSlotsFromFile,
  ParsedSlotDraft,
  parseTimetableInput,
} from '../../engine/timetableParser';
import { useMaximizer } from '../../context/MaximizerContext';
import { generateId } from '../../engine/timeUtils';

interface Props {
  open: boolean;
  onClose: () => void;
}

const SAMPLE_PASTE = `Mon 09:30-11:00 CS301 Operating Systems (LH-104)
Mon, Wed 11:30-12:45 HS204 Engineering Ethics (Room B-12)
Tue, Thu 2:00 PM - 3:30 PM CS410 Machine Learning (AI Lab)`;

export const TimetableImporterModal: React.FC<Props> = ({ open, onClose }) => {
  const { importClasses } = useMaximizer();
  const [mode, setMode] = useState<'text' | 'file'>('text');
  const [rawText, setRawText] = useState('');
  const [drafts, setDrafts] = useState<ParsedSlotDraft[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [replaceExisting, setReplaceExisting] = useState(false);

  const handleParseText = () => {
    const parsed = parseTimetableInput(rawText);
    setDrafts(parsed);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.csv') || lower.endsWith('.json') || lower.endsWith('.txt')) {
      setPreviewUrl(null);
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        setRawText(text);
        setDrafts(parseTimetableInput(text));
      };
      reader.readAsText(file);
    } else if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setDrafts(buildSampleExtractedSlotsFromFile(file.name));
    } else {
      // PDF or other document
      setPreviewUrl(null);
      setDrafts(buildSampleExtractedSlotsFromFile(file.name));
    }
  };

  const handleConfirm = () => {
    if (drafts.length === 0) return;
    importClasses(
      drafts.map(({ id: _id, ...rest }) => rest),
      replaceExisting
    );
    setDrafts([]);
    setRawText('');
    setPreviewUrl(null);
    setUploadedFileName(null);
    onClose();
  };

  const addBlankDraft = () => {
    setDrafts((prev) => [
      ...prev,
      {
        id: generateId('imp'),
        day: 'Mon',
        startTime: '10:00',
        endTime: '11:00',
        code: '',
        title: 'New Class',
        location: '',
        focusMode: 'active',
        color: '#5856D6',
      },
    ]);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Smart Timetable Importer"
      subtitle="Paste schedule text, upload CSV/JSON, or upload an image/PDF to map & confirm slots"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Segmented Mode Switch */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]">
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`inline-flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'text'
                ? 'bg-white dark:bg-[#1C1C1E] shadow-sm text-[#1C1C1E] dark:text-white'
                : 'text-[#8E8E93]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Paste Text / CSV / JSON
          </button>
          <button
            type="button"
            onClick={() => setMode('file')}
            className={`inline-flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'file'
                ? 'bg-white dark:bg-[#1C1C1E] shadow-sm text-[#1C1C1E] dark:text-white'
                : 'text-[#8E8E93]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> Upload Image / PDF / CSV
          </button>
        </div>

        {mode === 'text' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#8E8E93]">
                Paste lines like &ldquo;Mon, Wed 09:30-11:00 CS301 Operating Systems (LH-104)&rdquo;
              </label>
              <button
                type="button"
                onClick={() => {
                  setRawText(SAMPLE_PASTE);
                  setDrafts(parseTimetableInput(SAMPLE_PASTE));
                }}
                className="text-xs font-semibold text-[#5856D6] hover:underline cursor-pointer"
              >
                Load Example
              </button>
            </div>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={SAMPLE_PASTE}
              className="w-full p-3.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs font-mono outline-none focus:ring-2 focus:ring-[#5856D6]/40"
            />
            <button
              type="button"
              onClick={handleParseText}
              className="px-4 py-2 rounded-xl bg-[#5856D6] text-white text-xs font-semibold hover:bg-[#4947c4] cursor-pointer"
            >
              Extract Slots
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-black/15 dark:border-white/15 hover:border-[#5856D6] transition-colors cursor-pointer bg-[#F9F9FB] dark:bg-[#2C2C2E]/40">
              <Upload className="w-6 h-6 text-[#5856D6]" />
              <span className="text-sm font-semibold">
                {uploadedFileName ? uploadedFileName : 'Drop or select Timetable Image, PDF, CSV, or JSON'}
              </span>
              <span className="text-xs text-[#8E8E93]">
                Supports .png, .jpg, .pdf, .csv, .json
              </span>
              <input
                type="file"
                accept=".csv,.json,.txt,.pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <div className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-h-48 bg-black/5 flex items-center justify-center">
                <img src={previewUrl} alt="Uploaded timetable preview" className="max-h-48 object-contain" />
              </div>
            )}
          </div>
        )}

        {/* Extracted Slots Mapping Table */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              Review & Confirm Extracted Slots ({drafts.length})
            </h4>
            <button
              type="button"
              onClick={addBlankDraft}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5856D6] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>

          {drafts.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-xs text-[#8E8E93] text-center">
              Extracted classes will appear here so you can edit times, titles, and Quiet Study mode before importing.
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {drafts.map((slot) => (
                <div
                  key={slot.id}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]"
                >
                  <select
                    value={slot.day}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d) =>
                          d.id === slot.id ? { ...d, day: e.target.value as DayOfWeek } : d
                        )
                      )
                    }
                    className="col-span-3 sm:col-span-2 bg-white dark:bg-[#1C1C1E] px-2 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={slot.startTime}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d) =>
                          d.id === slot.id ? { ...d, startTime: e.target.value } : d
                        )
                      )
                    }
                    className="col-span-4 sm:col-span-2 bg-white dark:bg-[#1C1C1E] px-2 py-1.5 rounded-lg text-xs tabular-nums"
                  />
                  <input
                    type="time"
                    value={slot.endTime}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d) =>
                          d.id === slot.id ? { ...d, endTime: e.target.value } : d
                        )
                      )
                    }
                    className="col-span-4 sm:col-span-2 bg-white dark:bg-[#1C1C1E] px-2 py-1.5 rounded-lg text-xs tabular-nums"
                  />
                  <input
                    type="text"
                    value={slot.title}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d) => (d.id === slot.id ? { ...d, title: e.target.value } : d))
                      )
                    }
                    placeholder="Class Title"
                    className="col-span-7 sm:col-span-3 bg-white dark:bg-[#1C1C1E] px-2.5 py-1.5 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDrafts((prev) =>
                        prev.map((d) =>
                          d.id === slot.id
                            ? {
                                ...d,
                                focusMode: d.focusMode === 'active' ? 'quiet-study' : 'active',
                                color: d.focusMode === 'active' ? '#FF9500' : '#5856D6',
                              }
                            : d
                        )
                      )
                    }
                    className={`col-span-4 sm:col-span-2 px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      slot.focusMode === 'quiet-study'
                        ? 'bg-[#FF9500]/20 text-[#FF9500]'
                        : 'bg-[#5856D6]/15 text-[#5856D6]'
                    }`}
                  >
                    {slot.focusMode === 'quiet-study' ? 'Quiet Study' : 'Active'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrafts((prev) => prev.filter((d) => d.id !== slot.id))}
                    className="col-span-1 p-1.5 text-[#FF3B30] hover:bg-[#FF3B30]/10 rounded-lg cursor-pointer justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-black/5 dark:border-white/10">
          <label className="inline-flex items-center gap-2 text-xs text-[#8E8E93] cursor-pointer">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="rounded accent-[#5856D6]"
            />
            Replace existing weekly timetable
          </label>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#8E8E93] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={drafts.length === 0}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#34C759] disabled:opacity-40 text-white text-xs font-bold hover:bg-[#2db64f] cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Confirm & Import ({drafts.length})
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
