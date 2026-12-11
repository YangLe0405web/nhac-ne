import { useCallback, useEffect, useState } from 'react';
import { getTodayDateString } from '../lib/dateUtils';
import { computeUserStreakStats } from '../lib/streakStats';
import { supabase } from '../lib/supabase';
import type { Task } from '../types/task';

export type LeaderboardScope = 'week' | 'month' | 'all';

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  score: number;
  currentStreak: number;
  bestStreak: number;
  rank: number;
}

export function useLeaderboard(
  userId: string | null,
  tasks: Task[],
  scope: LeaderboardScope
) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const todayStr = getTodayDateString();
  const myStats = computeUserStreakStats(tasks, todayStr);

  // Tự động đồng bộ số chuỗi lửa của user hiện tại lên bảng profiles
  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;

    void client
      .from('profiles')
      .update({
        current_streak: myStats.currentStreak,
        best_streak: myStats.bestStreak,
        week_streak: myStats.weekStreak,
        month_streak: myStats.monthStreak,
        streak_updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
  }, [
    userId,
    myStats.currentStreak,
    myStats.bestStreak,
    myStats.weekStreak,
    myStats.monthStreak,
  ]);

  const fetchLeaderboard = useCallback(async () => {
    const client = supabase;
    if (!client) {
      setEntries([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error: rpcError } = await client.rpc(
        'get_streak_leaderboard',
        { p_scope: scope }
      );
      if (rpcError) {
        setError(
          'Chưa kích hoạt bảng xếp hạng trên Supabase (hãy chạy file SQL 008_streak_leaderboard.sql).'
        );
        return;
      }
      const mapped: LeaderboardEntry[] = (
        (data ?? []) as Array<{
          user_id: string;
          display_name: string;
          avatar_url?: string | null;
          score: number;
          current_streak: number;
          best_streak: number;
          rank: number;
        }>
      ).map((row) => ({
        userId: row.user_id,
        displayName: row.display_name || 'Người dùng Nhắc Nè',
        avatarUrl: row.avatar_url ?? null,
        score: Number(row.score ?? 0),
        currentStreak: Number(row.current_streak ?? 0),
        bestStreak: Number(row.best_streak ?? 0),
        rank: Number(row.rank ?? 0),
      }));
      setEntries(mapped);
    } catch {
      setError('Không tải được bảng xếp hạng, bạn thử lại nhé.');
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard]);

  return {
    entries,
    loading,
    error,
    myStats,
    refresh: fetchLeaderboard,
  };
}
