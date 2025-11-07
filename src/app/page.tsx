'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

export default function IndexPage() {
  const { user, authReady } = useAuth();
  const r = useRouter();

  useEffect(() => {
    if (!authReady) return;
    r.replace(user ? '/dashboard' : '/login');
  }, [authReady, user, r]);

  return null;
}