export interface GTMLead {
  id: string;
  company: string;
  signal: string;
  priority: 'low' | 'medium' | 'high';
  score: number;
  reasoning: string;
}

export interface MarketTrend {
  id: string;
  title: string;
  description: string;
  impact: 'positive' | 'negative' | 'neutral';
  confidence: number;
  company?: string;
}

export interface SecurityAlert {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  details: string;
  timestamp: string;
  company?: string;
}

export interface CombinedSignalSource {
  source: string;
  type: string;
  description: string;
  score: number;
  extractedAt: string;
}

export interface FinancialReport {
  id: string;
  companyName: string;
  lastUpdate: string;
  frequency: string;
  sourcesCombined: string[];
  metrics: {
    stockTrend: 'bullish' | 'bearish' | 'neutral';
    hiringRate: string;
    regulatoryAlertLevel: 'low' | 'medium' | 'high';
    overallScore: number;
  };
  intelligenceObjects: CombinedSignalSource[];
  financialContextReasoning: string;
  recommendedAction: string;
}

export type AppView = 'landing' | 'overview' | 'gtm' | 'market' | 'security' | 'settings';

