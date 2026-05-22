export async function getLeadInsight(leadSignal: string, company: string) {
  const response = await fetch('/api/gtm/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { signal: leadSignal, company: company } }),
  });
  if (!response.ok) throw new Error('Analysis failed');
  return response.json();
}

export async function getMarketTrends(sector: string) {
  const response = await fetch('/api/market/trends', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sector }),
  });
  if (!response.ok) throw new Error('Trend analysis failed');
  return response.json();
}
