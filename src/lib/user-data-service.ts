// src/lib/user-data-service.ts
// Repos por-usuario en Firestore + migración desde localStorage.
// Estructura: /users/{uid}/<subcolección>/{docId}

'use client';

import { collection, doc, getFirestore, getDocs, setDoc, addDoc, updateDoc, deleteDoc, query, where, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase-client';
import type { Lead, EnrichedLead, JobOpportunity, Campaign, ContactedLead, StyleProfile, LeadResearchReport, EnrichedOppLead } from './types';

function assertUser(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('[user-data] No hay sesión');
  return uid;
}

function ucol(path: string) {
  const uid = assertUser();
  return collection(db, `users/${uid}/${path}`);
}
function udoc(path: string, id: string) {
  const uid = assertUser();
  return doc(db, `users/${uid}/${path}/${id}`);
}

// -------- Leads guardados --------
async function getSavedLeads(): Promise<Lead[]> {
  try {
    const snap = await getDocs(ucol('savedLeads'));
    return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Lead[];
  } catch (e) {
    console.warn('[user-data] getSavedLeads fallo', e);
    return [];
  }
}

async function setSavedLeads(items: Lead[]) {
  const batchOps = items.map(l => setDoc(udoc('savedLeads', l.id), { ...l, _updatedAt: serverTimestamp() }, { merge: true }));
  await Promise.all(batchOps);
}

async function addSavedLeads(items: Lead[]) {
  await setSavedLeads(items);
}

async function removeSavedLead(id: string) {
  await deleteDoc(udoc('savedLeads', id));
}

// -------- Enriched Leads --------
async function getEnrichedLeads(): Promise<EnrichedLead[]> {
  const snap = await getDocs(ucol('enrichedLeads'));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as EnrichedLead[];
}
async function setEnrichedLeads(items: EnrichedLead[]) {
  await Promise.all(items.map(l => setDoc(udoc('enrichedLeads', l.id), { ...l, _updatedAt: serverTimestamp() }, { merge: true })));
}
async function removeEnrichedLeadById(id: string) {
  await deleteDoc(udoc('enrichedLeads', id));
}

// -------- Oportunidades --------
async function getSavedOpps(): Promise<JobOpportunity[]> {
  const snap = await getDocs(ucol('savedOpps'));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as JobOpportunity[];
}
async function setSavedOpps(items: JobOpportunity[]) {
  await Promise.all(items.map(o => setDoc(udoc('savedOpps', o.id), { ...o, _updatedAt: serverTimestamp() }, { merge: true })));
}

// -------- Campañas --------
async function getCampaigns(): Promise<Campaign[]> {
  const snap = await getDocs(ucol('campaigns'));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Campaign[];
}
async function upsertCampaign(c: Campaign) {
  await setDoc(udoc('campaigns', c.id), { ...c, _updatedAt: serverTimestamp() }, { merge: true });
}
async function removeCampaign(id: string) {
  await deleteDoc(udoc('campaigns', id));
}

// -------- Contactados --------
async function getContactedLeads(): Promise<ContactedLead[]> {
  const snap = await getDocs(ucol('contactedLeads'));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as ContactedLead[];
}
async function setContactedLeads(items: ContactedLead[]) {
  await Promise.all(items.map(x => setDoc(udoc('contactedLeads', x.id), { ...x, _updatedAt: serverTimestamp() }, { merge: true })));
}
async function addContactedLeads(items: ContactedLead[]) {
  await setContactedLeads(items);
}

// -------- Style profiles --------
async function getStyleProfiles(): Promise<StyleProfile[]> {
  const snap = await getDocs(ucol('styleProfiles'));
  return snap.docs.map(d => ({ ...(d.data() as any) })) as StyleProfile[];
}
async function setStyleProfiles(items: StyleProfile[]) {
  await Promise.all(items.map(s => setDoc(udoc('styleProfiles', s.name), { ...s, _updatedAt: serverTimestamp() }, { merge: true })));
}

// -------- Enriched Opp Leads --------
async function getEnrichedOppLeads(): Promise<EnrichedOppLead[]> {
  const snap = await getDocs(ucol('enrichedOppLeads'));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as EnrichedOppLead[];
}
async function setEnrichedOppLeads(items: EnrichedOppLead[]) {
  await Promise.all(items.map(x => setDoc(udoc('enrichedOppLeads', x.id), { ...x, _updatedAt: serverTimestamp() }, { merge: true })));
}

// -------- Lead Research Reports --------
async function getLeadReports(): Promise<LeadResearchReport[]> {
  const snap = await getDocs(ucol('leadReports'));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as LeadResearchReport[];
}
async function upsertLeadReports(items: LeadResearchReport[]) {
  await Promise.all(items.map(r => setDoc(udoc('leadReports', r.id), { ...r, _updatedAt: serverTimestamp() }, { merge: true })));
}

// -------- Migración desde localStorage (primer login) --------
async function migrateLocalStorageToFirestore() {
  const uid = assertUser();
  console.info('[user-data] migrando localStorage → Firestore para', uid);

  // Cada bloque intenta leer localStorage y enviar a Firestore.
  try {
    const savedLeads = JSON.parse(localStorage.getItem('leadflow-saved-leads') || '[]');
    if (Array.isArray(savedLeads) && savedLeads.length) {
      await setSavedLeads(savedLeads);
      localStorage.removeItem('leadflow-saved-leads');
    }
  } catch (e) { console.warn('[migrate] saved-leads', (e as any)?.message); }

  try {
    const enrichedLeads = JSON.parse(localStorage.getItem('leadflow-enriched-leads') || '[]');
    if (Array.isArray(enrichedLeads) && enrichedLeads.length) {
      await setEnrichedLeads(enrichedLeads);
      localStorage.removeItem('leadflow-enriched-leads');
    }
  } catch (e) { console.warn('[migrate] enriched-leads', (e as any)?.message); }

  try {
    const opps = JSON.parse(localStorage.getItem('leadflow-saved-opportunities') || '[]');
    if (Array.isArray(opps) && opps.length) {
      await setSavedOpps(opps);
      localStorage.removeItem('leadflow-saved-opportunities');
    }
  } catch (e) { console.warn('[migrate] opps', (e as any)?.message); }

  try {
    const campaigns = JSON.parse(localStorage.getItem('leadflow-campaigns/v1') || '[]');
    if (Array.isArray(campaigns) && campaigns.length) {
      await Promise.all(campaigns.map((c: Campaign) => upsertCampaign(c)));
      localStorage.removeItem('leadflow-campaigns/v1');
    }
  } catch (e) { console.warn('[migrate] campaigns', (e as any)?.message); }

  try {
    const contactedLeads = JSON.parse(localStorage.getItem('leadflow-contacted-leads') || '[]');
    if (Array.isArray(contactedLeads) && contactedLeads.length) {
      await setContactedLeads(contactedLeads);
      localStorage.removeItem('leadflow-contacted-leads');
    }
  } catch (e) { console.warn('[migrate] contacted-leads', (e as any)?.message); }

  console.info('[user-data] migración local → nube terminada');
}

export const userDataService = {
    getSavedLeads,
    setSavedLeads,
    addSavedLeads,
    removeSavedLead,
    getEnrichedLeads,
    setEnrichedLeads,
    removeEnrichedLeadById,
    getSavedOpps,
    setSavedOpps,
    getCampaigns,
    upsertCampaign,
    removeCampaign,
    getContactedLeads,
    setContactedLeads,
    addContactedLeads,
    getStyleProfiles,
    setStyleProfiles,
    getEnrichedOppLeads,
    setEnrichedOppLeads,
    getLeadReports,
    upsertLeadReports,
    migrateLocalStorageToFirestore,
};