import { GTMLead, MarketTrend, SecurityAlert } from './types';

export const MOCK_GTM_LEADS: GTMLead[] = [
  {
    id: '1',
    company: 'NeuralSync AI',
    signal: 'Tech stack expansion into Vector DBs',
    priority: 'high',
    score: 94,
    reasoning: 'Signal detected via recent job postings for Senior Pinecone Engineers and GraphQL expansion.'
  },
  {
    id: '2',
    company: 'QuantumFlow Robotics',
    signal: 'Series C funding announcement ($85M)',
    priority: 'high',
    score: 88,
    reasoning: 'Increased budget availability and expansion into European markets.'
  },
  {
    id: '3',
    company: 'SecureLayer Inc',
    signal: 'Competitor vendor dissatisfaction',
    priority: 'medium',
    score: 72,
    reasoning: 'Social listening indicates growing frustration with current MSSP pricing delays.'
  }
];

export const MOCK_MARKET_TRENDS: MarketTrend[] = [
  {
    id: '1',
    title: 'Precision AI Pricing',
    description: 'B2B SaaS shifting from seat-based to token-consumption-based models.',
    impact: 'neutral',
    confidence: 0.92,
    company: 'NeuralSync AI'
  },
  {
    id: '2',
    title: 'Edge Computing Surge',
    description: 'Demand for localized data processing in manufacturing sectors.',
    impact: 'positive',
    confidence: 0.85,
    company: 'QuantumFlow Robotics'
  }
];

export const MOCK_SECURITY_ALERTS: SecurityAlert[] = [
  {
    id: '1',
    type: 'Data Leak Detect',
    severity: 'high',
    details: 'Potential credential dump on deep-web forums matching @company.com patterns.',
    timestamp: new Date().toISOString(),
    company: 'SecureLayer Inc'
  },
  {
    id: '2',
    type: 'Reg Alert',
    severity: 'medium',
    details: 'New GDPR-2 amendment passed regarding AI-driven automated decision making.',
    timestamp: new Date().toISOString(),
    company: 'NeuralSync AI'
  }
];
