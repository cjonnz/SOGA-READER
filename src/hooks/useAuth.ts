import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { containsProfanity } from '../data/profanity';

export interface UserProfileData {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  banner_url?: string;
  bio?: string;
  referred_by?: string;
  created_at?: string;
  updated_at?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfileData | null;
  session: Session | null;
  loading: boolean;
  isVisitor: boolean;
  isEmailConfirmed: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (data: { email: string; password: string; username: string; full_name: string; referred_by?: string }) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  resendConfirmationEmail: (email: string) => Promise<{ success: boolean; error?: string }>;
  checkUsernameUnique: (username: string) => Promise<{ available: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  session: null,
  loading: true,
  isVisitor: true,
  isEmailConfirmed: false,
  signIn: async () => ({ success: false }),
  signUp: async () => ({ success: false }),
  signOut: async () => {},
  resendConfirmationEmail: async () => ({ success: false }),
  checkUsernameUnique: async () => ({ available: false }),
  refreshProfile: async () => {},
});

export function useAuth(): AuthContextType {
  return useContext(AuthContext);
}

export function useAuthProvider() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (data && !error) {
        setProfile(data as UserProfileData);
      } else {
        // Fallback profile from user metadata if table record isn't created yet
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user) {
          const meta = userData.user.user_metadata || {};
          setProfile({
            id: userId,
            username: meta.username || userData.user.email?.split('@')[0] || 'leitor_soga',
            full_name: meta.full_name || 'Leitor SÖGA',
            avatar_url: meta.avatar_url,
          });
        }
      }
    } catch (err) {
      console.warn('[useAuth] Erro ao carregar perfil:', err);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  }, [user, fetchProfile]);

  useEffect(() => {
    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const checkUsernameUnique = async (username: string): Promise<{ available: boolean; error?: string }> => {
    const cleanUsername = username.trim().toLowerCase();
    
    // Technical regex check: ^[a-zA-Z0-9_]+$, 3-20 chars
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) {
      return { 
        available: false, 
        error: 'Nome de usuário deve ter entre 3 e 20 caracteres (somente letras, números e underline).' 
      };
    }

    // Profanity check
    if (containsProfanity(cleanUsername)) {
      return { 
        available: false, 
        error: 'Nome de usuário não permitido pelas diretrizes.' 
      };
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', cleanUsername)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        // If table doesn't exist yet or query error, pass
        return { available: true };
      }

      if (data && data.username) {
        return { available: false, error: 'Este nome de usuário já está em uso.' };
      }

      return { available: true };
    } catch {
      return { available: true };
    }
  };

  const signIn = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        // Capture unverified email error
        if (
          error.message.toLowerCase().includes('email not confirmed') ||
          error.message.toLowerCase().includes('not verified')
        ) {
          return { 
            success: false, 
            error: 'E-mail não verificado. Acesse sua caixa de entrada e confirme o cadastro.' 
          };
        }
        return { success: false, error: error.message || 'Falha ao autenticar. Verifique e-mail e senha.' };
      }

      // Check double opt-in on user record
      if (data?.user && !data.user.email_confirmed_at && data.user.confirmation_sent_at) {
        // Double check if confirmation is required
        return { 
          success: false, 
          error: 'E-mail não verificado. Acesse sua caixa de entrada e confirme o cadastro.' 
        };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro inesperado de rede.' };
    }
  };

  const signUp = async (params: {
    email: string;
    password: string;
    username: string;
    full_name: string;
    referred_by?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const cleanUsername = params.username.trim().toLowerCase();
      
      // Validação de unicidade prévia
      const uniq = await checkUsernameUnique(cleanUsername);
      if (!uniq.available) {
        return { success: false, error: uniq.error };
      }

      const { data, error } = await supabase.auth.signUp({
        email: params.email.trim(),
        password: params.password,
        options: {
          data: {
            username: cleanUsername,
            full_name: params.full_name.trim(),
            referred_by: params.referred_by || null,
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      // If profile record can be inserted right away (or handled by trigger)
      if (data.user) {
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            username: cleanUsername,
            full_name: params.full_name.trim(),
            referred_by: params.referred_by || null,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'id' });
        } catch {
          // Trigger in Postgres can also handle this
        }
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro ao realizar cadastro.' };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('[useAuth] Erro ao deslogar:', err);
    } finally {
      setUser(null);
      setSession(null);
      setProfile(null);
    }
  };

  const resendConfirmationEmail = async (email: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      });
      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro ao reenviar e-mail de confirmação.' };
    }
  };

  const isEmailConfirmed = Boolean(user?.email_confirmed_at);
  const isVisitor = !user;

  return {
    user,
    profile,
    session,
    loading,
    isVisitor,
    isEmailConfirmed,
    signIn,
    signUp,
    signOut,
    resendConfirmationEmail,
    checkUsernameUnique,
    refreshProfile,
  };
}
