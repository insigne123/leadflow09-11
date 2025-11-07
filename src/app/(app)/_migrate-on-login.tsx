'use client';
import { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { userDataService } from '@/lib/user-data-service';

export default function MigrateOnLogin() {
  const { user, authReady } = useAuth();
  const done = useRef(false);

  useEffect(() => {
    if (!authReady || !user || done.current) return;
    done.current = true;
    (async () => {
      try {
        await userDataService.migrateLocalStorageToFirestore();
        // opcional: console.info('Migración local → nube OK');
      } catch (e) {
        console.warn('[migrate] fallo', e);
      }
    })();
  }, [authReady, user]);

  return null;
}