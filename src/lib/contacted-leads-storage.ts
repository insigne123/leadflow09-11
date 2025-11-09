// src/lib/contacted-leads-storage.ts
import type { ContactedLead } from './types';
import { getAuth } from 'firebase/auth';
import { userDataService } from './user-data-service';
import { USER_DATA_REGISTRY } from './user-data-registry';

const KEY = USER_DATA_REGISTRY.contactedLeads.lsKey;

function sanitize(items: any[]): ContactedLead[] {
  return (items || []).map((x) => {
    const status = x.status === 'opened' ? 'sent' : x.status;
    const { readReceiptRequested, trackingToken, ...rest } = x || {};
    return {
      openedAt: x.openedAt || undefined,
      deliveredAt: x.deliveredAt || undefined,
      readReceiptMessageId: x.readReceiptMessageId || undefined,
      deliveryReceiptMessageId: x.deliveryReceiptMessageId || undefined,
      ...rest,
      status,
    } as ContactedLead;
  });
}

function readLocal(): ContactedLead[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return sanitize(parsed);
  } catch {
    return [];
  }
}

function writeLocal(items: ContactedLead[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(items));
}

async function writeCloudMirror(items: ContactedLead[]) {
  const u = getAuth().currentUser;
  if (!u) return;
  // usamos setAll para upsertear TODO en la colección del usuario
  await userDataService.setAll<ContactedLead>('contactedLeads', items as any);
}

export const contactedLeadsStorage = {
  get(): ContactedLead[] {
    // Lectura síncrona desde cache local (la hidratación desde Cloud se hace al iniciar sesión)
    return readLocal();
  },

  findByLeadId(leadId: string): ContactedLead | null {
    const all = readLocal();
    const id = (leadId || '').trim().toLowerCase();
    return all.find(x => (x.leadId || '').toLowerCase() === id) || null;
  },

  set(items: ContactedLead[]) {
    // Escribimos local y, si hay sesión, espejamos en Cloud (async fire and forget)
    writeLocal(items);
    void writeCloudMirror(items);
  },

  add(item: ContactedLead) {
    const all = readLocal();
    const k = (v: ContactedLead) => (v.messageId || `${v.email}|${v.subject}|${v.sentAt}`).toLowerCase();
    const seen = new Set(all.map(k));
    if (!seen.has(k(item))) {
      all.unshift({ ...item, followUpCount: 0, lastStepIdx: -1 });
      writeLocal(all);
      void writeCloudMirror(all);
    }
  },

  upsertByThreadId(threadId: string, patch: Partial<ContactedLead>) {
    const all = readLocal();
    const i = all.findIndex(x => x.threadId === threadId);
    if (i >= 0) {
      all[i] = { ...all[i], ...patch, lastUpdateAt: new Date().toISOString() };
      writeLocal(all);
      void writeCloudMirror(all);
    }
  },

  upsertByMessageId(messageId: string, patch: Partial<ContactedLead>) {
    const all = readLocal();
    const i = all.findIndex(x => x.messageId === messageId);
    if (i >= 0) {
      all[i] = { ...all[i], ...patch, lastUpdateAt: new Date().toISOString() };
      writeLocal(all);
      void writeCloudMirror(all);
    }
  },

  updateStatusByConversationId(conversationId: string, patch: Partial<ContactedLead>) {
    const all = readLocal();
    const i = all.findIndex(x => x.conversationId === conversationId);
    if (i >= 0) {
      all[i] = { ...all[i], ...patch, lastUpdateAt: new Date().toISOString() };
      writeLocal(all);
      void writeCloudMirror(all);
    }
  },

  updateStatusByThreadId(threadId: string, patch: Partial<ContactedLead>) {
    const all = readLocal();
    const i = all.findIndex(x => x.threadId === threadId);
    if (i >= 0) {
      all[i] = { ...all[i], ...patch, lastUpdateAt: new Date().toISOString() };
      writeLocal(all);
      void writeCloudMirror(all);
    }
  },

  markRepliedByConversationId(conversationId: string, replySnippet?: string) {
    this.updateStatusByConversationId(conversationId, {
      status: 'replied',
      replyPreview: replySnippet,
      repliedAt: new Date().toISOString(),
    });
  },

  markRepliedByThreadId(threadId: string, replySnippet?: string) {
    this.updateStatusByThreadId(threadId, {
      status: 'replied',
      replyPreview: replySnippet,
      repliedAt: new Date().toISOString(),
    });
  },

  markReceiptsByConversationId(conversationId: string, patch: {
    openedAt?: string; deliveredAt?: string;
    readReceiptMessageId?: string; deliveryReceiptMessageId?: string;
  }) {
    this.updateStatusByConversationId(conversationId, { ...patch });
  },

  markReceiptsByThreadId(threadId: string, patch: {
    openedAt?: string; deliveredAt?: string;
    readReceiptMessageId?: string; deliveryReceiptMessageId?: string;
  }) {
    this.updateStatusByThreadId(threadId, { ...patch });
  },

  bumpFollowupByConversationId(conversationId: string, stepIdx: number) {
    const all = readLocal();
    const i = all.findIndex(x => x.conversationId === conversationId);
    if (i >= 0) {
      const it = all[i];
      all[i] = {
        ...it,
        followUpCount: Number(it.followUpCount ?? 0) + 1,
        lastFollowUpAt: new Date().toISOString(),
        lastStepIdx: stepIdx,
        lastUpdateAt: new Date().toISOString(),
      };
      writeLocal(all);
      void writeCloudMirror(all);
    }
  },

  bumpFollowupByThreadId(threadId: string, stepIdx: number) {
    const all = readLocal();
    const i = all.findIndex(x => x.threadId === threadId);
    if (i >= 0) {
      const it = all[i];
      all[i] = {
        ...it,
        followUpCount: Number(it.followUpCount ?? 0) + 1,
        lastFollowUpAt: new Date().toISOString(),
        lastStepIdx: stepIdx,
        lastUpdateAt: new Date().toISOString(),
      };
      writeLocal(all);
      void writeCloudMirror(all);
    }
  },

  isContacted(email?: string, leadId?: string): boolean {
    const all = readLocal();
    const e = (email || '').trim().toLowerCase();
    const id = (leadId || '').trim().toLowerCase();
    return all.some(x =>
      (x.email && x.email.toLowerCase() === e && !!e) ||
      (x.leadId && x.leadId.toLowerCase() === id && !!id)
    );
  },

  removeWhere(pred: (x: ContactedLead) => boolean): number {
    const all = readLocal();
    const next = all.filter(x => !pred(x));
    writeLocal(next);
    void writeCloudMirror(next);
    return all.length - next.length;
  },
  
  // --- alias para compatibilidad con UI antigua ---
  getContactedLeads() {
    return this.get();
  },
};
