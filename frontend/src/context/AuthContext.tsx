import { useEffect, useState, ReactNode } from 'react';
import { AuthContext } from './auth';
import { supabase } from '../lib/supabase';
import { forgetPushOnSignOut } from '../lib/push';
import { clearCache } from '../lib/cache';
import type { Session, User } from '@supabase/supabase-js';


export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      // The cache holds the last user's names and data; the next person on this browser starts clean
      if (event === 'SIGNED_OUT') clearCache();
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      listener?.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await forgetPushOnSignOut();
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
