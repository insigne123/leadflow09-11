'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';
import {
  type EnrichedLead,
  type LeadResearchReport,
  type StyleProfile,
} from '@/lib/types';
import { enrichedLeadsStorage } from '@/lib/enriched-leads-storage';
import { getLeadReports, findReportForLead } from '@/lib/lead-research-storage';
import { styleProfilesStorage } from '@/lib/style-profiles-storage';
import { toast } from '@/hooks/use-toast';
import { CrossReportDialog } from '@/components/reports/CrossReportDialog';

type SelectableLead = EnrichedLead & { selected: boolean };

export default function EnrichedLeadsClient() {
  const [enriched, setEnriched] = useState<SelectableLead[]>([]);
  const [reports, setReports] = useState<LeadResearchReport[]>([]);
  const [styleProfiles, setStyleProfiles] = useState<StyleProfile[]>([]);
  const [openReport, setOpenReport] = useState<LeadResearchReport | null>(null);

  // Carga inicial (cliente-side, async-safe)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await Promise.resolve(enrichedLeadsStorage.get());
        const leads = (Array.isArray(raw) ? raw : []).map((e: EnrichedLead) => ({ ...e, selected: false }));
        const patched = leads.map((l: any) => {
          if (!l.id && l.email) l.id = l.email;
          return l;
        });
        if (alive) {
          setEnriched(patched);
          setReports(getLeadReports());
          setStyleProfiles(styleProfilesStorage.list());
        }
      } catch (e) {
        console.warn('[enriched/leads] load failed:', (e as any)?.message);
        if (alive) setEnriched([]);
      }
    })();
    return () => { alive = false; };
  }, []);

  // 🔄 Refrescar si otro tab/página (compose) modifica el localStorage
  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === 'leadflow-enriched-leads') {
        enrichedLeadsStorage.get().then(raw => {
          const leads = (Array.isArray(raw) ? raw : []).map(e => ({...e, selected: false}));
          setEnriched(leads);
        });
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Referencia compuesta estable (id || email || linkedin || nombre|empresa)
  function leadRefOf(e: EnrichedLead) {
    return e.id || e.email || e.linkedinUrl || `${e.fullName}|${e.companyName || ''}`;
  }

  /** Reporte (cualquier fuente: por ref, por dominio o por nombre). */
  function hasReport(e: EnrichedLead) {
    return !!findReportForLead({
      leadId: leadRefOf(e),
      companyDomain: e.companyDomain || null,
      companyName: e.companyName || null,
    })?.cross;
  }

  function handleSelect(id: string, v: boolean) {
    setEnriched((prev) =>
      prev.map((e) => (e.id === id ? { ...e, selected: v } : e))
    );
  }

  function handleSelectAll(v: boolean) {
    setEnriched((prev) => prev.map((e) => ({ ...e, selected: v })));
  }

  const selectedCount = useMemo(() => enriched.filter((e) => e.selected).length, [enriched]);
  const allSelected = useMemo(() => selectedCount > 0 && selectedCount === enriched.length, [selectedCount, enriched]);

  async function handleRemoveSelected() {
    const remaining = enriched.filter((e) => !e.selected);
    await enrichedLeadsStorage.set(remaining);
    setEnriched(remaining);
    toast({ title: `${selectedCount} lead(s) eliminados` });
  }

  const selectedIds = useMemo(
    () => enriched.filter((e) => e.selected).map((e) => e.id),
    [enriched]
  );

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Leads Enriquecidos</CardTitle>
          <CardDescription>
            Leads con email verificado, listos para contactar. Puedes
            seleccionarlos y enviarlos a la herramienta de redacción de correos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-2 flex items-center gap-2">
            <Link href={`/contact/compose?ids=${selectedIds.join(',')}`}>
              <Button disabled={selectedCount === 0}>
                Contactar ({selectedCount})
              </Button>
            </Link>
            <Button
              variant="destructive"
              disabled={selectedCount === 0}
              onClick={handleRemoveSelected}
            >
              Eliminar ({selectedCount})
            </Button>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={(v) => handleSelectAll(Boolean(v))}
                    />
                  </TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Reporte IA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enriched.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <Checkbox
                        checked={e.selected}
                        onCheckedChange={(v) => handleSelect(e.id, Boolean(v))}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{e.fullName}</TableCell>
                    <TableCell>{e.email}</TableCell>
                    <TableCell>{e.title}</TableCell>
                    <TableCell>{e.companyName}</TableCell>
                    <TableCell>
                      {hasReport(e) && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            const r = findReportForLead({
                                leadId: leadRefOf(e),
                                companyDomain: e.companyDomain || null,
                                companyName: e.companyName || null,
                            });
                            if (r) setOpenReport(r);
                          }}
                        >
                          Ver Reporte
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialogo para el reporte IA */}
      <Dialog
        open={!!openReport}
        onOpenChange={(open) => !open && setOpenReport(null)}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Reporte de Investigación IA</DialogTitle>
          </DialogHeader>
          {openReport && <CrossReportDialog report={openReport} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
