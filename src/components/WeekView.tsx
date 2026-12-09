import { useMemo, useState } from 'react';
import { addDays } from 'date-fns';
import { AnimatePresence } from 'framer-motion';
import {
  ArrowRightCircle,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import type { SharedList } from '../hooks/useSharedLists';
import {
  calculateStreak,
  formatWeekDayHeading,
  formatWeekRangeLabel,
  fromDateString,
  getTodayDateString,
  getWeekDays,
  toDateString,
} from '../lib/dateUtils';
import { formatLunarShort } from '../lib/lunarCalendar';
import { sortTasksForDay } from '../lib/taskSorting';
import type { Category, Task } from '../types/task';
import { TaskCard } from './TaskCard';
import { WeekTimetable } from './WeekTimetable';

interface WeekViewProps {
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  tasks: Task[];
  categories: Category[];
  sharedEvents: SharedList[];
  showLunar: boolean;
  onToggleDone: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onOpenSummary: () => void;
  onRolloverPending: (pendingTasks: Task[], nextMondayStr: string) => Promise<void>;
  onOpenSharedList: (listId: string) => void;
  onQuickCreateAt: (title: string, date: string, time: string) => Promise<void>;
}

export function WeekView({
  selectedDate,
  onSelectDate,
  tasks,
  categories,
  sharedEvents,
  showLunar,
  onToggleDone,
  onEdit,
  onDelete,
  onOpenSummary,
  onRolloverPending,
  onOpenSharedList,
  onQuickCreateAt,
}: WeekViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'timetable'>('list');
  const today = getTodayDateString();
  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      const list = map.get(task.date) ?? [];
      list.push(task);
      map.set(task.date, list);
    }
    return map;
  }, [tasks]);

  // Thống kê tuần hiện đang xem (giống 3 ô trong Tuan.dc.html)
  const weekStats = useMemo(() => {
    const dateSet = new Set(weekDays.map((d) => d.dateStr));
    const weekTasks = tasks.filter((t) => dateSet.has(t.date));
    const done = weekTasks.filter((t) => t.done).length;
    const pendingTasks = weekTasks.filter((t) => !t.done);
    const reminders = pendingTasks.filter(
      (t) => t.time !== null && t.remindOffsetMin !== null
    ).length;
    return {
      done,
      total: weekTasks.length,
      reminders,
      pendingTasks,
    };
  }, [tasks, weekDays]);

  const nextMondayStr = useMemo(
    () => toDateString(addDays(weekDays[0].date, 7)),
    [weekDays]
  );

  const streak = useMemo(() => calculateStreak(tasks, today), [tasks, today]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, SharedList[]>();
    for (const ev of sharedEvents) {
      if (!ev.eventDate) continue;
      const list = map.get(ev.eventDate) ?? [];
      list.push(ev);
      map.set(ev.eventDate, list);
    }
    return map;
  }, [sharedEvents]);

  const selectedDayEvents = useMemo(
    () => eventsByDate.get(selectedDate) ?? [],
    [eventsByDate, selectedDate]
  );

  const selectedDayTasks = useMemo(
    () => sortTasksForDay(tasksByDate.get(selectedDate) ?? []),
    [tasksByDate, selectedDate]
  );
  const selectedDoneCount = selectedDayTasks.filter((t) => t.done).length;
  const isCurrentWeek = weekDays.some((d) => d.dateStr === today);

  const shiftWeek = (days: number) => {
    const next = addDays(fromDateString(selectedDate), days);
    onSelectDate(toDateString(next));
  };

  return (
    <div className="flex flex-col">
      {/* Header giống Tuan.dc.html */}
      <header className="flex items-center justify-between pt-5">
        <div className="flex flex-col gap-[2px]">
          <span className="text-[14px] font-medium text-[#6B6880] dark:text-[#A3A0B8]">
            {isCurrentWeek ? 'Tuần này' : 'Kế hoạch tuần'}
          </span>
          <h1 className="m-0 text-[26px] font-bold tracking-[-0.5px] leading-tight text-[#1C1B29] dark:text-[#F2F1F8]">
            {formatWeekRangeLabel(selectedDate)}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftWeek(-7)}
            aria-label="Tuần trước"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[#1C1B29] dark:text-[#F2F1F8]"
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={() => shiftWeek(7)}
            aria-label="Tuần sau"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[#1C1B29] dark:text-[#F2F1F8]"
          >
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </button>
        </div>
      </header>

      {/* Thanh chuyển kiểu xem: Danh sách | Thời khoá biểu */}
      <div
        role="tablist"
        aria-label="Kiểu xem tuần"
        className="mt-4 grid grid-cols-2 gap-1 rounded-[16px] bg-[#ECEAF3] dark:bg-[#1E1D29] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'list'}
          onClick={() => setViewMode('list')}
          className={`flex h-[38px] items-center justify-center gap-1.5 rounded-[12px] border-0 text-[13px] transition-all ${
            viewMode === 'list'
              ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
              : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
          }`}
        >
          <List className="h-4 w-4" />
          Danh sách
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'timetable'}
          onClick={() => setViewMode('timetable')}
          className={`flex h-[38px] items-center justify-center gap-1.5 rounded-[12px] border-0 text-[13px] transition-all ${
            viewMode === 'timetable'
              ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
              : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          Thời khoá biểu
        </button>
      </div>

      {viewMode === 'timetable' ? (
        <WeekTimetable
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
          tasks={tasks}
          categories={categories}
          sharedEvents={sharedEvents}
          showLunar={showLunar}
          onEditTask={onEdit}
          onOpenSharedList={onOpenSharedList}
          onQuickCreateAt={onQuickCreateAt}
        />
      ) : (
        <>
          {/* Dải 7 ngày T2 -> CN giống Tuan.dc.html */}
      <div
        role="tablist"
        aria-label="Chọn ngày"
        className="-mx-2 mt-[18px] grid grid-cols-7 gap-[2px] rounded-[22px] bg-white dark:bg-[#1E1D29] px-1 py-2 shadow-[0_1px_2px_rgba(28,27,41,0.06)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
      >
        {weekDays.map((day) => {
          const isSelected = day.dateStr === selectedDate;
          const isToday = day.dateStr === today;
          const dayTasks = tasksByDate.get(day.dateStr) ?? [];
          const dayEvents = eventsByDate.get(day.dateStr) ?? [];
          const dotColors = [
            ...dayEvents.map(() => '#5B4FE0'),
            ...dayTasks.map((t) => categoryMap.get(t.categoryId)?.color ?? '#8A8798'),
          ].slice(0, 3);

          return (
            <button
              key={day.dateStr}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => onSelectDate(day.dateStr)}
              className={`flex ${showLunar ? 'h-[84px]' : 'h-[74px]'} flex-col items-center justify-center gap-[2px] rounded-[16px] border-0 p-0 transition-colors ${
                isSelected
                  ? 'bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white'
                  : isToday
                    ? 'bg-[#EFEDFD] dark:bg-[#2B2650] text-[#1C1B29] dark:text-[#F2F1F8]'
                    : 'bg-transparent text-[#1C1B29] dark:text-[#F2F1F8]'
              }`}
            >
              <span className="text-[11px] font-semibold opacity-80">
                {day.shortLabel}
              </span>
              <span className="text-[18px] font-bold leading-none">
                {day.dayNumber}
              </span>
              {showLunar && (
                <span className="text-[10px] opacity-75">
                  {formatLunarShort(day.dateStr)}
                </span>
              )}
              <span className="flex h-[6px] items-center gap-[3px]">
                {dotColors.map((color, idx) => (
                  <span
                    key={idx}
                    className="h-[5px] w-[5px] rounded-full"
                    style={{
                      backgroundColor: isSelected ? '#FFFFFF' : color,
                    }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3 thẻ thống kê tuần giống Tuan.dc.html */}
      <section className="mt-3.5 grid grid-cols-3 gap-2">
        <div className="flex flex-col gap-[2px] rounded-[16px] bg-white dark:bg-[#1E1D29] p-3">
          <span className="text-[20px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
            {weekStats.done}/{weekStats.total}
          </span>
          <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
            việc đã xong
          </span>
        </div>
        <div className="flex flex-col gap-[2px] rounded-[16px] bg-white dark:bg-[#1E1D29] p-3">
          <span className="text-[20px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
            {streak}
          </span>
          <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
            ngày liên tiếp
          </span>
        </div>
        <div className="flex flex-col gap-[2px] rounded-[16px] bg-white dark:bg-[#1E1D29] p-3">
          <span className="text-[20px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
            {weekStats.reminders}
          </span>
          <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
            lời nhắc
          </span>
        </div>
      </section>

      {/* Thanh hành động tuần: Tổng kết tuần & Dời việc còn dở */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onOpenSummary}
          className="inline-flex h-[38px] items-center gap-1.5 rounded-full border-0 bg-[#EFEDFD] dark:bg-[#2B2650] px-3.5 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]"
        >
          <Share2 className="h-3.5 w-3.5" />
          Tổng kết tuần 🎉
        </button>

        {weekStats.pendingTasks.length > 0 && (
          <button
            type="button"
            onClick={() =>
              void onRolloverPending(weekStats.pendingTasks, nextMondayStr)
            }
            className="inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] px-3.5 text-[12px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]"
          >
            <ArrowRightCircle className="h-3.5 w-3.5 text-[#5B4FE0] dark:text-[#C4BDFF]" />
            Dời {weekStats.pendingTasks.length} việc dở sang tuần sau
          </button>
        )}
      </div>

      {/* Tiêu đề ngày đang chọn */}
      <div className="flex items-baseline justify-between pt-[18px] pb-2">
        <h2 className="m-0 text-[17px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
          {formatWeekDayHeading(selectedDate, today)}
        </h2>
        <span className="text-[13px] text-[#6B6880] dark:text-[#A3A0B8]">
          {selectedDoneCount}/{selectedDayTasks.length} xong
        </span>
      </div>

      {/* Danh sách sự kiện nhóm & việc của ngày đang chọn */}
      <div className="flex flex-col gap-2.5">
        {selectedDayEvents.map((ev) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => onOpenSharedList(ev.id)}
            className="flex w-full items-center gap-3 rounded-[18px] border border-[#D8D3FA] dark:border-[#3A3368] bg-[#EFEDFD] dark:bg-[#2B2650] px-3.5 py-3 text-left"
          >
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white">
              <Users className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#4335C9] dark:text-[#C4BDFF]">
                Sự kiện nhóm chung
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

        {selectedDayTasks.length === 0 && selectedDayEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[20px] bg-white/80 dark:bg-[#1E1D29]/80 px-6 py-10 text-center">
            <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFEDFD] dark:bg-[#2B2650] text-[#5B4FE0] dark:text-[#C4BDFF]">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="text-[14px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
              Ngày này chưa có việc gì. Thêm một việc nhé ✨
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {selectedDayTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                category={categoryMap.get(task.categoryId)}
                variant="week"
                onToggleDone={onToggleDone}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
            </AnimatePresence>
          )}
        </div>
        </>
      )}
    </div>
  );
}
