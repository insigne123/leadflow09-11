// src/lib/user-data-service.ts
// Firestore: users/{uid}/{collection}/{doc}
'use client';
import { auth, db } from '@/lib/firebase.client';
import {
  collection, doc, getDocs, setDoc, writeBatch, serverTimestamp,
} from 'firebase/firestore';

type AnyItem = { id: string; [k: string]: any };

// Colecciones canónicas en Firestore
type Collections =
  | 'enrichedLeads'
  | 'savedOpportunities'
  | 'contactedLeads'
  | 'companyTargets'
  | 'campaigns';

// Llaves "oficiales" actuales
const LS_KEYS = {
  enrichedLeads:      'lf_enrichedLeads_v1',
  savedOpportunities: 'leadflow-saved-opportunities',
  contactedLeads:     'leadflow-contacted-leads',
  companyTargets:     'lf_companyTargets_v1',
  campaigns:          'lf_campaigns_v1',
} as const;

// Aliases legacy (por si en algunos navegadores/épocas cambió el nombre)
const LEGACY_KEYS: Record<Collections, string[]> = {
  enrichedLeads: [
    LS_KEYS.enrichedLeads,
    'leadflow-enriched-leads',
    'enrichedLeads',
  ],
  savedOpportunities: [
    LS_KEYS.savedOpportunities,
    'lf_saved_opportunities',
    'savedOpportunities',
    'leadflow-saved-leads',
  ],
  contactedLeads: [
    LS_KEYS.contactedLeads,
    'contactedLeads',
  ],
  companyTargets: [
    LS_KEYS.companyTargets,
    'companyTargets',
  ],
  campaigns: [
      LS_KEYS.campaigns,
      'campaigns'
  ]
};

// Helpers
function parseJSON<T>(raw: string | null): T[] {
  if (!raw) return [];
  try { return JSON.parse(raw) as T[]; } catch { return []; }
}

function lsKey(name: Collections) { return LS_KEYS[name]; }

async function readLocal<T>(name: Collections): Promise<T[]> {
  // Intenta todas las claves conocidas (oficial + legacy)
  const keys = LEGACY_KEYS[name];
  for (const k of keys) {
    const val = localStorage.getItem(k);
    const arr = parseJSON<T>(val);
    if (arr?.length) {
      console.log(`[LOCAL] ${name}: leído desde "${k}" -> ${arr.length} item(s).`);
      return arr;
    }
  }
  console.log(`[LOCAL] ${name}: 0 item(s).`);
  return [];
}

async function writeLocal<T>(name: Collections, items: T[]) {
  localStorage.setItem(lsKey(name), JSON.stringify(items));
}

async function listCloud<T>(name: Collections, uid: string): Promise<T[]> {
  console.log('[DEBUG] listCloud – path:', ['users', uid, name]);
  const snap = await getDocs(collection(db, 'users', uid, name));
  return snap.docs.map(d => d.data() as T);
}

async function replaceAllCloud<T extends AnyItem>(name: Collections, uid: string, items: T[]) {
  console.log('[DEBUG] replaceAllCloud – path:', ['users', uid, name], 'count:', items.length);
  const colRef = collection(db, 'users', uid, name);
  const batch = writeBatch(db);
  for (const it of items) {
    const id = (it.id || crypto.randomUUID()).toString();
    batch.set(doc(colRef, id), { ...it, id, _updatedAt: serverTimestamp() }, { merge: true });
  }
  await batch.commit();
}

async function ensureUid(): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('User not authenticated');
  return uid;
}

/** Crea/actualiza el documento padre del usuario */
async function initializeUserDocument(uid: string) {
  const userDocRef = doc(db, 'users', uid);
  await setDoc(
    userDocRef,
    { _createdAt: serverTimestamp(), _lastLogin: serverTimestamp() },
    { merge: true }
  );
}

const MIGRATION_FLAG = 'lf_migrated_v1';
const MIGRATION_UID  = 'lf_migrated_uid'; // para resetear flag si cambia de usuario en el mismo navegador

export const userDataService = {
  async getAll<T>(name: Collections): Promise<T[]> {
    const uid = auth.currentUser?.uid;
    if (uid) return await listCloud<T>(name, uid);
    return await readLocal<T>(name);
  },

  async setAll<T extends AnyItem>(name: Collections, items: T[]): Promise<void> {
    const uid = await ensureUid();
    await replaceAllCloud<T>(name, uid, items);
    await writeLocal<T>(name, items);
  },

  async upsert<T extends AnyItem>(name: Collections, item: T): Promise<void> {
    const uid = await ensureUid();
    const current = await listCloud<T>(name, uid);
    const idx = (current as AnyItem[]).findIndex(x => x.id === (item as AnyItem).id);
    const next = [...current];
    if (idx >= 0) next[idx] = { ...(current[idx] as any), ...item };
    else next.push(item);
    await replaceAllCloud<T>(name, uid, next);
    await writeLocal<T>(name, next);
  },

  /** Baja desde nube → localStorage para que la UI legacy los vea */
  async syncCloudDownToLocal() {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const names: Collections[] = ['enrichedLeads','savedOpportunities','contactedLeads','companyTargets'];
    for (const name of names) {
      const cloud = await listCloud<any>(name, uid);
      await writeLocal<any>(name, cloud);
    }
  },

  /** Sube localStorage → nube en el primer login de ese UID en ese navegador */
  async migrateLocalToCloudIfNeeded() {
    const uid = await ensureUid();

    // Si el UID cambió en este navegador, permite migrar de nuevo
    const lastUid = localStorage.getItem(MIGRATION_UID);
    if (lastUid !== uid) {
      localStorage.removeItem(MIGRATION_FLAG);
      localStorage.setItem(MIGRATION_UID, uid);
    }

    if (localStorage.getItem(MIGRATION_FLAG) === '1') {
      console.log('[MIGRATE] Ya migrado para este dispositivo/UID, skip.');
      return;
    }

    console.log('[MIGRATE] Iniciando migración local→nube. UID:', uid);
    await initializeUserDocument(uid); // <- requiere regla /users/{userId}

    const names: Collections[] = ['enrichedLeads','savedOpportunities','contactedLeads','companyTargets'];

    for (const name of names) {
      const items = await readLocal<any>(name);
      if (items.length > 0) {
        try {
          console.log(`[MIGRATE] Subiendo ${items.length} item(s) a ${name}…`);
          await replaceAllCloud<any>(name, uid, items);
        } catch (err) {
          console.error(`[MIGRATE] Error subiendo ${name}:`, err);
        }
      } else {
        console.log(`[MIGRATE] Sin datos locales para ${name}.`);
      }
    }

    localStorage.setItem(MIGRATION_FLAG, '1');
    console.log('[MIGRATE] Migración completada. UID:', uid);
  },
};