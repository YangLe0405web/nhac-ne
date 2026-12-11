export type RepeatRule =
  | 'none'
  | 'daily'
  | 'weekdays'
  | 'weekly'
  | 'lunar_monthly'
  | 'lunar_yearly';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ActiveTab = 'today' | 'week' | 'shared' | 'leaderboard' | 'settings';

export interface Category {
  id: string;
  name: string;
  color: string; // Hex color string, e.g. "#2F6FED"
}

export interface Task {
  id: string;
  title: string;
  note: string;
  date: string; // YYYY-MM-DD (local date in Asia/Ho_Chi_Minh)
  time: string | null; // HH:mm | null
  remindOffsetMin: number | null; // null = không nhắc, 0 = đúng giờ, 5, 15, 30, 60
  repeat: RepeatRule;
  categoryId: string;
  done: boolean;
  doneAt: string | null; // ISO UTC string
  createdAt: string; // ISO UTC string
}

export type CreateTaskInput = Omit<Task, 'id' | 'done' | 'doneAt' | 'createdAt'> & {
  done?: boolean;
};

export type UpdateTaskInput = Partial<Omit<Task, 'id' | 'createdAt'>>;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-hoc', name: 'Học', color: '#2F6FED' },
  { id: 'cat-lam', name: 'Làm', color: '#E8772E' },
  { id: 'cat-ca-nhan', name: 'Cá nhân', color: '#2E9E6A' },
  { id: 'cat-khac', name: 'Khác', color: '#8A8798' },
];

export const REMIND_OFFSET_OPTIONS: { value: number | null; label: string; shortLabel: string }[] = [
  { value: null, label: 'Không', shortLabel: '' },
  { value: 0, label: 'Đúng giờ', shortLabel: 'Đúng giờ' },
  { value: 5, label: '5 phút', shortLabel: '5 phút' },
  { value: 15, label: '15 phút', shortLabel: '15 phút' },
  { value: 30, label: '30 phút', shortLabel: '30 phút' },
  { value: 60, label: '60 phút', shortLabel: '60 phút' },
];

export const REPEAT_OPTIONS: { value: RepeatRule; label: string }[] = [
  { value: 'none', label: 'Không' },
  { value: 'daily', label: 'Mỗi ngày' },
  { value: 'weekdays', label: 'T2 – T6' },
  { value: 'weekly', label: 'Mỗi tuần' },
  { value: 'lunar_monthly', label: 'Hàng tháng ÂL' },
  { value: 'lunar_yearly', label: 'Hàng năm ÂL' },
];
