'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase-client';

export default function SignupPage() {
  const r = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string|null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setErr(null);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
      r.replace('/dashboard');
    } catch (e:any) {
      setErr(e.message || 'Error al crear cuenta');
    } finally { setLoading(false); }
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold mb-4">Crear cuenta</h1>
      <form onSubmit={handleSignup} className="space-y-3">
        <input className="w-full border rounded p-2" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="w-full border rounded p-2" placeholder="Contraseña" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        {err && <p className="text-red-500 text-sm">{err}</p>}
        <button disabled={loading} className="w-full rounded bg-black text-white py-2">{loading?'Creando…':'Crear cuenta'}</button>
      </form>
      <p className="mt-3 text-sm">¿Ya tienes cuenta? <a className="underline" href="/login">Entrar</a></p>
    </div>
  );
}