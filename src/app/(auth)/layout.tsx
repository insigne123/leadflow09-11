'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { migrateLocalToCloudIfNeeded } from '@/lib/local-to-cloud-migrator';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const r = useRouter();

  useEffect(() => {
    (async () => {
      if (!authReady) return;
      if (user) {
        // 👉 Primera vez logueado en este navegador: migra y redirige
        await migrateLocalToCloudIfNeeded();
        r.replace('/dashboard');
      }
    })();
  }, [authReady, user, r]);

  if (!authReady || user) return null;
  return <div className="min-h-screen auth-bg grid place-items-center p-6">{children}</div>;
}