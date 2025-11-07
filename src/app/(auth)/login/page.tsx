'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase-client';

export default function LoginPage() {
  const r = useRouter();
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string|null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setErr(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      r.replace('/dashboard');
    } catch (e:any) { setErr(e.message || 'Error al iniciar sesión'); }
    finally { setLoading(false); }
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold mb-4">Iniciar sesión</h1>
      <form onSubmit={handleLogin} className="space-y-3">
        <input className="w-full border rounded p-2" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="w-full border rounded p-2" placeholder="Contraseña" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        {err && <p className="text-red-500 text-sm">{err}</p>}
        <button disabled={loading} className="w-full rounded bg-black text-white py-2">{loading?'Entrando...':'Entrar'}</button>
      </form>
      <p className="mt-3 text-sm">¿No tienes cuenta? <a className="underline" href="/signup">Crear cuenta</a></p>
    </div>
  );
}