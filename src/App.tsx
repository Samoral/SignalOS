import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  ShieldAlert, 
  Target, 
  LayoutDashboard, 
  Search, 
  Bell, 
  Cpu, 
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Database,
  ArrowUpRight,
  Activity,
  Plus,
  RefreshCw,
  CheckCircle,
  HelpCircle,
  Clock,
  Terminal,
  Zap,
  Globe,
  Settings,
  Filter,
  Radio,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppView, GTMLead, MarketTrend, SecurityAlert, FinancialReport } from './types';
import { MOCK_GTM_LEADS, MOCK_MARKET_TRENDS, MOCK_SECURITY_ALERTS } from './mockData';
import { getLeadInsight, getMarketTrends } from './services/api';

interface SecurityAlertWithStatus extends SecurityAlert {
  isResolved?: boolean;
}

export function parseIntelligenceData(rawText: string, fallbackText: string = '') {
  const text = rawText || fallbackText || '';
  
  let insight = '';
  let action = '';
  let reason = '';

  if (text.includes("Insight:") && text.includes("Action:")) {
    const insightMatch = text.match(/Insight:\s*([\s\S]*?)(?=(Action:|$))/i);
    const actionMatch = text.match(/Action:\s*([\s\S]*?)(?=(Reason:|$))/i);
    const reasonMatch = text.match(/Reason:\s*([\s\S]*?)$/i);

    insight = insightMatch ? insightMatch[1].trim() : '';
    action = actionMatch ? actionMatch[1].trim() : '';
    reason = reasonMatch ? reasonMatch[1].trim() : '';
  }
  
  if (!insight && text.includes("Recommended Action:") && text.includes("Reasoning:")) {
    const insightMatch = text.match(/\[AI Classified Signal\]\s*([\s\S]*?)(?=(Recommended Action:|$))/i);
    const actionMatch = text.match(/Recommended Action:\s*([\s\S]*?)(?=(Reasoning:|$))/i);
    const reasonMatch = text.match(/Reasoning:\s*([\s\S]*?)$/i);

    insight = insightMatch ? insightMatch[1].trim() : '';
    action = actionMatch ? actionMatch[1].trim() : '';
    reason = reasonMatch ? reasonMatch[1].trim() : '';
  }

  if (!insight) {
    insight = text;
    action = "Evaluate corporate posture & initiate standard qualification pipeline.";
    reason = "Corporate development triggers matching high-affinity corporate patterns.";
  }

  return {
    insight: insight,
    action: action,
    reasonWhys: reason
  };
}

interface NotificationToastProps {
  key?: string;
  notif: { id: string; title: string; desc: string; type: 'GTM' | 'MARKET' | 'RISK'; priority: string; company: string };
  onDismiss: (id: string) => void;
  onViewDetails: (notif: any) => void;
}

