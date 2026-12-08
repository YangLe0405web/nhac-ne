import { LocalStorageTaskRepository } from '../repositories/LocalStorageTaskRepository';
import type { TaskRepository } from '../repositories/TaskRepository';

const localRepo = new LocalStorageTaskRepository();

export async function getLocalTaskCount(): Promise<number> {
  const tasks = await localRepo.getAllTasks();
  return tasks.length;
}

/**
 * Chuyển toàn bộ dữ liệu từ localStorage (Giai đoạn 1) lên tài khoản Supabase.
 * Map nhóm màu theo tên (nếu chưa có trên cloud thì tạo mới), sau đó xoá localStorage.
 */
export async function migrateLocalDataToCloud(
  cloudRepo: TaskRepository
): Promise<number> {
  const [localTasks, localCategories, cloudCategories] = await Promise.all([
    localRepo.getAllTasks(),
    localRepo.getCategories(),
    cloudRepo.getCategories(),
  ]);

  if (localTasks.length === 0) return 0;

  // Map local categoryId -> cloud categoryId
  const cloudByName = new Map(
    cloudCategories.map((c) => [c.name.trim().toLowerCase(), c.id])
  );
  const localToCloudCat = new Map<string, string>();

  for (const localCat of localCategories) {
    const key = localCat.name.trim().toLowerCase();
    const existingCloudId = cloudByName.get(key);
    if (existingCloudId) {
      localToCloudCat.set(localCat.id, existingCloudId);
    } else {
      const created = await cloudRepo.saveCategory({
        id: '',
        name: localCat.name,
        color: localCat.color,
      });
      cloudByName.set(key, created.id);
      localToCloudCat.set(localCat.id, created.id);
    }
  }

  const fallbackCatId = cloudCategories[0]?.id ?? '';

  for (const task of localTasks) {
    await cloudRepo.createTask({
      title: task.title,
      note: task.note,
      date: task.date,
      time: task.time,
      remindOffsetMin: task.remindOffsetMin,
      repeat: task.repeat,
      categoryId: localToCloudCat.get(task.categoryId) ?? fallbackCatId,
      done: task.done,
    });
  }

  await localRepo.clearAll();
  return localTasks.length;
}

export async function discardLocalData(): Promise<void> {
  await localRepo.clearAll();
}
