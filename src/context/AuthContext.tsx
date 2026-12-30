import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import type { DealershipProfile, UserProfile } from '../types/models.ts';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  user: UserProfile | null;
  dealership: DealershipProfile | null;
  loading: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setDealership: (d: DealershipProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [dealership, setDealership] = useState<DealershipProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      setAuthError(null);
      const res = await authFetch('/api/me');
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? 'خطا در دریافت اطلاعات حساب کاربری');
      }
      const data = (await res.json()) as {
        user: UserProfile;
        dealership: DealershipProfile | null;
      };
      setUser(data.user);
      setDealership(data.dealership);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'خطا در احراز هویت');
      setUser(null);
      setDealership(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        await loadProfile();
      } else {
        setUser(null);
        setDealership(null);
        setAuthError(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [loadProfile]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg =
        error instanceof Error && error.message.includes('popup-closed')
          ? 'پنجره ورود بسته شد. لطفاً دوباره تلاش کنید.'
          : 'ورود با حساب گوگل ناموفق بود.';
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const signOut = useCallback(async () => {
    await logOut();
    setUser(null);
    setDealership(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        user,
        dealership,
        loading,
        authError,
        signIn,
        signOut,
        refreshProfile: loadProfile,
        setDealership,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
