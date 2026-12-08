import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Clock, Trash2, X } from 'lucide-react';
import {
  REMIND_OFFSET_OPTIONS,
  REPEAT_OPTIONS,
  type Category,
  type RepeatRule,
  type Task,
  type UpdateTaskInput,
} from '../types/task';

interface TaskEditSheetProps {
  task: Task | null;
  categories: Category[];
  onClose: () => void;
  onSave: (id: string, patch: UpdateTaskInput) => Promise<void>;
  onDelete: (task: Task) => void;
}

export function TaskEditSheet({
  task,
  categories,
  onClose,
  onSave,
  onDelete,
}: TaskEditSheetProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [remindOffsetMin, setRemindOffsetMin] = useState<number | null>(null);
  const [repeat, setRepeat] = useState<RepeatRule>('none');
  const [categoryId, setCategoryId] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setNote(task.note);
      setDate(task.date);
      setTime(task.time ?? '');
      setRemindOffsetMin(task.remindOffsetMin);
      setRepeat(task.repeat);
      setCategoryId(task.categoryId);
    }
  }, [task]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!task || !title.trim()) return;

    const normalizedTime = time.trim() ? time.trim() : null;
    await onSave(task.id, {
      title: title.trim(),
      note: note.trim(),
      date,
      time: normalizedTime,
      remindOffsetMin: normalizedTime ? remindOffsetMin : null,
      repeat,
      categoryId,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {task && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop giống SuaViec.dc.html */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#141320]/45"
          />

          {/* Bottom sheet giống SuaViec.dc.html 100% */}
          <motion.section
            role="dialog"
            aria-label="Sửa việc"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative z-10 flex max-h-[90dvh] w-full max-w-[430px] flex-col rounded-t-[28px] bg-white dark:bg-[#1E1D29] text-[#1C1B29] dark:text-[#F2F1F8]"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-2.5">
              <span className="h-[5px] w-10 rounded-[3px] bg-[#D6D4E2] dark:bg-[#3A384D]" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between pt-1.5 pr-3 pl-5">
              <h2 className="m-0 text-[20px] font-bold">Sửa việc</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="flex h-[44px] w-[44px] items-center justify-center rounded-full border-0 bg-transparent text-[#4A475C] dark:text-[#A3A0B8]"
              >
                <X className="h-5 w-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Form body */}
            <form
              id="edit-task-form"
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto px-5 pt-2 pb-4 flex flex-col gap-4"
            >
              {/* Tên việc */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="f-title"
                  className="text-[13px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]"
                >
                  Tên việc
                </label>
                <input
                  id="f-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-[50px] w-full rounded-[14px] border-[1.5px] border-[#5B4FE0] dark:border-[#6A5CF5] bg-white dark:bg-[#171622] px-3.5 text-[16px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                />
              </div>

              {/* Ghi chú */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="f-note"
                  className="text-[13px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]"
                >
                  Ghi chú
                </label>
                <textarea
                  id="f-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Thêm chi tiết, địa điểm, link…"
                  className="w-full resize-none rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3.5 py-3 text-[14px] leading-[1.45] text-[#1C1B29] dark:text-[#F2F1F8] placeholder:text-[#8A8798] outline-none"
                />
              </div>

              {/* Ngày & Giờ */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="f-date"
                    className="text-[13px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]"
                  >
                    Ngày
                  </label>
                  <div className="relative flex h-[50px] items-center rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 gap-2">
                    <Calendar
                      className="h-[18px] w-[18px] flex-none text-[#5B4FE0] dark:text-[#6A5CF5]"
                      strokeWidth={2}
                    />
                    <input
                      id="f-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="min-w-0 flex-1 border-0 bg-transparent text-[13px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="f-time"
                      className="text-[13px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]"
                    >
                      Giờ
                    </label>
                    {time && (
                      <button
                        type="button"
                        onClick={() => {
                          setTime('');
                          setRemindOffsetMin(null);
                        }}
                        className="border-0 bg-transparent p-0 text-[12px] font-semibold text-[#5B4FE0] dark:text-[#C4BDFF]"
                      >
                        Xoá giờ
                      </button>
                    )}
                  </div>
                  <div className="relative flex h-[50px] items-center rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 gap-2">
                    <Clock
                      className="h-[18px] w-[18px] flex-none text-[#5B4FE0] dark:text-[#6A5CF5]"
                      strokeWidth={2}
                    />
                    <input
                      id="f-time"
                      type="time"
                      value={time}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTime(val);
                        if (val && remindOffsetMin === null) {
                          setRemindOffsetMin(15);
                        }
                      }}
                      className="min-w-0 flex-1 border-0 bg-transparent text-[13px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Nhắc trước */}
              <fieldset className="m-0 border-0 p-0 flex flex-col gap-2">
                <legend className="mb-2 p-0 text-[13px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]">
                  Nhắc trước
                </legend>
                <div className="flex flex-wrap gap-2">
                  {REMIND_OFFSET_OPTIONS.map((opt) => {
                    const on = time
                      ? remindOffsetMin === opt.value
                      : opt.value === null;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        disabled={!time && opt.value !== null}
                        aria-pressed={on}
                        onClick={() => setRemindOffsetMin(opt.value)}
                        className={`h-[38px] rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors disabled:opacity-40 ${
                          on
                            ? 'border border-[#5B4FE0] bg-[#5B4FE0] dark:border-[#6A5CF5] dark:bg-[#6A5CF5] text-white'
                            : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] text-[#1C1B29] dark:text-[#F2F1F8]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Lặp lại */}
              <fieldset className="m-0 border-0 p-0 flex flex-col gap-2">
                <legend className="mb-2 p-0 text-[13px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]">
                  Lặp lại
                </legend>
                <div className="flex flex-wrap gap-2">
                  {REPEAT_OPTIONS.map((opt) => {
                    const on = repeat === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setRepeat(opt.value)}
                        className={`h-[38px] rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          on
                            ? 'border border-[#5B4FE0] bg-[#5B4FE0] dark:border-[#6A5CF5] dark:bg-[#6A5CF5] text-white'
                            : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] text-[#1C1B29] dark:text-[#F2F1F8]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Nhóm */}
              <fieldset className="m-0 border-0 p-0 flex flex-col gap-2">
                <legend className="mb-2 p-0 text-[13px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]">
                  Nhóm
                </legend>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const on = cat.id === categoryId;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setCategoryId(cat.id)}
                        className={`h-[38px] inline-flex items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          on
                            ? 'border border-[#5B4FE0] dark:border-[#6A5CF5] bg-[#EFEDFD] dark:bg-[#2B2650] text-[#1C1B29] dark:text-[#F2F1F8]'
                            : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] text-[#1C1B29] dark:text-[#F2F1F8]'
                        }`}
                      >
                        <span
                          className="h-[9px] w-[9px] rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </form>

            {/* Footer giống SuaViec.dc.html */}
            <div className="flex gap-2.5 border-t border-[#ECEAF3] dark:border-[#2A2838] px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom,0px))]">
              <button
                type="button"
                onClick={() => {
                  onDelete(task);
                  onClose();
                }}
                className="flex h-[52px] items-center gap-1.5 rounded-[16px] border-0 bg-[#FDECEC] dark:bg-[#3B1A1D] px-[18px] text-[15px] font-semibold text-[#B42318] dark:text-[#FCA5A5]"
              >
                <Trash2 className="h-[18px] w-[18px]" strokeWidth={2} />
                Xoá
              </button>

              <button
                type="submit"
                form="edit-task-form"
                className="flex h-[52px] flex-1 items-center justify-center rounded-[16px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[16px] font-bold text-white"
              >
                Lưu thay đổi
              </button>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
