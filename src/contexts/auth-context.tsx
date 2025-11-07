'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase-client';

type AuthCtx = { user: User|null; authReady: boolean; };
const Ctx = createContext<AuthCtx>({ user: null, authReady: false });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User|null>(null);
  const [authReady, setReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => { setUser(u); setReady(true); });
    return () => unsub();
  }, []);

  return <Ctx.Provider value={{ user, authReady }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);