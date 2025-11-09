// src/lib/enriched-leads-storage.ts
import type { EnrichedLead } from './types';
import { v4 as uuidv4 } from 'uuid';
import { getAuth } from 'firebase/auth';
import { userDataService } from './user-data-service';
import { USER_DATA_REGISTRY } from './user-data-registry';

const LS_KEY = USER_DATA_REGISTRY.enrichedLeads.lsKey;

function isBrowser() { return typeof window !== 'undefined'; }

function parseAll(): EnrichedLead[] {
  if (!isBrowser()) return [];
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; }
}

function sanitize(items: any[]): EnrichedLead[] {
  return (items || []).filter(i => i && typeof i === 'object' && (i.email || i.fullName));
}

function keyOf(l: EnrichedLead) {
  const base =
    l.id?.trim() ||
    (l.email?.trim() || '') ||
    `${l.fullName || ''}|${l.companyDomain || l.companyName || ''}|${l.title || ''}`;
  return (base || '').toLowerCase();
}

export const enrichedLeadsStorage = {
  async get(): Promise<EnrichedLead[]> {
    const u = getAuth().currentUser;
    if (u) {
      // La hidratación la hace syncCloudDownToLocal; leemos local por performance
      return sanitize(parseAll());
    }
    return sanitize(parseAll());
  },
  async set(items: EnrichedLead[]) {
    if (!isBrowser()) return;
    localStorage.setItem(LS_KEY, JSON.stringify(items || []));
    const u = getAuth().currentUser;
    if (u) {
      // espejo cloud (fire-and-forget)
      userDataService.setAll<EnrichedLead>('enrichedLeads', items as any).catch(err =>
        console.error('[enrichedLeadsStorage] cloud mirror error', err),
      );
    }
  },
  async addDedup(newOnes: EnrichedLead[]) {
    const cur = (await this.get()).map(l => ({ ...l, id: l.id || uuidv4() }));
    const seen = new Set(cur.map(keyOf));
    const added: EnrichedLead[] = [];
    const dups: EnrichedLead[] = [];

    for (const raw of newOnes) {
      const l = { ...raw, id: raw.id || uuidv4() };
      const k = keyOf(l);
      if (!k || seen.has(k)) { dups.push(l); continue; }
      cur.unshift(l);
      seen.add(k);
      added.push(l);
    }
    await this.set(cur);
    return { addedCount: added.length, duplicateCount: dups.length, added, duplicates: dups };
  },
  async isSaved(l: EnrichedLead) {
    const all = await this.get();
    const k = keyOf(l);
    return all.some(x => keyOf(x) === k);
  },
  async removeById(id: string) {
    const items = (await this.get()).filter(l => String(l.id) !== String(id));
    await this.set(items);
    return { removed: true, remaining: items.length };
  },
};
