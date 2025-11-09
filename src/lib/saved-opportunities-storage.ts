import type { JobOpportunity } from './types';
import { getAuth } from 'firebase/auth';
import { userDataService } from './user-data-service';
import { USER_DATA_REGISTRY } from './user-data-registry';

const KEY_OPPS = USER_DATA_REGISTRY.savedOpportunities.lsKey;

function getOppsLocal(): JobOpportunity[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY_OPPS);
    return raw ? (JSON.parse(raw) as JobOpportunity[]) : [];
  } catch {
    return [];
  }
}
function setOppsLocal(opps: JobOpportunity[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY_OPPS, JSON.stringify(opps));
}
async function mirrorCloud(opps: JobOpportunity[]) {
  const u = getAuth().currentUser;
  if (!u) return;
  await userDataService.setAll<JobOpportunity>('savedOpportunities', opps as any);
}

function oppKey(o: JobOpportunity) {
  const base =
    o.id?.trim() ||
    `${o.companyName || ''}|${o.title || ''}|${o.location || ''}|${o.jobUrl || ''}`;
  return base.toLowerCase();
}

export const savedOpportunitiesStorage = {
  get: getOppsLocal,

  set(opps: JobOpportunity[]) {
    setOppsLocal(opps);
    void mirrorCloud(opps);
  },

  addDedup(oppsToAdd: JobOpportunity[]) {
    const saved = getOppsLocal();
    const existing = new Set(saved.map(oppKey));

    const added: JobOpportunity[] = [];
    const duplicates: JobOpportunity[] = [];

    for (const o of oppsToAdd) {
      const k = oppKey(o);
      if (existing.has(k)) duplicates.push(o);
      else {
        saved.push(o);
        added.push(o);
        existing.add(k);
      }
    }

    setOppsLocal(saved);
    void mirrorCloud(saved);

    return {
      addedCount: added.length,
      duplicateCount: duplicates.length,
      added,
      duplicates,
    };
  },

  isSaved(o: JobOpportunity) {
    const saved = getOppsLocal();
    const k = oppKey(o);
    return saved.some((s) => oppKey(s) === k);
  },
};
