import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Share, X } from 'lucide-react';

interface PushPromptBannerProps {
  visible: boolean;
  iosNeedsInstall: boolean;
  busy: boolean;
  onEnable: () => void;
  onDismiss: () => void;
}

/**
 * Gợi ý nhẹ lần đầu khi người dùng đặt giờ nhắc cho công việc.
 * Chỉ xin quyền Notification khi người dùng bấm nút "Bật thông báo", không bao giờ tự bật popup.
 */
export function PushPromptBanner({
  visible,
  iosNeedsInstall,
  busy,
  onEnable,
  onDismiss,
}: PushPromptBannerProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="mt-3 rounded-[18px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] p-3.5 shadow-[0_2px_10px_rgba(28,27,41,0.06)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-[#EFEDFD] dark:bg-[#2B2650] text-[#5B4FE0] dark:text-[#C4BDFF]">
              {iosNeedsInstall ? (
                <Share className="h-[18px] w-[18px]" />
              ) : (
                <Bell className="h-[18px] w-[18px]" />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="m-0 text-[13px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
                {iosNeedsInstall
                  ? 'Cài lên Màn hình chính để nhận thông báo'
                  : 'Bật thông báo để Nhắc Nè nhắc đúng giờ?'}
              </p>
              <p className="mt-0.5 mb-0 text-[12px] text-[#6B6880] dark:text-[#A3A0B8] leading-snug">
                {iosNeedsInstall
                  ? 'Trên iPhone: bấm nút Chia sẻ → "Thêm vào Màn hình chính" → mở lại app.'
                  : 'Chỉ nhắc những việc bạn đặt giờ, không làm phiền.'}
              </p>

              {!iosNeedsInstall && (
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onEnable}
                    className="h-[36px] rounded-full border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] px-3.5 text-[12px] font-semibold text-white disabled:opacity-50"
                  >
                    {busy ? 'Đang bật...' : 'Bật thông báo'}
                  </button>
                  <button
                    type="button"
                    onClick={onDismiss}
                    className="h-[36px] rounded-full border-0 bg-transparent px-2.5 text-[12px] font-medium text-[#6B6880] dark:text-[#A3A0B8]"
                  >
                    Để sau
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Đóng gợi ý"
              className="flex h-8 w-8 flex-none items-center justify-center rounded-full border-0 bg-transparent text-[#8A8798]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
