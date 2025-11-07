'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const r = useRouter();

  useEffect(() => {
    if (!authReady) return;
    if (!user) r.replace('/login');
  }, [authReady, user, r]);

  if (!authReady) return <div className="p-6 text-sm text-muted-foreground">Cargando sesión…</div>;
  if (!user) return null; // redirigiendo
  return <>{children}</>;
}