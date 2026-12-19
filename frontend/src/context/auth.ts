import { createContext, useContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

// Kept apart from AuthProvider so that file only exports components, which fast refresh needs
interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
