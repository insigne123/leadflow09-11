'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode, useMemo } from 'react';
import clsx from 'clsx';

type NavItem = { href: string; label: string };

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/profile', label: 'Mi Perfil de Empresa' },
  { href: '/search', label: 'Búsqueda de Leads' },
  { href: '/opportunities', label: 'Oportunidades' },
  { href: '/campaigns', label: 'Campañas' },
  { href: '/sheet', label: 'Sheet (CRM)' },
  { href: '/saved/leads', label: 'Guardados · Leads' },
  { href: '/saved/opportunities', label: 'Guardados · Oportunidades' },
  { href: '/contacted', label: 'Leads Contactados' },
  { href: '/outlook', label: 'Conexión con Outlook' },
  { href: '/gmail', label: 'Conectar Gmail' },
  { href: '/settings/email-studio', label: 'Ajustes · Email Studio' },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const items = useMemo(() => {
    // resalta activo por prefijo (soporta subrutas)
    return NAV.map((i) => ({
      ...i,
      active:
        i.href === '/' ? pathname === i.href : pathname.startsWith(i.href),
    }));
  }, [pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-border bg-card">
          <div className="h-16 flex items-center px-5 border-b border-border">
            <div className="flex items-center gap-2">
              <Image
                src="/icon.png"
                alt="ANTON.IA Logo"
                width={32}
                height={32}
                className="rounded-full"
              />
              <span className="font-semibold tracking-wide">ANTON.IA</span>
            </div>
          </div>
          <nav className="p-2">
            {items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={clsx(
                  'block rounded-lg px-3 py-2 text-sm hover:bg-secondary',
                  i.active
                    ? 'bg-secondary text-foreground font-medium'
                    : 'text-foreground/80'
                )}
              >
                {i.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Contenido */}
        <main className="flex-1">
          {/* Topbar (solo móvil / puede ampliarse) */}
          <div className="lg:hidden sticky top-0 z-10 h-14 border-b border-border bg-background/60 backdrop-blur-sm flex items-center px-4">
            <span className="font-semibold">ANTON.IA</span>
          </div>

          <div className="p-4 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}