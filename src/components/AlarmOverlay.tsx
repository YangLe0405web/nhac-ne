import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Check, Clock, VolumeX } from 'lucide-react';
import type { ActiveAlarm } from '../hooks/useAlarmScheduler';
import type { Task } from '../types/task';

interface AlarmOverlayProps {
  alarm: ActiveAlarm | null;
  onDismiss: () => void;
  onSnooze: (task: Task) => void;
  onComplete: (task: Task) => void;
}

export function AlarmOverlay({
  alarm,
  onDismiss,
  onSnooze,
  onComplete,
}: AlarmOverlayProps) {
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
          className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-gradient-to-b from-[#1E1B3A] via-[#2B2464] to-[#121119] px-6 py-14 text-white safe-top safe-bottom"
        >
          {/* Nhãn trên cùng */}
          <div className="flex flex-col items-center gap-2">
            <span className="rounded-full bg-white/15 px-4 py-1.5 text-[12px] font-bold tracking-wider uppercase text-[#E2DEFF]">
              🎺 Chuông báo thức quân đội
            </span>
            <span className="mt-2 text-[56px] font-bold tracking-tight leading-none">
              {alarm.timeLabel}
            </span>
          </div>

          {/* Biểu tượng chuông rung mạnh + Tên công việc */}
          <div className="flex flex-col items-center text-center max-w-[340px]">
            <motion.div
              animate={{
                rotate: [-14, 14, -14, 14, 0],
                scale: [1, 1.08, 1, 1.08, 1],
              }}
              transition={{
                repeat: Infinity,
                duration: 0.9,
                ease: 'easeInOut',
              }}
              className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#5B4FE0] shadow-[0_0_50px_rgba(91,79,224,0.7)]"
            >
              <BellRing className="h-12 w-12 text-white" strokeWidth={2.2} />
            </motion.div>

            <h1 className="m-0 text-[24px] font-bold leading-snug">
              {alarm.title}
            </h1>
            <p className="mt-2 mb-0 text-[14px] text-white/75">
              Chuông đang reo liên tục — bấm nút bên dưới để tắt
            </p>
          </div>

          {/* Các nút hành động to rõ, dễ bấm */}
          <div className="flex w-full max-w-[340px] flex-col gap-3">
            {alarm.task && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onSnooze(alarm.task!)}
                  className="flex h-[54px] items-center justify-center gap-2 rounded-[18px] border border-white/25 bg-white/10 text-[14px] font-bold text-white"
                >
                  <Clock className="h-4 w-4" />
                  Hoãn 10 phút
                </button>
                <button
                  type="button"
                  onClick={() => onComplete(alarm.task!)}
                  className="flex h-[54px] items-center justify-center gap-2 rounded-[18px] border-0 bg-[#2E9E6A] text-[14px] font-bold text-white"
                >
                  <Check className="h-4 w-4" strokeWidth={3} />
                  Đã xong
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="flex h-[58px] w-full items-center justify-center gap-2 rounded-[20px] border-0 bg-[#E8772E] text-[17px] font-bold text-white shadow-[0_10px_28px_rgba(232,119,46,0.45)] active:scale-[0.98] transition-transform"
            >
              <VolumeX className="h-5 w-5" />
              Tắt chuông báo thức
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
