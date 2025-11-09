'use client';
import { userDataService } from './user-data-service';
import { readLocalRaw } from './user-data-service';

const MIGRATED_FLAG = 'lf_migrated_v1';

export async function migrateLocalToCloudIfNeeded() {
  if (localStorage.getItem(MIGRATED_FLAG) === '1') return;

  const names = [
    'enrichedLeads',
    'savedOpportunities',
    'contactedLeads',
    'companyTargets',
  ] as const;

  // 🔑 Importante: siempre leemos LOCAL crudo para la primera subida
  for (const name of names) {
    const local = await readLocalRaw<any>(name);
    if (local?.length) {
      await userDataService.setAll<any>(name, local); // sube a Cloud y deja espejo local
    }
  }
  localStorage.setItem(MIGRATED_FLAG, '1');
}