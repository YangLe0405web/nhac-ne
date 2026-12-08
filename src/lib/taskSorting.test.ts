import { describe, expect, it } from 'vitest';
import { sortTasksForDay } from './taskSorting';
import type { Task } from '../types/task';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: overrides.id ?? '1',
    title: overrides.title ?? 'Việc mẫu',
    note: '',
    date: '2026-12-08',
    time: null,
    remindOffsetMin: null,
    repeat: 'none',
    categoryId: 'cat-khac',
    done: false,
    doneAt: null,
    createdAt: '2026-12-08T01:00:00.000Z',
    ...overrides,
  };
}

describe('sortTasksForDay', () => {
  it('xếp việc có giờ tăng dần, việc không giờ nằm cuối, việc đã xong xuống dưới cùng', () => {
    const tasks: Task[] = [
      makeTask({ id: 'done-early', time: '07:00', done: true }),
      makeTask({ id: 'no-time', time: null, done: false }),
      makeTask({ id: 'late', time: '15:30', done: false }),
      makeTask({ id: 'early', time: '08:00', done: false }),
    ];

    const sorted = sortTasksForDay(tasks);
    expect(sorted.map((t) => t.id)).toEqual([
      'early',
      'late',
      'no-time',
      'done-early',
    ]);
  });
});
