// src/lib/enriched-leads-storage.ts
import type { EnrichedLead } from './types';
import { v4 as uuidv4 } from 'uuid';
import { getAuth } from 'firebase/auth';
import * as cloud from './user-data-service';

const KEY = 'leadflow-enriched-leads';

function isBrowser() {
    return typeof window !== 'undefined';
}

function parseAll(): EnrichedLead[] {
    try {
        return JSON.parse(localStorage.getItem(KEY) || '[]');
    } catch {
        return [];
    }
}

function sanitize(items: any[]): EnrichedLead[] {
    return items.filter(i => i && typeof i === 'object' && (i.email || i.fullName));
}

export function getEnrichedLeads(): EnrichedLead[] {
  if (!isBrowser()) return [];
  if (getAuth().currentUser) {
    throw new Error('[enriched-leads] usa user-data-service.getEnrichedLeads() (async) cuando hay sesión');
  }
  const parsed = parseAll();
  const sanitized = sanitize(parsed);
  return sanitized;
}

export function setEnrichedLeads(items: EnrichedLead[]) {
  if (!isBrowser()) return;
  if (getAuth().currentUser) {
    console.warn('[enriched-leads] set(): sesión activa → usa user-data-service.setEnrichedLeads() async');
    return;
  }
  localStorage.setItem(KEY, JSON.stringify(items));
}

// The rest of the functions in the original file seem to be refactored into the object structure below.
// I will keep the old structure and apply the changes to the get/set functions.

const enrichedLeadsStorage = {
  get: getEnrichedLeads,
  set: setEnrichedLeads,
  addDedup(newOnes: EnrichedLead[]) {
    const cur = getEnrichedLeads().map(l => ({ ...l, id: l.id || uuidv4() }));
    const seen = new Set(cur.map(keyOf));
    const added: EnrichedLead[] = [];
    const dups: EnrichedLead[] = [];

    for (const raw of newOnes) {
      const l = { ...raw, id: raw.id || uuidv4() };
      const k = keyOf(l);
      if (!k || seen.has(k)) { dups.push(l); continue; }
      cur.push(l);
      seen.add(k);
      added.push(l);
    }
    setEnrichedLeads(cur);
    return { addedCount: added.length, duplicateCount: dups.length, added, duplicates: dups };
  },
  isSaved(l: EnrichedLead) {
    return getEnrichedLeads().some(x => keyOf(x) === keyOf(l));
  },
  removeById(id: string) {
    const items = getEnrichedLeads().filter(l => l.id !== id);
    setEnrichedLeads(items);
    return { removed: true, remaining: items.length };
  }
};

function keyOf(l: EnrichedLead) {
  const base =
    l.id?.trim() ||
    (l.email?.trim() || '') ||
    `${l.fullName || ''}|${l.companyDomain || l.companyName || ''}|${l.title || ''}`;
  return base.toLowerCase();
}
