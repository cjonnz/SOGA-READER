import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, User } from 'firebase/auth';
import { auth, googleProvider, OWNER_EMAIL } from '../services/firebase';
import { yomiFirestore } from '../services/yomiFirestore';
import { sogaStorage } from '../services/storage';
import { UserAccount, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserAccount | null;
  role: UserRole;
  loading: boolean;
  isVisitor: boolean;
  needsRegistration: boolean;
  isStaff: boolean;
  canManageCatalog: boolean;
  canModerate: boolean;
  canManageUsers: boolean;
  canManageStaff: boolean;
  signInWithGoogle: () => Promise<void>;
  completeRegistration: (input: {
    firstName: string;
    lastName: string;
    username: string;
    phone: string;
  }) => Promise<UserAccount>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserAccount | null>(null);
  const [role, setRole] = useState<UserRole>('READER');
  const [loading, setLoading] = useState(true);
  const [needsRegistration, setNeedsRegistration] = useState(false);

  const hydrateUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setUser(firebaseUser);
      setProfile(null);
      setRole('READER');
      setNeedsRegistration(false);
      setLoading(false);
      return;
    }

    setUser(firebaseUser);
    try {
      const email = (firebaseUser.email || '').trim().toLowerCase();
      const [account, resolvedRole] = await Promise.all([
        yomiFirestore.getUserAccount(firebaseUser.uid),
        yomiFirestore.claimPendingStaffInviteIfAny(firebaseUser.uid, email),
      ]);

      const finalRole: UserRole = email === OWNER_EMAIL ? 'OWNER' : resolvedRole;
      setRole(finalRole);

      if (!account) {
        setProfile(null);
        setNeedsRegistration(true);
      } else {
        const mergedProfile: UserAccount = { ...account, role: finalRole };
        setProfile(mergedProfile);
        setNeedsRegistration(false);
        sogaStorage.updateUserProfile(firebaseUser.uid, {
          name: mergedProfile.full_name,
          username: mergedProfile.username,
          bio: mergedProfile.bio,
          avatar_url: mergedProfile.avatar_url,
          role: finalRole,
          reading_time_minutes: mergedProfile.reading_time_minutes,
        });
        await sogaStorage.syncUserCloudData(firebaseUser.uid);
      }
    } catch (err) {
      console.error('[useAuth] Falha ao hidratar conta Firebase:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void hydrateUser(firebaseUser);
    });
    return () => unsubscribe();
  }, [hydrateUser]);

  const signInWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    if (!credential.user.emailVerified) {
      await firebaseSignOut(auth);
      throw new Error('Sua conta Google precisa ter e-mail verificado para acessar a YOMI.');
    }
    await hydrateUser(credential.user);
  }, [hydrateUser]);

  const completeRegistration = useCallback(
    async (input: { firstName: string; lastName: string; username: string; phone: string }) => {
      const created = await yomiFirestore.completeAccountRegistration(input);
      await hydrateUser(auth.currentUser);
      return created;
    },
    [hydrateUser],
  );

  const refreshProfile = useCallback(async () => {
    await hydrateUser(auth.currentUser);
  }, [hydrateUser]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setUser(null);
    setProfile(null);
    setRole('READER');
    setNeedsRegistration(false);
  }, []);

  const isVisitor = !user || !user.emailVerified || needsRegistration || !profile;
  const isStaff = !isVisitor && ['OWNER', 'ADMIN', 'MODERATOR', 'EDITOR'].includes(role);
  const canManageCatalog = !isVisitor && ['OWNER', 'ADMIN', 'EDITOR'].includes(role);
  const canModerate = !isVisitor && ['OWNER', 'ADMIN', 'MODERATOR'].includes(role);
  const canManageUsers = !isVisitor && ['OWNER', 'ADMIN'].includes(role);
  const canManageStaff = !isVisitor && role === 'OWNER' && (user?.email || '').toLowerCase() === OWNER_EMAIL;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        loading,
        isVisitor,
        needsRegistration,
        isStaff,
        canManageCatalog,
        canModerate,
        canManageUsers,
        canManageStaff,
        signInWithGoogle,
        completeRegistration,
        refreshProfile,
        signOut,
      }}
    >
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
