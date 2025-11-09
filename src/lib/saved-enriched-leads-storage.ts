// src/lib/saved-enriched-leads-storage.ts
// Mantén compatibilidad con imports antiguos que esperan funciones sueltas.
// Internamente delegamos al storage canónico de enriched leads.

import type { EnrichedLead } from './types';
import { enrichedLeadsStorage as canonical } from './enriched-leads-storage';

// === Reexport canónico por si en algún sitio importan el objeto ===
export const enrichedLeadsStorage = canonical;

// === Shims 100% compatibles con código legado ===
// (ej.: NextStepsWidget.tsx llama a getEnrichedLeads())

export async function getEnrichedLeads(): Promise<EnrichedLead[]> {
  return await canonical.get();
}

export async function setEnrichedLeads(items: EnrichedLead[]) {
  await canonical.set(items);
}

export async function addEnrichedLeads(items: EnrichedLead[]) {
  await canonical.addDedup(items);
}

export function findEnrichedLeadById(id: string): Promise<EnrichedLead | undefined> {
  // API canónica no expone find directo; resolvemos en cliente
  return canonical.get().then(list => list.find(x => String(x.id) === String(id)));
}

export async function removeEnrichedLeadById(id: string) {
  await canonical.removeById(id);
}

export function removeWhere(pred: (e: EnrichedLead) => boolean) {
  // Conveniencia: aplicar predicado en cliente y setear
  return canonical.get().then(async list => {
    const next = list.filter(e => !pred(e));
    await canonical.set(next);
    return list.length - next.length;
  });
}

// Default export opcional (si existiese algún import default histórico)
export default enrichedLeadsStorage;
