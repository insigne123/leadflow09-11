'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';

// Importa shims NOMBRADOS (evita el error "is not a function")
import {
  migrateLocalToCloudIfNeeded,
  syncCloudDownToLocal,
} from '@/lib/user-data-service';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let alive = true;

    async function boot() {
      if (!authReady) return;
      if (!user) {
        // sin sesión: no bloquear, renderizamos children (rutas públicas/redirects)
        if (alive) setHydrated(true);
        return;
      }
      try {
        console.log('[layout] usuario autenticado:', user.uid);
        // 1) Migración local → nube (solo primera vez por UID/navegador)
        await migrateLocalToCloudIfNeeded().catch((e) =>
          console.warn('[auth] migrate fallo:', e?.message || e),
        );
        // 2) Downsync nube → local (hidrata storages para UI legacy)
        await syncCloudDownToLocal().catch((e) =>
          console.warn('[auth] downsync fallo:', e?.message || e),
        );
      } finally {
        if (alive) setHydrated(true);
      }
    }

    boot();
    return () => { alive = false; };
  }, [authReady, user]);

  // Hasta no hidratar, evita que la UI lea localStorage vacío
  if (!hydrated) {
    return <div className="p-6 text-sm opacity-70">Inicializando datos…</div>;
  }

  return <>{children}</>;
}
