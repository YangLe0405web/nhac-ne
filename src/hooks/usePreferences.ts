import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const SHOW_LUNAR_KEY = 'nhacne_show_lunar_v1';
const WEEKLY_REMINDER_KEY = 'nhacne_weekly_plan_reminder_v1';

function readBool(key: string, fallback: boolean): boolean {
  try {
    const val = localStorage.getItem(key);
    if (val === 'true') return true;
    if (val === 'false') return false;
  } catch {
    // ignore
  }
  return fallback;
}

export function usePreferences(userId: string | null) {
  const [showLunar, setShowLunarState] = useState<boolean>(() =>
    readBool(SHOW_LUNAR_KEY, true)
  );
  const [weeklyPlanReminder, setWeeklyPlanReminderState] = useState<boolean>(
    () => readBool(WEEKLY_REMINDER_KEY, true)
  );

  // Đồng bộ tuỳ chọn nhắc lên kế hoạch tuần từ profiles trên Supabase
  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;
    let active = true;

    void client
      .from('profiles')
      .select('weekly_plan_reminder')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data && typeof data.weekly_plan_reminder === 'boolean') {
          setWeeklyPlanReminderState(data.weekly_plan_reminder);
          try {
            localStorage.setItem(
              WEEKLY_REMINDER_KEY,
              String(data.weekly_plan_reminder)
            );
          } catch {
            // ignore
          }
        }
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const setShowLunar = useCallback((next: boolean) => {
    setShowLunarState(next);
    try {
      localStorage.setItem(SHOW_LUNAR_KEY, String(next));
    } catch {
      // ignore
    }
  }, []);

  const setWeeklyPlanReminder = useCallback(
    async (next: boolean) => {
      setWeeklyPlanReminderState(next);
      try {
        localStorage.setItem(WEEKLY_REMINDER_KEY, String(next));
      } catch {
        // ignore
      }
      if (supabase && userId) {
        await supabase
          .from('profiles')
          .update({ weekly_plan_reminder: next })
          .eq('id', userId);
      }
    },
    [userId]
  );

  return {
    showLunar,
    setShowLunar,
    weeklyPlanReminder,
    setWeeklyPlanReminder,
  };
}
