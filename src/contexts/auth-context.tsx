'use client';

import { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { auth, googleProvider } from '@/lib/firebase.client';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { syncCloudDownToLocal } from '@/lib/user-data-service'; // <— IMPORTA ESTO

type Ctx = {
  user: User | null;
  authReady: boolean;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);

      // ↓↓↓ NUEVO: siempre que haya sesión, baja los datos Cloud → localStorage
      if (u) {
        try {
          await syncCloudDownToLocal();
        } catch (e) {
          console.warn('[auth] downsync fallo:', (e as any)?.message);
        }
      }
    });
    return () => unsub();
  }, []);

  const value = useMemo<Ctx>(() => ({
    user,
    authReady,
    async signInEmail(email, password) { await signInWithEmailAndPassword(auth, email, password); },
    async signUpEmail(email, password) { await createUserWithEmailAndPassword(auth, email, password); },
    async signInGoogle() { await signInWithPopup(auth, googleProvider); },
    async signOut() { await fbSignOut(auth); },
  }), [user, authReady]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}