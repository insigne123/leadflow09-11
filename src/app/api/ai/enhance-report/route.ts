import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { enhanceCompanyReport } = await import('@/ai/flows/enhance-company-report');
  try {
    const { rawReport, normalizedReport, companyProfile, lead } = await req.json();

    // Llama al flow de Genkit para producir JSON bien estructurado (EnhancedReport)
    const out = await enhanceCompanyReport({
      rawReport,
      normalizedReport,
      companyProfile,
      lead,
    });

    return NextResponse.json(out);
  } catch (e:any) {
    return NextResponse.json({ error: e?.message || 'AI error' }, { status: 500 });
  }
}