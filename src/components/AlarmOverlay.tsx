import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Check, Clock, Volume2, VolumeX } from 'lucide-react';
import type { ActiveAlarm } from '../hooks/useAlarmScheduler';
import {
  formatVietnameseHeaderDate,
  getTodayDateString,
} from '../lib/dateUtils';
import { getActiveRingtoneLabel } from '../lib/ringtoneStorage';
import type { Category, Task } from '../types/task';

interface AlarmOverlayProps {
  alarm: ActiveAlarm | null;
  categories: Category[];
  onDismiss: () => void;
  onSnooze: (task: Task | null, minutes: number) => void;
  onComplete: (task: Task | null) => void;
}

const SNOOZE_OPTIONS = [5, 10, 15, 30] as const;

export function AlarmOverlay({
  alarm,
  categories,
  onDismiss,
  onSnooze,
  onComplete,
}: AlarmOverlayProps) {
  const [snoozeMin, setSnoozeMin] = useState<number>(10);

  const category = alarm?.task
    ? categories.find((c) => c.id === alarm.task?.categoryId)
    : undefined;
  const catColor = category?.color ?? '#2E9E6A';
  const catName = category?.name ?? 'Cá nhân';
  const dateStr = alarm?.task?.date ?? getTodayDateString();
  const noteText =
    alarm?.task?.note?.trim() ||
    (alarm && !alarm.task
      ? 'Âm thanh kèn hiệu quân đội đang phát lặp liên tục.'
      : '');

  return (
    <AnimatePresence>
      {alarm && (
        <motion.div
          role="alertdialog"
          aria-modal="true"
          aria-label="Báo thức Nhắc Nè"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-gradient-to-b from-[#171330] via-[#15112B] to-[#120F24] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white overflow-y-auto"
        >
          <div className="mx-auto flex w-full max-w-[390px] flex-1 flex-col justify-between gap-5">
            {/* Thanh trên cùng: Nhắc Nè · Lời nhắc | Chuông quân đội */}
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white/95">
                <Bell className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Nhắc Nè · Lời nhắc</span>
              </span>

              <span className="inline-flex max-w-[170px] items-center gap-1.5 text-[13px] font-medium text-[#C5C0E2]">
                <Volume2 className="h-4 w-4 flex-none" strokeWidth={2} />
                <span className="truncate">{getActiveRingtoneLabel()}</span>
              </span>
            </div>

            {/* Đồng hồ lớn + Ngày tháng */}
            <div className="flex flex-col items-center text-center">
              <div className="text-[72px] font-bold tracking-[-2px] leading-none text-white">
                {alarm.timeLabel}
              </div>
              <p className="mt-2.5 mb-0 text-[16px] font-medium text-[#C5C0E2]">
                {formatVietnameseHeaderDate(dateStr)}
              </p>
            </div>

            {/* Vòng tròn đồng tâm phát sáng + icon chuông ở giữa */}
            <div className="my-1 flex items-center justify-center">
              <div className="relative flex h-[210px] w-[210px] items-center justify-center">
                <motion.span
                  animate={{ scale: [1, 1.08, 1], opacity: [0.45, 0.7, 0.45] }}
                  transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-full bg-[#6A5CF5]/15"
                />
                <motion.span
                  animate={{ scale: [1, 1.05, 1], opacity: [0.65, 0.9, 0.65] }}
                  transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut', delay: 0.15 }}
                  className="absolute h-[154px] w-[154px] rounded-full bg-[#6A5CF5]/30"
                />
                <motion.div
                  animate={{ rotate: [-12, 12, -12, 12, 0] }}
                  transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
                  className="relative z-10 flex h-[106px] w-[106px] items-center justify-center rounded-full bg-[#6A5CF5] shadow-[0_0_40px_rgba(106,92,245,0.65)]"
                >
                  <Bell className="h-11 w-11 text-white" strokeWidth={2.2} />
                </motion.div>
              </div>
            </div>

            {/* Khối dưới: Thẻ việc + Nút Đã xong + Chọn hoãn 5p/10p/15p/30p + Tắt chuông */}
            <div className="flex flex-col gap-3">
              {/* Thẻ nội dung công việc */}
              <div className="rounded-[22px] border border-white/10 bg-[#231F40]/90 p-4 text-left">
                <div className="flex items-center gap-2 text-[13px] font-medium text-[#C8C4E3]">
                  <span
                    className="h-2.5 w-2.5 rounded-full flex-none"
                    style={{ backgroundColor: catColor }}
                  />
                  <span>
                    {catName} · hẹn lúc {alarm.timeLabel}
                  </span>
                </div>
                <h1 className="mt-1.5 mb-0 text-[22px] font-bold leading-snug text-white">
                  {alarm.title}
                </h1>
                {noteText && (
                  <p className="mt-1.5 mb-0 text-[14px] leading-relaxed text-[#B4AFCE]">
                    {noteText}
                  </p>
                )}
              </div>

              {/* Nút xanh ngọc Đã xong */}
              <button
                type="button"
                onClick={() => onComplete(alarm.task)}
                className="flex h-[56px] w-full items-center justify-center gap-2 rounded-[18px] border-0 bg-[#63E2A6] text-[16px] font-bold text-[#0F241B] active:scale-[0.99] transition-transform"
              >
                <Check className="h-5 w-5" strokeWidth={2.8} />
                <span>Đã xong</span>
              </button>

              {/* Dải 4 nút chọn thời gian hoãn: 5p · 10p · 15p · 30p */}
              <div className="grid grid-cols-4 gap-2.5">
                {SNOOZE_OPTIONS.map((m) => {
                  const active = snoozeMin === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSnoozeMin(m)}
                      className={`h-[44px] rounded-[14px] text-[14px] font-bold transition-colors ${
                        active
                          ? 'border border-[#9D92FF] bg-[#6A5CF5] text-white'
                          : 'border border-white/12 bg-[#231F40] text-white/90'
                      }`}
                    >
                      {m}p
                    </button>
                  );
                })}
              </div>

              {/* Nút Hoãn X phút */}
              <button
                type="button"
                onClick={() => onSnooze(alarm.task, snoozeMin)}
                className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[16px] border border-white/15 bg-[#231F40] text-[15px] font-semibold text-white active:scale-[0.99] transition-transform"
              >
                <Clock className="h-4 w-4" strokeWidth={2.2} />
                <span>Hoãn {snoozeMin} phút</span>
              </button>

              {/* Nút Tắt tiếng chuông, giữ lại việc */}
              <button
                type="button"
                onClick={onDismiss}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 border-0 bg-transparent text-[14px] font-medium text-[#C5C0E2] hover:text-white"
              >
                <VolumeX className="h-4 w-4" strokeWidth={2} />
                <span>Tắt tiếng chuông, giữ lại việc</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
