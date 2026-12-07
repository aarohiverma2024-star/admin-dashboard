import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { UserRole } from '../types/battery';

interface AuthContextValue {
  isConfigured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  role: UserRole;
  displayName: string;
  email: string;
  signInAdmin: (email: string, password: string) => Promise<{ error: string | null }>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
  sendCustomerMagicLink: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole>('admin');

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const loadRoleFromDb = async (userId: string) => {
      const { data } = await client
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
      if (mounted && data?.role) {
        setRole(data.role as UserRole);
      }
    };

    client.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        loadRoleFromDb(data.session.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        loadRoleFromDb(nextSession.user.id);
      } else {
        setRole('customer');
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signInAdmin = async (email: string, password: string) => {
    if (!supabase) {
      return {
        error:
          'Supabase environment variables (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY) are not configured yet.',
      };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const sendPasswordReset = async (email: string) => {
    if (!supabase) {
      return { error: 'Supabase is not configured in this local environment.' };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    return { error: error?.message ?? null };
  };

  const sendCustomerMagicLink = async (email: string) => {
    if (!supabase) {
      return { error: 'Supabase is not configured in this local environment.' };
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
  };

  const user = session?.user ?? null;
  const email = user?.email ?? 'ops@nmcfleet.in';
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ??
    (isSupabaseConfigured ? email.split('@')[0] : 'Fleet Admin (Demo)');

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        loading,
        session,
        user,
        role: isSupabaseConfigured ? role : 'admin',
        displayName,
        email,
        signInAdmin,
        sendPasswordReset,
        sendCustomerMagicLink,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
