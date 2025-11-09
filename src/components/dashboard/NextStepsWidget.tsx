'use client';

import { useEffect, useState } from 'react';
import type { EnrichedLead, LeadResearchReport } from '@/lib/types';
import { enrichedLeadsStorage } from '@/lib/enriched-leads-storage';
import { findReportForLead } from '@/lib/lead-research-storage';

// (Opcional) props mínimas si las necesitas
type NextStepsWidgetProps = {
  limit?: number;
};

type Row = {
  id: string;
  name: string;
  company: string;
  title?: string | null;
};

export default function NextStepsWidget({ limit = 5 }: NextStepsWidgetProps) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        // 🔑 Carga asíncrona desde el storage canónico
        const enrichedMaybe = await enrichedLeadsStorage.get();
        const enriched: EnrichedLead[] = Array.isArray(enrichedMaybe) ? enrichedMaybe : [];

        const ready = enriched
          .filter((lead) => {
            // No mostrar leads que ya tengan reporte de investigación
            const report = findReportForLead({
              leadId: lead.id,
              companyDomain: lead.companyDomain || null,
              companyName: lead.companyName || null,
            }) as LeadResearchReport | null;
            return !report;
          })
          .slice(0, limit) // Limitar para el widget
          .map((lead) => ({
            id: String(lead.id || ''),
            name: lead.fullName || lead.name || '(sin nombre)',
            company: lead.companyName || lead.companyDomain || '(sin empresa)',
            title: lead.title || null,
          }));

        if (!alive) return;
        setRows(ready);
      } catch (e: any) {
        console.error('[NextStepsWidget] load error', e);
        if (!alive) return;
        setError(e?.message || 'Error cargando datos');
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [limit]);

  if (loading) {
    return (
      <div className="p-4 text-sm opacity-70">
        Cargando próximos pasos…
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600">
        Error: {error}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="p-4 text-sm opacity-70">
        No hay leads pendientes de investigar. ¡Buen trabajo!
      </div>
    );
  }

  return (
    <div className="p-4">
      <h3 className="text-base font-semibold mb-2">Próximos pasos</h3>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="text-sm">
            <span className="font-medium">{r.name}</span>
            {' · '}
            <span className="opacity-80">{r.company}</span>
            {r.title ? <span className="opacity-60">{' · '}{r.title}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
