import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import { getTodayDateString } from '../lib/dateUtils';
import { parseVietnameseTask } from '../lib/vietnameseParser';
import type { CreateTaskInput } from '../types/task';

interface QuickAddBarProps {
  defaultDate: string;
  defaultCategoryId: string;
  onAdd: (input: CreateTaskInput, parsedDateLabel: string | null) => Promise<void>;
}

export function QuickAddBar({
  defaultDate,
  defaultCategoryId,
  onAdd,
}: QuickAddBarProps) {
  const [input, setInput] = useState('');
  const [ignoreDate, setIgnoreDate] = useState(false);
  const [ignoreTime, setIgnoreTime] = useState(false);

  const today = getTodayDateString();

  const parsed = useMemo(
    () =>
      parseVietnameseTask(input, {
        referenceDate: today,
        ignoreDate,
        ignoreTime,
      }),
    [input, today, ignoreDate, ignoreTime]
  );

  const handleInputChange = (next: string) => {
    setInput(next);
    if (!next.trim()) {
      setIgnoreDate(false);
      setIgnoreTime(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const finalDate = parsed.date ?? defaultDate;
    const finalTime = parsed.time;
    const finalTitle = parsed.title || trimmed;

    await onAdd(
      {
        title: finalTitle,
        note: '',
        date: finalDate,
        time: finalTime,
        remindOffsetMin: finalTime ? 15 : null,
        repeat: 'none',
        categoryId: defaultCategoryId,
      },
      parsed.date && parsed.date !== defaultDate ? parsed.dateLabel : null
    );

    setInput('');
    setIgnoreDate(false);
    setIgnoreTime(false);
  };

  const hasChips = Boolean(parsed.dateLabel || parsed.timeLabel);

  return (
    <div className="fixed inset-x-0 bottom-[calc(66px+env(safe-area-inset-bottom,0px))] z-30 bg-[#F6F5FB]/95 dark:bg-[#121119]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-[430px] px-4 pt-2 pb-2.5">
        <AnimatePresence>
          {hasChips && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="flex flex-wrap items-center gap-1.5 px-1 pb-2"
            >
              {parsed.dateLabel && (
                <button
                  type="button"
                  onClick={() => setIgnoreDate(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF] border-0"
                  title="Bấm để bỏ ngày đã nhận diện"
                >
                  <span>{parsed.dateLabel}</span>
                  <X className="h-3 w-3 opacity-70" />
                </button>
              )}

              {parsed.timeLabel && (
                <button
                  type="button"
                  onClick={() => setIgnoreTime(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF] border-0"
                  title="Bấm để bỏ giờ đã nhận diện"
                >
                  <span>{parsed.timeLabel}</span>
                  <X className="h-3 w-3 opacity-70" />
                </button>
              )}

              {parsed.timeLabel && (
                <span className="rounded-full border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] px-2.5 py-1 text-[12px] font-medium text-[#6B6880] dark:text-[#A3A0B8]">
                  Nhắc trước 15 phút
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <form
          onSubmit={handleSubmit}
          className="flex h-[52px] items-center gap-2 rounded-[26px] bg-white dark:bg-[#1E1D29] pl-4 pr-1.5 shadow-[0_4px_16px_rgba(28,27,41,0.08)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.4)]"
        >
          <label htmlFor="quick-add" className="sr-only">
            Thêm việc nhanh
          </label>
          <input
            id="quick-add"
            type="text"
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Thêm việc… vd: mai 8h đi chợ"
            className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#1C1B29] dark:text-[#F2F1F8] placeholder:text-[#8A8798] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Thêm việc"
            className="flex h-[44px] w-[44px] flex-none items-center justify-center rounded-full border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white transition-transform active:scale-95 disabled:opacity-45"
          >
            <Plus className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </form>
      </div>
    </div>
  );
}
