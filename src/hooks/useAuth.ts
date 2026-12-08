import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const GUEST_MODE_KEY = 'nhacne_guest_mode_v1';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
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
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        setGuestMode(false);
        try {
          localStorage.removeItem(GUEST_MODE_KEY);
        } catch {
          // ignore
        }
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        setGuestMode(false);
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
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) throw error;
  }, []);

  const signInWithEmail = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Chưa cấu hình Supabase (.env.local)');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: window.location.origin,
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
