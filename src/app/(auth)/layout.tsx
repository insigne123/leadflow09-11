'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const r = useRouter();

  useEffect(() => {
    if (!authReady) return;
    if (user) r.replace('/dashboard');
  }, [authReady, user, r]);

  if (!authReady || user) return null;
  return <div className="min-h-screen grid place-items-center p-6">{children}</div>;
}