'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase.client';
import { signOut } from 'firebase/auth';

export default function LogoutPage() {
  const r = useRouter();
  useEffect(() => {
    (async () => {
      try {
        await signOut(auth);
      } finally {
        r.replace('/login');
      }
    })();
  }, [r]);
  return null;
}