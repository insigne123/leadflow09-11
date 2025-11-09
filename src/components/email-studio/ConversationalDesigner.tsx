'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// ⬇️ antes: import { getEnrichedLeads } from '@/lib/enriched-leads-storage';
// Usaremos el servicio canónico y fallback local
import { userDataService } from '@/lib/user-data-service';
import { getEnrichedLeads as getEnrichedLeadsLocal } from '@/lib/saved-enriched-leads-storage';

import { findReportForLead } from '@/lib/lead-research-storage';
import type { EnrichedLead } from '@/lib/types';

export default function ConversationalDesigner() {
  const [mounted, setMounted] = useState(false);
  const [allLeads, setAllLeads] = useState<EnrichedLead[]>([]);
  const [loading, setLoading] = useState(true);

  // Carga leads (Cloud → Local fallback)
  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      try {
        const cloud = await userDataService.getAll<EnrichedLead>('enrichedLeads');
        const arr = Array.isArray(cloud) ? cloud : [];
        if (alive) setAllLeads(arr);
      } catch (e) {
        console.warn('[email-studio] no se pudo leer Cloud enrichedLeads, usando local:', (e as any)?.message || e);
        const local = getEnrichedLeadsLocal();
        if (alive) setAllLeads(Array.isArray(local) ? local : []);
      } finally {
        if (alive) {
          setMounted(true);
          setLoading(false);
        }
      }
    }
    void load();
    return () => { alive = false; };
  }, []);

  // Leads de muestra: sólo los que NO tienen reporte de investigación creado
  const sampleLeads = useMemo(() => {
    if (!mounted) return [];
    const all = Array.isArray(allLeads) ? allLeads : [];
    return all
      .filter(l => !findReportForLead({
        leadId: l.id,
        companyDomain: l.companyDomain || null,
        companyName: l.companyName || null,
      }))
      .slice(0, 5);
  }, [mounted, allLeads]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Conversational Designer</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <div className="text-sm opacity-70">Cargando leads…</div>}
          {!loading && sampleLeads.length === 0 && (
            <div className="text-sm opacity-70">No hay leads candidatos.</div>
          )}
          {!loading && sampleLeads.length > 0 && (
            <ul className="list-disc pl-6">
              {sampleLeads.map((l) => (
                <li key={l.id} className="text-sm">
                  {l.fullName} — {l.companyName || l.companyDomain || 'Empresa N/D'}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Button disabled={loading || sampleLeads.length === 0}>
              Generar borradores
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
