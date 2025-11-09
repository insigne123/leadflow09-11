// src/app/(app)/layout.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

// Shims nombrados del data service
import {
  migrateLocalToCloudIfNeeded,
  syncCloudDownToLocal,
} from '@/lib/user-data-service';

// Ajusta la ruta si tu AppShell está en otro lugar (p. ej. '@/components/app-shell')
import AppShell from '@/components/AppShell';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let alive = true;

    async function boot() {
      if (!authReady) return;

      if (!user) {
        try {
          router.replace('/login');
        } finally {
          if (alive) setHydrated(true);
        }
        return;
      }

      try {
        await migrateLocalToCloudIfNeeded().catch((e) =>
          console.warn('[auth] migrate fallo:', e?.message || e),
        );
        await syncCloudDownToLocal().catch((e) =>
          console.warn('[auth] downsync fallo:', e?.message || e),
        );
      } finally {
        if (alive) setHydrated(true);
      }
    }

    void boot();
    return () => {
      alive = false;
    };
    // Mantener tamaño/orden CONSTANTE de deps para evitar warning de Fast Refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  if (!hydrated) {
    return <div className="p-6 text-sm opacity-70">Inicializando datos…</div>;
  }

  if (user) {
    return <AppShell>{children}</AppShell>;
  }

  // Fallback mínimo sin sesión (normalmente se redirige arriba)
  return <>{children}</>;
}
