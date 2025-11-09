'use client';

import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';

import { userDataService } from '@/lib/user-data-service';
import { campaignsStorage, type Campaign } from '@/lib/campaigns-storage';

type Mode =
  | { kind: 'list' }
  | { kind: 'edit'; id?: string };

export default function CampaignsPage() {
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>({ kind: 'list' });
  const [items, setItems] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  // Carga inicial desde el espejo canónico (Cloud si hay uid, local si no)
  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const list = await userDataService.getAll<Campaign>('campaigns');
        const sanitized = Array.isArray(list) ? list : [];
        if (alive) setItems(sanitized);
      } catch (e: any) {
        console.warn('[campaigns] load failed:', e?.message || e);
        // Fallback local para no dejar la página en blanco si falla Cloud
        if (alive) {
          setItems(campaignsStorage.get());
          setErr('No se pudo leer campañas desde la nube. Mostrando datos locales.');
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const total = items.length;

  async function handleTogglePause(c: Campaign) {
    try {
      const next = items.map(x => x.id === c.id ? { ...x, isPaused: !x.isPaused, updatedAt: new Date().toISOString() } : x);
      setItems(next);
      // Espejo canónico
      await userDataService.setAll<Campaign>('campaigns', next);
      toast({ title: c.isPaused ? 'Campaña reanudada' : 'Campaña pausada' });
    } catch (e: any) {
      console.error('[campaigns] toggle pause failed:', e?.message || e);
      toast({ title: 'Error', description: 'No se pudo actualizar la campaña', variant: 'destructive' });
    }
  }

  async function handleRemove(id: string) {
    try {
      const next = items.filter(x => x.id !== id);
      setItems(next);
      await userDataService.setAll<Campaign>('campaigns', next);
      toast({ title: 'Campaña eliminada' });
    } catch (e: any) {
      console.error('[campaigns] remove failed:', e?.message || e);
      toast({ title: 'Error', description: 'No se pudo eliminar la campaña', variant: 'destructive' });
    }
  }

  const table = useMemo(() => {
    if (loading) {
      return (
        <Card className="mt-4">
          <CardContent className="py-10 text-sm opacity-70">Cargando campañas…</CardContent>
        </Card>
      );
    }
    if (err) {
      return (
        <Card className="mt-4">
          <CardContent className="py-3">
            <div className="text-yellow-400 text-sm mb-2">{err}</div>
            <div className="text-xs opacity-70">Reintenta refrescando la página.</div>
          </CardContent>
        </Card>
      );
    }
    if (items.length === 0) {
      return (
        <Card className="mt-4">
          <CardContent className="py-10 text-sm opacity-70">No hay campañas.</CardContent>
        </Card>
      );
    }

    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Listado</CardTitle>
          <CardDescription>Administra, pausa/reanuda, previsualiza y elimina.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Pasos</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{Array.isArray(c.steps) ? c.steps.length : 0}</TableCell>
                  <TableCell>{c.isPaused ? 'Pausada' : 'Activa'}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="secondary" size="sm" onClick={() => setMode({ kind: 'edit', id: c.id })}>
                      Editar
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleTogglePause(c)}>
                      {c.isPaused ? 'Reanudar' : 'Pausar'}
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleRemove(c.id)}>
                      Eliminar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  }, [items, loading, err]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Campañas"
        description="Crea campañas con pasos, excluye leads y previsualiza elegibles."
        actions={
          <Button onClick={() => setMode({ kind: 'edit' })}>
            + Nueva campaña
          </Button>
        }
      />
      {mode.kind === 'list' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Mis campañas</CardTitle>
                <CardDescription>Listado general</CardDescription>
              </CardHeader>
              <CardContent className="text-3xl font-semibold">{total}</CardContent>
            </Card>
          </div>
          {table}
        </>
      ) : (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>{mode.id ? 'Editar campaña' : 'Nueva campaña'}</CardTitle>
            <CardDescription>Editor básico (placeholder)</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-sm opacity-80">
              Aquí va tu editor de campaña. (TODO: conectar con tu componente de edición si ya existe).
            </div>
            <div className="space-x-2">
              <Button variant="secondary" onClick={() => setMode({ kind: 'list' })}>Cancelar</Button>
              <Button onClick={() => setMode({ kind: 'list' })}>Guardar</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
