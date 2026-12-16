import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type AdminAuthStatus =
  | 'loading'
  | 'unconfigured'
  | 'unauthenticated'
  | 'unauthorized'
  | 'authorized'
  | 'error';

export interface AdminAuthState {
  status: AdminAuthStatus;
  user: User | null;
  errorMessage: string | null;
  signOut: () => Promise<void>;
  recheck: () => Promise<void>;
}

export function useAdminAuth(): AdminAuthState {
  const [status, setStatus] = useState<AdminAuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const verifyUserAdmin = useCallback(async (authUser: User | null) => {
    if (!isSupabaseConfigured || !supabase) {
      setStatus('unconfigured');
      setUser(null);
      return;
    }

    if (!authUser) {
      setUser(null);
      setStatus('unauthenticated');
      return;
    }

    setStatus('loading');
    setErrorMessage(null);
    setUser(authUser);

    const { data, error } = await supabase
      .from('admin_users')
      .select('id, user_id')
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (error) {
      setErrorMessage(error.message || 'Unable to verify admin access.');
      setStatus('error');
      return;
    }

    if (data && data.user_id === authUser.id) {
      setStatus('authorized');
    } else {
      setStatus('unauthorized');
    }
  }, []);

  const recheck = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setStatus('unconfigured');
      return;
    }

    setStatus('loading');
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      setUser(null);
      setStatus('unauthenticated');
      return;
    }

    await verifyUserAdmin(data.user ?? null);
  }, [verifyUserAdmin]);

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      setStatus('unconfigured');
      return;
    }

    let mounted = true;

    const init = async () => {
      const { data } = await client.auth.getSession();
      if (!mounted) return;
      await verifyUserAdmin(data.session?.user ?? null);
    };

    void init();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      void verifyUserAdmin(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [verifyUserAdmin]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  return {
    status,
    user,
    errorMessage,
    signOut,
    recheck,
  };
}
