import React, { createContext, useContext, useEffect, useState } from 'react';
import { setLocalDemoModeForced, supabase, useSupabaseBackend } from '../lib/supabase';
import { translateDatabaseError } from '../utils/validators';

export interface AuthUser {
  id: string;
  email: string;
  nome: string;
  isDemo: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (nome: string, email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  enterDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_USER: AuthUser = {
  id: 'demo-user',
  email: 'atendimento@medcore.com.br',
  nome: 'Dra. Helena Vasconcelos',
  isDemo: true,
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(useSupabaseBackend ? null : DEMO_USER);
  const [loading, setLoading] = useState<boolean>(useSupabaseBackend);

  useEffect(() => {
    if (!useSupabaseBackend || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const sessionUser = data.session?.user;
        if (sessionUser) {
          setUser({
            id: sessionUser.id,
            email: sessionUser.email ?? '',
            nome:
              (sessionUser.user_metadata?.nome as string | undefined) ??
              sessionUser.email?.split('@')[0] ??
              'Profissional',
            isDemo: false,
          });
        } else {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          nome:
            (session.user.user_metadata?.nome as string | undefined) ??
            session.user.email?.split('@')[0] ??
            'Profissional',
          isDemo: false,
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!useSupabaseBackend || !supabase) {
      setUser({
        id: 'demo-user',
        email: email.trim() || DEMO_USER.email,
        nome: email.split('@')[0] || DEMO_USER.nome,
        isDemo: true,
      });
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(translateDatabaseError(error));
    }
  };

  const signUp = async (nome: string, email: string, password: string): Promise<string | null> => {
    if (!useSupabaseBackend || !supabase) {
      setUser({
        id: 'demo-user',
        email: email.trim(),
        nome: nome.trim() || 'Profissional',
        isDemo: true,
      });
      return null;
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { nome: nome.trim() } },
    });
    if (error) {
      throw new Error(translateDatabaseError(error));
    }
    if (!data.session) {
      return 'Cadastro realizado! Verifique seu e-mail para confirmar a conta antes de entrar.';
    }
    return null;
  };

  const signOut = async () => {
    if (useSupabaseBackend && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  const enterDemoMode = () => {
    setLocalDemoModeForced(true);
    window.location.reload();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, enterDemoMode }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
