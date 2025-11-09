'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { userDataService } from '@/lib/user-data-service';
import { auth } from '@/lib/firebase.client';
import AppShell from '@/components/AppShell';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // 🔹 Función principal de sincronización
    const syncUserData = async (uid: string) => {
      try {
        console.log(`[SYNC] Iniciando migración para UID: ${uid}`);

        // Subir datos locales si no están en la nube
        await userDataService.migrateLocalToCloudIfNeeded();

        // Descargar datos desde la nube al localStorage
        await userDataService.syncCloudDownToLocal();

        console.log('[SYNC] Sincronización completada');
      } catch (err) {
        console.error('[SYNC] Error en sincronización:', err);
      } finally {
        setHydrated(true);
      }
    };

    if (!authReady) return;

    // 🔹 Si no hay usuario autenticado, redirige al login
    if (!user) {
      router.replace('/login');
      return;
    }

    // 🔹 Esperar a que Firebase Auth tenga un usuario listo
    const unsubscribe = auth.onAuthStateChanged((u) => {
      if (u?.uid) {
        console.log('[SYNC] Usuario autenticado:', u.uid);
        syncUserData(u.uid);
        unsubscribe();
      }
    });

    return unsubscribe;
  }, [authReady, user, router]);

  if (!authReady || !user || !hydrated) return null;

  return <AppShell>{children}</AppShell>;
}