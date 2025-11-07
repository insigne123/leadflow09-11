'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUserAggregates } from '@/hooks/useUserAggregates';

export default function SummaryCards() {
  const { contactedCount, campaignsCount, oppsCount, loading } = useUserAggregates();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card>
        <CardHeader><CardTitle>Leads contactados</CardTitle></CardHeader>
        <CardContent className="text-3xl font-semibold">
          {loading ? '—' : contactedCount}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Campañas</CardTitle></CardHeader>
        <CardContent className="text-3xl font-semibold">
          {loading ? '—' : campaignsCount}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Oportunidades guardadas</CardTitle></CardHeader>
        <CardContent className="text-3xl font-semibold">
          {loading ? '—' : oppsCount}
        </CardContent>
      </Card>
    </div>
  );
}