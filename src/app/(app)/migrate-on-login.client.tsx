'use client';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
// TODO: implementa las funciones reales en lib/user-data-service.ts
// import { migrateLocalStorageToFirestore } from '@/lib/user-data-service';

export default function MigrateOnLogin() {
  const { user, authReady } = useAuth();

  useEffect(() => {
    if (!authReady || !user) return;
    // TODO: descomentar cuando esté el servicio:
    // migrateLocalStorageToFirestore().catch(e => console.error('[migrate] error', e));
  }, [authReady, user]);

  return null;
}