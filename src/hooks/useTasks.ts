import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatFriendlyDateLabel, getTodayDateString } from '../lib/dateUtils';
import { getNextRepeatDate } from '../lib/repeatUtils';
import { supabase } from '../lib/supabase';
import { LocalStorageTaskRepository } from '../repositories/LocalStorageTaskRepository';
import { SupabaseTaskRepository } from '../repositories/SupabaseTaskRepository';
import type { TaskRepository } from '../repositories/TaskRepository';
import type {
  Category,
  CreateTaskInput,
  Task,
  UpdateTaskInput,
} from '../types/task';

async function withRetry<T>(
  fn: () => Promise<T>,
  onRetry?: () => void,
  maxRetries = 2
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        if (attempt === 0) onRetry?.();
        await new Promise((resolve) =>
          window.setTimeout(resolve, 1000 * (attempt + 1))
        );
      }
    }
  }
  throw lastError;
}

export function useTasks(
  userId: string | null,
  onNotify?: (message: string) => void
) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const tasksRef = useRef<Task[]>(tasks);
  tasksRef.current = tasks;

  const repo: TaskRepository = useMemo(() => {
    if (supabase && userId) {
      return new SupabaseTaskRepository(supabase, userId);
    }
    return new LocalStorageTaskRepository();
  }, [userId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [allTasks, allCategories] = await Promise.all([
        repo.getAllTasks(),
        repo.getCategories(),
      ]);
      setTasks(allTasks);
      setCategories(allCategories);
    } catch (err) {
      console.error('[Nhắc Nè] Lỗi tải dữ liệu:', err);
      const msg =
        err instanceof Error ? err.message : '';
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        onNotify?.('Chưa chạy file SQL 001_init_nhac_ne.sql trên Supabase!');
      } else {
        onNotify?.('Không thể tải dữ liệu. Kiểm tra kết nối mạng nhé.');
      }
    } finally {
      setLoading(false);
    }
  }, [repo, onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Đăng ký Supabase Realtime để đồng bộ tức thì giữa các thiết bị
  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;

    const channel = client
      .channel(`nhacne-sync-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void repo.getAllTasks().then(setTasks).catch(() => {});
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void repo.getCategories().then(setCategories).catch(() => {});
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [userId, repo]);

  const addTask = useCallback(
    async (input: CreateTaskInput) => {
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const nowIso = new Date().toISOString();
      const optimisticTask: Task = {
        id: tempId,
        title: input.title.trim(),
        note: input.note ?? '',
        date: input.date,
        time: input.time ?? null,
        remindOffsetMin: input.time ? (input.remindOffsetMin ?? null) : null,
        repeat: input.repeat ?? 'none',
        categoryId: input.categoryId,
        done: input.done ?? false,
        doneAt: input.done ? nowIso : null,
        createdAt: nowIso,
      };

      // Optimistic update: hiện ngay lên giao diện
      setTasks((prev) => [...prev, optimisticTask]);

      try {
        const created = await withRetry(
          () => repo.createTask(input),
          () => onNotify?.('Mạng yếu, đang tự thử lại...')
        );
        setTasks((prev) =>
          prev.map((t) => (t.id === tempId ? created : t))
        );
        return created;
      } catch {
        setTasks((prev) => prev.filter((t) => t.id !== tempId));
        onNotify?.('Lỗi mạng, chưa lưu được công việc.');
        return optimisticTask;
      }
    },
    [repo, onNotify]
  );

  const updateTask = useCallback(
    async (id: string, patch: UpdateTaskInput) => {
      const previous = tasksRef.current;
      const target = previous.find((t) => t.id === id);
      if (!target) return null;

      const optimistic: Task = {
        ...target,
        ...patch,
        title: patch.title !== undefined ? patch.title.trim() : target.title,
      };

      setTasks((prev) => prev.map((t) => (t.id === id ? optimistic : t)));

      try {
        const updated = await withRetry(
          () => repo.updateTask(id, patch),
          () => onNotify?.('Mạng yếu, đang tự thử lại...')
        );
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
        return updated;
      } catch {
        setTasks(previous);
        onNotify?.('Lỗi mạng, không thể cập nhật công việc.');
        return null;
      }
    },
    [repo, onNotify]
  );

  const toggleTaskDone = useCallback(
    async (task: Task) => {
      const nextDone = !task.done;
      if (nextDone && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(15);
        } catch {
          // ignore
        }
      }

      const updated = await updateTask(task.id, {
        done: nextDone,
        doneAt: nextDone ? new Date().toISOString() : null,
      });

      // Việc lặp lại: khi đánh dấu xong thì tự tạo lần kế tiếp
      if (updated && nextDone && task.repeat !== 'none') {
        const nextDate = getNextRepeatDate(task.date, task.repeat);
        if (nextDate) {
          const alreadyExists = tasksRef.current.some(
            (t) =>
              t.title === task.title &&
              t.date === nextDate &&
              t.time === task.time &&
              !t.done
          );
          if (!alreadyExists) {
            await addTask({
              title: task.title,
              note: task.note,
              date: nextDate,
              time: task.time,
              remindOffsetMin: task.remindOffsetMin,
              repeat: task.repeat,
              categoryId: task.categoryId,
            });
            const label = formatFriendlyDateLabel(nextDate, getTodayDateString());
            onNotify?.(`Đã tạo lịch lặp lại cho ${label}`);
          }
        }
      }

      return updated;
    },
    [updateTask, addTask, onNotify]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const previous = tasksRef.current;
      setTasks((prev) => prev.filter((t) => t.id !== id));

      try {
        await withRetry(
          () => repo.deleteTask(id),
          () => onNotify?.('Mạng yếu, đang tự thử lại...')
        );
      } catch {
        setTasks(previous);
        onNotify?.('Lỗi mạng, chưa xoá được công việc.');
      }
    },
    [repo, onNotify]
  );

  const restoreTask = useCallback(
    async (task: Task) => {
      setTasks((prev) =>
        prev.some((t) => t.id === task.id) ? prev : [...prev, task]
      );
      try {
        const restored = await withRetry(() => repo.restoreTask(task));
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? restored : t))
        );
        return restored;
      } catch {
        onNotify?.('Lỗi mạng, không thể hoàn tác.');
        return task;
      }
    },
    [repo, onNotify]
  );

  const saveCategory = useCallback(
    async (category: Category) => {
      const saved = await repo.saveCategory(category);
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        return exists
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [...prev, saved];
      });
      return saved;
    },
    [repo]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      await repo.deleteCategory(id);
      await loadData();
    },
    [repo, loadData]
  );

  const clearAllData = useCallback(async () => {
    await repo.clearAll();
    await loadData();
  }, [repo, loadData]);

  return {
    repo,
    tasks,
    categories,
    loading,
    reload: loadData,
    addTask,
    updateTask,
    toggleTaskDone,
    deleteTask,
    restoreTask,
    saveCategory,
    deleteCategory,
    clearAllData,
  };
}
