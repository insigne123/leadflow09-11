'use client';
import { userDataService, readLocalRaw } from './user-data-service';
import { USER_DATA_REGISTRY, type DatasetKey } from './user-data-registry';

const MIGRATED_FLAG = 'lf_migrated_v1';

export async function migrateLocalToCloudIfNeeded() {
  if (typeof window !== 'undefined' && localStorage.getItem(MIGRATED_FLAG) === '1') return;
  const names = Object.keys(USER_DATA_REGISTRY) as DatasetKey[];
  for (const name of names) {
    const local = readLocalRaw<any>(name);
    if (local?.length) {
      await userDataService.setAll<any>(name, local);
    }
  }
  if (typeof window !== 'undefined') localStorage.setItem(MIGRATED_FLAG, '1');
}
