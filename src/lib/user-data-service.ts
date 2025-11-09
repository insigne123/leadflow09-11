// src/lib/user-data-service.ts
// Firestore: users/{uid}/{collection}/{doc}
'use client';
import { auth, db } from '@/lib/firebase.client';
import {
  collection, doc, getDocs, setDoc, writeBatch, serverTimestamp,
} from 'firebase/firestore';
import { USER_DATA_REGISTRY, type DatasetKey, isKnownLocalKey } from './user-data-registry';

type AnyItem = { id?: string; [k: string]: any };

function parseJSON<T>(raw: string | null): T[] {
  if (!raw) return [];
  try { return JSON.parse(raw) as T[]; } catch { return []; }
}

function ensureUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('User not authenticated');
  return uid;
}

async function initializeUserDocument(uid: string) {
  const userDocRef = doc(db, 'users', uid);
  await setDoc(
    userDocRef,
    { _createdAt: serverTimestamp(), _lastLogin: serverTimestamp() },
    { merge: true }
  );
}

function readLocalByKey<T>(lsKey: string, legacy: string[] = []): T[] {
  const keys = [lsKey, ...legacy];
  for (const k of keys) {
    const val = typeof window !== 'undefined' ? localStorage.getItem(k) : null;
    const arr = parseJSON<T>(val);
    if (arr?.length) {
      console.log(`[LOCAL] leído "${k}" -> ${arr.length} item(s).`);
      return arr;
    }
  }
  return [];
}

/** Lee LOCAL crudo para un dataset (considera legacyKeys). */
export function readLocalRaw<T>(name: DatasetKey): T[] {
  const reg = USER_DATA_REGISTRY[name];
  return readLocalByKey<T>(reg.lsKey, reg.legacyKeys);
}

function writeLocal<T>(name: DatasetKey, items: T[]) {
  const reg = USER_DATA_REGISTRY[name];
  if (typeof window !== 'undefined') return;
  localStorage.setItem(reg.lsKey, JSON.stringify(items || []));
}

async function listCloud<T>(name: DatasetKey, uid: string): Promise<T[]> {
  const reg = USER_DATA_REGISTRY[name];
  const snap = await getDocs(collection(db, 'users', uid, reg.subcollection));
  return snap.docs.map(d => d.data() as T);
}

async function replaceAllCloud<T extends AnyItem>(name: DatasetKey, uid: string, items: T[]) {
  const reg = USER_DATA_REGISTRY[name];
  const colRef = collection(db, 'users', uid, reg.subcollection);
  const batch = writeBatch(db);
  for (const it of (items || [])) {
    const id = (it.id || crypto.randomUUID()).toString();
    batch.set(doc(colRef, id), { ...it, id, _updatedAt: serverTimestamp() }, { merge: true });
  }
  await batch.commit();
}

const MIGRATION_FLAG = 'lf_migrated_v1';
const MIGRATION_UID  = 'lf_migrated_uid';