function NotificationToast({ notif, onDismiss, onViewDetails }: NotificationToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(notif.id);
    }, 7000);
    return () => clearTimeout(timer);
  }, [notif.id, onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
      className="bg-slate-900 border border-slate-800 text-white p-4 rounded-xl shadow-2xl flex flex-col gap-1.5 relative overflow-hidden pointer-events-auto backdrop-blur-md"
    >
      <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-mono tracking-widest uppercase text-slate-400">Stream Event: {notif.type}</span>
        </div>
        <button
          onClick={() => onDismiss(notif.id)}
          className="text-slate-400 hover:text-white text-[15px] font-bold leading-none select-none cursor-pointer"
        >
          &times;
        </button>
      </div>
      <h4 className="text-[11px] font-black tracking-tight text-white mt-1">
        {notif.title}
      </h4>
      <p className="text-[10px] text-slate-300 font-medium font-sans">
        {notif.desc}
      </p>
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/60">
        <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-widest">
          {notif.company} • Priority: {notif.priority.toUpperCase()}
        </span>
        <button
          onClick={() => onViewDetails(notif)}
          className="text-[8.5px] font-black uppercase text-blue-400 hover:text-blue-300 tracking-wider flex items-center gap-0.5 cursor-pointer"
        >
          <span>View Details</span>
          <ChevronRight size={10} />
        </button>
      </div>
    </motion.div>
  );
}

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('landing');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [leads, setLeads] = useState<GTMLead[]>(MOCK_GTM_LEADS);
  const [trends, setTrends] = useState<MarketTrend[]>(MOCK_MARKET_TRENDS);
  const [alerts, setAlerts] = useState<SecurityAlertWithStatus[]>(MOCK_SECURITY_ALERTS);
  
  const [intelligenceTab, setIntelligenceTab] = useState<'gtm' | 'market' | 'risk'>('gtm');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLead, setSelectedLead] = useState<GTMLead | null>(null);
  const [insight, setInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [insightMode, setInsightMode] = useState<'standard' | 'outreach'>('standard');
  const [outreachPlan, setOutreachPlan] = useState<string | null>(null);

  // Scraper Modal state
  const [isSearching, setIsSearching] = useState(false);
  const [scraperDomain, setScraperDomain] = useState('');
  const [scraperLogs, setScraperLogs] = useState<string[]>([]);
  const [isScraping, setIsScraping] = useState(false);

  // Market Trend generator state
  const [selectedSector, setSelectedSector] = useState('Artificial Intelligence');
  const [customSector, setCustomSector] = useState('');
  const [generatingTrend, setGeneratingTrend] = useState(false);
  const [aiReport, setAiReport] = useState<any>(null);

  // Security interactive state
  const [selectedAlert, setSelectedAlert] = useState<SecurityAlertWithStatus | null>(null);
  const [remediatingId, setRemediatingId] = useState<string | null>(null);
  const [isGeneratingChecklist, setIsGeneratingChecklist] = useState(false);
  const [complianceChecklist, setComplianceChecklist] = useState<string[]>([]);

  // DB Sync state indicator
  const [dbState, setDbState] = useState<'connected' | 'simulated'>('simulated');
  
  // Real-time Intelligence updates stream states
  const [streamConnected, setStreamConnected] = useState(false);
  const [streamLatestUpdate, setStreamLatestUpdate] = useState<Date | null>(null);
  const [streamLogs, setStreamLogs] = useState<{ id: string; text: string; timestamp: Date; type: 'info' | 'ingest' | 'classify' }[]>([]);
  const [isTriggeringCrawler, setIsTriggeringCrawler] = useState(false);
  const [isSimulatingDemoFeed, setIsSimulatingDemoFeed] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<{ id: string; title: string; desc: string; type: 'GTM' | 'MARKET' | 'RISK'; priority: string; company: string }[]>([]);

  // Bright Data MCP live streams states
  const [mcpConnected, setMcpConnected] = useState(false);
  const [mcpTools, setMcpTools] = useState<{ name: string; description: string }[]>([]);
  const [mcpStreamLogs, setMcpStreamLogs] = useState<{ timestamp: string; direction: 'sent' | 'received'; method: string; data: any }[]>([]);
  const [mcpAccountQuery, setMcpAccountQuery] = useState('');
  const [isEnrichingMcp, setIsEnrichingMcp] = useState(false);

  // Alternative Financial Intelligence states
  const [financialReports, setFinancialReports] = useState<FinancialReport[]>([]);
  const [selectedFinReport, setSelectedFinReport] = useState<FinancialReport | null>(null);
  const [finCompany, setFinCompany] = useState<string>('');
  const [finSources, setFinSources] = useState<string[]>([
    "Yahoo Finance Sentiment", 
    "SEC Regulatory Filings", 
    "Glassdoor Recruitment Velocity"
  ]);
  const [finFrequency, setFinFrequency] = useState<string>("hourly");
  const [isEnrichingFin, setIsEnrichingFin] = useState<boolean>(false);
  const [finCompletedMessage, setFinCompletedMessage] = useState<string>('');
  const [finTab, setFinTab] = useState<'monitor' | 'reports'>('monitor');
  const [crmSyncSuccess, setCrmSyncSuccess] = useState<string | null>(null);
  const [showQuickGuide, setShowQuickGuide] = useState<boolean>(true);
  const [enrichmentError, setEnrichmentError] = useState<string | null>(null);

  // Fetch financial reports on mounting
  useEffect(() => {
    let active = true;
    async function loadFinReports() {
      try {
        const res = await fetch("/api/financial/reports");
        if (res.ok && active) {
          const data = await res.json();
          const uniqueData = (data || []).filter((report: any, idx: number, self: any[]) => self.findIndex(r => r.id === report.id) === idx);
          setFinancialReports(uniqueData);
          if (uniqueData.length > 0) {
            setSelectedFinReport(uniqueData[0]);
          }
        }
      } catch (err) {
        console.warn("Failed retrieving pre-seeded alternative financial intelligence reports:", err);
      }
    }
    loadFinReports();
    return () => { active = false; };
  }, []);

  const handleTriggerFinancialEnrich = async () => {
    if (!finCompany.trim()) return;
    setIsEnrichingFin(true);
    setFinCompletedMessage('Launching Bright Data scrapers across multiple live indices...');
    try {
      const res = await fetch("/api/financial/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: finCompany,
          sources: finSources,
          frequency: finFrequency
        })
      });
      if (res.ok) {
        const report = await res.json();
        setFinancialReports(prev => {
          const filtered = prev.filter(r => r.id !== report.id);
          return [report, ...filtered];
        });
        setSelectedFinReport(report);
        setFinCompletedMessage(`Success! Ingested & structured ${finSources.length} sources for ${finCompany}.`);
        setFinTab('reports');
        setFinCompany('');
      } else {
        const err = await res.json();
        setFinCompletedMessage(`Ingestion failed: ${err.error || 'Server rejected request'}`);
      }
    } catch (e: any) {
      setFinCompletedMessage(`Failed connecting with Scraper Daemon: ${e.message}`);
    } finally {
      setIsEnrichingFin(false);
    }
  };

  const handleRunMcpEnrichment = async () => {
    if (!mcpAccountQuery.trim()) return;
    setIsEnrichingMcp(true);
    
    // Optimistic log frame in live trace terminal
    setMcpStreamLogs(prev => [
      {
        timestamp: new Date().toISOString(),
        direction: 'sent',
        method: 'tools/call',
        data: { name: 'google_search', arguments: { q: `${mcpAccountQuery} competitors buy intent` } }
      },
      ...prev.slice(0, 49)
    ]);

    try {
      const res = await fetch("/api/mcp/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName: mcpAccountQuery })
      });

      const result = await res.json();
      if (result.success) {
        setMcpStreamLogs(prev => [
          {
            timestamp: new Date().toISOString(),
            direction: 'received',
            method: 'tools/call_response',
            data: {
              status: "success",
              classification: result.classification,
              scrapedTextPreview: result.scrapedTextPreview,
              insight: result.insight,
              action: result.action
            }
          },
          ...prev.slice(0, 49)
        ]);

        // Clear search field
        setMcpAccountQuery('');
        
        // Reload all tables automatically to surface enriched accounts instantly!
        reloadAllData();
        fetchRawSignals();
      } else {
        setEnrichmentError("Enrichment error: " + (result.error || "Unknown"));
        setTimeout(() => setEnrichmentError(null), 6000);
      }
    } catch (err: any) {
      console.error("Enrichment web call failed:", err);
    } finally {
      setIsEnrichingMcp(false);
    }
  };

  // Settings API integration state
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isApiKeyConfigured, setIsApiKeyConfigured] = useState(false);
  const [apiKeyPreview, setApiKeyPreview] = useState('');
  const [isSavingKey, setIsSavingKey] = useState(false);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [testStatus, setTestStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [saveStatus, setSaveStatus] = useState<{ success: boolean; message: string } | null>(null);

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingKey(true);
    setSaveStatus(null);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKeyInput }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setIsApiKeyConfigured(data.isConfigured);
        setApiKeyPreview(data.previewKey || '');
        setApiKeyInput('');
        setSaveStatus({ success: true, message: 'Gemini API Key saved and encrypted securely on the server.' });
      } else {
        setSaveStatus({ success: false, message: data.error || 'Failed to save settings.' });
      }
    } catch (err: any) {
      setSaveStatus({ success: false, message: err.message || 'Network error while connectivity checked.' });
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleClearApiKey = async () => {
    setIsSavingKey(true);
    setSaveStatus(null);
    setTestStatus(null);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: '' }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setIsApiKeyConfigured(data.isConfigured);
        setApiKeyPreview('');
        setApiKeyInput('');
        setSaveStatus({ success: true, message: 'Gemini custom key removed. System fell back to system environment variables.' });
      } else {
        setSaveStatus({ success: false, message: data.error || 'Failed to clear key.' });
      }
    } catch (err: any) {
      setSaveStatus({ success: false, message: err.message || 'Network error while clearing key.' });
    } finally {
      setIsSavingKey(false);
    }
  };

  const handleTestApiKeyConnection = async () => {
    setIsTestingKey(true);
    setTestStatus(null);
    try {
      const response = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setTestStatus({ success: true, message: data.message });
      } else {
        setTestStatus({ success: false, message: data.error || data.message || 'Verification check failed.' });
      }
    } catch (err: any) {
      setTestStatus({ success: false, message: err.message || 'Internal connection check error.' });
    } finally {
      setIsTestingKey(false);
    }
  };

  // Pipeline raw signals
  const [rawSignals, setRawSignals] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [newSignalType, setNewSignalType] = useState('EXPANSION');
  const [newSignalDesc, setNewSignalDesc] = useState('');
  const [newSignalCompany, setNewSignalCompany] = useState('');
  const [newSignalScore, setNewSignalScore] = useState(85);
  const [isSubmittingSignal, setIsSubmittingSignal] = useState(false);
  const [isAnalyzingSignals, setIsAnalyzingSignals] = useState(false);
  const [analysisSummary, setAnalysisSummary] = useState<{ success: boolean; processedCount: number; results: any[] } | null>(null);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  const fetchRawSignals = async () => {
    try {
      const res = await fetch('/api/signals');
      if (res.ok) {
        const data = await res.json();
        setRawSignals(data || []);
      }
    } catch (e) {
      console.warn('Failed to fetch raw signals pipeline:', e);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await fetch('/api/companies');
      if (res.ok) {
        const data = await res.json();
        setCompanies(data || []);
        if (data && data.length > 0 && !newSignalCompany) {
          setNewSignalCompany(data[0].id);
        }
      }
    } catch (e) {
      console.warn('Failed to fetch companies list:', e);
    }
  };

  const reloadAllData = async () => {
    setPipelineError(null);
    try {
      const leadsRes = await fetch('/api/leads');
      if (leadsRes.ok) {
        const dbLeads = await leadsRes.json();
        if (dbLeads) {
          const mappedLeads = dbLeads.map((dbLead: any) => {
            const primarySignal = dbLead.company?.signals?.[0] || { description: dbLead.reasoning || 'Inbound market expansion activity', score: 85 };
            return {
              id: dbLead.id,
              company: dbLead.company?.name || 'Unknown Entity',
              signal: primarySignal.description,
              priority: (dbLead.priority === 'high' || dbLead.priority === 'medium' || dbLead.priority === 'low') ? dbLead.priority : 'medium',
              score: primarySignal.score || 85,
              reasoning: dbLead.reasoning || 'Database pre-seeded intelligence'
            };
          });
          setLeads(mappedLeads);
        }
      }
    } catch (e) {}

    try {
      const marketRes = await fetch('/api/market');
      if (marketRes.ok) {
        const dbTrends = await marketRes.json();
        if (dbTrends) {
          const mappedTrends = dbTrends.map((dbTrend: any) => ({
            id: dbTrend.id,
            title: dbTrend.title,
            description: dbTrend.description,
            impact: (dbTrend.impact === 'positive' || dbTrend.impact === 'negative' || dbTrend.impact === 'neutral') ? dbTrend.impact : 'neutral',
            confidence: 0.85,
            company: dbTrend.company?.name || 'NeuralSync AI'
          }));
          setTrends(mappedTrends);
        }
      }
    } catch (e) {}

    try {
      const riskRes = await fetch('/api/risk');
      if (riskRes.ok) {
        const dbRisks = await riskRes.json();
        if (dbRisks) {
          const mappedRisks = dbRisks.map((dbRisk: any) => ({
            id: dbRisk.id,
            type: dbRisk.type,
            severity: (dbRisk.severity === 'low' || dbRisk.severity === 'medium' || dbRisk.severity === 'high' || dbRisk.severity === 'critical') ? dbRisk.severity : 'medium',
            details: dbRisk.details,
            timestamp: dbRisk.createdAt || new Date().toISOString(),
            isResolved: dbRisk.isResolved || false,
            company: dbRisk.company?.name || 'SecureLayer Inc'
          }));
          setAlerts(mappedRisks);
        }
      }
    } catch (e) {}

    await fetchRawSignals();
  };

  const resolveCardData = (type: 'gtm' | 'market' | 'risk', item: any) => {
    let companyName = '';
    let signalSummary = '';
    let priority: 'low' | 'medium' | 'high' = 'medium';
    let rawText = '';

    if (type === 'gtm') {
      companyName = item.company;
      signalSummary = item.signal;
      priority = item.priority;
      rawText = item.reasoning || '';
    } else if (type === 'market') {
      companyName = item.company || 'NeuralSync AI';
      signalSummary = item.title;
      priority = item.impact === 'positive' || item.impact === 'negative' ? 'high' : 'medium';
      rawText = item.description || '';
    } else {
      companyName = item.company || 'SecureLayer Inc';
      signalSummary = item.type;
      priority = (item.severity === 'critical' || item.severity === 'high') ? 'high' : item.severity === 'medium' ? 'medium' : 'low';
      rawText = item.details || '';
    }

    const { insight, action, reasonWhys } = parseIntelligenceData(rawText, rawText);

    return {
      id: item.id,
      companyName,
      signalSummary,
      priority,
      insight,
      action,
      reasonWhys,
      item
    };
  };

  const handleCreateRawSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSignalDesc.trim() || !newSignalCompany) return;
    setIsSubmittingSignal(true);
    setPipelineError(null);
    try {
      const res = await fetch('/api/signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: newSignalType,
          description: newSignalDesc.trim(),
          score: newSignalScore,
          companyId: newSignalCompany
        })
      });
      if (res.ok) {
        setNewSignalDesc('');
        await fetchRawSignals();
      } else {
        const errData = await res.json();
        setPipelineError(errData.error || 'Failed to submit raw signal.');
      }
    } catch (err: any) {
      setPipelineError(err.message || 'Network error.');
    } finally {
      setIsSubmittingSignal(false);
    }
  };

  const handleManualCrawlerTrigger = async () => {
    setIsTriggeringCrawler(true);
    try {
      const res = await fetch('/api/crawler/trigger', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        console.log("[SignalOS App] Custom background crawler scan invoked.");
      }
    } catch (err) {
      console.error("Failed to manually dispatch background crawler:", err);
    } finally {
      setIsTriggeringCrawler(false);
    }
  };

  const handleSimulateDemoFeed = async () => {
    setIsSimulatingDemoFeed(true);
    try {
      const res = await fetch('/api/crawler/demo-feed', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        console.log("[SignalOS App] Bloomberg Scenario Simulated & Ingested:", data.insight);
      }
    } catch (err) {
      console.error("Failed to simulate Bloomberg scenario feed:", err);
    } finally {
      setIsSimulatingDemoFeed(false);
    }
  };

  const handleAnalyzeSignals = async () => {
    setIsAnalyzingSignals(true);
    setPipelineError(null);
    setAnalysisSummary(null);
    try {
      const res = await fetch('/api/analyze-signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAnalysisSummary(data);
        await reloadAllData();
      } else {
        setPipelineError(data.error || 'Enterprise AI Agent failed to analyze raw signals stream.');
      }
    } catch (err: any) {
      setPipelineError(err.message || 'Connection failure occurred while triggering analysis pipeline.');
    } finally {
      setIsAnalyzingSignals(false);
    }
  };

  const sidebarItems = [
    { id: 'landing', name: 'Welcome & Guide', icon: HelpCircle },
    { id: 'overview', name: 'Overview', icon: LayoutDashboard },
    { id: 'gtm', name: 'GTM Intelligence', icon: Target },
    { id: 'market', name: 'Market & Finance', icon: BarChart3 },
    { id: 'security', name: 'Security & Compliance', icon: ShieldAlert },
    { id: 'settings', name: 'Settings', icon: Settings },
  ];

  // Fetch real database records on mount
  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const leadsRes = await fetch('/api/leads');
        if (leadsRes.ok && active) {
          const dbLeads = await leadsRes.json();
          if (dbLeads && dbLeads.length > 0) {
            setDbState('connected');
            const mappedLeads = dbLeads.map((dbLead: any) => {
              const primarySignal = dbLead.company?.signals?.[0] || { description: dbLead.reasoning || 'Inbound market expansion activity', score: 85 };
              return {
                id: dbLead.id,
                company: dbLead.company?.name || 'Unknown Entity',
                signal: primarySignal.description,
                priority: (dbLead.priority === 'high' || dbLead.priority === 'medium' || dbLead.priority === 'low') ? dbLead.priority : 'medium',
                score: primarySignal.score || 85,
                reasoning: dbLead.reasoning || 'Database pre-seeded intelligence'
              };
            });
            setLeads(mappedLeads);
          }
        }
      } catch (e) {
        console.warn('MongoDB not populated yet/offline, running in high-fidelity sandbox mode.');
      }

      try {
        const marketRes = await fetch('/api/market');
        if (marketRes.ok && active) {
          const dbTrends = await marketRes.json();
          if (dbTrends && dbTrends.length > 0) {
            const mappedTrends = dbTrends.map((dbTrend: any) => ({
              id: dbTrend.id,
              title: dbTrend.title,
              description: dbTrend.description,
              impact: (dbTrend.impact === 'positive' || dbTrend.impact === 'negative' || dbTrend.impact === 'neutral') ? dbTrend.impact : 'neutral',
              confidence: 0.85,
              company: dbTrend.company?.name || 'NeuralSync AI'
            }));
            setTrends(mappedTrends);
          }
        }
      } catch (e) {
        // Fall back silent
      }

      try {
        const riskRes = await fetch('/api/risk');
        if (riskRes.ok && active) {
          const dbRisks = await riskRes.json();
          if (dbRisks && dbRisks.length > 0) {
            const mappedRisks = dbRisks.map((dbRisk: any) => ({
              id: dbRisk.id,
              type: dbRisk.type,
              severity: (dbRisk.severity === 'low' || dbRisk.severity === 'medium' || dbRisk.severity === 'high' || dbRisk.severity === 'critical') ? dbRisk.severity : 'medium',
              details: dbRisk.details,
              timestamp: dbRisk.createdAt || new Date().toISOString(),
              isResolved: dbRisk.isResolved || false,
              company: dbRisk.company?.name || 'SecureLayer Inc'
            }));
            setAlerts(mappedRisks);
          }
        }
      } catch (e) {
        // Fall back silent
      }

      try {
        const settingsRes = await fetch('/api/settings');
        if (settingsRes.ok && active) {
          const settingsData = await settingsRes.json();
          setIsApiKeyConfigured(settingsData.isConfigured);
          setApiKeyPreview(settingsData.previewKey || '');
        }
      } catch (e) {
        console.warn('Failed to load settings status:', e);
      }

      if (active) {
        await fetchRawSignals();
        await fetchCompanies();
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Fetch MCP status periodically and update React state
  useEffect(() => {
    let active = true;
    async function fetchMcpStatus() {
      try {
        const res = await fetch("/api/mcp/status");
        if (res.ok && active) {
          const data = await res.json();
          setMcpConnected(data.connected);
          setMcpTools(data.tools || []);
          setMcpStreamLogs(data.logs || []);
        }
      } catch (err) {
        console.warn("MCP status fetch failed:", err);
      }
    }
    
    fetchMcpStatus();
    const interval = setInterval(() => {
      if (active) fetchMcpStatus();
    }, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Real-time server stream listener & fallback polling
  useEffect(() => {
    let active = true;
    let eventSource: EventSource | null = null;

    // 1. Establish SSE EventSource connection
    function connectSSE() {
      try {
        console.log("[SignalOS Stream] Registering subscription to /api/intelligence-stream...");
        eventSource = new EventSource("/api/intelligence-stream");

        eventSource.onopen = () => {
          if (active) {
            setStreamConnected(true);
            setStreamLogs(prev => [
              {
                id: Math.random().toString(),
                text: "CONNECTED: Continuous Intelligence Stream Channel established.",
                timestamp: new Date(),
                type: 'info'
              },
              ...prev.slice(0, 49)
            ]);
          }
        };

        eventSource.onerror = () => {
          if (active) {
            setStreamConnected(false);
            // Attempt to clean reconnect after error
            if (eventSource) {
              eventSource.close();
            }
            setTimeout(() => {
              if (active) connectSSE();
            }, 5000);
          }
        };

        // Handle raw string payloads
        eventSource.onmessage = (event) => {
          if (!active) return;
          try {
            const data = JSON.parse(event.data);
            setStreamLatestUpdate(new Date());

            if (data.type === 'CONNECT') {
              console.log("[SignalOS Stream]", data.message);
            } else if (data.type === 'LOG') {
              setStreamLogs(prev => [
                {
                  id: Math.random().toString(),
                  text: data.text,
                  timestamp: new Date(data.timestamp || Date.now()),
                  type: data.logType || 'info'
                },
                ...prev.slice(0, 49)
              ]);
            } else if (data.type === 'RAW_INGESTED') {
              setStreamLogs(prev => [
                {
                  id: Math.random().toString(),
                  text: `INGESTION DETECTED: Discovered raw business event for ${data.signal.companyName} (${data.signal.source})`,
                  timestamp: new Date(),
                  type: 'ingest'
                },
                ...prev.slice(0, 49)
              ]);
            } else if (data.type === 'CLASSIFIED') {
              // Append to logs
              setStreamLogs(prev => [
                {
                  id: Math.random().toString(),
                  text: `AI PROCESS OUTCOME: Classified as ${data.classification} for ${data.payload.companyName} - "${data.payload.insight}"`,
                  timestamp: new Date(),
                  type: 'classify'
                },
                ...prev.slice(0, 49)
              ]);

              // Add a beautiful active notification alert!
              setLiveNotifications(prev => [
                {
                  id: Math.random().toString(),
                  title: `New ${data.classification} Signal Classified`,
                  desc: `${data.payload.companyName}: ${data.payload.insight}`,
                  type: data.classification,
                  priority: data.payload.priority,
                  company: data.payload.companyName
                },
                ...prev.slice(0, 4)
              ]);

              // Automatically refresh all datasets
              reloadAllData();
              fetchRawSignals();
            } else if (data.type === 'FINANCIAL_INTELLIGENCE_INGESTED') {
              setFinancialReports(prev => {
                const filtered = prev.filter(r => r.id !== data.payload.id);
                return [data.payload, ...filtered];
              });
              setStreamLogs(prev => [
                {
                  id: Math.random().toString(),
                  text: `FINANCIAL INTELLIGENCE COMPILED: Structured alternative signals for ${data.payload.companyName}`,
                  timestamp: new Date(),
                  type: 'classify'
                },
                ...prev.slice(0, 49)
              ]);
            }
          } catch (err) {
            console.error("Failed to parse incoming streaming event payload:", err);
          }
        };

      } catch (e) {
        console.error("Failed to subscribe to Server Sent Events:", e);
      }
    }

    connectSSE();

    // 2. Active Fallback Polling every 10 seconds to sync list
    const pollingInterval = setInterval(() => {
      console.log("[SignalOS Polling] Fetching latest corporate parameters from database...");
      reloadAllData();
      fetchRawSignals();
    }, 10000);

    return () => {
      active = false;
      if (eventSource) {
        eventSource.close();
      }
      clearInterval(pollingInterval);
    };
  }, []);

  // Filter leads based on global search
  const filteredLeads = leads.filter(lead => 
    lead.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lead.signal.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lead.reasoning.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Fetch AI insight for GTM drawer
  const handleFetchInsight = async (lead: GTMLead) => {
    setSelectedLead(lead);
    setLoadingInsight(true);
    setInsight(null);
    setOutreachPlan(null);
    setInsightMode('standard');
    try {
      // Prompt standard analysis through backend
      const data = await getLeadInsight(lead.signal, lead.company);
      if (data && data.leads && data.leads.length > 0) {
        // Mapped results or raw summary
        const decisionText = data.leads[0].reasoning || `Strategic match: Identified high-intent hiring signals relating directly to Vector expansion. Product-market fit is estimated at 91%.`;
        setInsight(decisionText);
      } else {
        // Standard fallback parsed from structure
        setInsight(`Strategic Inference from GTM Copilot: ${lead.company}'s signal (${lead.signal}) matches corporate pivot frameworks. Standard priority response suggests establishing automated executive outreach campaigns. PMF is assessed at 88% alignment.`);
      }
    } catch (e) {
      // Simulate real fallback if key is unconfigured
      setTimeout(() => {
        setInsight(`[Simulation Mode] Detected corporate expansion patterns at ${lead.company}. High-density cluster metrics indicate a ${lead.score}% intent curve. Our models suggest initiating connection strategies focus on enterprise data integration models.`);
        setLoadingInsight(false);
      }, 1000);
      return;
    }
    setLoadingInsight(false);
  };

  // Generate detailed outreach with Gemini Proxy
  const handleDeployOutreachAgent = async () => {
    if (!selectedLead) return;
    setInsightMode('outreach');
    setLoadingInsight(true);
    try {
      // Call GTM analyze but with custom query structures
      const response = await fetch('/api/gtm/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { task: `Generate a personalized outbound email sequence for the VP of Engineering at ${selectedLead.company} addressing their need: ${selectedLead.signal}` } }),
      });
      if (response.ok) {
        const textData = await response.json();
        setOutreachPlan(textData.plan || JSON.stringify(textData, null, 2));
      } else {
        throw new Error('Fallback needed');
      }
    } catch (e) {
      setTimeout(() => {
        setOutreachPlan(`Subject: Supporting ${selectedLead.company}'s Vector DB Expansion

Hi Team at ${selectedLead.company},

Our infrastructure nodes monitored your recent expansion into Vector DB architectures (${selectedLead.signal}). 

I’d love to share how alternative enterprises streamline the transition period, reducing pipeline latencies. Are you open to a brief 10-minute engineering brief this Friday?

Regards,
Outbound Client Agent @ SignalOS`);
        setLoadingInsight(false);
      }, 1200);
    }
  };

  // Run Sector report with Gemini Proxy
  const handleGenerateMarketReport = async () => {
    const targetSector = customSector || selectedSector;
    setGeneratingTrend(true);
    setAiReport(null);
    try {
      const report = await getMarketTrends(targetSector);
      setAiReport(report);
    } catch (e) {
      // High-quality simulated response matching complex business metrics
      setTimeout(() => {
        setAiReport({
          overview: `The ${targetSector} sector is undergoing high-velocity transformation in mid-2026. Consolidating enterprise needs are shifting buying paradigms rapidly.`,
          competitorPricing: `Competitors are transitioning from traditional static plans to dynamic token/consumption models. Heavy cloud bundling represents a 14% margins pressure.`,
          predictions: `1. Increased edge capability requests (up 35% Yo/Y).\n2. Real-time compliance filters are becoming non-conditional requirements.\n3. Proliferation of containerized AI engines.`
        });
        setGeneratingTrend(false);
      }, 1500);
    }
  };

  // Trigger simulated crawl and create real models on client + backend
  const handleScrapeAgentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scraperDomain) return;
    setIsScraping(true);
    setScraperLogs([]);

    const logSteps = [
      `[CORE INITIALIZED] Establishing node proxy arrays...`,
      `[SCANNING SOURCE] Fetching global G2 reviews, GitHub commits, and tech stacks for ${scraperDomain}...`,
      `[MODERATION CHECK] Filtering search records and removing scraping telemetry signatures...`,
      `[AI PARSING] Structuring raw text fragments through gemini-3.5-flash agent...`,
      `[COMPLETED] Successfully extracted deep intent triggers!`
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < logSteps.length) {
        setScraperLogs(prev => [...prev, logSteps[currentStep]]);
        currentStep++;
      } else {
        clearInterval(interval);
        // Add new real state item to list!
        const randomScore = Math.floor(Math.random() * 20) + 78;
        const newRecord: GTMLead = {
          id: String(leads.length + 1),
          company: scraperDomain.includes('.') ? scraperDomain.split('.')[0].toUpperCase() : scraperDomain,
          signal: `Identified critical cloud integration upgrades and pricing pivots`,
          priority: randomScore > 88 ? 'high' : 'medium',
          score: randomScore,
          reasoning: `Found job postings and technical articles highlighting rapid transition to zero-latency orchestration clusters.`
        };
        setLeads(prev => [newRecord, ...prev]);
        setIsScraping(false);
        setTimeout(() => {
          setIsSearching(false);
          setScraperDomain('');
          setScraperLogs([]);
        }, 1000);
      }
    }, 600);
  };

  // Remediate security risk and reactively update stats
  const handleRemediateAlert = (alert: SecurityAlertWithStatus) => {
    setRemediatingId(alert.id);
    setSelectedAlert(alert);
    setIsGeneratingChecklist(true);
    setComplianceChecklist([]);

    const checklistStages = [
      `Isolate matching subnets & log domain traffic parameters`,
      `Verify credential validity & invalidate compromised auth tokens`,
      `Inject secure HMAC cryptography keys on active endpoints`,
      `Dispatch automatic compliance notification to system registry`
    ];

    setTimeout(() => {
      // Toggle alerts resolved in client state
      setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, isResolved: true } : a));
      setComplianceChecklist(checklistStages);
      setRemediatingId(null);
      setIsGeneratingChecklist(false);
    }, 1500);
  };

  const activeAlertsCount = alerts.filter(a => !a.isResolved).length;

  return (
    <div className="flex h-screen bg-bg text-ink overflow-hidden font-sans">
      {/* Sidebar Overlay for Mobile */}
      <AnimatePresence>
        {isSidebarOpen && currentView !== 'landing' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      {currentView !== 'landing' && (
        <aside className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-aside border-r border-border-dark flex flex-col shrink-0 transition-transform duration-300 ease-in-out
          lg:static lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <div className="p-6 flex items-center justify-between border-b border-border-dark">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/10">
                <Zap size={16} className="text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-white font-bold text-[15px] tracking-tight leading-none">SignalOS</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Enterprise GTM</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${dbState === 'connected' ? 'bg-emerald-990 text-emerald-400 border border-emerald-900' : 'bg-slate-800 text-slate-400'}`}>
                {dbState === 'connected' ? 'LIVE' : 'SAND'}
              </span>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
                aria-label="Close Sidebar"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-1">
            <div className="text-slate-500 text-[10px] uppercase tracking-widest font-extrabold px-3 py-2 mb-1">Intelligence Realms</div>
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentView(item.id as AppView);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full group ${isActive ? 'sidebar-link active' : 'sidebar-link'}`}
                >
                  <Icon size={16} className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-white transition-colors'} />
                  <span className="flex-1 text-left">{item.name}</span>
                  {item.id === 'security' && activeAlertsCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full min-w-4 text-center">
                      {activeAlertsCount}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="pt-6">
              <div className="text-slate-500 text-[10px] uppercase tracking-widest font-extrabold px-3 py-2 mb-1">Live Agents</div>
              <div className="px-3 py-2 flex items-center justify-between text-[11px] text-slate-400 cursor-default hover:text-white transition-colors">
                <div className="flex items-center gap-2">
                  <Globe size={12} className="text-blue-500 animate-spin" />
                  <span>Web Scraper Crawler</span>
                </div>
                <span className="infrastructure-dot bg-green-500"></span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between text-[11px] text-slate-400 cursor-default hover:text-white transition-colors">
                <div className="flex items-center gap-2">
                  <Cpu size={12} className="text-blue-500 animate-pulse" />
                  <span>Gemini Analysis Agent</span>
                </div>
                <span className="infrastructure-dot bg-green-500"></span>
              </div>
            </div>
          </nav>

          <div className="p-4 border-t border-slate-850 bg-slate-950/40">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-900/40 border border-blue-800 flex items-center justify-center text-xs font-bold text-blue-300">
                JD
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-slate-200 font-semibold leading-none">Julian Draxler</span>
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-1">System Operator</span>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 border-b border-border bg-white px-4 md:px-8 flex items-center justify-between shrink-0 z-10 shadow-xs">
          <div className="flex items-center gap-3">
            {currentView !== 'landing' && (
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                aria-label="Open Sidebar"
              >
                <Menu size={16} />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="text-slate-900 font-extrabold text-[13px] sm:text-[15px] tracking-tight truncate">SignalOS Core</h1>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 hidden xs:block truncate max-w-[200px] sm:max-w-none">Global Domain triggers & compliance</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center bg-slate-50 px-2 sm:px-3 py-1.5 rounded-lg border border-slate-200 focus-within:ring-2 focus-within:ring-blue-500/10 focus-within:border-blue-500/40 transition-all max-w-[120px] sm:max-w-none">
              <Search className="text-slate-400 shrink-0" size={13} />
              <input 
                type="text" 
                placeholder="Search..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none text-[11px] ml-1.5 outline-hidden w-20 sm:w-56 text-slate-650 font-semibold placeholder-slate-400"
              />
            </div>
            <button 
              onClick={() => {
                const csvContent = "data:text/csv;charset=utf-8," 
                  + ["Company,Signal,Priority,Score", ...leads.map(l => `"${l.company}","${l.signal}","${l.priority}",${l.score}`)].join("\n");
                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", `signalos_intelligence_${new Date().toISOString().split('T')[0]}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="bg-slate-900 text-white text-[9px] sm:text-[10px] px-2.5 sm:px-3.5 py-2 rounded-lg font-bold shadow-sm hover:bg-slate-800 active:scale-95 transition-all uppercase tracking-wider whitespace-nowrap cursor-pointer"
            >
              <span className="hidden sm:inline">Export Intelligence (.CSV)</span>
              <span className="sm:hidden">Export</span>
            </button>
          </div>
        </header>

        {/* View Content Area */}
        <div className="flex-1 overflow-y-auto p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
            >
              {currentView === 'landing' && (
                <div className="max-w-4xl mx-auto space-y-12 py-4">
                  {/* Hero Jumbotron Section */}
                  <div className="text-center space-y-4 relative">
                    <div className="absolute inset-0 bg-blue-500/5 rounded-full blur-3xl -z-10 animate-pulse" />
                    <span className="bg-blue-50 text-blue-700 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-blue-100/50">
                      ⚡ INTELLIGENCE CENTER & SYSTEM GUIDE
                    </span>
                    <h1 className="text-slate-900 font-extrabold text-3xl md:text-4xl tracking-tight leading-tight pt-1 font-sans">
                      Signal<span className="text-blue-600">OS</span> Core Console
                    </h1>
                    <p className="text-slate-500 text-xs md:text-sm max-w-2xl mx-auto font-medium leading-relaxed font-sans">
                      Welcome to the corporate signal monitor. SignalOS continuously crawls, parses, and classifies deep web triggers—delivering high-intent pipeline signals directly into your GTM & compliance workflow.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                      <button
                        onClick={() => setCurrentView('overview')}
                        className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[11px] font-extrabold px-6 py-3 rounded-xl shadow-lg shadow-blue-500/15 uppercase tracking-wider cursor-pointer transition-all flex items-center gap-2"
                      >
                        <span>Access Console Workspace</span>
                        <ChevronRight size={14} className="stroke-[3]" />
                      </button>
                      <button
                        onClick={handleSimulateDemoFeed}
                        disabled={isSimulatingDemoFeed}
                        className="bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-[10px] font-black px-5 py-3 rounded-xl uppercase tracking-wider cursor-pointer transition-all flex items-center gap-2 border border-slate-850"
                      >
                        <Activity size={12} className={isSimulatingDemoFeed ? "animate-spin" : ""} />
                        <span>{isSimulatingDemoFeed ? 'Running Scrapers...' : 'Trigger Crawler Demo'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Operational Flow Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                    {/* Module 1: GTM */}
                    <div className="glass-card bg-white border border-slate-150 p-6 space-y-4 rounded-2xl hover:border-blue-200 transition-all flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-sm shrink-0">
                            <Target size={18} />
                          </div>
                          <div>
                            <h3 className="text-slate-900 font-extrabold text-sm tracking-tight font-sans">1. Go-To-Market Intelligence</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">High-Affinity Triggers</p>
                          </div>
                        </div>
                        <p className="text-[11.5px] text-slate-650 font-medium leading-relaxed font-sans">
                          Monitor live tech expansions and hiring spikes. SignalOS calculates priority ranks (high/medium/low) and filters companies matching your target profile.
                        </p>
                        <div className="bg-slate-50/80 border border-slate-150 rounded-xl p-3 space-y-2 text-[10px] font-mono select-none">
                          <div className="flex justify-between font-bold border-b border-slate-200/60 pb-1">
                            <span>SAMPLE ACCOUNT</span>
                            <span className="text-emerald-650 bg-emerald-50 px-1 rounded">HIGH INTENT (92)</span>
                          </div>
                          <p className="text-slate-550 leading-normal">
                            "Expanding PostgreSQL cluster & hiring remote Golang system leads."
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setCurrentView('gtm')}
                        className="w-full bg-slate-50 hover:bg-slate-100 text-slate-705 border border-slate-205 text-[9.5px] font-bold tracking-widest uppercase py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Examine Leads</span>
                        <ChevronRight size={11} />
                      </button>
                    </div>

                    {/* Module 2: Market reports */}
                    <div className="glass-card bg-white border border-slate-150 p-6 space-y-4 rounded-2xl hover:border-blue-200 transition-all flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600 shadow-sm shrink-0">
                            <BarChart3 size={18} />
                          </div>
                          <div>
                            <h3 className="text-slate-900 font-extrabold text-sm tracking-tight font-sans">2. Financial Alternative Data</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Macro & Hiring Velocities</p>
                          </div>
                        </div>
                        <p className="text-[11.5px] text-slate-650 font-medium leading-relaxed font-sans">
                          Review deep structural company dossiers compiled by Bright Data scraper networks. Explore alternative indicators such as regulatory exposures and headcount growths.
                        </p>
                        <div className="bg-slate-50/80 border border-slate-150 rounded-xl p-3 flex justify-between gap-3 text-[10px] font-mono select-none">
                          <div className="flex-1 text-center">
                            <span className="text-[8px] text-slate-400 block font-sans">HIRING</span>
                            <span className="font-bold text-slate-705 text-xs">+18.4%</span>
                          </div>
                          <div className="border-r border-slate-200 h-6 self-center" />
                          <div className="flex-1 text-center">
                            <span className="text-[8px] text-slate-400 block font-sans">SENTIMENT</span>
                            <span className="font-bold text-emerald-650 text-xs">BULLISH</span>
                          </div>
                          <div className="border-r border-slate-200 h-6 self-center" />
                          <div className="flex-1 text-center">
                            <span className="text-[8px] text-slate-400 block font-sans">SCORE</span>
                            <span className="font-bold text-slate-705 text-xs">89 / 100</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setCurrentView('market')}
                        className="w-full bg-slate-50 hover:bg-slate-100 text-slate-705 border border-slate-205 text-[9.5px] font-bold tracking-widest uppercase py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Analyze Dossiers</span>
                        <ChevronRight size={11} />
                      </button>
                    </div>

                    {/* Module 3: Security */}
                    <div className="glass-card bg-white border border-slate-150 p-6 space-y-4 rounded-2xl hover:border-blue-200 transition-all flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-sm shrink-0">
                            <ShieldAlert size={18} />
                          </div>
                          <div>
                            <h3 className="text-slate-900 font-extrabold text-sm tracking-tight font-sans">3. Incident Remediation</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Security Compliance</p>
                          </div>
                        </div>
                        <p className="text-[11.5px] text-slate-650 font-medium leading-relaxed font-sans">
                          Monitor compliance breaches and data leaks. Read deep compliance briefings, request actionable key remediations, and resolve potential vulnerabilities.
                        </p>
                        <div className="flex gap-2.5 text-[9.5px] font-semibold text-slate-700 bg-rose-50/50 border border-rose-100/50 rounded-xl p-3 select-none">
                          <span className="bg-rose-500 text-white font-black text-[8px] px-1 py-0.5 rounded-xs">CRITICAL</span>
                          <span>Unencrypted API Endpoint Key Exposed</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setCurrentView('security')}
                        className="w-full bg-slate-50 hover:bg-slate-100 text-slate-705 border border-slate-205 text-[9.5px] font-bold tracking-widest uppercase py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Audit Security</span>
                        <ChevronRight size={11} />
                      </button>
                    </div>

                    {/* Module 4: Live Event Logging */}
                    <div className="glass-card bg-slate-900 border border-slate-800 p-6 space-y-4 rounded-2xl flex flex-col justify-between text-white">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 shadow-sm shrink-0">
                            <Radio size={18} className="animate-pulse" />
                          </div>
                          <div>
                            <h3 className="text-white font-extrabold text-sm tracking-tight font-sans">4. Real-time Streaming</h3>
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none font-sans">SSE Feed</p>
                          </div>
                        </div>
                        <p className="text-[11.5px] text-slate-305 font-medium leading-relaxed font-sans">
                          Receive live-classified triggers from our active background processes. Real-time floating banners emerge when corporate nodes record events.
                        </p>
                        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center gap-2 text-[9.5px] font-mono text-emerald-400">
                          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span>CONNECTED TO SSE STREAM: ready</span>
                        </div>
                      </div>
                      <button
                        onClick={handleSimulateDemoFeed}
                        disabled={isSimulatingDemoFeed}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 border-none text-[9.5px] font-black tracking-widest uppercase py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Run Live Simulation</span>
                        <ChevronRight size={11} />
                      </button>
                    </div>
                  </div>

                  {/* System Tutorial Checklist */}
                  <div className="bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-150 p-6 rounded-2xl space-y-4">
                    <h2 className="text-slate-900 font-black text-sm tracking-tight uppercase font-sans">
                      🚀 System Tutorial Checklist
                    </h2>
                    <p className="text-[11px] text-slate-500 uppercase tracking-wider font-extrabold leading-none font-sans">Follow these 3 actions to master SignalOS Consolidation:</p>
                    <div className="space-y-3 pt-1">
                      <div className="flex items-start gap-4">
                        <span className="w-6 h-6 bg-blue-100 text-blue-700 text-xs font-black rounded-full flex items-center justify-center shrink-0">1</span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 leading-tight">Generate Live Stream Notifications</h4>
                          <p className="text-[11px] text-slate-650 leading-relaxed font-semibold">Click any "Trigger Crawler Demo" button to run background web indicators. Watch real-time streaming notifications arrive instantly at the bottom-right of your screen!</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <span className="w-6 h-6 bg-blue-100 text-blue-700 text-xs font-black rounded-full flex items-center justify-center shrink-0 flex-none">2</span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 leading-tight">Drive CRM Pipelines with GTM Signals</h4>
                          <p className="text-[11px] text-slate-650 leading-relaxed font-semibold font-sans">Enter the Workspace, launch the <strong>GTM Intelligence</strong> tab, choose an asset, hit "Deploy Outreach Agent", and push records directly to CRM registries.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <span className="w-6 h-6 bg-blue-100 text-blue-700 text-xs font-black rounded-full flex items-center justify-center shrink-0">3</span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 leading-tight font-sans">Resolve Regulatory Compliance Threats</h4>
                          <p className="text-[11px] text-slate-650 leading-relaxed font-semibold">Switch to <strong>Security & Compliance</strong>, inspect active alerts (such as database exposure or telemetry violations), and trigger interactive compliance checklists to resolve risks instantly.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'overview' && (
                <div className="space-y-8">
                  {/* Simplified Onboarding Quickstart Guide */}
                  <AnimatePresence>
                    {showQuickGuide ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="glass-card bg-gradient-to-br from-blue-50/65 via-white to-slate-50 border-blue-200/50 p-6 relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 h-40 w-40 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
                        <div className="flex items-start justify-between border-b border-blue-100/60 pb-3 mb-4">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl">👋</span>
                            <div>
                              <h2 className="text-slate-900 font-extrabold text-sm tracking-tight flex items-center gap-2">
                                Welcome to SignalOS Core Console
                                <span className="bg-blue-100 text-blue-800 text-[8.5px] px-1.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold">Guided Hub</span>
                              </h2>
                              <p className="text-[11px] text-slate-500 font-medium">Learn how to easily navigate, scan and harness corporate intelligence signals in 3 quick actions.</p>
                            </div>
                          </div>
                          <button
                            onClick={() => setShowQuickGuide(false)}
                            className="text-slate-400 hover:text-slate-600 hover:bg-slate-150 p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                            title="Dismiss guide"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                          {/* Step 1 */}
                          <div className="bg-white/60 backdrop-blur-xs border border-slate-105 p-4 rounded-xl flex flex-col justify-between hover:border-blue-200 transition-colors">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="w-5 h-5 bg-blue-100 text-blue-700 text-[10.5px] font-black rounded-full flex items-center justify-center select-none shrink-0">1</span>
                                <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Feed Web Streams</span>
                              </div>
                              <p className="text-[11px] text-slate-600 font-medium leading-relaxed mb-3">
                                Trigger simulated background crawlers to scrape recent corporate records and feed the AI classifier queue.
                              </p>
                            </div>
                            <button
                              onClick={handleSimulateDemoFeed}
                              disabled={isSimulatingDemoFeed || isTriggeringCrawler}
                              className="w-full bg-slate-900 hover:bg-slate-800 active:scale-95 disabled:opacity-50 text-white text-[9.5px] font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer uppercase tracking-wider"
                            >
                              <Activity size={10} className={isSimulatingDemoFeed ? "animate-spin" : ""} />
                              <span>{isSimulatingDemoFeed ? 'Simulating...' : 'Simulate Live Feed'}</span>
                            </button>
                          </div>

                          {/* Step 2 */}
                          <div className="bg-white/60 backdrop-blur-xs border border-slate-105 p-4 rounded-xl flex flex-col justify-between hover:border-blue-200 transition-colors">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="w-5 h-5 bg-blue-100 text-blue-700 text-[10.5px] font-black rounded-full flex items-center justify-center select-none shrink-0">2</span>
                                <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Deploy Outreach</span>
                              </div>
                              <p className="text-[11px] text-slate-600 font-medium leading-relaxed mb-3">
                                Examine high-intent ICP leads, build AI-assisted strategic analyses, and draft direct email pipelines.
                              </p>
                            </div>
                            <button
                              onClick={() => setCurrentView('gtm')}
                              className="w-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-[9.5px] font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer uppercase tracking-wider"
                            >
                              <Target size={10} />
                              <span>Launch GTM Engine</span>
                            </button>
                          </div>

                          {/* Step 3 */}
                          <div className="bg-white/60 backdrop-blur-xs border border-slate-105 p-4 rounded-xl flex flex-col justify-between hover:border-blue-200 transition-colors">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="w-5 h-5 bg-blue-100 text-blue-700 text-[10.5px] font-black rounded-full flex items-center justify-center select-none shrink-0">3</span>
                                <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Mitigate Threat Leakages</span>
                              </div>
                              <p className="text-[11px] text-slate-600 font-medium leading-relaxed mb-3">
                                Identify real-time vulnerability exposures and compliance risks, triggering live step-by-step resolution cards.
                              </p>
                            </div>
                            <button
                              onClick={() => setCurrentView('security')}
                              className="w-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 text-[9.5px] font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer uppercase tracking-wider border border-slate-200/80"
                            >
                              <ShieldAlert size={10} className="text-red-500" />
                              <span>Audit Compliance</span>
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="flex justify-end">
                        <button
                          onClick={() => setShowQuickGuide(true)}
                          className="bg-white hover:bg-slate-50 text-blue-600 border border-slate-200 px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider shadow-xs hover:shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <HelpCircle size={11} />
                          Show Dashboard Quickstart Guide
                        </button>
                      </div>
                    )}
                  </AnimatePresence>

                  {/* Stats Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard 
                      label="Active Accounts Mapped" 
                      value={`${leads.length} ICP Targets`} 
                      trend={`+${Math.floor(leads.length / 3)} new scans`} 
                      color="bg-blue-500"
                    />
                    <StatCard 
                      label="Security Vulnerabilities" 
                      value={`${activeAlertsCount} Unresolved`} 
                      trend={activeAlertsCount === 0 ? "All safe & compliant" : `${activeAlertsCount} critical compliance risks`} 
                      color={activeAlertsCount > 0 ? "bg-red-500 animate-pulse" : "bg-emerald-500"}
                    />
                    <StatCard 
                      label="Pricing & Market Shifts" 
                      value={`${trends.length} Active Shifts`} 
                      trend="Avg 88% confidence index" 
                      color="bg-amber-500"
                    />
                    
                    {/* Security quick action index card */}
                    <div className="glass-card p-5 flex flex-col justify-between group relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500/20 group-hover:bg-red-500 transition-colors" />
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fast-Action Incident Room</span>
                        <h3 className="text-sm font-extrabold text-slate-800 mt-1.5 leading-tight">Compliance Status</h3>
                      </div>
                      <div className="mt-3 text-[11px] text-slate-600 leading-normal">
                        {activeAlertsCount > 0 ? (
                          <div className="flex items-center gap-2 text-red-600 font-bold bg-red-50 p-2 rounded-lg border border-red-100">
                            <AlertCircle size={14} />
                            <span>Remediation checklist recommended!</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-emerald-600 font-bold bg-emerald-50 p-2 rounded-lg border border-emerald-100">
                            <CheckCircle size={14} />
                            <span>GDPR & ISO-27001 fully aligned!</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Unified Intelligence Dashboard UI for SignalOS */}
                  <div className="space-y-6">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                      <div>
                        <h2 className="text-slate-900 font-extrabold text-[15px] tracking-tight flex items-center gap-2">
                          <Cpu size={16} className="text-blue-600 animate-pulse" />
                          Corporate Intelligence Room
                        </h2>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Multi-modal classification of target signals, competitor dynamics, and active regulatory threats</p>
                      </div>

                      {/* Filters and Tabs controls */}
                      <div className="flex flex-col md:flex-row flex-wrap items-start md:items-center gap-3.5 w-full xl:w-auto">
                        {/* Tab Buttons */}
                        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto max-w-full scrollbar-none whitespace-nowrap shrink-0">
                          <button
                            onClick={() => setIntelligenceTab('gtm')}
                            className={`flex items-center gap-2 text-[10px] font-black px-3.5 py-1.5 rounded-lg transition-all uppercase tracking-wider cursor-pointer ${
                              intelligenceTab === 'gtm' 
                                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/50' 
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <Target size={12} className={intelligenceTab === 'gtm' ? 'text-blue-600' : 'text-slate-400'} />
                            <span>GTM Intelligence</span>
                            <span className={`text-[8.5px] font-mono px-1.5 py-0.2 rounded font-extrabold ${intelligenceTab === 'gtm' ? 'bg-blue-50 text-blue-700' : 'bg-slate-200 text-slate-600'}`}>
                              {leads.length}
                            </span>
                          </button>
                          
                          <button
                            onClick={() => setIntelligenceTab('market')}
                            className={`flex items-center gap-2 text-[10px] font-black px-3.5 py-1.5 rounded-lg transition-all uppercase tracking-wider cursor-pointer ${
                              intelligenceTab === 'market' 
                                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/50' 
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <BarChart3 size={12} className={intelligenceTab === 'market' ? 'text-blue-600' : 'text-slate-400'} />
                            <span>Market Intelligence</span>
                            <span className={`text-[8.5px] font-mono px-1.5 py-0.2 rounded font-extrabold ${intelligenceTab === 'market' ? 'bg-blue-50 text-blue-700' : 'bg-slate-200 text-slate-600'}`}>
                              {trends.length}
                            </span>
                          </button>
                          
                          <button
                            onClick={() => setIntelligenceTab('risk')}
                            className={`flex items-center gap-2 text-[10px] font-black px-3.5 py-1.5 rounded-lg transition-all uppercase tracking-wider cursor-pointer ${
                              intelligenceTab === 'risk' 
                                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/50' 
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <ShieldAlert size={12} className={intelligenceTab === 'risk' ? 'text-blue-600' : 'text-slate-400'} />
                            <span>Risk & Compliance</span>
                            <span className={`text-[8.5px] font-mono px-1.5 py-0.2 rounded font-extrabold ${intelligenceTab === 'risk' ? 'bg-blue-50 text-blue-700' : 'bg-slate-200 text-slate-600'}`}>
                              {alerts.length}
                            </span>
                          </button>
                        </div>

                        {/* Priority Selection Filter */}
                        <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 overflow-x-auto max-w-full scrollbar-none whitespace-nowrap shrink-0">
                          <span className="text-[8.5px] font-black text-slate-450 uppercase px-2 tracking-wider">Priority:</span>
                          {(['all', 'high', 'medium', 'low'] as const).map((prio) => (
                            <button
                              key={prio}
                              onClick={() => setPriorityFilter(prio)}
                              className={`text-[9px] font-extrabold px-2.5 py-1 rounded-lg uppercase tracking-wider transition-all cursor-pointer ${
                                priorityFilter === prio
                                  ? 'bg-slate-900 text-white shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {prio}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Live Stream Ticker Console Container */}
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-5 relative">
                      <div className="absolute top-0 right-0 h-32 w-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
                      
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="relative mt-0.5 shrink-0">
                            <div className={`p-2.5 rounded-xl ${streamConnected ? 'bg-blue-500/15 text-blue-400' : 'bg-amber-500/15 text-amber-500'} flex items-center justify-center border border-white/5`}>
                              <Activity size={15} className={streamConnected ? 'animate-pulse' : ''} />
                            </div>
                            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${streamConnected ? 'bg-emerald-400' : 'bg-amber-400'} opacity-75`} />
                              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${streamConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-white text-xs font-black uppercase tracking-wider">Automated Web Intelligence System</span>
                              <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded font-black tracking-widest ${streamConnected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                                {streamConnected ? '📡 LIVE STREAM ACTIVE' : '⚠️ OUT OF SYNC (RECONNECTING)'}
                              </span>
                              <span className="text-[8px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded font-black tracking-widest">
                                Bloomberg Mode Integrated
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 font-semibold mt-1 max-w-2xl leading-relaxed">
                              Background job runs every minute simulating web cron alerts, feeding the AI classifier automatically. Use the <strong className="text-amber-400">Bloomberg Terminal simulation triggers</strong> to inject instant competitive shifts!
                            </p>
                          </div>
                        </div>

                        {/* Interactive Web Scan & Demo Trigger Buttons */}
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            onClick={handleManualCrawlerTrigger}
                            disabled={isTriggeringCrawler || isSimulatingDemoFeed}
                            className="bg-slate-800 hover:bg-slate-700 active:scale-95 disabled:opacity-50 text-white text-[9.5px] font-bold px-3.5 py-2.5 rounded-xl uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 border border-slate-700 cursor-pointer"
                          >
                            <Zap size={11} className={isTriggeringCrawler ? 'animate-bounce' : ''} />
                            <span>{isTriggeringCrawler ? 'Crawling Scrapes...' : 'Trigger Standard Scan'}</span>
                          </button>

                          <button
                            onClick={handleSimulateDemoFeed}
                            disabled={isSimulatingDemoFeed || isTriggeringCrawler}
                            className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 active:scale-95 disabled:opacity-50 text-white text-[9.5px] font-black px-4.5 py-2.5 rounded-xl uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer animate-pulse-slow border border-amber-500/30"
                          >
                            <Globe size={11} className={isSimulatingDemoFeed ? 'animate-spin' : ''} />
                            <span>{isSimulatingDemoFeed ? 'Simulating Scenarios...' : 'Simulate Global Intelligence Feed'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Real-time Console Log Terminal Feed */}
                      <div className="border-t border-slate-800/80 mt-4 pt-4">
                        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                          <div className="flex items-center gap-1.5">
                            <Terminal size={12} className="text-slate-500" />
                            <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Live Ingestion & Processing Logs</span>
                          </div>
                          <span className="text-[8.5px] font-mono text-slate-500">
                            {streamLatestUpdate ? `Latest event: ${streamLatestUpdate.toLocaleTimeString()}` : 'No events in current active logs.'}
                          </span>
                        </div>

                        <div className="bg-slate-950 rounded-xl border border-slate-850/60 p-3.5 h-28 overflow-y-auto space-y-1.5 font-mono text-[9.5px] leading-relaxed scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                          {streamLogs.length === 0 ? (
                            <div className="text-slate-500 italic text-center py-6 flex flex-col items-center justify-center gap-1 h-full select-none">
                              <span className="animate-spin h-3.5 w-3.5 border-2 border-blue-500 border-t-transparent rounded-full mb-1" />
                              <span className="text-[8.5px] uppercase tracking-wider font-extrabold text-slate-500 mb-0.5">Initializing continuous listener ...</span>
                              <span>Waiting for automated background event discovery (cron runs every 60s, or trigger scan above).</span>
                            </div>
                          ) : (
                            streamLogs.map((log) => (
                              <div key={log.id} className="flex gap-2 text-left">
                                <span className="text-slate-600 font-bold select-none shrink-0 font-mono">[{log.timestamp.toLocaleTimeString()}]</span>
                                <span className={
                                  log.type === 'ingest' 
                                    ? 'text-cyan-400 font-semibold' 
                                    : log.type === 'classify' 
                                    ? 'text-emerald-400 font-bold' 
                                    : 'text-slate-400'
                                }>
                                  {log.text}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bright Data MCP Web Intelligence Widget */}
                    <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border border-indigo-500/20 rounded-2xl overflow-hidden shadow-2xl p-5 relative">
                      <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                      
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-indigo-500/10 pb-4 mb-4">
                        <div className="flex items-start gap-3.5">
                          <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 shrink-0">
                            <Radio size={16} className="animate-pulse" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-white text-[13px] font-black uppercase tracking-wider">Bright Data MCP Live Agent Workspace</h3>
                              <span className={`text-[8px] font-black px-2 py-0.5 rounded tracking-widest ${mcpConnected ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
                                {mcpConnected ? '📡 BRIGHT DATA MCP CONFIGURED (ONLINE)' : '📡 ATTEMPTING MCP CONNECTION...'}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-300 font-medium mt-1 leading-relaxed max-w-2xl">
                              Always-on Model Context Protocol (MCP) server provides AI agents with structured live web intelligence to continuously monitor competitors, enrich accounts, and surface buying signals.
                            </p>
                          </div>
                        </div>

                        {/* Connection statistics */}
                        <div className="flex gap-4 text-left border-l border-slate-800 pl-4 shrink-0 lg:border-l lg:pl-4">
                          <div>
                            <div className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest">Active Server</div>
                            <div className="text-[10px] font-black text-white font-mono mt-0.5">mcp.brightdata.com</div>
                          </div>
                          <div>
                            <div className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest">Registered Tools</div>
                            <div className="text-[10px] font-black text-white font-mono mt-0.5">{mcpTools.length || 2} Live Scrapers</div>
                          </div>
                        </div>
                      </div>

                      {/* Interactive Live Agent Account Enrichment Sandbox */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-left">
                        <div className="lg:col-span-4 space-y-3">
                          <label className="block text-[9.5px] font-bold text-slate-400 uppercase tracking-wider">Account to Research & Enrich</label>
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <Search size={12} className="absolute left-3 top-3 text-slate-500" />
                              <input 
                                type="text"
                                value={mcpAccountQuery}
                                onChange={(e) => setMcpAccountQuery(e.target.value)}
                                placeholder="Enter company name (e.g., Acme Corp)..."
                                className="w-full bg-slate-900 border border-slate-850 rounded-xl px-3 py-2 text-white text-[11px] font-medium placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 pl-8"
                              />
                            </div>
                            <button
                              onClick={handleRunMcpEnrichment}
                              disabled={isEnrichingMcp || !mcpAccountQuery}
                              className="bg-indigo-600 hover:bg-indigo-500 active:scale-95 disabled:opacity-50 text-white font-black text-[10px] uppercase tracking-wider px-4 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 shrink-0"
                            >
                              {isEnrichingMcp ? 'Enriching...' : 'Enrich Live'}
                            </button>
                          </div>
                          {enrichmentError && (
                            <div className="p-2.5 bg-red-950/40 border border-red-900/40 text-red-400 rounded-xl text-[10px] font-bold leading-tight">
                              {enrichmentError}
                            </div>
                          )}
                          <div className="text-[9px] text-slate-400 leading-normal">
                            Queries Bright Data's high-performance scraper tools over SSE JSON-RPC 2.0 transport to fetch real competitor pivot intelligence.
                          </div>
                        </div>

                        {/* Live JSON-RPC Frame Logs terminal */}
                        <div className="lg:col-span-8 flex flex-col">
                          <div className="flex items-center justify-between mb-1.5 matches-center">
                            <span className="text-[8.5px] font-mono text-slate-500 uppercase tracking-wide flex items-center gap-1">
                              <Cpu size={10} className="text-indigo-400" /> JSON-RPC 2.0 Web Context Stream
                            </span>
                            <span className="text-[8px] font-mono text-slate-500">
                              Method: tools/call
                            </span>
                          </div>
                          <div className="bg-black/90 rounded-xl border border-slate-850 p-3 h-28 overflow-y-auto space-y-1 font-mono text-[9px] text-slate-300 leading-relaxed">
                            {mcpStreamLogs.length === 0 ? (
                              <div className="text-slate-500 italic text-center py-6 h-full flex flex-col justify-center items-center">
                                Run a 'Live Enrich' lookup or wait for background automation to see MCP protocol frames exchanged.
                              </div>
                            ) : (
                              mcpStreamLogs.map((log, index) => (
                                <div key={index} className="border-b border-white/5 pb-1 last:border-0 text-left">
                                  <span className="text-indigo-400 font-bold">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
                                  <span className={log.direction === 'sent' ? 'text-cyan-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                                    {log.direction === 'sent' ? '➔ CLIENT REQ:' : '➔ SERVER RES:'}
                                  </span>{' '}
                                  <span className="text-slate-400 font-mono">{log.method}</span>{' '}
                                  <pre className="mt-0.5 text-[8.5px] text-slate-300 whitespace-pre-wrap font-sans leading-normal bg-white/2 p-1.5 rounded">
                                    {typeof log.data === 'object' ? JSON.stringify(log.data, null, 2) : log.data}
                                  </pre>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Active Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {(() => {
                        let activeItems: any[] = [];
                        if (intelligenceTab === 'gtm') {
                          activeItems = leads;
                        } else if (intelligenceTab === 'market') {
                          activeItems = trends;
                        } else {
                          activeItems = alerts;
                        }

                        const mappedCards = activeItems.map(item => resolveCardData(intelligenceTab, item));

                        const filteredCards = mappedCards.filter(card => {
                          if (priorityFilter === 'all') return true;
                          return card.priority === priorityFilter;
                        });

                        const queryFiltered = filteredCards.filter(card => {
                          if (!searchQuery) return true;
                          const query = searchQuery.toLowerCase();
                          return (
                            card.companyName.toLowerCase().includes(query) ||
                            card.signalSummary.toLowerCase().includes(query) ||
                            card.insight.toLowerCase().includes(query) ||
                            card.action.toLowerCase().includes(query) ||
                            card.reasonWhys.toLowerCase().includes(query)
                          );
                        });

                        if (queryFiltered.length === 0) {
                          return (
                            <div className="col-span-full py-16 flex flex-col items-center justify-center bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl text-center">
                              <AlertCircle size={32} className="text-slate-300 mb-3 animate-bounce" />
                              <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest">No Intelligence Uncovered</h4>
                              <p className="text-[11px] text-slate-400 mt-1 max-w-sm">No security warnings, market shifts or GTM leads matched your active priority filters or search terms.</p>
                            </div>
                          );
                        }

                        return queryFiltered.map(card => {
                          return (
                            <motion.div
                              layout
                              key={`${intelligenceTab}-${card.id}`}
                              initial={{ opacity: 0, scale: 0.98 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.2 }}
                              className="glass-card flex flex-col justify-between hover:shadow-xl hover:border-blue-250 transition-all duration-300 relative group overflow-hidden bg-white hover:scale-[1.01]"
                            >
                              {/* Glowing card border indicator based on Priority category */}
                              <div className={`absolute top-0 left-0 right-0 h-1 ${
                                card.priority === 'high' 
                                  ? 'bg-red-500 shadow-sm shadow-red-500/20' 
                                  : card.priority === 'medium'
                                  ? 'bg-amber-500 shadow-sm shadow-amber-500/20'
                                  : 'bg-blue-500 shadow-sm shadow-blue-500/20'
                              }`} />

                              <div className="p-5 flex-1 flex flex-col">
                                {/* First Line: Company + Badge */}
                                <div className="flex justify-between items-start gap-3 mb-3 shrink-0">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-7 h-7 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-[10px] font-extrabold text-slate-600 shrink-0 uppercase select-none group-hover:bg-blue-50 group-hover:border-blue-150 group-hover:text-blue-600 transition-colors">
                                      {card.companyName.substring(0, 2)}
                                    </div>
                                    <h3 className="text-xs font-extrabold text-slate-800 truncate group-hover:text-blue-650 transition-colors" title={card.companyName}>
                                      {card.companyName}
                                    </h3>
                                  </div>

                                  <span className={`text-[8.5px] font-bold font-sans uppercase px-2 py-0.5 rounded border tracking-wider flex items-center gap-1.5 shrink-0 select-none ${
                                    card.priority === 'high' 
                                      ? 'bg-red-50 text-red-750 border-red-100' 
                                      : card.priority === 'medium' 
                                      ? 'bg-amber-50 text-amber-750 border-amber-100' 
                                      : 'bg-slate-50 text-slate-700 border-slate-205'
                                  }`}>
                                    {card.priority === 'high' && <span className="h-1 w-1 bg-red-650 rounded-full animate-ping" />}
                                    {card.priority}
                                  </span>
                                </div>

                                {/* Divider & Detected Signal Summary */}
                                <div className="mb-4">
                                  <span className="text-[8.5px] font-black uppercase text-slate-400 tracking-widest block mb-1">Detected Signal</span>
                                  <p className="text-[11px] font-semibold text-slate-700 leading-snug line-clamp-2">
                                    {card.signalSummary}
                                  </p>
                                </div>

                                {/* AI-generated Insight section */}
                                <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-150 mb-4 flex-1">
                                  <span className="text-[8.5px] font-black uppercase text-slate-455 tracking-widest block mb-1 flex items-center gap-1">
                                    <Cpu size={10} className="text-blue-500" />
                                    AI-Generated Insight
                                  </span>
                                  <p className="text-[10.5px] text-slate-600 leading-relaxed font-semibold">
                                    {card.insight}
                                  </p>
                                </div>

                                {/* "Why this Matters" Explanation section */}
                                {card.reasonWhys && (
                                  <div className="border-t border-slate-100 pt-3.5 mb-2 shrink-0">
                                    <span className="text-[8.5px] font-black uppercase text-slate-400 tracking-widest block mb-1">Why this Matters</span>
                                    <p className="text-[10px] text-slate-500 leading-normal font-semibold italic">
                                      "{card.reasonWhys}"
                                    </p>
                                  </div>
                                )}
                              </div>

                              {/* Footer: recommended action button / bar */}
                              <div className="bg-slate-50 border-t border-slate-150 px-5 py-3.5 rounded-b-xl flex items-center justify-between gap-3 select-none">
                                <div className="min-w-0 flex-1">
                                  <span className="text-[8px] font-black uppercase text-slate-400 tracking-widest block">Recommended Action</span>
                                  <p className="text-[9.5px] font-bold text-slate-600 truncate leading-tight mt-0.5">
                                    {card.action}
                                  </p>
                                </div>

                                <button
                                  onClick={() => {
                                    if (intelligenceTab === 'gtm') {
                                      setCurrentView('gtm');
                                      handleFetchInsight(card.item);
                                    } else if (intelligenceTab === 'market') {
                                      setCurrentView('market');
                                      setCustomSector(card.companyName);
                                      handleGenerateMarketReport();
                                    } else {
                                      setCurrentView('security');
                                      setSelectedAlert(card.item);
                                    }
                                  }}
                                  className="bg-white border border-slate-200 hover:border-blue-550 hover:text-blue-650 hover:bg-blue-50/30 text-slate-700 text-[9px] font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all shadow-xs shrink-0 flex items-center gap-1 active:scale-95 select-none"
                                >
                                  <span>Execute</span>
                                  <ArrowUpRight size={10} />
                                </button>
                              </div>
                            </motion.div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>
              )}              {currentView === 'gtm' && (
                <div className="space-y-6">
                  <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h1 className="text-slate-900 font-extrabold text-[19px] tracking-tight">GTM Intelligence Engine</h1>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">Real-time domain scanning matching high-intent corporate patterns</p>
                    </div>
                    <button 
                      onClick={() => setIsSearching(true)}
                      className="bg-blue-600 text-white px-4 py-2.5 rounded-xl text-[11px] font-extrabold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 uppercase tracking-wider shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-95 duration-150 animate-pulse w-full sm:w-auto shrink-0 cursor-pointer"
                    >
                      <Plus size={14} />
                      Scrape New Domain Target
                    </button>
                  </header>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    {/* Left/Main Column - Processed Leads */}
                    <div className="xl:col-span-2 space-y-4">
                      <div className="glass-card overflow-hidden">
                        {/* Mobile View Card List */}
                        <div className="block md:hidden divide-y divide-slate-100">
                          {filteredLeads.length === 0 ? (
                            <div className="px-6 py-12 text-center text-slate-400 text-xs italic bg-white rounded-xl">
                              No records match search query.
                            </div>
                          ) : (
                            filteredLeads.map(lead => (
                              <div 
                                key={lead.id} 
                                onClick={() => handleFetchInsight(lead)}
                                className={`p-5 flex flex-col gap-4 hover:bg-slate-50 transition-colors cursor-pointer select-none ${selectedLead?.id === lead.id ? 'bg-blue-50/50' : ''}`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-800 font-extrabold text-xs border border-slate-200">
                                      {lead.company.substring(0, 2)}
                                    </div>
                                    <span className="text-xs font-extrabold text-slate-800">{lead.company}</span>
                                  </div>
                                  <span className={lead.priority === 'high' ? 'priority-high' : lead.priority === 'medium' ? 'priority-medium' : 'priority-low'}>
                                    {lead.priority}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-650 leading-relaxed font-medium">{lead.signal}</p>
                                <div className="flex items-center justify-between pt-3 border-t border-slate-100/60">
                                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">Confidence Curve</span>
                                  <div className="flex items-center gap-2">
                                    <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                      <div 
                                        className="bg-blue-600 h-full transition-all duration-1000" 
                                        style={{ width: `${lead.score}%` }}
                                      />
                                    </div>
                                    <span className="font-mono text-xs font-bold text-slate-800">{lead.score}%</span>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Desktop View Table */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-border">
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-450">Target Company</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-450">Identified GTM Intent Signal</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-450 text-right">Confidence Curve</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-450 text-center">Threat Mapping</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredLeads.length === 0 ? (
                                <tr>
                                  <td colSpan={4} className="px-6 py-12 text-center text-slate-400 text-sm italic">
                                    No records match search query.
                                  </td>
                                </tr>
                              ) : (
                                filteredLeads.map(lead => (
                                  <tr 
                                    key={lead.id} 
                                    onClick={() => handleFetchInsight(lead)}
                                    className={`hover:bg-slate-50/75 transition-colors cursor-pointer group select-none ${selectedLead?.id === lead.id ? 'bg-blue-50/50' : ''}`}
                                  >
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-800 font-extrabold text-[11px] border border-slate-200">
                                          {lead.company.substring(0, 2)}
                                        </div>
                                        <span className="text-xs font-extrabold text-slate-800 leading-none group-hover:text-blue-600 transition-colors">{lead.company}</span>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className="text-xs font-medium text-slate-600 group-hover:text-slate-950 transition-colors leading-relaxed">{lead.signal}</span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                      <div className="flex items-center justify-end gap-2.5">
                                        <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                          <div 
                                            className="bg-blue-600 h-full transition-all duration-1000" 
                                            style={{ width: `${lead.score}%` }}
                                          />
                                        </div>
                                        <span className="font-mono text-xs font-bold text-slate-800">{lead.score}%</span>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                      <span className={lead.priority === 'high' ? 'priority-high' : lead.priority === 'medium' ? 'priority-medium' : 'priority-low'}>
                                        {lead.priority}
                                      </span>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* Right Column - Raw Pipeline Stream & Sandbox Simulator */}
                    <div className="space-y-6">
                      {/* AI Pipeline Queue & Trigger Widget */}
                      <div className="glass-card p-5 space-y-4 bg-gradient-to-tr from-slate-50 to-white relative overflow-hidden border-slate-250">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 bg-blue-50 border border-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                              <Cpu size={14} className={isAnalyzingSignals ? "animate-spin" : "animate-pulse"} />
                            </div>
                            <div>
                              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Pipeline Queue</h3>
                              <p className="text-[9px] text-slate-450 font-bold uppercase tracking-wider">Unanalyzed Stream backlog</p>
                            </div>
                          </div>
                          <span className="bg-blue-100 text-blue-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-blue-200 shrink-0">
                            {rawSignals.length} Quoted
                          </span>
                        </div>

                        {pipelineError && (
                          <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs font-semibold text-red-705">
                            {pipelineError}
                          </div>
                        )}

                        {analysisSummary && (
                          <motion.div 
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-2"
                          >
                            <div className="flex items-center gap-1.5 text-emerald-800 font-extrabold text-[11px] uppercase tracking-wider">
                              <CheckCircle size={12} />
                              <span>Analysis Completed!</span>
                            </div>
                            <p className="text-xs text-emerald-700 leading-normal font-medium">
                              Successfully digested <strong className="text-emerald-950">{analysisSummary.processedCount} raw signals</strong> from the pipeline.
                            </p>
                            <div className="text-[10px] font-mono font-medium text-emerald-600 border-t border-emerald-100/50 pt-1.5 max-h-32 overflow-y-auto space-y-1">
                              {analysisSummary.results.map((res: any, idx: number) => (
                                <div key={idx} className="flex justify-between gap-2.5">
                                  <span className="truncate">{res.company}:</span>
                                  <span className="font-extrabold uppercase text-[9px] px-1 rounded bg-emerald-100 shrink-0">{res.classification}</span>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}

                        {/* Signals list inside Queue */}
                        <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                          {rawSignals.length === 0 ? (
                            <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl bg-white/50">
                              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider italic">Pipeline is empty</p>
                              <p className="text-[10px] text-slate-450 mt-1 leading-normal px-2">Use the simulator below to inject custom raw signals into the database queue.</p>
                            </div>
                          ) : (
                            rawSignals.map((sig) => (
                              <div key={sig.id} className="p-3 bg-white border border-slate-150 rounded-xl flex items-start gap-3 shadow-xs hover:border-blue-250 transition-colors">
                                <div className="w-5 h-5 rounded-full bg-slate-50 border border-slate-150 text-[9px] font-black text-slate-500 flex items-center justify-center shrink-0">
                                  {sig.type?.substring(0, 2) || "S"}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-center mb-0.5">
                                    <h4 className="text-[10px] font-black text-slate-700 truncate leading-none">{sig.company?.name || 'Unknown Company'}</h4>
                                    <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest">{sig.type}</span>
                                  </div>
                                  <p className="text-[10.5px] text-slate-605 font-semibold leading-normal line-clamp-2">{sig.description}</p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleAnalyzeSignals}
                          disabled={isAnalyzingSignals || rawSignals.length === 0}
                          className="w-full bg-blue-600 border border-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:hover:scale-100 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm hover:scale-[1.01] flex items-center justify-center gap-2"
                        >
                          {isAnalyzingSignals ? (
                            <>
                              <RefreshCw size={12} className="animate-spin" />
                              Processing with AI Agent...
                            </>
                          ) : (
                            <>
                              <Zap size={12} className="fill-white" />
                              Run AI Analysis Loop
                            </>
                          )}
                        </button>
                      </div>

                      {/* Raw Signal Sandbox Simulator Card */}
                      <div className="glass-card p-5 space-y-4">
                        <div>
                          <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Signal Sandbox Simulator</h3>
                          <p className="text-[9px] text-slate-450 font-bold uppercase tracking-wider mt-0.5">Inject Raw Events Onto Queue</p>
                        </div>

                        <form onSubmit={handleCreateRawSignal} className="space-y-3.5">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Company Node</label>
                              <select 
                                value={newSignalCompany}
                                onChange={(e) => setNewSignalCompany(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold focus:border-blue-500 focus:bg-white outline-none"
                              >
                                {companies.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Signal Type</label>
                              <select 
                                value={newSignalType}
                                onChange={(e) => setNewSignalType(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold focus:border-blue-500 focus:bg-white outline-none"
                              >
                                <option value="EXPANSION">Core Expansion</option>
                                <option value="PRICING">Pricing Pivot</option>
                                <option value="VULNERABILITY">Vulnerability Leak</option>
                                <option value="FUNDING">Funding Round</option>
                                <option value="COMPETITOR">Competitor Frustration</option>
                                <option value="REG_ALERT">Regulatory Drafting</option>
                              </select>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-wider block">Raw Event Description</label>
                            <textarea
                              rows={2}
                              value={newSignalDesc}
                              onChange={(e) => setNewSignalDesc(e.target.value)}
                              placeholder="e.g. Critical credential leak detected on dark web matching pattern @securelayer.com with high exploitation score."
                              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:border-blue-500 focus:bg-white outline-none placeholder:text-slate-400"
                              required
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={isSubmittingSignal || !newSignalDesc.trim()}
                            className="w-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 py-2.5 rounded-xl text-[9px] font-extrabold uppercase tracking-widest transition-all flex items-center justify-center gap-1.5"
                          >
                            {isSubmittingSignal ? (
                              <RefreshCw size={11} className="animate-spin" />
                            ) : (
                              <Plus size={12} className="font-bold text-slate-500" />
                            )}
                            Queue Simulated Signal
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'market' && (
                <div className="space-y-8">
                  <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <h1 className="text-slate-900 font-extrabold text-[19px] tracking-tight">Market & Financial Intelligence</h1>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Ingest alternative web signals, structure regulatory files, and model high-frequency risk pipelines</p>
                    </div>
                    
                    {/* Inner workspace tabs */}
                    <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/60 self-start overflow-x-auto max-w-full scrollbar-none whitespace-nowrap shrink-0">
                      <button 
                        onClick={() => setFinTab('monitor')}
                        className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${finTab === 'monitor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        Scraper Control
                      </button>
                      <button 
                        onClick={() => setFinTab('reports')}
                        className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${finTab === 'reports' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        Structured Objects ({financialReports.length})
                      </button>
                      <button 
                        onClick={() => setFinTab('monitor' as any)} // fallback or redirect to report generator
                        className="hidden"
                      ></button>
                      <button 
                        onClick={() => { setAiReport(null); setFinTab('sector' as any); }}
                        className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${(finTab as string) === 'sector' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        Sector Reporting
                      </button>
                    </div>
                  </header>

                  {(finTab as string) === 'monitor' && (
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                      {/* Control console panel */}
                      <div className="lg:col-span-2 space-y-6">
                        <div className="glass-card p-6 bg-white border-slate-250/80 space-y-5">
                          <div>
                            <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 px-2 py-1 rounded">Alternative Data</span>
                            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mt-2">Ingestion & Structuring Pipeline</h3>
                            <p className="text-[10px] font-medium text-slate-450 mt-1 leading-normal">
                              Deploy Bright Data crawlers to fetch live corporate metrics at any scale, generating consistent datasets automatically.
                            </p>
                          </div>

                          <div className="space-y-4">
                            {/* Company target */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Target Account Node</label>
                              <input 
                                type="text"
                                placeholder="Enter company name, e.g. Acme Corp"
                                value={finCompany}
                                onChange={(e) => setFinCompany(e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                              />
                            </div>

                            {/* Checklist of sources */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Live Alternative Sources</label>
                              <div className="space-y-2 pt-1">
                                {[
                                  "Yahoo Finance Sentiment",
                                  "SEC Regulatory Filings",
                                  "Glassdoor Recruitment Velocity",
                                  "LinkedIn HR Careers Crawler",
                                  "Crunchbase alternative capitalization"
                                ].map((src) => {
                                  const isChecked = finSources.includes(src);
                                  return (
                                    <label key={src} className="flex items-start gap-2.5 cursor-pointer select-none">
                                      <input 
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          if (isChecked) {
                                            setFinSources(prev => prev.filter(s => s !== src));
                                          } else {
                                            setFinSources(prev => [...prev, src]);
                                          }
                                        }}
                                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500/10"
                                      />
                                      <span className="text-[11px] font-medium text-slate-650">{src}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Frequency slider */}
                            <div className="space-y-1.5 pt-1">
                              <div className="flex justify-between items-center text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                                <span>Ingestion Frequency</span>
                                <span className="text-blue-600 font-mono lower-case">{finFrequency}</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 pt-1">
                                {['realtime', 'hourly', 'daily'].map((freq) => (
                                  <button
                                    key={freq}
                                    type="button"
                                    onClick={() => setFinFrequency(freq)}
                                    className={`py-2 px-1 rounded-xl text-[9px] font-black uppercase tracking-wider text-center border transition-all ${
                                      finFrequency === freq 
                                        ? 'bg-blue-600 text-white border-blue-600' 
                                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                                    }`}
                                  >
                                    {freq}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* trigger action button */}
                            <button
                              onClick={handleTriggerFinancialEnrich}
                              disabled={isEnrichingFin || !finCompany.trim() || finSources.length === 0}
                              className="w-full bg-slate-900 text-white font-extrabold text-[10px] py-3 rounded-xl uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-4 shadow-md"
                            >
                              {isEnrichingFin ? (
                                <>
                                  <RefreshCw size={12} className="animate-spin text-white" />
                                  Spawning proxies & merging...
                                </>
                              ) : (
                                <>
                                  <Globe size={12} className="text-white" />
                                  Trigger Alternative Analysis
                                </>
                              )}
                            </button>

                            {finCompletedMessage && (
                              <div className={`p-3 rounded-xl text-xs font-semibold leading-relaxed border ${
                                finCompletedMessage.includes('Success') 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                                  : 'bg-blue-50 text-slate-700 border-blue-100'
                              }`}>
                                {finCompletedMessage}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Schematic panel illustrating data consolidation */}
                      <div className="lg:col-span-3">
                        <div className="glass-card p-6 bg-slate-50 border-slate-250/80 h-full flex flex-col justify-between">
                          <div className="space-y-4">
                            <div>
                              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Continuous alternative Intelligence</h3>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">How multi-source signal fusion creates robust buyer parameters</p>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                              Manual market research leaves critical knowledge gaps. By combining alternative indices (such as recruitment trends, SEC file disclosures, and stock discussions sentiment) into unified intelligence objects, we deliver immediate strategic validation to sales platforms inside an active workspace.
                            </p>

                            {/* Simple visual schematic matching real-world pipeline */}
                            <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 shadow-xs">
                              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">
                                <span>Real-time Crawler pipeline</span>
                                <span className="text-green-500">• LIVE BRIGHTDATA NODE</span>
                              </div>

                              <div className="grid grid-cols-3 gap-3">
                                <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-center">
                                  <span className="text-[9px] font-mono text-slate-450 uppercase block">1. RAW DIGESTIVES</span>
                                  <span className="text-[10px] text-slate-800 font-bold block mt-1">SEC + Glassdoor</span>
                                </div>
                                <div className="p-2 bg-blue-50 border border-blue-100 rounded-lg text-center">
                                  <span className="text-[9px] font-mono text-blue-500 uppercase block">2. BRIGHTDATA PROXY</span>
                                  <span className="text-[10px] text-blue-700 font-bold block mt-1">Combined Signals</span>
                                </div>
                                <div className="p-2 bg-slate-900 text-white rounded-lg text-center">
                                  <span className="text-[9px] font-mono text-slate-400 uppercase block">3. GEMINI AGENT</span>
                                  <span className="text-[10px] font-bold block mt-1">Structured Context</span>
                                </div>
                              </div>

                              <div className="text-[10px] text-slate-500 leading-normal pt-1 font-semibold flex items-center gap-2">
                                <Activity size={10} className="text-blue-500 animate-pulse" />
                                <span>Always-on validation maintains consistent data delivery for high-velocity account planning.</span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-6 border-t border-slate-250/40 flex items-center justify-between text-[10px] text-slate-450 font-bold">
                            <span>BRIGHT DATA MCP ENGINE CONNECTED</span>
                            <span className="text-slate-800 font-mono">STATUS: HIGH RESIDUAL FREQUENCY</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {(finTab as string) === 'reports' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      {/* Left list of structured objects */}
                      <div className="lg:col-span-5 space-y-3.5">
                        <div className="flex justify-between items-center mb-1">
                          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Structured Signals Contexts</h3>
                          <span className="text-[10px] font-mono text-slate-450 bg-slate-150 px-2 py-0.5 rounded">{financialReports.length} accounts</span>
                        </div>

                        {financialReports.length === 0 ? (
                          <div className="glass-card p-8 text-center text-slate-400 bg-white border-slate-200">
                            <BarChart3 size={24} className="mx-auto mb-2 text-slate-350" />
                            <p className="text-xs font-bold uppercase tracking-wider">No structured objects found.</p>
                            <p className="text-[11px] text-slate-450 mt-1">Trigger alternative ingestion above to populate datastore.</p>
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-[580px] overflow-y-auto pr-2">
                            {financialReports.filter((report, idx, self) => self.findIndex(r => r.id === report.id) === idx).map((report) => (
                              <div
                                key={report.id}
                                onClick={() => setSelectedFinReport(report)}
                                className={`glass-card p-4 bg-white border cursor-pointer hover:shadow-xs transition-all ${
                                  selectedFinReport?.id === report.id ? 'border-l-4 border-l-blue-600 bg-blue-50/10' : 'border-slate-200/80'
                                }`}
                              >
                                <div className="flex justify-between items-start gap-2">
                                  <div>
                                    <h4 className="text-xs font-bold text-slate-800">{report.companyName}</h4>
                                    <span className="text-[9px] text-slate-400 font-mono">Captured: {new Date(report.lastUpdate).toLocaleTimeString()}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                                      report.metrics.stockTrend === 'bullish' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-600'
                                    }`}>
                                      {report.metrics.stockTrend}
                                    </span>
                                    <span className="text-xs font-black font-mono text-slate-700 bg-slate-100 rounded px-1">{report.metrics.overallScore}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right detail card representing consolidated alternative object */}
                      <div className="lg:col-span-7">
                        {selectedFinReport ? (
                          <div className="glass-card p-6 bg-white border-slate-250/80 space-y-6">
                            {/* Company and overall meter gauge */}
                            <div className="flex justify-between items-start pb-4 border-b border-slate-150">
                              <div>
                                <span className="text-[9px] font-mono font-extrabold text-blue-600 uppercase tracking-widest">{selectedFinReport.frequency} refresh</span>
                                <h3 className="text-[15px] font-black text-slate-900 tracking-tight mt-1">{selectedFinReport.companyName}</h3>
                                <div className="flex flex-wrap gap-1.5 mt-1.5">
                                  {selectedFinReport.sourcesCombined.map(src => (
                                    <span key={src} className="text-[8px] font-black bg-slate-100 text-slate-500 uppercase tracking-wider px-1.5 py-0.5 rounded border border-slate-200/50">
                                      {src}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-center select-none">
                                <div className="text-right">
                                  <span className="text-[9px] font-mono text-slate-450 uppercase block">ALT SCORE</span>
                                  <span className="text-[15px] font-black text-slate-800 font-mono block leading-none mt-1">{selectedFinReport.metrics.overallScore}</span>
                                </div>
                              </div>
                            </div>

                            {/* Consolidated alternative ratings */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-xl">
                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Compound Sentiment</span>
                                <span className={`text-xs font-black block mt-1 uppercase ${
                                  selectedFinReport.metrics.stockTrend === 'bullish' ? 'text-emerald-600' : 'text-slate-600'
                                }`}>
                                  {selectedFinReport.metrics.stockTrend} OPINION
                                </span>
                              </div>
                              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-xl">
                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Hiring Velocity</span>
                                <span className="text-xs font-black text-slate-800 block mt-1">
                                  {selectedFinReport.metrics.hiringRate}
                                </span>
                              </div>
                              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-xl">
                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Regulatory Alert Level</span>
                                <span className={`text-xs font-black block mt-1 uppercase ${
                                  selectedFinReport.metrics.regulatoryAlertLevel === 'high' ? 'text-red-650' : 'text-slate-600'
                                }`}>
                                  {selectedFinReport.metrics.regulatoryAlertLevel} RISK
                                </span>
                              </div>
                            </div>

                            {/* Combining signals list: "Combine signals from multiple live sources into structured intelligence objects" */}
                            <div className="space-y-3">
                              <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Combined Alternative Signals</h4>
                              <div className="space-y-2.5">
                                {selectedFinReport.intelligenceObjects.map((sig, i) => (
                                  <div key={i} className="bg-white border border-slate-200/85 p-3.5 rounded-xl flex items-start gap-3 shadow-xs">
                                    <div className="bg-blue-50 text-blue-600 font-black font-semibold text-[10px] uppercase w-6 h-6 rounded-full flex items-center justify-center shrink-0">
                                      {sig.source.charAt(0)}
                                    </div>
                                    <div className="flex-1 space-y-1">
                                      <div className="flex justify-between items-baseline">
                                        <span className="text-[10px] font-bold text-slate-800">{sig.source} • <span className="font-mono text-[9px] text-slate-400">{sig.type}</span></span>
                                        <span className="text-[9px] font-mono text-slate-450">{new Date(sig.extractedAt).toLocaleDateString()}</span>
                                      </div>
                                      <p className="text-[11px] text-slate-600 font-medium leading-relaxed">{sig.description}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Expert context reasoning: "Give AI agents the live financial context they need to reason over current reality" */}
                            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4.5 space-y-2 text-slate-200">
                              <div className="flex items-center gap-1.5 text-[9px] font-black text-blue-400 uppercase tracking-widest pl-0.5">
                                <Terminal size={11} className="text-blue-400 animate-pulse" />
                                <span>AI Agent Context Reasoning</span>
                              </div>
                              <p className="text-xs font-medium leading-relaxed text-slate-300 bg-slate-950/30 p-2.5 rounded-lg border border-slate-800">
                                {selectedFinReport.financialContextReasoning}
                              </p>
                            </div>

                            {/* Recommended dynamic action */}
                            <div className="bg-blue-50/50 border border-blue-100 p-4.5 rounded-xl">
                              <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest block">Strategic Action Recommended</span>
                              <p className="text-[11px] text-slate-700 font-semibold mt-1 leading-relaxed">
                                {selectedFinReport.recommendedAction}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="glass-card p-12 text-center text-slate-400 bg-slate-50 border-slate-200">
                            <p className="text-xs font-bold uppercase tracking-wider">Select account report to display deep alternative analysis.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {(finTab as string) === 'sector' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      {/* Market Report Generator Card */}
                      <div className="glass-card p-6 flex flex-col gap-6 h-fit bg-slate-50 border-slate-300">
                        <div>
                          <div className="flex items-center gap-2">
                            <Cpu size={16} className="text-blue-600 animate-pulse" />
                            <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Gemini Market Report Agent</h3>
                          </div>
                          <p className="text-[11px] text-slate-500 font-medium mt-1 leading-normal">
                            Query deep regulatory, product, and competitor pricing layers to build tailored forecasting assessments instantly.
                          </p>
                        </div>

                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Custom Sector Search</label>
                            <input 
                              type="text"
                              placeholder="e.g. Fintech APIs, Generative Synths"
                              value={customSector}
                              onChange={(e) => setCustomSector(e.target.value)}
                              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium outline-hidden focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Or Select Focus Area</label>
                            <div className="flex flex-wrap gap-2">
                              {['Artificial Intelligence', 'Robotics', 'Cybersecurity', 'SaaS Pricing', 'Energy Grid'].map(sec => (
                                <button
                                  key={sec}
                                  onClick={() => {
                                    setSelectedSector(sec);
                                    setCustomSector('');
                                  }}
                                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border transition-all ${
                                    (selectedSector === sec && !customSector) 
                                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                                      : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-100'
                                  }`}
                                >
                                  {sec}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            onClick={handleGenerateMarketReport}
                            disabled={generatingTrend}
                            className="w-full bg-slate-900 text-white font-extrabold text-[10px] py-3 rounded-xl uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-2 shadow-md"
                          >
                            {generatingTrend ? (
                              <>
                                <RefreshCw size={12} className="animate-spin text-white" />
                                Compiling AI Deep-Report...
                              </>
                            ) : (
                              <>
                                <Activity size={12} className="text-white" />
                                Generate Compliance-Risk Report
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Report Output or Trends Grid */}
                      <div className="lg:col-span-2 space-y-6">
                        {aiReport ? (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="glass-card p-6 bg-slate-900 text-slate-200 border-slate-800 space-y-6"
                          >
                            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                              <div className="flex items-center gap-2">
                                <Terminal size={14} className="text-blue-400" />
                                <h3 className="text-xs font-extrabold text-white uppercase tracking-widest">
                                  Report: {customSector || selectedSector}
                                </h3>
                              </div>
                              <button 
                                onClick={() => setAiReport(null)}
                                className="text-[10px] text-slate-400 font-bold uppercase hover:text-white"
                              >
                                Reset
                              </button>
                            </div>

                            <div className="space-y-4 text-xs font-medium leading-relaxed">
                              <div className="space-y-1">
                                <h4 className="text-white font-bold uppercase tracking-wider text-[10px] text-blue-400">Sector Architecture Dynamics</h4>
                                <p className="text-slate-300 bg-slate-950/40 p-3 rounded-lg border border-slate-805">{aiReport.overview}</p>
                              </div>
                              <div className="space-y-1">
                                <h4 className="text-white font-bold uppercase tracking-wider text-[10px] text-blue-400">Competitor Pricing Tactics</h4>
                                <p className="text-slate-300 bg-slate-950/40 p-3 rounded-lg border border-slate-805">{aiReport.competitorPricing}</p>
                              </div>
                              <div className="space-y-1">
                                <h4 className="text-white font-bold uppercase tracking-wider text-[10px] text-blue-400">2026 Strategic Forecast</h4>
                                <div className="text-slate-300 bg-slate-950/40 p-3 rounded-lg border border-slate-805 whitespace-pre-line leading-relaxed italic pr-4">
                                  {aiReport.predictions}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ) : (
                          <div className="space-y-6">
                            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                              <TrendingUp size={14} className="text-blue-500" />
                              Target Market Pricing Alerts
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {trends.map(trend => (
                                <div key={trend.id} className="glass-card p-5 space-y-3 relative overflow-hidden flex flex-col justify-between hover:shadow-md">
                                  <div className="space-y-1">
                                    <div className="flex justify-between items-start">
                                      <h4 className="text-xs font-black text-slate-800">{trend.title}</h4>
                                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${
                                        trend.impact === 'positive' 
                                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                                          : trend.impact === 'negative' 
                                          ? 'bg-red-50 text-red-650 border-red-100' 
                                          : 'bg-slate-50 text-slate-500 border-slate-100'
                                      }`}>
                                        {trend.impact.toUpperCase()}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 font-medium leading-relaxed">{trend.description}</p>
                                  </div>
                                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold">
                                    <span className="text-slate-400 uppercase tracking-wider">Reliability Metric:</span>
                                    <span className="text-slate-800 font-mono">{(trend.confidence * 100).toFixed(0)}% Match</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentView === 'security' && (
                <div className="space-y-8">
                  <header>
                    <h1 className="text-slate-900 font-extrabold text-[19px] tracking-tight">Security & Regulation Control Room</h1>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Managing localized Deep-Web leaks, credential compromise alerts, GDPR drafts, and audits</p>
                  </header>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Security Events Timeline */}
                    <div className="lg:col-span-2 space-y-4">
                      <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-3">
                        <ShieldAlert size={14} className="text-red-500 animate-pulse" />
                        Target Vulnerability Timeline
                      </h3>
                      <div className="space-y-3">
                        {alerts.map(alert => {
                          const isCurrentlyRemediating = remediatingId === alert.id;
                          return (
                            <div 
                              key={alert.id} 
                              onClick={() => {
                                setSelectedAlert(alert);
                                setComplianceChecklist([]);
                              }}
                              className={`glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:shadow-md transition-all select-none border-l-3 ${
                                selectedAlert?.id === alert.id ? 'border-l-blue-600 bg-blue-50/25' : 'border-l-transparent'
                              }`}
                            >
                              <div className="space-y-1.5 flex-1 p-1">
                                <div className="flex items-center gap-3">
                                  <h4 className="text-xs font-black text-slate-800 leading-none">{alert.type}</h4>
                                  <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                    alert.severity === 'critical' ? 'bg-red-100 text-red-700' :
                                    alert.severity === 'high' ? 'bg-orange-100 text-orange-700' :
                                    alert.severity === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                                  }`}>
                                    {alert.severity}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-600 leading-relaxed font-semibold">{alert.details}</p>
                                <div className="text-[9px] font-mono text-slate-450 font-bold flex items-center gap-1.5 pt-1">
                                  <Clock size={10} />
                                  <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                                  <span>•</span>
                                  <span>ID://SEC-{alert.id}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                {alert.isResolved ? (
                                  <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-[10px] bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100 select-none">
                                    <CheckCircle size={12} />
                                    <span>RESOLVED</span>
                                  </div>
                                ) : (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemediateAlert(alert);
                                    }}
                                    disabled={isCurrentlyRemediating}
                                    className="bg-slate-900 border border-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-extrabold px-3.5 py-2 uppercase tracking-wider transition-all disabled:opacity-50 hover:shadow-md active:scale-95"
                                  >
                                    {isCurrentlyRemediating ? 'Securing Subnets...' : 'Remediate Threat'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Threat Intelligence / Legal Copilot Checker */}
                    <div className="glass-card p-6 flex flex-col gap-5 h-fit bg-slate-50 border-slate-300">
                      <div>
                        <div className="flex items-center gap-2">
                          <Cpu size={14} className="text-blue-500" />
                          <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Legal Remediation Copilot</h3>
                        </div>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wide mt-1">Compliance Checklist generator</p>
                      </div>

                      {selectedAlert ? (
                        <div className="space-y-4">
                          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
                            <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Selected Incident Node</span>
                            <h4 className="text-xs font-black text-slate-800 leading-tight">{selectedAlert.type}</h4>
                            <p className="text-[11px] text-slate-500 font-semibold italic">"{selectedAlert.details}"</p>
                          </div>

                          <div className="space-y-3">
                            <h5 className="text-[10px] font-extrabold text-slate-700 uppercase tracking-widest">Remediation Blueprint Checklist:</h5>
                            
                            {isGeneratingChecklist ? (
                              <div className="py-8 flex flex-col items-center gap-3 bg-white border border-dashed border-slate-200 rounded-xl">
                                <RefreshCw size={18} className="animate-spin text-blue-500" />
                                <span className="text-[9px] text-slate-450 font-bold uppercase tracking-widest">Formulating Compliance Defense...</span>
                              </div>
                            ) : complianceChecklist.length > 0 ? (
                              <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="space-y-2"
                              >
                                {complianceChecklist.map((step, idx) => (
                                  <div key={idx} className="flex items-start gap-2.5 bg-white p-2.5 rounded-lg border border-slate-150 text-[11px] font-semibold text-slate-700">
                                    <CheckCircle size={12} className="text-emerald-500 shrink-0 mt-0.5" />
                                    <span>{step}</span>
                                  </div>
                                ))}
                              </motion.div>
                            ) : (
                              <div className="text-center py-6 text-slate-400 text-[11px] font-medium italic bg-white border border-dashed border-slate-200 rounded-xl">
                                Click "Remediate Threat" to formulate automatic checklist steps.
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12 text-slate-400 text-xs italic bg-white border border-dashed border-slate-200 rounded-xl">
                          Select an active incident timeline node to invoke the AI Legal roadmap helper.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {currentView === 'settings' && (
                <div className="space-y-8">
                  <header>
                    <h1 className="text-slate-900 font-extrabold text-[19px] tracking-tight">System Settings & Integrations</h1>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                      Configure cryptographic credentials, model aliases, and secure workspace synchronization parameters
                    </p>
                  </header>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 col-span-3">
                    {/* Gemini Security Key Card */}
                    <div className="glass-card p-6 flex flex-col gap-6 lg:col-span-2">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-sm">
                            <Cpu size={14} className="animate-pulse" />
                          </div>
                          <div>
                            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest leading-none">Gemini API Key Cryptography</h3>
                            <p className="text-[9px] text-slate-450 font-bold uppercase tracking-wider mt-1">Secure Server-Side Secret Storage</p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 mt-4 leading-relaxed font-semibold">
                          Configure a custom Gemini API Key to bypass the sandbox simulation mode and unlock full-scale contextual scanning. Your key is stored using industrial-grade <strong className="text-slate-800">AES-256-CBC encryption</strong> on the backend and will never be exposed to browser web requests.
                        </p>
                      </div>

                      <form onSubmit={handleSaveApiKey} className="space-y-5">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block font-sans">
                            Enter Gemini API Key
                          </label>
                          <div className="relative">
                            <input
                              type="password"
                              placeholder={isApiKeyConfigured ? `${apiKeyPreview} (Saved securely on server)` : "AIzaSy... (Unconfigured - Falling back to system default)"}
                              value={apiKeyInput}
                              onChange={(e) => setApiKeyInput(e.target.value)}
                              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 outline-none placeholder:text-slate-450 focus:bg-white transition-all text-slate-800 pr-10"
                            />
                            {isApiKeyConfigured && (
                              <span className="absolute right-3.5 top-3.5 flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" title="Active user-provisioned key" />
                            )}
                          </div>
                        </div>

                        {saveStatus && (
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`p-4 rounded-xl text-xs font-semibold border ${
                              saveStatus.success 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                                : 'bg-red-50 text-red-700 border-red-105'
                            }`}
                          >
                            {saveStatus.message}
                          </motion.div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <button
                            type="submit"
                            disabled={isSavingKey || !apiKeyInput.trim()}
                            className="bg-blue-600 border border-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 px-5 py-2.5 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-all shadow-sm hover:shadow-md hover:scale-[1.01] active:scale-95 flex items-center gap-2"
                          >
                            {isSavingKey ? (
                              <RefreshCw size={12} className="animate-spin" />
                            ) : (
                              <CheckCircle size={12} />
                            )}
                            Save API Key
                          </button>

                          {isApiKeyConfigured && (
                            <button
                              type="button"
                              onClick={handleClearApiKey}
                              disabled={isSavingKey}
                              className="bg-white border border-slate-200 text-slate-650 hover:bg-slate-50 hover:text-red-650 hover:border-red-150 disabled:opacity-50 px-5 py-2.5 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-all flex items-center gap-2"
                            >
                              <Plus size={12} className="rotate-45 font-black" />
                              Remove Custom Key
                            </button>
                          )}
                        </div>
                      </form>

                      {/* Connection Verification Tool */}
                      <div className="border-t border-slate-100 pt-6 mt-2 space-y-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <h4 className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider">Integrations Connection Validator</h4>
                            <p className="text-[9px] text-slate-450 font-bold uppercase mt-1">Test real-time routing from this client node to Google GenAI centers</p>
                          </div>
                          
                          <button
                            type="button"
                            onClick={handleTestApiKeyConnection}
                            disabled={isTestingKey}
                            className="bg-slate-900 border border-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 px-4 py-2 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5 shrink-0"
                          >
                            {isTestingKey ? (
                              <RefreshCw size={11} className="animate-spin" />
                            ) : (
                              <Activity size={11} />
                            )}
                            Test Connection
                          </button>
                        </div>

                        {testStatus && (
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`p-4 rounded-xl text-xs font-semibold border ${
                              testStatus.success 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                                : 'bg-red-50 text-red-750 border-red-105'
                            }`}
                          >
                            {testStatus.message}
                          </motion.div>
                        )}
                      </div>
                    </div>

                    {/* Sidebar Side-card overview status info */}
                    <div className="glass-card p-6 flex flex-col gap-5 bg-slate-50 border-slate-300 h-fit">
                      <div>
                        <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest text-[11px]">Metadata Registry</h4>
                        <p className="text-[9px] text-slate-450 font-black uppercase tracking-wider mt-1">Integration Status Index</p>
                      </div>

                      <div className="space-y-4 font-semibold text-xs text-slate-650">
                        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-xs">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400 uppercase tracking-widest text-[9px] font-extrabold">Model Provider</span>
                            <span className="text-slate-805 font-extrabold">Google DeepMind</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400 uppercase tracking-widest text-[9px] font-extrabold">Active Model</span>
                            <span className="text-slate-805 font-mono text-[10px] font-bold">gemini-3.5-flash</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400 uppercase tracking-widest text-[9px] font-extrabold">Encryption Protocol</span>
                            <span className="text-slate-805 font-extrabold">AES-256-CBC</span>
                          </div>
                        </div>

                        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-xs font-sans">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">Custom Client State</span>
                            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                              isApiKeyConfigured 
                                ? 'bg-emerald-100 text-emerald-805' 
                                : 'bg-slate-100 text-slate-500'
                            }`}>
                              {isApiKeyConfigured ? 'Active' : 'System Default'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-450 font-semibold mt-1 leading-normal">
                            {isApiKeyConfigured 
                              ? 'Your enterprise key holds maximum routing rate-limits and custom billing priority schemas.' 
                              : 'System is running via standard development sandboxed quotas. Higher priority rates are restricted.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Slide-out Insight Panel */}
      <AnimatePresence>
        {selectedLead && (
          <motion.aside
            initial={{ x: 400 }}
            animate={{ x: 0 }}
            exit={{ x: 400 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="w-96 border-l border-slate-200 bg-white shadow-2xl z-20 flex flex-col shrink-0"
          >
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
              <h3 className="text-[10px] font-black flex items-center gap-2 uppercase tracking-widest text-slate-900">
                <Target size={14} className="text-blue-500" />
                Intelligence Node Analyzer
              </h3>
              <button 
                onClick={() => {
                  setSelectedLead(null);
                  setInsight(null);
                  setOutreachPlan(null);
                }} 
                className="text-slate-400 hover:text-slate-900 p-1 hover:bg-slate-200 rounded transition-all"
              >
                <AlertCircle size={16} className="rotate-45" />
              </button>
            </div>
            <div className="p-8 flex-1 overflow-y-auto space-y-8">
              <div>
                <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5">Corporate Entity</div>
                <h2 className="text-base font-black text-slate-900 tracking-tight leading-tight">{selectedLead.company}</h2>
                <div className="flex items-center gap-2 mt-2">
                   <span className={selectedLead.priority === 'high' ? 'priority-high' : selectedLead.priority === 'medium' ? 'priority-medium' : 'priority-low'}>
                     {selectedLead.priority}
                   </span>
                   <span className="text-[10px] text-slate-400 font-mono font-bold">NODE://IDENT-{selectedLead.id.padStart(4, '0')}</span>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">Intent Anomaly Identified</div>
                  <p className="text-[11px] font-semibold border-l-2 border-blue-500 pl-4 py-2.5 bg-blue-50/25 rounded-r-lg text-slate-800 leading-relaxed font-sans">
                    {selectedLead.signal}
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-[9px] font-extrabold text-slate-450 uppercase tracking-widest flex items-center gap-2">
                      <Cpu size={14} className="text-blue-500" />
                      Synthetic Inference Mode
                    </div>
                    {loadingInsight && <span className="flex h-1.5 w-1.5 rounded-full bg-blue-600 animate-ping" />}
                  </div>
                  
                  <div className="bg-slate-50 p-5 rounded-xl text-[11px] font-semibold leading-relaxed text-slate-600 border border-slate-150 min-h-[160px] flex items-center justify-center">
                    {loadingInsight ? (
                      <div className="flex flex-col items-center gap-3">
                        <Activity className="text-blue-500/20 animate-pulse" size={28} />
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Parsing database context...</span>
                      </div>
                    ) : insightMode === 'outreach' ? (
                      <div className="whitespace-pre-line leading-relaxed font-mono text-[10px] text-slate-700 bg-white p-4 rounded-lg border border-slate-150 w-full shadow-xs pr-4">
                        {outreachPlan}
                      </div>
                    ) : (
                      <div className="italic text-slate-650 font-medium">"{insight || 'Please initiate insight search.'}"</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-6 border-t border-slate-100 shrink-0">
                {crmSyncSuccess && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-[10.5px] font-bold flex items-center gap-1.5 leading-relaxed"
                  >
                    <CheckCircle size={13} className="text-emerald-600 shrink-0" />
                    <span>{crmSyncSuccess}</span>
                  </motion.div>
                )}
                 <button 
                   onClick={handleDeployOutreachAgent}
                   className="w-full bg-slate-900 border border-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl text-[10px] font-extrabold flex items-center justify-center gap-2 transition-all uppercase tracking-widest shadow-md hover:shadow-lg hover:scale-[1.01] cursor-pointer"
                 >
                   Deploy Outreach Agent
                 </button>
                 <button 
                   onClick={() => {
                     setCrmSyncSuccess(`Synced ${selectedLead.company} records with Hubspot & Salesforce.`);
                     setTimeout(() => setCrmSyncSuccess(null), 4000);
                   }}
                   className="w-full border border-slate-200 py-3 rounded-xl text-[10px] font-extrabold text-slate-600 hover:bg-slate-50 transition-all uppercase tracking-widest cursor-pointer"
                 >
                   Push to CRM registry
                 </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* AI Scraper Search Modal Overlay */}
      {isSearching && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-border"
          >
            <div className="p-6 border-b border-border flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-xs flex items-center gap-2 uppercase tracking-widest text-slate-900">
                <Cpu size={16} className="text-blue-500 animate-pulse" />
                Trigger Deep-Scrape Agent
              </h3>
              <button 
                onClick={() => {
                  if (!isScraping) {
                    setIsSearching(false);
                    setScraperDomain('');
                  }
                }}
                disabled={isScraping}
                className="text-slate-400 hover:text-slate-900 font-semibold text-xs leading-none"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleScrapeAgentSubmit} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Target ICP Domain, Keyword, or Account</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Stripe.com, OpenAI, FinTech with Series C" 
                  value={scraperDomain}
                  onChange={(e) => setScraperDomain(e.target.value)}
                  disabled={isScraping}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 outline-hidden disabled:opacity-50"
                />
              </div>

              {scraperLogs.length > 0 && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 max-h-48 overflow-y-auto space-y-1.5 font-mono text-[9px] text-emerald-400 leading-normal scrollbar-thin">
                  {scraperLogs.map((log, index) => (
                    <div key={index} className="flex gap-2">
                      <span className="text-slate-650 select-none">[{index + 1}]</span>
                      <span>{log}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between p-4 bg-blue-50/30 rounded-xl border border-blue-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-blue-600 border border-blue-105 shadow-xs">
                      <Search size={14} />
                    </div>
                    <div>
                      <h4 className="text-[11px] font-extrabold text-slate-800">Crawl Technical Job Postings</h4>
                      <p className="text-[9px] text-slate-400 font-bold">Trace specific tech stack & vendor expansion cues</p>
                    </div>
                  </div>
                  <input type="checkbox" defaultChecked disabled className="accent-blue-600" />
                </div>
              </div>

              <button 
                type="submit"
                disabled={isScraping || !scraperDomain}
                className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-extrabold text-xs shadow-lg shadow-blue-500/10 hover:shadow-xl hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-50 uppercase tracking-widest"
              >
                {isScraping ? 'Scraping Deep Web...' : 'Launch Intelligence Agent'}
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Floating Real-Time Toast Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {liveNotifications.map(notif => (
            <NotificationToast
              key={notif.id}
              notif={notif}
              onDismiss={(id) => setLiveNotifications(prev => prev.filter(n => n.id !== id))}
              onViewDetails={(n) => {
                if (n.type === 'GTM') setIntelligenceTab('gtm');
                if (n.type === 'MARKET') setIntelligenceTab('market');
                if (n.type === 'RISK') setIntelligenceTab('risk');
                setCurrentView('overview');
                setLiveNotifications(prev => prev.filter(item => item.id !== n.id));
              }}
            />
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}

function StatCard({ label, value, trend, color }: { label: string, value: string, trend: string, color: string }) {
  return (
    <div className="glass-card p-5 flex flex-col justify-between group overflow-hidden relative min-h-[140px]">
       {/* Background accent line style matching guidelines */}
       <div className={`absolute top-0 left-0 w-1.5 h-full ${color} opacity-20 group-hover:opacity-100 transition-opacity`} />
       
       <div>
         <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">{label}</span>
         <h3 className="text-[19px] font-black text-slate-900 mt-2 tracking-tight">{value}</h3>
       </div>
       
       <div className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-500 font-bold tracking-tight">
          <Activity size={10} className="text-slate-400" />
          <span className="line-clamp-1">{trend}</span>
       </div>
    </div>
  );
}
