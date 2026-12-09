import { useMemo, useState, type FormEvent } from 'react';
import { Bell, Check, Clock, Plus, Users, X } from 'lucide-react';
import type { SharedList } from '../hooks/useSharedLists';
import {
  formatWeekDayHeading,
  getTodayDateString,
  getWeekDays,
} from '../lib/dateUtils';
import { formatLunarShort } from '../lib/lunarCalendar';
import type { Category, Task } from '../types/task';

interface WeekTimetableProps {
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  tasks: Task[];
  categories: Category[];
  sharedEvents: SharedList[];
  showLunar: boolean;
  onEditTask: (task: Task) => void;
  onOpenSharedList: (listId: string) => void;
  onQuickCreateAt: (title: string, date: string, time: string) => Promise<void>;
}

const ROW_HEIGHT = 54; // px mỗi khung 1 giờ
const DEFAULT_START_HOUR = 6;
const DEFAULT_END_HOUR = 22;

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function WeekTimetable({
  selectedDate,
  onSelectDate,
  tasks,
  categories,
  sharedEvents,
  showLunar,
  onEditTask,
  onOpenSharedList,
  onQuickCreateAt,
}: WeekTimetableProps) {
  const today = getTodayDateString();
  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  // Quick-add khi bấm vào 1 ô trống trên thời khoá biểu
  const [quickSlot, setQuickSlot] = useState<{
    date: string;
    time: string;
  } | null>(null);
  const [quickTitle, setQuickTitle] = useState('');

  // Tự mở rộng khung giờ nếu có việc sớm hơn 6h hoặc muộn hơn 22h
  const { startHour, endHour } = useMemo(() => {
    const dateSet = new Set(weekDays.map((d) => d.dateStr));
    let minH = DEFAULT_START_HOUR;
    let maxH = DEFAULT_END_HOUR;
    for (const t of tasks) {
      if (!dateSet.has(t.date) || !t.time) continue;
      const h = Number(t.time.slice(0, 2));
      if (!Number.isNaN(h)) {
        if (h < minH) minH = h;
        if (h > maxH) maxH = h;
      }
    }
    return { startHour: Math.max(0, minH), endHour: Math.min(23, maxH) };
  }, [tasks, weekDays]);

  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = startHour; h <= endHour; h += 1) arr.push(h);
    return arr;
  }, [startHour, endHour]);

  const { timedByDate, allDayByDate, eventsByDate } = useMemo(() => {
    const timed = new Map<string, Task[]>();
    const allDay = new Map<string, Task[]>();
    const events = new Map<string, SharedList[]>();

    for (const t of tasks) {
      if (t.time) {
        const list = timed.get(t.date) ?? [];
        list.push(t);
        timed.set(t.date, list);
      } else {
        const list = allDay.get(t.date) ?? [];
        list.push(t);
        allDay.set(t.date, list);
      }
    }

    for (const ev of sharedEvents) {
      if (!ev.eventDate) continue;
      const list = events.get(ev.eventDate) ?? [];
      list.push(ev);
      events.set(ev.eventDate, list);
    }

    return { timedByDate: timed, allDayByDate: allDay, eventsByDate: events };
  }, [tasks, sharedEvents]);

  // Đường kẻ giờ hiện tại cho cột Hôm nay
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine =
    currentMinutes >= startHour * 60 && currentMinutes <= (endHour + 1) * 60;
  const nowTopPx = ((currentMinutes - startHour * 60) / 60) * ROW_HEIGHT;

  const hasAnyAllDay = weekDays.some(
    (d) =>
      (allDayByDate.get(d.dateStr)?.length ?? 0) > 0 ||
      (eventsByDate.get(d.dateStr)?.length ?? 0) > 0
  );

  const handleQuickSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickSlot || !quickTitle.trim()) return;
    await onQuickCreateAt(quickTitle.trim(), quickSlot.date, quickSlot.time);
    setQuickTitle('');
    setQuickSlot(null);
  };

  return (
    <div className="mt-4 flex flex-col gap-3">
      {/* Khung bảng thời khoá biểu cuộn ngang mượt trên điện thoại */}
      <div className="overflow-hidden rounded-[22px] border border-[#E4E2EE] dark:border-[#2A2838] bg-white dark:bg-[#1E1D29] shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
        <div className="overflow-x-auto">
          <div className="min-w-[620px]">
            {/* Hàng tiêu đề 7 ngày T2 -> CN */}
            <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] border-b border-[#ECEAF3] dark:border-[#2A2838] bg-[#F9F8FC] dark:bg-[#171622]">
              <div className="sticky left-0 z-20 flex items-center justify-center border-r border-[#ECEAF3] dark:border-[#2A2838] bg-[#F9F8FC] dark:bg-[#171622] text-[10px] font-semibold text-[#8A8798]">
                Giờ
              </div>
              {weekDays.map((day) => {
                const isToday = day.dateStr === today;
                const isSelected = day.dateStr === selectedDate;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => onSelectDate(day.dateStr)}
                    className={`flex flex-col items-center justify-center border-0 border-r last:border-r-0 border-[#ECEAF3] dark:border-[#2A2838] py-2 transition-colors ${
                      isToday
                        ? 'bg-[#EFEDFD] dark:bg-[#2B2650] text-[#4335C9] dark:text-[#C4BDFF]'
                        : isSelected
                          ? 'bg-[#F1F0F6] dark:bg-[#252436] text-[#1C1B29] dark:text-[#F2F1F8]'
                          : 'bg-transparent text-[#1C1B29] dark:text-[#F2F1F8]'
                    }`}
                  >
                    <span className="text-[10px] font-semibold opacity-80">
                      {day.shortLabel}
                    </span>
                    <span
                      className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-bold ${
                        isToday
                          ? 'bg-[#5B4FE0] text-white'
                          : ''
                      }`}
                    >
                      {day.dayNumber}
                    </span>
                    {showLunar && (
                      <span className="text-[9px] opacity-70">
                        {formatLunarShort(day.dateStr)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Hàng Cả ngày / Sự kiện nhóm */}
            {hasAnyAllDay && (
              <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] border-b border-[#ECEAF3] dark:border-[#2A2838] bg-[#FCFBFF] dark:bg-[#1A1926]">
                <div className="sticky left-0 z-20 flex items-center justify-center border-r border-[#ECEAF3] dark:border-[#2A2838] bg-[#FCFBFF] dark:bg-[#1A1926] px-1 text-center text-[9px] font-semibold text-[#8A8798]">
                  Cả ngày
                </div>
                {weekDays.map((day) => {
                  const dayAllDay = allDayByDate.get(day.dateStr) ?? [];
                  const dayEvents = eventsByDate.get(day.dateStr) ?? [];
                  return (
                    <div
                      key={day.dateStr}
                      className="flex flex-col gap-1 border-r last:border-r-0 border-[#ECEAF3] dark:border-[#2A2838] p-1"
                    >
                      {dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onOpenSharedList(ev.id)}
                          className="flex items-center gap-1 rounded-[7px] border-0 bg-[#5B4FE0] px-1.5 py-1 text-left text-[10px] font-semibold text-white truncate"
                        >
                          <Users className="h-2.5 w-2.5 flex-none" />
                          <span className="truncate">{ev.name}</span>
                        </button>
                      ))}
                      {dayAllDay.map((task) => {
                        const color =
                          categoryMap.get(task.categoryId)?.color ?? '#8A8798';
                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => onEditTask(task)}
                            className={`rounded-[7px] border-0 px-1.5 py-1 text-left text-[10px] font-semibold truncate ${
                              task.done ? 'opacity-50 line-through' : ''
                            }`}
                            style={{
                              backgroundColor: `${color}1F`,
                              color: color,
                            }}
                          >
                            {task.title}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Lưới thời khoá biểu theo từng giờ */}
            <div className="relative grid grid-cols-[52px_repeat(7,minmax(0,1fr))]">
              {/* Cột giờ dính bên trái */}
              <div className="sticky left-0 z-20 border-r border-[#ECEAF3] dark:border-[#2A2838] bg-white dark:bg-[#1E1D29]">
                {hours.map((h) => (
                  <div
                    key={h}
                    style={{ height: ROW_HEIGHT }}
                    className="flex items-start justify-center border-b last:border-b-0 border-[#F1F0F6] dark:border-[#2A2838]/70 pt-1 text-[10px] font-semibold text-[#8A8798]"
                  >
                    {pad2(h)}:00
                  </div>
                ))}
              </div>

              {/* 7 cột ngày */}
              {weekDays.map((day) => {
                const isToday = day.dateStr === today;
                const dayTimed = timedByDate.get(day.dateStr) ?? [];

                return (
                  <div
                    key={day.dateStr}
                    className={`relative border-r last:border-r-0 border-[#ECEAF3] dark:border-[#2A2838] ${
                      isToday ? 'bg-[#5B4FE0]/[0.03] dark:bg-[#6A5CF5]/[0.05]' : ''
                    }`}
                  >
                    {/* Các ô giờ nền (bấm vào ô trống để thêm nhanh việc vào đúng ngày & giờ đó) */}
                    {hours.map((h) => (
                      <button
                        key={h}
                        type="button"
                        aria-label={`Thêm việc ${day.shortLabel} lúc ${pad2(h)}:00`}
                        onClick={() => {
                          onSelectDate(day.dateStr);
                          setQuickSlot({
                            date: day.dateStr,
                            time: `${pad2(h)}:00`,
                          });
                          setQuickTitle('');
                        }}
                        style={{ height: ROW_HEIGHT }}
                        className="block w-full border-0 border-b last:border-b-0 border-[#F1F0F6] dark:border-[#2A2838]/70 bg-transparent p-0 hover:bg-[#EFEDFD]/50 dark:hover:bg-[#2B2650]/40 transition-colors"
                      />
                    ))}

                    {/* Đường kẻ giờ hiện tại */}
                    {isToday && showNowLine && (
                      <div
                        style={{ top: nowTopPx }}
                        className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                      >
                        <span className="-ml-1 h-2 w-2 rounded-full bg-[#E8772E]" />
                        <span className="h-[2px] flex-1 bg-[#E8772E]" />
                      </div>
                    )}

                    {/* Các thẻ việc đặt theo đúng vị trí giờ:phút */}
                    {dayTimed.map((task) => {
                      const mins = parseTimeToMinutes(task.time!);
                      const topPx = Math.max(
                        2,
                        ((mins - startHour * 60) / 60) * ROW_HEIGHT + 2
                      );
                      const color =
                        categoryMap.get(task.categoryId)?.color ?? '#5B4FE0';
                      const hasReminder =
                        task.remindOffsetMin !== null && !task.done;

                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditTask(task);
                          }}
                          style={{
                            top: topPx,
                            minHeight: ROW_HEIGHT - 6,
                            backgroundColor: `${color}1C`,
                            borderLeft: `3px solid ${color}`,
                          }}
                          className={`absolute right-1 left-1 z-10 flex flex-col justify-start rounded-[8px] border-0 px-1.5 py-1 text-left shadow-[0_1px_2px_rgba(28,27,41,0.06)] transition-transform active:scale-[0.98] ${
                            task.done ? 'opacity-50' : ''
                          }`}
                        >
                          <span className="flex items-center justify-between gap-0.5 text-[10px] font-bold" style={{ color }}>
                            <span>{task.time}</span>
                            {task.done ? (
                              <Check className="h-2.5 w-2.5 flex-none" strokeWidth={3} />
                            ) : hasReminder ? (
                              <Bell className="h-2.5 w-2.5 flex-none" />
                            ) : null}
                          </span>
                          <span
                            className={`mt-0.5 text-[11px] font-semibold leading-tight text-[#1C1B29] dark:text-[#F2F1F8] line-clamp-2 ${
                              task.done ? 'line-through' : ''
                            }`}
                          >
                            {task.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="m-0 text-center text-[11px] text-[#8A8798]">
        Vuốt ngang để xem đủ T2 – CN · Bấm vào ô giờ trống để thêm nhanh hoặc bấm thẻ việc để sửa
      </p>

      {/* Hộp thêm việc nhanh khi bấm vào một ô giờ trên thời khoá biểu */}
      {quickSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
          <div
            onClick={() => setQuickSlot(null)}
            className="fixed inset-0 bg-[#141320]/45"
          />
          <form
            onSubmit={handleQuickSubmit}
            className="relative z-10 w-full max-w-[360px] rounded-[22px] bg-white dark:bg-[#1E1D29] p-4 shadow-2xl flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#5B4FE0] dark:text-[#C4BDFF]">
                <Clock className="h-4 w-4" />
                <span>
                  {formatWeekDayHeading(quickSlot.date, today)} · {quickSlot.time}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setQuickSlot(null)}
                aria-label="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-full border-0 bg-transparent text-[#8A8798]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              autoFocus
              required
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Nhập tên việc hoặc môn học..."
              className="h-[46px] rounded-[14px] border border-[#5B4FE0] bg-[#F9F8FC] dark:bg-[#171622] px-3.5 text-[14px] font-medium text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
            />

            <button
              type="submit"
              disabled={!quickTitle.trim()}
              className="flex h-[46px] items-center justify-center gap-1.5 rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[14px] font-bold text-white disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              Thêm vào thời khoá biểu
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
