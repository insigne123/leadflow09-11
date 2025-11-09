// Registry canónico de datasets ↔ localStorage ↔ Firestore
export type DatasetKey =
  | 'enrichedLeads'
  | 'savedOpportunities'
  | 'contactedLeads'
  | 'companyTargets'
  | 'campaigns'
  | 'savedLeads'
  | 'enrichedOpportunities'
  | 'companies';

export type RegistryItem = {
  lsKey: string;
  subcollection: string;
  legacyKeys?: string[];
};

// NOTA: respeta tus llaves actuales para no perder datos
export const USER_DATA_REGISTRY: Record<DatasetKey, RegistryItem> = {
  enrichedLeads: {
    lsKey: 'lf_enrichedLeads_v1',
    subcollection: 'enrichedLeads',
    legacyKeys: ['leadflow-enriched-leads', 'enrichedLeads'],
  },
  savedOpportunities: {
    lsKey: 'leadflow-saved-opportunities',
    subcollection: 'savedOpportunities',
    legacyKeys: ['lf_saved_opportunities', 'savedOpportunities', 'leadflow-saved-leads'],
  },
  contactedLeads: {
    lsKey: 'leadflow-contacted-leads',
    subcollection: 'contactedLeads',
    legacyKeys: ['contactedLeads'],
  },
  companyTargets: {
    lsKey: 'lf_companyTargets_v1',
    subcollection: 'companyTargets',
    legacyKeys: ['companyTargets'],
  },
  campaigns: {
    lsKey: 'lf_campaigns_v1',
    subcollection: 'campaigns',
    legacyKeys: ['campaigns', 'leadflow-campaigns/v1'],
  },
  savedLeads: {
    lsKey: 'anton_ia_saved_leads',
    subcollection: 'savedLeads',
    legacyKeys: ['savedLeads', 'leadflow-saved-leads'],
  },
  enrichedOpportunities: {
    lsKey: 'anton.saved.enriched.opps.v1',
    subcollection: 'enrichedOpportunities',
    legacyKeys: ['savedEnrichedOpps'],
  },
  companies: {
    lsKey: 'lf_companies_v1',
    subcollection: 'companies',
    legacyKeys: ['companyInfo', 'organizations'],
  },
};

export function isKnownLocalKey(key: string): boolean {
  return Object.values(USER_DATA_REGISTRY).some(
    x => x.lsKey === key || (x.legacyKeys || []).includes(key),
  );
}
