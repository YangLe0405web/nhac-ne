import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Khoá tuần tự trong bộ nhớ thay cho navigator.locks (tránh lỗi treo/timeout
// NavigatorLockAcquireTimeoutError trên iOS WKWebView và PWA khi quay lại từ Google OAuth)
const memoryLocks = new Map<string, Promise<unknown>>();

async function safeAuthLock<R>(
  name: string,
  _acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> {
  const prev = memoryLocks.get(name) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  memoryLocks.set(name, prev.then(() => next));

  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (memoryLocks.get(name) === next) {
      memoryLocks.delete(name);
    }
  }
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'implicit',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        lock: safeAuthLock,
      },
    })
  : null;
