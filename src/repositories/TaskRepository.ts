import type { Category, CreateTaskInput, Task, UpdateTaskInput } from '../types/task';

/**
 * Interface trừu tượng cho tầng lưu trữ dữ liệu.
 * - Giai đoạn 1: dùng LocalStorageTaskRepository.
 * - Giai đoạn 2: thay bằng SupabaseTaskRepository mà không phải sửa UI.
 */
export interface TaskRepository {
  getAllTasks(): Promise<Task[]>;
  getTasksByDate(date: string): Promise<Task[]>;
  getTasksByDateRange(startDate: string, endDate: string): Promise<Task[]>;
  createTask(input: CreateTaskInput): Promise<Task>;
  updateTask(id: string, patch: UpdateTaskInput): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  restoreTask(task: Task): Promise<Task>;

  getCategories(): Promise<Category[]>;
  saveCategory(category: Category): Promise<Category>;
  deleteCategory(id: string): Promise<void>;

  clearAll(): Promise<void>;
}
