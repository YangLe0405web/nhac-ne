import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const GUEST_MODE_KEY = 'nhacne_guest_mode_v1';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    if (!isSupabaseConfigured) return true;
    try {
      return localStorage.getItem(GUEST_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let active = true;

    const cleanAuthUrl = () => {
      try {
        const url = new URL(window.location.href);
        const authKeys = [
          'code',
          'error',
          'error_code',
          'error_description',
          'state',
        ];
        let changed = false;
        for (const key of authKeys) {
          if (url.searchParams.has(key)) {
            url.searchParams.delete(key);
            changed = true;
          }
        }
        const hash = url.hash || '';
        const hasAuthHash =
          hash.includes('access_token=') ||
          hash.includes('refresh_token=') ||
          hash.includes('error=') ||
          hash.includes('error_description=');
        if (changed || hasAuthHash) {
          const nextSearch = url.searchParams.toString();
          const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
          window.history.replaceState({}, '', nextUrl);
        }
      } catch {
        // ignore
      }
    };

    const initAuth = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(
          window.location.hash.replace(/^#/, '')
        );
        const oauthError =
          searchParams.get('error_description') ||
          hashParams.get('error_description') ||
          searchParams.get('error') ||
          hashParams.get('error');

        if (oauthError) {
          cleanAuthUrl();
          if (active) {
            setAuthError(
              'Phiên đăng nhập Google chưa hoàn tất, bạn bấm "Tiếp tục với Google" lại 1 lần nữa nhé.'
            );
          }
        }

        // Nếu có ?code= (PKCE) thì chủ động đổi sang session nếu SDK chưa tự đổi
        const code = searchParams.get('code');
        const { data } = await client.auth.getSession();
        let resolvedSession = data.session;

        if (!resolvedSession && code) {
          const exchanged = await client.auth.exchangeCodeForSession(code);
          if (!exchanged.error && exchanged.data.session) {
            resolvedSession = exchanged.data.session;
          }
        }

        // Nếu quay về với #access_token=... mà getSession() chưa kịp đọc, đợi nhẹ 1 nhịp rồi đọc lại
        if (
          !resolvedSession &&
          window.location.hash.includes('access_token=')
        ) {
          await new Promise((r) => window.setTimeout(r, 350));
          const retry = await client.auth.getSession();
          resolvedSession = retry.data.session;
        }

        if (!active) return;

        setSession(resolvedSession);
        setUser(resolvedSession?.user ?? null);

        if (resolvedSession?.user) {
          setAuthError(null);
          setGuestMode(false);
          cleanAuthUrl();
          try {
            localStorage.removeItem(GUEST_MODE_KEY);
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void initAuth();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        setAuthError(null);
        setGuestMode(false);
        cleanAuthUrl();
        try {
          localStorage.removeItem(GUEST_MODE_KEY);
        } catch {
          // ignore
        }
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) throw new Error('Chưa cấu hình Supabase (.env.local)');
    setAuthError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });
    if (error) throw error;
  }, []);

  const signInWithEmail = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Chưa cấu hình Supabase (.env.local)');
    setAuthError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setGuestMode(false);
    try {
      localStorage.removeItem(GUEST_MODE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const continueAsGuest = useCallback(() => {
    setGuestMode(true);
    try {
      localStorage.setItem(GUEST_MODE_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const openLoginScreen = useCallback(() => {
    setGuestMode(false);
    try {
      localStorage.removeItem(GUEST_MODE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return {
    session,
    user,
    authError,
    loading,
    guestMode,
    isSupabaseConfigured,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    continueAsGuest,
    openLoginScreen,
  };
}
