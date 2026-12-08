import type { Task } from '../types/task';

/**
 * Sắp xếp danh sách việc trong ngày:
 * 1. Việc chưa xong lên trên, việc đã xong xuống dưới.
 * 2. Trong nhóm chưa xong: việc có giờ xếp tăng dần (HH:mm), việc không có giờ nằm cuối.
 * 3. Nếu cùng giờ (hoặc cùng không có giờ): xếp theo thời điểm tạo.
 */
export function sortTasksForDay(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) {
      return a.done ? 1 : -1;
    }

    if (a.time && b.time) {
      if (a.time !== b.time) {
        return a.time.localeCompare(b.time);
      }
    } else if (a.time && !b.time) {
      return -1;
    } else if (!a.time && b.time) {
      return 1;
    }

    return a.createdAt.localeCompare(b.createdAt);
  });
}
