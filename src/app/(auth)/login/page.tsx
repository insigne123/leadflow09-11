'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { auth } from '@/lib/firebase.client';
import { signOut as fbSignOut } from 'firebase/auth';

export default function LoginPage() {
  const { user, signInEmail, signInGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const r = useRouter();

  // Si ya hay sesión activa, redirige (no permitas intentar loguear encima)
  useEffect(() => {
    if (user) r.replace('/dashboard');
  }, [user, r]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      // Muy importante: invalidar cualquier sesión previa antes de probar credenciales
      if (auth.currentUser) {
        await fbSignOut(auth);
      }
      await signInEmail(email, password);
      // La redirección la hace el AuthLayout al detectar user
    } catch (e: any) {
      const msg =
        e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password'
          ? 'Email o contraseña incorrectos.'
          : e?.message || 'Error al iniciar sesión.';
      setErr(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow">
      <h1 className="text-2xl font-semibold mb-6 text-center">Iniciar Sesión</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          type="email"
          placeholder="tu@email.com"
          className="w-full rounded-md border bg-background px-3 py-2 outline-none"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          className="w-full rounded-md border bg-background px-3 py-2 outline-none"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-primary px-3 py-2 text-primary-foreground disabled:opacity-60"
        >
          {loading ? 'Ingresando…' : 'Iniciar sesión'}
        </button>
      </form>

      <div className="my-4 h-px w-full bg-border" />

      <button
        onClick={async () => {
          try {
            if (auth.currentUser) await fbSignOut(auth);
            await signInGoogle();
          } catch (e: any) {
            setErr(e?.message ?? 'No se pudo continuar con Google.');
          }
        }}
        className="w-full rounded-md border px-3 py-2 hover:bg-secondary"
      >
        Continuar con Google
      </button>

      <p className="mt-4 text-center text-sm">
        ¿No tienes cuenta?{' '}
        <Link className="text-primary underline" href="/signup">
          Regístrate
        </Link>
      </p>
    </div>
  );
}