import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';

export interface ToastState {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface UndoToastProps {
  toast: ToastState | null;
  hasQuickAddBar: boolean;
}

export function UndoToast({ toast, hasQuickAddBar }: UndoToastProps) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          className={`fixed inset-x-0 z-50 mx-auto flex max-w-[430px] justify-center px-4 pointer-events-none ${
            hasQuickAddBar
              ? 'bottom-[calc(140px+env(safe-area-inset-bottom,0px))]'
              : 'bottom-[calc(80px+env(safe-area-inset-bottom,0px))]'
          }`}
        >
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-[#1C1B29] dark:bg-[#F2F1F8] px-4 py-3 text-[13px] font-semibold text-white dark:text-[#121119] shadow-xl">
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <>
                <span className="opacity-40">·</span>
                <button
                  type="button"
                  onClick={toast.onAction}
                  className="inline-flex items-center gap-1 font-bold text-[#C4BDFF] dark:text-[#5B4FE0] border-0 bg-transparent p-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {toast.actionLabel}
                </button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
