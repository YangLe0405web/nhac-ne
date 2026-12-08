import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_CATEGORIES,
  type Category,
  type CreateTaskInput,
  type RepeatRule,
  type Task,
  type UpdateTaskInput,
} from '../types/task';
import type { TaskRepository } from './TaskRepository';

interface DbTaskRow {
  id: string;
  user_id: string;
  title: string;
  note: string | null;
  date: string;
  time: string | null;
  remind_offset_min: number | null;
  repeat: string;
  category_id: string | null;
  done: boolean;
  done_at: string | null;
  created_at: string;
}

interface DbCategoryRow {
  id: string;
  user_id: string;
  name: string;
  color: string;
}

function normalizeDbTime(time: string | null): string | null {
  if (!time) return null;
  // Postgres kiểu `time` trả về "HH:mm:ss" -> cắt về "HH:mm"
  return time.slice(0, 5);
}

function mapDbTask(row: DbTaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    note: row.note ?? '',
    date: row.date,
    time: normalizeDbTime(row.time),
    remindOffsetMin: row.remind_offset_min,
    repeat: (row.repeat as RepeatRule) || 'none',
    categoryId: row.category_id ?? '',
    done: row.done,
    doneAt: row.done_at,
    createdAt: row.created_at,
  };
}

function mapDbCategory(row: DbCategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value
  );
}

export class SupabaseTaskRepository implements TaskRepository {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async getAllTasks(): Promise<Task[]> {
    const { data, error } = await this.client
      .from('tasks')
      .select('*')
      .eq('user_id', this.userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data as DbTaskRow[]).map(mapDbTask);
  }

  async getTasksByDate(date: string): Promise<Task[]> {
    const { data, error } = await this.client
      .from('tasks')
      .select('*')
      .eq('user_id', this.userId)
      .eq('date', date)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data as DbTaskRow[]).map(mapDbTask);
  }

  async getTasksByDateRange(startDate: string, endDate: string): Promise<Task[]> {
    const { data, error } = await this.client
      .from('tasks')
      .select('*')
      .eq('user_id', this.userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data as DbTaskRow[]).map(mapDbTask);
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const nowIso = new Date().toISOString();
    const payload = {
      user_id: this.userId,
      title: input.title.trim(),
      note: input.note ?? '',
      date: input.date,
      time: input.time ?? null,
      remind_offset_min: input.time ? (input.remindOffsetMin ?? null) : null,
      repeat: input.repeat ?? 'none',
      category_id: input.categoryId && isUuid(input.categoryId) ? input.categoryId : null,
      done: input.done ?? false,
      done_at: input.done ? nowIso : null,
    };

    const { data, error } = await this.client
      .from('tasks')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw error;
    return mapDbTask(data as DbTaskRow);
  }

  async updateTask(id: string, patch: UpdateTaskInput): Promise<Task> {
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title.trim();
    if (patch.note !== undefined) payload.note = patch.note;
    if (patch.date !== undefined) payload.date = patch.date;
    if (patch.time !== undefined) payload.time = patch.time;
    if (patch.remindOffsetMin !== undefined) {
      payload.remind_offset_min = patch.remindOffsetMin;
    }
    if (patch.repeat !== undefined) payload.repeat = patch.repeat;
    if (patch.categoryId !== undefined) {
      payload.category_id =
        patch.categoryId && isUuid(patch.categoryId) ? patch.categoryId : null;
    }
    if (patch.done !== undefined) {
      payload.done = patch.done;
      payload.done_at = patch.done
        ? (patch.doneAt ?? new Date().toISOString())
        : null;
    }

    const { data, error } = await this.client
      .from('tasks')
      .update(payload)
      .eq('id', id)
      .eq('user_id', this.userId)
      .select('*')
      .single();

    if (error) throw error;
    return mapDbTask(data as DbTaskRow);
  }

  async deleteTask(id: string): Promise<void> {
    const { error } = await this.client
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) throw error;
  }

  async restoreTask(task: Task): Promise<Task> {
    const payload = {
      id: isUuid(task.id) ? task.id : undefined,
      user_id: this.userId,
      title: task.title,
      note: task.note,
      date: task.date,
      time: task.time,
      remind_offset_min: task.remindOffsetMin,
      repeat: task.repeat,
      category_id:
        task.categoryId && isUuid(task.categoryId) ? task.categoryId : null,
      done: task.done,
      done_at: task.doneAt,
    };

    const { data, error } = await this.client
      .from('tasks')
      .upsert(payload)
      .select('*')
      .single();

    if (error) throw error;
    return mapDbTask(data as DbTaskRow);
  }

  async getCategories(): Promise<Category[]> {
    const { data, error } = await this.client
      .from('categories')
      .select('*')
      .eq('user_id', this.userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    const rows = (data as DbCategoryRow[]).map(mapDbCategory);

    // Nếu tài khoản cũ chưa có nhóm mặc định thì tự khởi tạo
    if (rows.length === 0) {
      const seedPayload = DEFAULT_CATEGORIES.map((c) => ({
        user_id: this.userId,
        name: c.name,
        color: c.color,
      }));
      const { data: seeded, error: seedError } = await this.client
        .from('categories')
        .insert(seedPayload)
        .select('*');
      if (seedError) throw seedError;
      return (seeded as DbCategoryRow[]).map(mapDbCategory);
    }

    return rows;
  }

  async saveCategory(category: Category): Promise<Category> {
    if (category.id && isUuid(category.id)) {
      const { data, error } = await this.client
        .from('categories')
        .update({ name: category.name.trim(), color: category.color })
        .eq('id', category.id)
        .eq('user_id', this.userId)
        .select('*')
        .single();
      if (error) throw error;
      return mapDbCategory(data as DbCategoryRow);
    }

    const { data, error } = await this.client
      .from('categories')
      .insert({
        user_id: this.userId,
        name: category.name.trim(),
        color: category.color,
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapDbCategory(data as DbCategoryRow);
  }

  async deleteCategory(id: string): Promise<void> {
    const { error } = await this.client
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', this.userId);

    if (error) throw error;
  }

  async clearAll(): Promise<void> {
    const { error } = await this.client
      .from('tasks')
      .delete()
      .eq('user_id', this.userId);

    if (error) throw error;
  }
}