export const userDataService = {
  async getAll<T>(name: DatasetKey): Promise<T[]> {
    const uid = auth.currentUser?.uid;
    if (uid) return await listCloud<T>(name, uid);
    return readLocalRaw<T>(name);
  },

  async setAll<T extends AnyItem>(name: DatasetKey, items: T[]): Promise<void> {
    const uid = ensureUid();
    await replaceAllCloud<T>(name, uid, items);
    writeLocal<T>(name, items);
  },

  async upsert<T extends AnyItem>(name: DatasetKey, item: T): Promise<void> {
    const uid = ensureUid();
    const current = await listCloud<T>(name, uid);
    const idx = (current as AnyItem[]).findIndex(x => String(x.id) === String((item as AnyItem).id));
    const next = [...current];
    if (idx >= 0) next[idx] = { ...(current[idx] as any), ...item };
    else next.push(item);
    await replaceAllCloud<T>(name, uid, next as any);
    writeLocal<T>(name, next as any);
  },

  /** Baja desde nube → localStorage para que la UI legacy los vea */
  async syncCloudDownToLocal() {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    await initializeUserDocument(uid);

    // 🔁 Sincroniza TODAS las colecciones conocidas
    const names = Object.keys(USER_DATA_REGISTRY) as DatasetKey[];
    for (const name of names) {
      const cloud = await listCloud<any>(name, uid);
      writeLocal<any>(name, cloud);
      console.log(`[SYNC] ${name}: ${cloud.length} item(s) Firestore → local`);
    }
  },

  /** Sube localStorage → nube en el primer login de ese UID en ese navegador */
  async migrateLocalToCloudIfNeeded() {
    const uid = ensureUid();

    // Si el UID cambió en este navegador, permite migrar de nuevo
    const lastUid = typeof window !== 'undefined' ? localStorage.getItem(MIGRATION_UID) : null;
    if (typeof window !== 'undefined' && lastUid !== uid) {
      localStorage.removeItem(MIGRATION_FLAG);
      localStorage.setItem(MIGRATION_UID, uid);
    }

    if (typeof window !== 'undefined' && localStorage.getItem(MIGRATION_FLAG) === '1') {
      console.log('[MIGRATE] Ya migrado para este dispositivo/UID, skip.');
      return;
    }

    console.log('[MIGRATE] Iniciando migración local→nube. UID:', uid);
    await initializeUserDocument(uid);

    // Warn si hay claves "sheets" u otras no registradas
    if (typeof window !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) as string;
        if (!isKnownLocalKey(k) && /sheet/i.test(k)) {
          console.warn('[MIGRATE] Clave local desconocida ignorada (posible origen bug):', k);
        }
      }
    }

    // Sube TODAS las colecciones conocidas
    const names = Object.keys(USER_DATA_REGISTRY) as DatasetKey[];
    for (const name of names) {
      const items = readLocalRaw<any>(name);
      if (items.length > 0) {
        try {
          console.log(`[MIGRATE] ${name}: subiendo ${items.length} item(s)…`);
          await replaceAllCloud<any>(name, uid, items);
        } catch (err)          console.error(`[MIGRATE] error subiendo ${name}:`, err);
        }
      } else {
        console.log(`[MIGRATE] ${name}: sin datos locales.`);
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(MIGRATION_FLAG, '1');
    }
    console.log('[MIGRATE] Migración completada. UID:', uid);
  },
};

// -------------------------------
// 🔁 Shims de compatibilidad (legacy)
// -------------------------------
// 1) Como EXPORTS NOMBRADOS (import { getEnrichedLeads } from './user-data-service')
export async function getEnrichedLeads<T = any>() {
  return await userDataService.getAll<T>('enrichedLeads');
}
export async function getContactedLeads<T = any>() {
  return await userDataService.getAll<T>('contactedLeads');
}
export async function getSavedOpportunities<T = any>() {
  return await userDataService.getAll<T>('savedOpportunities');
}
export async function getCompanyTargets<T = any>() {
  return await userDataService.getAll<T>('companyTargets');
}
export async function getCampaigns<T = any>() {
  return await userDataService.getAll<T>('campaigns');
}
export async function getSavedOpps<T = any>() {
  return await userDataService.getAll<T>('savedOpportunities');
}

// 🔹 NUEVO: shims nombrados para layout y vistas legacy
export async function syncCloudDownToLocal() {
  return await userDataService.syncCloudDownToLocal();
}
export async function migrateLocalToCloudIfNeeded() {
  return await userDataService.migrateLocalToCloudIfNeeded();
}

// 2) Aliases para posibles typos/historias (visto en consola: getEnrichedleads)
export const getEnrichedleads = getEnrichedLeads;

// 3) Como MÉTODOS dentro del objeto (import * as cloud from './user-data-service'; cloud.userDataService.getContactedLeads())
(userDataService as any).getEnrichedLeads = getEnrichedLeads;
(userDataService as any).getContactedLeads = getContactedLeads;
(userDataService as any).getSavedOpportunities = getSavedOpportunities;
(userDataService as any).getSavedOpps = getSavedOpps;
(userDataService as any).getCompanyTargets = getCompanyTargets;
(userDataService as any).getCampaigns = getCampaigns;
// 🔹 Alias en el objeto por si lo llaman como método
(userDataService as any).syncCloudDownToLocal = userDataService.syncCloudDownToLocal;
(userDataService as any).migrateLocalToCloudIfNeeded = userDataService.migrateLocalToCloudIfNeeded;
