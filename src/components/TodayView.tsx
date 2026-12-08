import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Sparkles, Users } from 'lucide-react';
import type { SharedList } from '../hooks/useSharedLists';
import {
  calculateStreak,
  formatVietnameseDayMonth,
  formatVietnameseWeekday,
  getTodayDateString,
} from '../lib/dateUtils';
import { formatLunarCaption } from '../lib/lunarCalendar';
import { sortTasksForDay } from '../lib/taskSorting';
import type { Category, Task } from '../types/task';
import { TaskCard } from './TaskCard';

interface TodayViewProps {
  tasks: Task[];
  categories: Category[];
  sharedEvents: SharedList[];
  showLunar: boolean;
  onToggleDone: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onOpenSharedList: (listId: string) => void;
}

export function TodayView({
  tasks,
  categories,
  sharedEvents,
  showLunar,
  onToggleDone,
  onEdit,
  onDelete,
  onOpenSharedList,
}: TodayViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const today = getTodayDateString();

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const allTodayTasks = useMemo(
    () => sortTasksForDay(tasks.filter((t) => t.date === today)),
    [tasks, today]
  );

  const todayEvents = useMemo(
    () => sharedEvents.filter((l) => l.eventDate === today),
    [sharedEvents, today]
  );

  const visibleTasks = useMemo(() => {
    if (selectedCategoryId === 'all') return allTodayTasks;
    return allTodayTasks.filter((t) => t.categoryId === selectedCategoryId);
  }, [allTodayTasks, selectedCategoryId]);

  const doneCount = allTodayTasks.filter((t) => t.done).length;
  const totalCount = allTodayTasks.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const streak = useMemo(() => calculateStreak(tasks, today), [tasks, today]);

  const cheerMessage =
    totalCount === 0
      ? 'Hôm nay chưa có việc gì. Thêm một việc nhé ✨'
      : doneCount === totalCount
        ? 'Xong hết rồi, giỏi quá!'
        : `Còn ${totalCount - doneCount} việc nữa thôi, cố lên!`;

  return (
    <div className="flex flex-col">
      {/* Header giống Main.dc.html & HomNayToi.dc.html 100% */}
      <header className="flex items-start justify-between pt-5">
        <div className="flex flex-col gap-[2px]">
          <span className="text-[14px] font-medium text-[#6B6880] dark:text-[#A3A0B8]">
            {formatVietnameseWeekday(today)}
          </span>
          <h1 className="m-0 text-[28px] font-bold tracking-[-0.5px] leading-tight text-[#1C1B29] dark:text-[#F2F1F8]">
            {formatVietnameseDayMonth(today)}
          </h1>
          {showLunar && (
            <span className="text-[13px] text-[#6B6880] dark:text-[#A3A0B8]">
              {formatLunarCaption(today)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-[#FFF1E6] dark:bg-[#3A2617] px-3 py-2 text-[13px] font-semibold text-[#B4500F] dark:text-[#FFB07A]">
          <Flame className="h-4 w-4" strokeWidth={2} />
          <span>{streak} ngày liền</span>
        </div>
      </header>

      {/* Thẻ tiến độ tím đặc (#5B4FE0 / #6A5CF5) */}
      <section className="mt-[18px] flex flex-col gap-2.5 rounded-[20px] bg-[#5B4FE0] dark:bg-[#6A5CF5] px-[18px] py-4 text-white">
        <div className="flex items-baseline justify-between">
          <span className="text-[15px] font-semibold">Tiến độ hôm nay</span>
          <span className="text-[15px] font-bold">
            {doneCount}/{totalCount} việc
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/28">
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            className="h-2 rounded-full bg-white"
          />
        </div>
        <span className="text-[13px] opacity-90">{cheerMessage}</span>
      </section>

      {/* Dải lọc theo nhóm màu */}
      <nav
        aria-label="Lọc theo nhóm"
        className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pt-4 pb-1"
      >
        <button
          type="button"
          onClick={() => setSelectedCategoryId('all')}
          className={`h-[36px] flex-none rounded-full px-3.5 text-[13px] transition-colors ${
            selectedCategoryId === 'all'
              ? 'border-0 bg-[#1C1B29] text-white dark:bg-[#F2F1F8] dark:text-[#121119] font-semibold'
              : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[#1C1B29] dark:text-[#F2F1F8] font-medium'
          }`}
        >
          Tất cả
        </button>

        {categories.map((cat) => {
          const active = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`h-[36px] flex-none flex items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors ${
                active
                  ? 'border-0 bg-[#1C1B29] text-white dark:bg-[#F2F1F8] dark:text-[#121119] font-semibold'
                  : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[#1C1B29] dark:text-[#F2F1F8] font-medium'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full flex-none"
                style={{ backgroundColor: cat.color }}
              />
              {cat.name}
            </button>
          );
        })}
      </nav>

      {/* Sự kiện nhóm chung diễn ra hôm nay */}
      {todayEvents.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {todayEvents.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => onOpenSharedList(ev.id)}
              className="flex w-full items-center gap-3 rounded-[18px] border border-[#D8D3FA] dark:border-[#3A3368] bg-[#EFEDFD] dark:bg-[#2B2650] px-3.5 py-3 text-left"
            >
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white">
                <Users className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-[#4335C9] dark:text-[#C4BDFF]">
                  Sự kiện nhóm hôm nay
                </span>
                <span className="block text-[15px] font-bold text-[#1C1B29] dark:text-[#F2F1F8] truncate">
                  {ev.name}
                </span>
                {ev.eventNote && (
                  <span className="block text-[12px] text-[#4A475C] dark:text-[#C4BDFF]/85 truncate">
                    {ev.eventNote}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Danh sách công việc */}
      <div className="mt-3 flex flex-col gap-2.5">
        {visibleTasks.length === 0 && todayEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[20px] bg-white/80 dark:bg-[#1E1D29]/80 px-6 py-12 text-center shadow-[0_1px_2px_rgba(28,27,41,0.04)]">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEDFD] dark:bg-[#2B2650] text-[#5B4FE0] dark:text-[#C4BDFF]">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
              {selectedCategoryId === 'all'
                ? 'Hôm nay chưa có việc gì. Thêm một việc nhé ✨'
                : 'Chưa có việc nào trong nhóm này'}
            </p>
            <p className="mt-1 text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
              Thử gõ &ldquo;mai 8h đi chợ&rdquo; hoặc &ldquo;8h30 tối nay họp&rdquo; ở ô bên dưới
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {visibleTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                category={categoryMap.get(task.categoryId)}
                variant="today"
                onToggleDone={onToggleDone}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
