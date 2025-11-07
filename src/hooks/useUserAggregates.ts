'use client';

import { useEffect, useState } from 'react';
import { userDataService } from '@/lib/user-data-service';
import { contactedLeadsStorage } from '@/lib/contacted-leads-storage';
import { campaignsStorage } from '@/lib/campaigns-storage';
import { savedOpportunitiesStorage } from '@/lib/saved-opportunities-storage';
import type { ContactedLead, Campaign, JobOpportunity } from '@/lib/types';

type Aggregates = {
  contactedCount: number;
  campaignsCount: number;
  oppsCount: number;
  loading: boolean;
  error?: string;
};

export function useUserAggregates(): Aggregates {
  const [state, setState] = useState<Aggregates>({
    contactedCount: 0,
    campaignsCount: 0,
    oppsCount: 0,
    loading: true,
  });

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        // 1) Camino “nube” (asíncrono, por usuario)
        const [contacted, campaigns, opps] = await Promise.all([
          userDataService.getContactedLeads(), // ContactedLead[]
          userDataService.getCampaigns(),      // Campaign[]
          userDataService.getSavedOpps(),      // JobOpportunity[]
        ]);

        if (!alive) return;
        setState({
          contactedCount: contacted.length,
          campaignsCount: campaigns.length,
          oppsCount: opps.length,
          loading: false,
        });
      } catch (e: any) {
        console.warn('[dashboard] fallback localStorage en uso. Motivo:', e?.message || e);

        // 2) Fallback local (si no hay sesión o falla el fetch)
        const contacted = contactedLeadsStorage.get();
        const campaigns = campaignsStorage.get();
        const opps = savedOpportunitiesStorage.get();

        if (!alive) return;
        setState({
          contactedCount: contacted.length,
          campaignsCount: campaigns.length,
          oppsCount: opps.length,
          loading: false,
          error: String(e?.message || e),
        });
      }
    })();

    return () => { alive = false; };
  }, []);

  return state;
}