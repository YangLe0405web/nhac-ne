import { AnimatePresence, motion } from 'framer-motion';
import { Download, Flame, Share2, X } from 'lucide-react';

interface WeeklySummaryModalProps {
  open: boolean;
  weekRangeLabel: string;
  doneCount: number;
  totalCount: number;
  streak: number;
  categoryBreakdown: { name: string; color: string; count: number }[];
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderSummaryCanvas(props: {
  weekRangeLabel: string;
  doneCount: number;
  totalCount: number;
  streak: number;
  categoryBreakdown: { name: string; color: string; count: number }[];
}): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d')!;

  // Nền gradient tím hiện đại của Nhắc Nè
  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, '#5B4FE0');
  grad.addColorStop(1, '#3B2FBF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Thẻ trắng bo góc ở giữa
  drawRoundedRect(ctx, 72, 110, 936, 1130, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Badge Nhắc Nè phía trên
  drawRoundedRect(ctx, 132, 175, 220, 62, 31);
  ctx.fillStyle = '#EFEDFD';
  ctx.fill();
  ctx.fillStyle = '#4335C9';
  ctx.font = '700 30px "Be Vietnam Pro", sans-serif';
  ctx.fillText('Nhắc Nè', 175, 217);

  // Khoảng thời gian tuần
  ctx.fillStyle = '#6B6880';
  ctx.font = '600 32px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`Tổng kết tuần · ${props.weekRangeLabel}`, 132, 305);

  // Tiêu đề chính
  ctx.fillStyle = '#1C1B29';
  ctx.font = '700 62px "Be Vietnam Pro", sans-serif';
  ctx.fillText('Tuần này bạn xong', 132, 415);

  ctx.fillStyle = '#5B4FE0';
  ctx.font = '700 96px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`${props.doneCount}/${props.totalCount} việc 🎉`, 132, 535);

  // Thanh tiến độ
  const pct =
    props.totalCount > 0
      ? Math.round((props.doneCount / props.totalCount) * 100)
      : 0;
  drawRoundedRect(ctx, 132, 595, 816, 28, 14);
  ctx.fillStyle = '#ECEAF3';
  ctx.fill();
  if (pct > 0) {
    drawRoundedRect(ctx, 132, 595, Math.max(28, (816 * pct) / 100), 28, 14);
    ctx.fillStyle = '#5B4FE0';
    ctx.fill();
  }

  ctx.fillStyle = '#6B6880';
  ctx.font = '600 30px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`Đạt ${pct}% mục tiêu tuần`, 132, 672);

  // Badge streak
  drawRoundedRect(ctx, 132, 725, 360, 82, 41);
  ctx.fillStyle = '#FFF1E6';
  ctx.fill();
  ctx.fillStyle = '#B4500F';
  ctx.font = '700 34px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`🔥 Chuỗi ${props.streak} ngày liền`, 168, 778);

  // Phân bổ theo nhóm màu
  ctx.fillStyle = '#1C1B29';
  ctx.font = '700 34px "Be Vietnam Pro", sans-serif';
  ctx.fillText('Hoàn thành theo nhóm', 132, 895);

  let y = 955;
  const topCats = props.categoryBreakdown.slice(0, 4);
  if (topCats.length === 0) {
    ctx.fillStyle = '#6B6880';
    ctx.font = '500 30px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Hãy bắt đầu hoàn thành công việc tuần này nhé!', 132, y);
  } else {
    for (const cat of topCats) {
      ctx.beginPath();
      ctx.arc(148, y - 10, 12, 0, Math.PI * 2);
      ctx.fillStyle = cat.color;
      ctx.fill();

      ctx.fillStyle = '#1C1B29';
      ctx.font = '600 32px "Be Vietnam Pro", sans-serif';
      ctx.fillText(cat.name, 180, y);

      ctx.fillStyle = '#6B6880';
      ctx.font = '700 32px "Be Vietnam Pro", sans-serif';
      ctx.fillText(`${cat.count} việc`, 810, y);
      y += 62;
    }
  }

  // Footer
  ctx.fillStyle = '#8A8798';
  ctx.font = '500 26px "Be Vietnam Pro", sans-serif';
  ctx.fillText('nhac-ne.vercel.app · Ghi nhanh, nhớ lâu, nhắc đúng giờ', 132, 1188);

  return canvas;
}

export function WeeklySummaryModal({
  open,
  weekRangeLabel,
  doneCount,
  totalCount,
  streak,
  categoryBreakdown,
  onClose,
  onNotify,
}: WeeklySummaryModalProps) {
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const handleDownload = () => {
    const canvas = renderSummaryCanvas({
      weekRangeLabel,
      doneCount,
      totalCount,
      streak,
      categoryBreakdown,
    });
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `nhac-ne-tong-ket-tuan.png`;
    a.click();
    onNotify('Đã tải ảnh tổng kết tuần! 🎉');
  };

  const handleShare = async () => {
    const canvas = renderSummaryCanvas({
      weekRangeLabel,
      doneCount,
      totalCount,
      streak,
      categoryBreakdown,
    });
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'nhac-ne-tong-ket-tuan.png', {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: 'Tổng kết tuần – Nhắc Nè',
            text: `Tuần này mình đã xong ${doneCount}/${totalCount} việc trên Nhắc Nè 🎉`,
            files: [file],
          });
          return;
        } catch {
          // người dùng huỷ chia sẻ
          return;
        }
      }
      handleDownload();
    }, 'image/png');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#141320]/55"
          />

          <motion.div
            role="dialog"
            aria-label="Thẻ tổng kết tuần"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="relative z-10 w-full max-w-[380px] overflow-hidden rounded-[28px] bg-white dark:bg-[#1E1D29] shadow-2xl"
          >
            {/* Header tím */}
            <div className="bg-gradient-to-br from-[#5B4FE0] to-[#3B2FBF] p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/20 px-3 py-1 text-[12px] font-semibold">
                  Tổng kết tuần · {weekRangeLabel}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="flex h-9 w-9 items-center justify-center rounded-full border-0 bg-white/15 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2 className="mt-4 mb-0 text-[22px] font-bold leading-snug">
                Tuần này bạn xong {doneCount}/{totalCount} việc 🎉
              </h2>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-2 rounded-full bg-white"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px] opacity-90">
                <span>Đạt {pct}% mục tiêu</span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Flame className="h-3.5 w-3.5" />
                  {streak} ngày liền
                </span>
              </div>
            </div>

            {/* Chi tiết nhóm màu & nút xuất ảnh */}
            <div className="p-5 flex flex-col gap-4">
              {categoryBreakdown.length > 0 && (
                <div className="flex flex-col gap-2">
                  {categoryBreakdown.map((cat) => (
                    <div
                      key={cat.name}
                      className="flex items-center justify-between text-[13px]"
                    >
                      <span className="flex items-center gap-2 font-medium text-[#1C1B29] dark:text-[#F2F1F8]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.name}
                      </span>
                      <span className="font-bold text-[#6B6880] dark:text-[#A3A0B8]">
                        {cat.count} việc
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex h-[48px] flex-1 items-center justify-center gap-2 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-transparent text-[14px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]"
                >
                  <Download className="h-4 w-4" />
                  Tải ảnh
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="flex h-[48px] flex-1 items-center justify-center gap-2 rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[14px] font-bold text-white"
                >
                  <Share2 className="h-4 w-4" />
                  Chia sẻ
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
