import { AnimatePresence, motion } from 'framer-motion';
import { CloudUpload } from 'lucide-react';

interface LocalMigrationModalProps {
  open: boolean;
  localCount: number;
  migrating: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
}

export function LocalMigrationModal({
  open,
  localCount,
  migrating,
  onConfirm,
  onDismiss,
}: LocalMigrationModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#141320]/45"
          />

          <motion.div
            role="dialog"
            aria-label="Chuyển dữ liệu lên tài khoản"
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            className="relative z-10 w-full max-w-[360px] rounded-[24px] bg-white dark:bg-[#1E1D29] p-5 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEDFD] dark:bg-[#2B2650] text-[#5B4FE0] dark:text-[#C4BDFF]">
              <CloudUpload className="h-6 w-6" />
            </div>

            <h2 className="mt-3.5 mb-0 text-[18px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
              Chuyển dữ liệu lên tài khoản?
            </h2>
            <p className="mt-2 mb-0 text-[13px] leading-relaxed text-[#6B6880] dark:text-[#A3A0B8]">
              Phát hiện <strong>{localCount} công việc</strong> đang lưu trên máy
              từ trước. Bạn có muốn chuyển lên tài khoản để đồng bộ nhiều thiết bị
              không?
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                disabled={migrating}
                onClick={onDismiss}
                className="h-[46px] flex-1 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-transparent text-[14px] font-semibold text-[#6B6880] dark:text-[#A3A0B8]"
              >
                Bỏ qua
              </button>
              <button
                type="button"
                disabled={migrating}
                onClick={onConfirm}
                className="h-[46px] flex-1 rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[14px] font-bold text-white disabled:opacity-50"
              >
                {migrating ? 'Đang chuyển...' : 'Chuyển lên'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
