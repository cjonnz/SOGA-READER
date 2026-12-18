import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import { yomiFirestore, type YomiCombinedUserAccount } from '../services/yomiFirestore';
import type { YomiRole, RegistrationProfileInput } from '../types';
import {
  INITIAL_OWNER_EMAIL,
  normalizeRole,
  isStaffRole,
  canManageCatalog as canManageCatalogFn,
  canModerateContent as canModerateContentFn,
  canManageUsers as canManageUsersFn,
  canManageStaff as canManageStaffFn,
} from '../utils/validation';

export interface UserProfileData {
  id: string;
  username: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  avatar_url?: string;
  banner_url?: string;
  bio?: string;
  role: YomiRole;
  status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED' | 'SUSPENDED';
  reading_time_minutes?: number;
  chapters_read_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfileData | null;
  account: YomiCombinedUserAccount | null;
  role: YomiRole;
  loading: boolean;
  isVisitor: boolean;
  isEmailConfirmed: boolean;
  needsRegistration: boolean;
  isStaff: boolean;
  canManageCatalog: boolean;
  canModerate: boolean;
  canManageUsers: boolean;
  canManageStaff: boolean;
  signInWithGoogle: () => Promise<{ success: boolean; needsRegistration?: boolean; error?: string }>;
  completeRegistration: (input: RegistrationProfileInput) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  checkNicknameUnique: (nickname: string) => Promise<{ available: boolean; error?: string }>;
  checkUsernameUnique: (username: string) => Promise<{ available: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
}

const defaultAuthContext: AuthContextType = {
  user: null,
  profile: null,
  account: null,
  role: 'USER',
  loading: true,
  isVisitor: true,
  isEmailConfirmed: false,
  needsRegistration: false,
  isStaff: false,
  canManageCatalog: false,
  canModerate: false,
  canManageUsers: false,
  canManageStaff: false,
  signInWithGoogle: async () => ({ success: false }),
  completeRegistration: async () => ({ success: false }),
  signOut: async () => {},
  checkNicknameUnique: async () => ({ available: false }),
  checkUsernameUnique: async () => ({ available: false }),
  refreshProfile: async () => {},
};

export const AuthContext = createContext<AuthContextType>(defaultAuthContext);

export function useAuth(): AuthContextType {
  return useContext(AuthContext);
}

function mapAccountToProfileData(account: YomiCombinedUserAccount): UserProfileData {
  const { publicProfile, privateProfile, effectiveRole } = account;
  const fullName = privateProfile
    ? `${privateProfile.firstName} ${privateProfile.lastName}`.trim()
    : publicProfile.firstName;

  return {
    id: publicProfile.uid,
    username: publicProfile.nickname,
    full_name: fullName,
    first_name: privateProfile?.firstName || publicProfile.firstName,
    last_name: privateProfile?.lastName || '',
    email: privateProfile?.email || auth.currentUser?.email || '',
    phone: privateProfile?.phone || '',
    avatar_url: publicProfile.avatarUrl || auth.currentUser?.photoURL || '',
    bio: publicProfile.bio || '',
    role: effectiveRole,
    status: privateProfile?.status || 'ACTIVE',
    reading_time_minutes: privateProfile?.readingTimeMinutes || 0,
    chapters_read_count: privateProfile?.chaptersReadCount || 0,
    created_at: publicProfile.createdAt,
    updated_at: publicProfile.updatedAt,
  };
}

export function useAuthProvider(): AuthContextType {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [account, setAccount] = useState<YomiCombinedUserAccount | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [role, setRole] = useState<YomiRole>('USER');
  const [needsRegistration, setNeedsRegistration] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const hydrateUserAccount = useCallback(async (firebaseUser: FirebaseUser | null) => {
    if (!firebaseUser) {
      setAccount(null);
      setProfile(null);
      setRole('USER');
      setNeedsRegistration(false);
      return;
    }

    try {
      const emailLower = (firebaseUser.email || '').trim().toLowerCase();
      if (emailLower === INITIAL_OWNER_EMAIL && firebaseUser.emailVerified) {
        await yomiFirestore.ensureInitialOwnerBootstrap();
      } else if (firebaseUser.emailVerified) {
        await yomiFirestore.claimPendingStaffInvite();
      }

      const loaded = await yomiFirestore.getCurrentUserProfile(firebaseUser.uid);
      if (!loaded) {
        setAccount(null);
        setProfile(null);
        setRole(emailLower === INITIAL_OWNER_EMAIL && firebaseUser.emailVerified ? 'OWNER' : 'USER');
        setNeedsRegistration(true);
        return;
      }

      setAccount(loaded);
      setProfile(mapAccountToProfileData(loaded));
      setRole(normalizeRole(loaded.effectiveRole));
      setNeedsRegistration(false);
    } catch (err) {
      console.warn('[useAuth] Falha ao hidratar conta YOMI:', err);
      setNeedsRegistration(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await hydrateUserAccount(firebaseUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [hydrateUserAccount]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await hydrateUserAccount(auth.currentUser);
    }
  }, [hydrateUserAccount]);

  const signInWithGoogle = useCallback(async (): Promise<{
    success: boolean;
    needsRegistration?: boolean;
    error?: string;
  }> => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const firebaseUser = credential.user;

      if (!firebaseUser.emailVerified) {
        await firebaseSignOut(auth).catch(() => {});
        return {
          success: false,
          error: 'Sua conta Google precisa ter um e-mail verificado para acessar a YOMI.',
        };
      }

      setUser(firebaseUser);
      await hydrateUserAccount(firebaseUser);

      const loaded = await yomiFirestore.getCurrentUserProfile(firebaseUser.uid);
      const requiresReg = !loaded;
      setNeedsRegistration(requiresReg);
      return { success: true, needsRegistration: requiresReg };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao conectar com sua conta Google.';
      if (msg.includes('popup-closed-by-user')) {
        return { success: false, error: 'Login cancelado antes da conclusão.' };
      }
      if (msg.includes('popup-blocked')) {
        return {
          success: false,
          error: 'O navegador bloqueou o pop-up do Google. Permita pop-ups para concluir o acesso.',
        };
      }
      return { success: false, error: msg };
    }
  }, [hydrateUserAccount]);

  const completeRegistration = useCallback(
    async (input: RegistrationProfileInput): Promise<{ success: boolean; error?: string }> => {
      try {
        const created = await yomiFirestore.completeUserRegistration(input);
        setAccount(created);
        setProfile(mapAccountToProfileData(created));
        setRole(normalizeRole(created.effectiveRole));
        setNeedsRegistration(false);
        return { success: true };
      } catch (err: unknown) {
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Não foi possível concluir seu cadastro.',
        };
      }
    },
    [],
  );

  const checkNicknameUnique = useCallback(
    async (nickname: string): Promise<{ available: boolean; error?: string }> => {
      const res = await yomiFirestore.checkNicknameAvailability(nickname);
      return { available: res.available, error: res.error };
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
    } finally {
      setUser(null);
      setAccount(null);
      setProfile(null);
      setRole('USER');
      setNeedsRegistration(false);
    }
  }, []);

  const isEmailConfirmed = Boolean(user?.emailVerified);
  const isVisitor = !user || !profile;

  return {
    user,
    profile,
    account,
    role,
    loading,
    isVisitor,
    isEmailConfirmed,
    needsRegistration,
    isStaff: !needsRegistration && isStaffRole(role),
    canManageCatalog: !needsRegistration && canManageCatalogFn(role),
    canModerate: !needsRegistration && canModerateContentFn(role),
    canManageUsers: !needsRegistration && canManageUsersFn(role),
    canManageStaff: !needsRegistration && canManageStaffFn(role),
    signInWithGoogle,
    completeRegistration,
    signOut,
    checkNicknameUnique,
    checkUsernameUnique: checkNicknameUnique,
    refreshProfile,
  };
}
