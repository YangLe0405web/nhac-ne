import {
  DEFAULT_CATEGORIES,
  type Category,
  type CreateTaskInput,
  type Task,
  type UpdateTaskInput,
} from '../types/task';
import type { TaskRepository } from './TaskRepository';

const TASKS_STORAGE_KEY = 'nhacne_tasks_v1';
const CATEGORIES_STORAGE_KEY = 'nhacne_categories_v1';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export class LocalStorageTaskRepository implements TaskRepository {
  private readTasks(): Task[] {
    return safeReadJson<Task[]>(TASKS_STORAGE_KEY, []);
  }

  private writeTasks(tasks: Task[]): void {
    safeWriteJson(TASKS_STORAGE_KEY, tasks);
  }

  private readCategories(): Category[] {
    const stored = safeReadJson<Category[] | null>(CATEGORIES_STORAGE_KEY, null);
    if (!stored || stored.length === 0) {
      safeWriteJson(CATEGORIES_STORAGE_KEY, DEFAULT_CATEGORIES);
      return [...DEFAULT_CATEGORIES];
    }
    return stored;
  }

  private writeCategories(categories: Category[]): void {
    safeWriteJson(CATEGORIES_STORAGE_KEY, categories);
  }

  async getAllTasks(): Promise<Task[]> {
    return this.readTasks();
  }

  async getTasksByDate(date: string): Promise<Task[]> {
    return this.readTasks().filter((task) => task.date === date);
  }

  async getTasksByDateRange(startDate: string, endDate: string): Promise<Task[]> {
    return this.readTasks().filter(
      (task) => task.date >= startDate && task.date <= endDate
    );
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const tasks = this.readTasks();
    const nowIso = new Date().toISOString();
    const newTask: Task = {
      id: generateId(),
      title: input.title.trim(),
      note: input.note ?? '',
      date: input.date,
      time: input.time ?? null,
      remindOffsetMin: input.remindOffsetMin ?? null,
      repeat: input.repeat ?? 'none',
      categoryId: input.categoryId || DEFAULT_CATEGORIES[3].id,
      done: input.done ?? false,
      doneAt: input.done ? nowIso : null,
      createdAt: nowIso,
    };
    this.writeTasks([...tasks, newTask]);
    return newTask;
  }

  async updateTask(id: string, patch: UpdateTaskInput): Promise<Task> {
    const tasks = this.readTasks();
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error(`Không tìm thấy công việc với id: ${id}`);
    }

    const current = tasks[index];
    const nextDone = patch.done !== undefined ? patch.done : current.done;
    const nextDoneAt =
      patch.done !== undefined
        ? patch.done
          ? patch.doneAt ?? new Date().toISOString()
          : null
        : current.doneAt;

    const updated: Task = {
      ...current,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : current.title,
      done: nextDone,
      doneAt: nextDoneAt,
    };

    const nextTasks = [...tasks];
    nextTasks[index] = updated;
    this.writeTasks(nextTasks);
    return updated;
  }

  async deleteTask(id: string): Promise<void> {
    const tasks = this.readTasks();
    this.writeTasks(tasks.filter((t) => t.id !== id));
  }

  async restoreTask(task: Task): Promise<Task> {
    const tasks = this.readTasks();
    if (tasks.some((t) => t.id === task.id)) {
      return task;
    }
    this.writeTasks([...tasks, task]);
    return task;
  }

  async getCategories(): Promise<Category[]> {
    return this.readCategories();
  }

  async saveCategory(category: Category): Promise<Category> {
    const categories = this.readCategories();
    const exists = categories.some((c) => c.id === category.id);
    const sanitized: Category = {
      id: category.id || `cat-${generateId()}`,
      name: category.name.trim(),
      color: category.color,
    };
    const next = exists
      ? categories.map((c) => (c.id === sanitized.id ? sanitized : c))
      : [...categories, sanitized];
    this.writeCategories(next);
    return sanitized;
  }

  async deleteCategory(id: string): Promise<void> {
    const categories = this.readCategories();
    if (categories.length <= 1) return; // Giữ lại ít nhất 1 nhóm

    const remaining = categories.filter((c) => c.id !== id);
    this.writeCategories(remaining);

    // Chuyển các task thuộc nhóm vừa xoá sang nhóm đầu tiên còn lại (ưu tiên "Khác")
    const fallbackCategory =
      remaining.find((c) => c.id === 'cat-khac') ?? remaining[0];
    const tasks = this.readTasks();
    let changed = false;
    const updatedTasks = tasks.map((task) => {
      if (task.categoryId === id) {
        changed = true;
        return { ...task, categoryId: fallbackCategory.id };
      }
      return task;
    });
    if (changed) {
      this.writeTasks(updatedTasks);
    }
  }

  async clearAll(): Promise<void> {
    localStorage.removeItem(TASKS_STORAGE_KEY);
    localStorage.removeItem(CATEGORIES_STORAGE_KEY);
  }
}

export const taskRepository: TaskRepository = new LocalStorageTaskRepository();
