import { useRef } from 'react';
import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { Bell, Check, Trash2 } from 'lucide-react';
import { REMIND_OFFSET_OPTIONS, type Category, type Task } from '../types/task';

interface TaskCardProps {
  task: Task;
  category?: Category;
  variant?: 'today' | 'week';
  onToggleDone: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

const SWIPE_THRESHOLD = 80;

export function TaskCard({
  task,
  category,
  variant = 'today',
  onToggleDone,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const x = useMotionValue(0);
  const isDraggingRef = useRef(false);

  const rightActionOpacity = useTransform(x, [15, 70], [0, 1]);
  const leftActionOpacity = useTransform(x, [-70, -15], [1, 0]);

  const categoryColor = category?.color ?? '#8A8798';
  const categoryName = category?.name ?? 'Khác';

  const remindLabel =
    task.remindOffsetMin !== null && task.time
      ? REMIND_OFFSET_OPTIONS.find((o) => o.value === task.remindOffsetMin)?.shortLabel ?? ''
      : '';
  const showBell = Boolean(remindLabel) && !task.done;

  const handleDragStart = () => {
    isDraggingRef.current = true;
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x >= SWIPE_THRESHOLD) {
      onToggleDone(task);
    } else if (info.offset.x <= -SWIPE_THRESHOLD) {
      onDelete(task);
    }
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 120);
  };

  const handleCardClick = () => {
    if (isDraggingRef.current) return;
    onEdit(task);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
      className="relative overflow-hidden rounded-[18px]"
    >
      {/* Nền vuốt phải: đánh dấu xong */}
      <motion.div
        style={{ opacity: rightActionOpacity }}
        className="pointer-events-none absolute inset-0 flex items-center justify-start bg-[#2E9E6A] px-5 text-white rounded-[18px]"
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Check className="w-5 h-5" />
          <span>{task.done ? 'Chưa xong' : 'Xong'}</span>
        </div>
      </motion.div>

      {/* Nền vuốt trái: xoá */}
      <motion.div
        style={{ opacity: leftActionOpacity }}
        className="pointer-events-none absolute inset-0 flex items-center justify-end bg-[#D92D20] px-5 text-white rounded-[18px]"
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <span>Xoá</span>
          <Trash2 className="w-5 h-5" />
        </div>
      </motion.div>

      {/* Nội dung thẻ chính */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -110, right: 110 }}
        dragElastic={0.18}
        dragSnapToOrigin
        style={{ x }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={handleCardClick}
        className={`relative z-10 flex items-center gap-3 rounded-[18px] bg-white dark:bg-[#1E1D29] px-[14px] py-3 shadow-[0_1px_2px_rgba(28,27,41,0.06)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)] cursor-pointer select-none transition-opacity ${
          task.done ? 'opacity-55' : 'opacity-100'
        }`}
      >
        {variant === 'today' ? (
          <>
            {/* Checkbox tròn 24px bên trong vùng bấm 44x44px */}
            <button
              type="button"
              aria-label={
                task.done
                  ? `Bỏ đánh dấu xong: ${task.title}`
                  : `Đánh dấu xong: ${task.title}`
              }
              onClick={(e) => {
                e.stopPropagation();
                onToggleDone(task);
              }}
              className="-m-2 flex h-[44px] w-[44px] flex-none items-center justify-center bg-transparent border-0"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                  task.done
                    ? 'border-[#5B4FE0] bg-[#5B4FE0] dark:border-[#6A5CF5] dark:bg-[#6A5CF5]'
                    : 'border-[#C9C6D8] dark:border-[#55526A] bg-transparent'
                }`}
              >
                {task.done && (
                  <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                )}
              </span>
            </button>

            {/* Tiêu đề + meta */}
            <div className="min-w-0 flex-1 flex flex-col gap-[3px]">
              <span
                className={`text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] truncate ${
                  task.done ? 'line-through' : ''
                }`}
              >
                {task.title}
              </span>
              <span className="flex items-center gap-1.5 text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
                <span
                  className="h-2 w-2 rounded-full flex-none"
                  style={{ backgroundColor: categoryColor }}
                />
                <span className="truncate">
                  {task.time ? `${task.time} · ` : 'Cả ngày · '}
                  {categoryName}
                </span>
              </span>
            </div>

            {/* Pill nhắc nhở bên phải */}
            {showBell && (
              <span className="flex flex-none items-center gap-1 rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]">
                <Bell className="h-[13px] w-[13px]" strokeWidth={2.2} />
                <span>{remindLabel}</span>
              </span>
            )}
          </>
        ) : (
          <>
            {/* Biến thể tab Tuần giống Tuan.dc.html 100% */}
            <span
              className="w-1 self-stretch rounded-[4px] flex-none"
              style={{ backgroundColor: categoryColor }}
            />
            <span className="w-[56px] flex-none text-[13px] font-bold text-[#4A475C] dark:text-[#C4C1D6]">
              {task.time ?? 'Cả ngày'}
            </span>
            <span className="min-w-0 flex-1 flex flex-col gap-[2px]">
              <span
                className={`text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] truncate ${
                  task.done ? 'line-through' : ''
                }`}
              >
                {task.title}
              </span>
              <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
                {categoryName}
                {task.done ? ' · Đã xong' : ''}
              </span>
            </span>
            {showBell && (
              <Bell
                className="h-[18px] w-[18px] flex-none text-[#5B4FE0] dark:text-[#C4BDFF]"
                strokeWidth={2}
                aria-label="Có nhắc nhở"
              />
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
