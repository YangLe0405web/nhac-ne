import { useState } from 'react';
import { Crown, Flame, RefreshCw } from 'lucide-react';
import {
  useLeaderboard,
  type LeaderboardEntry,
  type LeaderboardScope,
} from '../hooks/useLeaderboard';
import type { Task } from '../types/task';
import { UserAvatar } from './UserAvatar';

interface LeaderboardViewProps {
  userId: string | null;
  displayName: string;
  avatarUrl?: string | null;
  tasks: Task[];
  onOpenLogin: () => void;
}

const SCOPE_OPTIONS: { id: LeaderboardScope; label: string }[] = [
  { id: 'week', label: 'Tuần này' },
  { id: 'month', label: 'Tháng này' },
  { id: 'all', label: 'Mọi lúc' },
];

const AVATAR_PALETTE = [
  { bg: '#86B89A', text: '#112218' },
  { bg: '#B4A7E5', text: '#1E1636' },
  { bg: '#E7A3AE', text: '#341319' },
  { bg: '#9DC3E8', text: '#102336' },
  { bg: '#E6C287', text: '#2E2009' },
  { bg: '#9ED1C9', text: '#102925' },
];

export function LeaderboardView({
  userId,
  displayName,
  avatarUrl,
  tasks,
  onOpenLogin,
}: LeaderboardViewProps) {
  const [scope, setScope] = useState<LeaderboardScope>('all');
  const { entries, loading, error, myStats, refresh } = useLeaderboard(
    userId,
    tasks,
    scope
  );

  const myScore =
    scope === 'week'
      ? myStats.weekStreak
      : scope === 'month'
        ? myStats.monthStreak
        : Math.max(myStats.currentStreak, myStats.bestStreak);

  const top1: LeaderboardEntry | undefined = entries[0];
  const top2: LeaderboardEntry | undefined = entries[1];
  const top3: LeaderboardEntry | undefined = entries[2];
  const rest = entries.slice(3);

  const myEntryIndex = userId
    ? entries.findIndex((e) => e.userId === userId)
    : -1;
  const myEntry = myEntryIndex >= 0 ? entries[myEntryIndex] : null;
  const myRank = myEntry ? myEntry.rank : null;

  // Tính cần thêm bao nhiêu lửa để vượt người xếp ngay trên mình
  let climbMessage = 'Hoàn thành việc mỗi ngày để lên hạng!';
  if (myRank === 1) {
    climbMessage = 'Bạn đang dẫn đầu bảng xếp hạng! 👑';
  } else if (myEntryIndex > 0) {
    const above = entries[myEntryIndex - 1];
    const diff = Math.max(1, above.score - (myEntry?.score ?? myScore) + 1);
    climbMessage = `Còn ${diff} lửa để lên hạng`;
  } else if (!userId) {
    climbMessage = 'Đăng nhập để ghi danh lên bảng xếp hạng';
  }

  return (
    <div className="flex flex-col gap-4 pt-3 pb-6">
      {/* Header: Bảng xếp hạng + viên lửa của bạn */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="m-0 text-[26px] font-bold tracking-[-0.5px] text-[#1C1B29] dark:text-[#F8F5F0]">
            Bảng xếp hạng
          </h1>
          <button
            type="button"
            aria-label="Làm mới bảng xếp hạng"
            onClick={() => void refresh()}
            className="flex h-8 w-8 items-center justify-center rounded-full border-0 bg-transparent text-[#8A8798] hover:text-[#FF7A1A]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E2] dark:bg-[#2B1F16] px-3.5 py-1.5 text-[14px] font-bold text-[#E8640C] dark:text-[#FF9C52]">
          <Flame className="h-4 w-4 fill-current" />
          <span>{myScore}</span>
        </span>
      </header>

      {/* Bộ lọc: Tuần này · Tháng này · Mọi lúc */}
      <div
        role="tablist"
        aria-label="Khoảng thời gian xếp hạng"
        className="grid grid-cols-3 gap-2"
      >
        {SCOPE_OPTIONS.map((opt) => {
          const active = scope === opt.id;
          return (
            <button
              key={opt.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setScope(opt.id)}
              className={`h-[42px] rounded-[14px] border-0 text-[14px] font-bold transition-all ${
                active
                  ? 'bg-[#FF7A1A] text-[#1C1208] shadow-[0_6px_18px_rgba(255,122,26,0.32)]'
                  : 'bg-white dark:bg-[#231B15] text-[#6B6880] dark:text-[#B9A798]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Trạng thái lỗi / chưa chạy migration 008 */}
      {error && (
        <div className="rounded-[18px] border border-[#F6DDC2] dark:border-[#4D341F] bg-[#FFF6EC] dark:bg-[#2C1F14] p-4 text-[13px] leading-relaxed text-[#7A3A0A] dark:text-[#FFB07A]">
          {error}
        </div>
      )}

      {/* Bục vinh danh Top 3 (2 - 1 - 3) */}
      {!error && entries.length > 0 && (
        <section className="mt-2 grid grid-cols-3 items-end gap-2.5 pt-3">
          {/* Hạng 2 (Trái) */}
          <div className="flex flex-col items-center">
            {top2 ? (
              <>
                <UserAvatar
                  name={top2.displayName}
                  avatarUrl={top2.avatarUrl}
                  sizeClass="h-[54px] w-[54px]"
                  textClass="text-[18px]"
                  emojiClass="text-[28px]"
                  fallbackBg="#DDD2C4"
                  fallbackText="#221A14"
                  className="shadow-sm border-2 border-[#DDD2C4]"
                />
                <span className="mt-2 max-w-full truncate text-[13px] font-bold text-[#1C1B29] dark:text-[#F5EFE8]">
                  {top2.displayName}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-bold text-[#E8640C] dark:text-[#FF8C3B]">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  {top2.score}
                </span>
                <div className="mt-2 flex h-[96px] w-full items-start justify-center rounded-t-[18px] bg-[#E3D8CA] dark:bg-[#DDD2C4] pt-3.5 text-[30px] font-black text-[#1E1712]">
                  2
                </div>
              </>
            ) : (
              <div className="h-[96px] w-full rounded-t-[18px] bg-[#ECEAF3]/60 dark:bg-[#231B15]/50" />
            )}
          </div>

          {/* Hạng 1 (Giữa – cao nhất + vương miện) */}
          <div className="flex flex-col items-center">
            {top1 && (
              <>
                <Crown className="mb-1 h-6 w-6 fill-[#F5B82E] text-[#F5B82E]" />
                <UserAvatar
                  name={top1.displayName}
                  avatarUrl={top1.avatarUrl}
                  sizeClass="h-[64px] w-[64px]"
                  textClass="text-[20px]"
                  emojiClass="text-[32px]"
                  fallbackBg="#FFBA52"
                  fallbackText="#221406"
                  className="border-[3px] border-[#FF8F2D] shadow-[0_0_24px_rgba(255,146,52,0.45)]"
                />
                <span className="mt-2 max-w-full truncate text-[13.5px] font-extrabold text-[#1C1B29] dark:text-[#FFFFFF]">
                  {top1.displayName}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[13.5px] font-extrabold text-[#E8640C] dark:text-[#FF8C3B]">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  {top1.score}
                </span>
                <div className="mt-2 flex h-[132px] w-full items-start justify-center rounded-t-[20px] bg-gradient-to-b from-[#FF993C] to-[#F48024] pt-4 text-[34px] font-black text-[#1C1107] shadow-[0_8px_24px_rgba(244,128,36,0.28)]">
                  1
                </div>
              </>
            )}
          </div>

          {/* Hạng 3 (Phải) */}
          <div className="flex flex-col items-center">
            {top3 ? (
              <>
                <UserAvatar
                  name={top3.displayName}
                  avatarUrl={top3.avatarUrl}
                  sizeClass="h-[54px] w-[54px]"
                  textClass="text-[18px]"
                  emojiClass="text-[28px]"
                  fallbackBg="#C69065"
                  fallbackText="#23140A"
                  className="shadow-sm border-2 border-[#C69065]"
                />
                <span className="mt-2 max-w-full truncate text-[13px] font-bold text-[#1C1B29] dark:text-[#F5EFE8]">
                  {top3.displayName}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-bold text-[#E8640C] dark:text-[#FF8C3B]">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  {top3.score}
                </span>
                <div className="mt-2 flex h-[72px] w-full items-start justify-center rounded-t-[18px] bg-[#CC966B] dark:bg-[#C18C62] pt-3 text-[28px] font-black text-[#1E140B]">
                  3
                </div>
              </>
            ) : (
              <div className="h-[72px] w-full rounded-t-[18px] bg-[#ECEAF3]/60 dark:bg-[#231B15]/50" />
            )}
          </div>
        </section>
      )}

      {/* Danh sách từ hạng 4 trở đi */}
      {!error && rest.length > 0 && (
        <section className="overflow-hidden rounded-[22px] bg-white dark:bg-[#1E1814] shadow-[0_2px_12px_rgba(28,27,41,0.05)] dark:shadow-none">
          {rest.map((entry, idx) => {
            const palette = AVATAR_PALETTE[idx % AVATAR_PALETTE.length];
            const isMe = entry.userId === userId;
            return (
              <div
                key={entry.userId}
                className={`flex items-center gap-3 px-4 py-3 ${
                  idx < rest.length - 1
                    ? 'border-b border-[#F1F0F6] dark:border-[#2C241E]'
                    : ''
                } ${isMe ? 'bg-[#FFF5EC] dark:bg-[#2D2016]' : ''}`}
              >
                <span className="w-6 text-center text-[14px] font-bold text-[#8A8798] dark:text-[#9E8E80]">
                  {entry.rank}
                </span>
                <UserAvatar
                  name={entry.displayName}
                  avatarUrl={entry.avatarUrl}
                  sizeClass="h-9 w-9"
                  textClass="text-[13px]"
                  emojiClass="text-[20px]"
                  fallbackBg={palette.bg}
                  fallbackText={palette.text}
                />
                <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold text-[#1C1B29] dark:text-[#F6F1EC]">
                  {entry.displayName}
                  {isMe && (
                    <span className="ml-1.5 text-[11.5px] font-bold text-[#E8640C]">
                      (Bạn)
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 text-[14px] font-bold text-[#E8640C] dark:text-[#FF8C3B]">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  <span>{entry.score}</span>
                </span>
              </div>
            );
          })}
        </section>
      )}

      {/* Trạng thái trống */}
      {!error && !loading && entries.length === 0 && (
        <div className="rounded-[22px] bg-white dark:bg-[#1E1D29] p-6 text-center text-[14px] text-[#6B6880] dark:text-[#A3A0B8]">
          Chưa có ai lên bảng xếp hạng. Hoàn thành hết việc hôm nay để giữ chuỗi
          lửa đầu tiên nhé 🔥
        </div>
      )}

      {/* Thanh vị trí của chính bạn (nổi bật màu cam ở dưới cùng giống ảnh mẫu) */}
      <button
        type="button"
        onClick={() => {
          if (!userId) onOpenLogin();
        }}
        className="mt-1 flex w-full items-center gap-3 rounded-[20px] border-0 bg-[#FF7A1A] px-4 py-3.5 text-left text-[#1C1107] shadow-[0_10px_26px_rgba(255,122,26,0.32)]"
      >
        <span className="w-6 text-center text-[15px] font-black">
          {myRank ?? '–'}
        </span>
        <UserAvatar
          name={displayName}
          avatarUrl={myEntry?.avatarUrl ?? avatarUrl}
          sizeClass="h-9 w-9"
          textClass="text-[12px]"
          emojiClass="text-[20px]"
          fallbackBg="#1C1107"
          fallbackText="#FFFFFF"
          className="border-2 border-[#1C1107]/30"
        />
        <span className="min-w-0 flex-1 truncate text-[14px] font-extrabold">
          {userId ? climbMessage : `${displayName} · Bấm để đăng nhập`}
        </span>
        <span className="inline-flex items-center gap-1 text-[15px] font-black">
          <Flame className="h-4 w-4 fill-current" />
          <span>{myEntry?.score ?? myScore}</span>
        </span>
      </button>
    </div>
  );
}
