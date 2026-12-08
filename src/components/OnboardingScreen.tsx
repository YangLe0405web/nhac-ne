import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bell, Sparkles } from 'lucide-react';

interface OnboardingScreenProps {
  onFinish: () => void;
}

const SLIDES = [
  {
    id: 'welcome',
    title: 'Chào mừng đến với Nhắc Nè',
    description:
      'Ghi chú, lập kế hoạch ngày & tuần gọn gàng trong một chạm. Đồng bộ tức thì giữa điện thoại và máy tính.',
  },
  {
    id: 'quick-add',
    title: 'Gõ tự nhiên bằng tiếng Việt',
    description:
      'Chỉ cần gõ "mai 8h đi chợ" hay "8h30 tối nay họp", Nhắc Nè tự tách ngày giờ và đặt nhắc giúp bạn.',
  },
  {
    id: 'push',
    title: 'Nhắc đúng giờ, không bỏ lỡ',
    description:
      'Nhận thông báo đẩy trên điện thoại ngay cả khi đã đóng trình duyệt. Vuốt phải để xong, vuốt trái để xoá.',
  },
];

export function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const isLast = step === SLIDES.length - 1;
  const current = SLIDES[step];

  return (
    <div className="min-h-dvh bg-[#F6F5FB] dark:bg-[#121119] text-[#1C1B29] dark:text-[#F2F1F8] flex flex-col justify-between px-6 py-8 safe-top safe-bottom">
      {/* Nút bỏ qua */}
      <div className="mx-auto flex w-full max-w-[390px] justify-end">
        <button
          type="button"
          onClick={onFinish}
          className="min-h-[44px] border-0 bg-transparent px-2 text-[14px] font-semibold text-[#6B6880] dark:text-[#A3A0B8]"
        >
          Bỏ qua
        </button>
      </div>

      {/* Nội dung slide */}
      <div className="mx-auto flex w-full max-w-[390px] flex-1 flex-col items-center justify-center text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22 }}
            className="flex w-full flex-col items-center"
          >
            {/* Minh hoạ cho từng slide */}
            {step === 0 && (
              <div className="mb-8 flex h-[108px] w-[108px] items-center justify-center rounded-[32px] bg-[#5B4FE0] dark:bg-[#6A5CF5] shadow-[0_16px_36px_rgba(91,79,224,0.3)]">
                <img
                  src="/icon.svg"
                  alt="Logo Nhắc Nè"
                  className="h-[84px] w-[84px]"
                />
              </div>
            )}

            {step === 1 && (
              <div className="mb-8 w-full rounded-[22px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_6px_24px_rgba(28,27,41,0.07)] text-left">
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]">
                    Ngày mai
                  </span>
                  <span className="rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]">
                    08:00
                  </span>
                  <span className="rounded-full border border-[#E4E2EE] dark:border-[#34324A] px-2.5 py-1 text-[12px] font-medium text-[#6B6880] dark:text-[#A3A0B8]">
                    Nhắc trước 15 phút
                  </span>
                </div>
                <div className="flex h-[46px] items-center justify-between rounded-full bg-[#F6F5FB] dark:bg-[#121119] pl-4 pr-1.5">
                  <span className="text-[14px] font-medium text-[#1C1B29] dark:text-[#F2F1F8]">
                    mai 8h đi chợ
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5B4FE0] text-white">
                    <Sparkles className="h-4 w-4" />
                  </span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="mb-8 w-full rounded-[22px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_6px_24px_rgba(28,27,41,0.07)] text-left flex items-center gap-3">
                <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-[#EFEDFD] dark:bg-[#2B2650] text-[#5B4FE0] dark:text-[#C4BDFF]">
                  <Bell className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
                      Nộp báo cáo tuần
                    </span>
                    <span className="text-[11px] font-semibold text-[#5B4FE0] dark:text-[#C4BDFF]">
                      14:00
                    </span>
                  </div>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
                    Nhắc việc lúc 14:00 · Nhắc Nè
                  </p>
                </div>
              </div>
            )}

            <h1 className="m-0 text-[24px] font-bold tracking-[-0.4px] leading-snug">
              {current.title}
            </h1>
            <p className="mt-3 mb-0 max-w-[320px] text-[14px] leading-relaxed text-[#6B6880] dark:text-[#A3A0B8]">
              {current.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Chỉ báo trang + nút Tiếp tục / Bắt đầu */}
      <div className="mx-auto flex w-full max-w-[390px] flex-col items-center gap-5">
        <div className="flex items-center gap-2" aria-label="Tiến độ giới thiệu">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setStep(idx)}
              className={`h-2 rounded-full border-0 transition-all ${
                idx === step
                  ? 'w-7 bg-[#5B4FE0] dark:bg-[#6A5CF5]'
                  : 'w-2 bg-[#D6D4E2] dark:bg-[#3A384D]'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (isLast) {
              onFinish();
            } else {
              setStep((s) => s + 1);
            }
          }}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[18px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[16px] font-bold text-white shadow-[0_6px_18px_rgba(91,79,224,0.28)] active:scale-[0.99] transition-transform"
        >
          <span>{isLast ? 'Bắt đầu ngay' : 'Tiếp tục'}</span>
          <ArrowRight className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}
