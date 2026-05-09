import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import {
  ArrowLeft, RefreshCw, Activity, AlertTriangle, ShieldAlert,
  TrendingUp, TrendingDown, Users, Zap, MapPin, BarChart2,
  CheckCircle, XCircle, Info, Cpu, FileText, AlertCircle
} from 'lucide-react';
import {
  buildInjuryMetadata, aggregateAnalytics, generateGovInsights,
  GovAnalytics, GovInsight
} from '../services/govIntelligenceService';

interface GovDashboardProps { onBack: () => void; }

const SEVERITY_COLORS = {
  critical: 'bg-red-500/20 border-red-500/50 text-red-400',
  high: 'bg-orange-500/20 border-orange-500/50 text-orange-400',
  medium: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400',
  low: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
};
const INSIGHT_COLORS = {
  critical: 'bg-red-500/10 border-red-500/30 text-red-400',
  warning: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
  info: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400',
};
const INSIGHT_ICONS = { trend: TrendingUp, alert: AlertTriangle, recommendation: CheckCircle, prediction: Cpu, compliance: Activity };

export default function GovDashboard({ onBack }: GovDashboardProps) {
  const [analytics, setAnalytics] = useState<GovAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'districts' | 'sports' | 'insights'>('overview');

  const [rawInjuries, setRawInjuries] = useState<any[] | null>(null);
  const [rawPlans, setRawPlans] = useState<any[] | null>(null);
  const [rawProfiles, setRawProfiles] = useState<any[] | null>(null);

  // Set up live real-time listeners for all 3 collections
  useEffect(() => {
    const unsubInjuries = onSnapshot(collection(db, 'injuries'), (snap) => {
      setRawInjuries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    const unsubPlans = onSnapshot(collection(db, 'recoveryPlans'), (snap) => {
      setRawPlans(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    const unsubProfiles = onSnapshot(collection(db, 'profiles'), (snap) => {
      setRawProfiles(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubInjuries();
      unsubPlans();
      unsubProfiles();
    };
  }, []);

  // Compute live analytics whenever raw data changes
  useEffect(() => {
    if (!rawInjuries || !rawPlans || !rawProfiles) return;
    
    const metadata = buildInjuryMetadata(rawInjuries, rawPlans, rawProfiles);
    const base = aggregateAnalytics(metadata);
    
    setAnalytics(prev => ({
      ...base,
      insights: prev?.insights || [],
      policyRecommendations: prev?.policyRecommendations || []
    }));
    setLastUpdated(new Date());
    setLoading(false);
  }, [rawInjuries, rawPlans, rawProfiles]);

  // Generate AI Insights only on first load or manual refresh
  const generateAI = useCallback(async (force = false) => {
    if (!rawInjuries || !rawPlans || !rawProfiles || aiLoading) return;
    if (!force && analytics?.insights?.length) return; // Only run once unless forced
    
    setAiLoading(true);
    try {
      const metadata = buildInjuryMetadata(rawInjuries, rawPlans, rawProfiles);
      const base = aggregateAnalytics(metadata);
      const ai = await generateGovInsights(base, metadata);
      setAnalytics(prev => prev ? { ...prev, ...ai } : null);
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  }, [rawInjuries, rawPlans, rawProfiles, analytics?.insights?.length, aiLoading]);

  // Trigger initial AI generation once raw data is loaded
  useEffect(() => {
    if (rawInjuries && rawPlans && rawProfiles && !analytics?.insights?.length && !aiLoading) {
      generateAI();
    }
  }, [rawInjuries, rawPlans, rawProfiles, generateAI, analytics?.insights?.length, aiLoading]);

  const kpiDefs = analytics ? [
    { label: 'Total Injuries', value: analytics.kpis.totalInjuries, icon: Activity, color: 'indigo', trend: '+12%' },
    { label: 'Active Recoveries', value: analytics.kpis.activeRecoveries, icon: Users, color: 'emerald', trend: '-3%' },
    { label: 'Emergency Cases', value: analytics.kpis.emergencyCases, icon: AlertTriangle, color: 'red', trend: '+5%' },
    { label: 'High-Risk Athletes', value: analytics.kpis.highRiskAthletes, icon: ShieldAlert, color: 'orange', trend: '+8%' },
    { label: 'Recovery Compliance', value: `${analytics.kpis.complianceRate}%`, icon: CheckCircle, color: 'teal', trend: '+2%' },
    { label: 'Reinjury Rate', value: `${analytics.kpis.reinjuryRate}%`, icon: TrendingDown, color: 'yellow', trend: '-1%' },
  ] : [];

  if (loading) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6">
      <div className="relative">
        <div className="w-20 h-20 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
        <Cpu className="w-8 h-8 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
      </div>
      <div className="text-center">
        <p className="text-xl font-black italic uppercase tracking-tighter text-white">Loading Intelligence</p>
        <p className="text-slate-500 text-sm mt-1">Aggregating anonymous injury metadata...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 py-4 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Live Intelligence</span>
            </div>
            <h1 className="text-2xl font-black italic tracking-tighter uppercase text-slate-100">
              Gov Sports <span className="text-indigo-500">Health Intel</span>
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[10px] text-slate-500 hidden sm:block">
              Updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => generateAI(true)}
            className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-white hover:border-indigo-500/50 transition-all flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${aiLoading ? 'animate-spin text-indigo-400' : ''}`} />
            <span className="text-[10px] uppercase font-bold hidden sm:inline">Refresh AI</span>
          </button>
        </div>
      </div>

      {/* System Status Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl px-6 py-4 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-xs font-bold text-emerald-400">System Active</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Activity className="w-3 h-3 text-emerald-400 animate-pulse" /> Live Streaming
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Cpu className="w-3 h-3" />
          {aiLoading ? <span className="text-yellow-400 animate-pulse">AI Processing...</span> : 'AI Insights Ready'}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <MapPin className="w-3 h-3" /> {analytics?.districtHeatmap.length || 0} Districts Monitored
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-900/50 p-1 rounded-2xl border border-slate-800 overflow-x-auto">
        {(['overview', 'districts', 'sports', 'insights'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 min-w-[100px] py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            {tab === 'overview' ? '📊 Overview' : tab === 'districts' ? '🗺️ Districts' : tab === 'sports' ? '⚽ Sports' : '🤖 AI Insights'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">

        {/* ── OVERVIEW TAB ─────────────────────────────── */}
        {activeTab === 'overview' && analytics && (
          <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {kpiDefs.map((kpi, i) => (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition-all"
                >
                  <div className={`absolute top-0 right-0 w-20 h-20 rounded-full blur-2xl opacity-20 -mr-10 -mt-10 bg-${kpi.color}-500`} />
                  <div className={`w-9 h-9 rounded-xl bg-${kpi.color}-500/10 flex items-center justify-center mb-3`}>
                    <kpi.icon className={`w-5 h-5 text-${kpi.color}-400`} />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">{kpi.label}</p>
                  <p className="text-3xl font-black italic text-white">{kpi.value}</p>
                  <p className={`text-xs font-bold mt-1 ${kpi.trend.startsWith('+') && kpi.label !== 'Recovery Compliance' ? 'text-red-400' : 'text-emerald-400'}`}>
                    {kpi.trend} this month
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Weekly Trend */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-400" /> Weekly Injury Trend
              </h3>
              <div className="flex items-end gap-2 h-36">
                {analytics.weeklyTrend.map((w, i) => {
                  const max = Math.max(...analytics.weeklyTrend.map(x => x.count), 1);
                  const h = Math.max((w.count / max) * 100, 8);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                      <span className="text-[9px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">{w.count}</span>
                      <motion.div
                        initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: i * 0.1 }}
                        className="w-full bg-indigo-600 rounded-t-lg hover:bg-indigo-500 transition-colors cursor-pointer"
                        style={{ minHeight: '8px' }}
                      />
                      <span className="text-[8px] text-slate-600 text-center leading-none">{w.week.split(' ')[0]}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Severity + Emergency Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Severity */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Severity Breakdown</h3>
                {analytics.severityBreakdown.map(s => {
                  const total = analytics.kpis.totalInjuries || 1;
                  const pct = Math.round((s.count / total) * 100);
                  const color = s.severity === 'Emergency' ? 'red' : s.severity === 'High' ? 'orange' : s.severity === 'Moderate' ? 'yellow' : 'emerald';
                  return (
                    <div key={s.severity} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-300">{s.severity}</span>
                        <span className={`text-${color}-400`}>{s.count} ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }}
                          className={`h-full bg-${color}-500 rounded-full`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recovery Compliance */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Recovery Compliance</h3>
                {analytics.recoveryCompliance.map(rc => {
                  const total = analytics.kpis.totalInjuries || 1;
                  const pct = Math.round((rc.count / total) * 100);
                  const color = rc.status === 'Compliant' ? 'emerald' : rc.status === 'Active Recovery' ? 'indigo' : 'red';
                  return (
                    <div key={rc.status} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-300">{rc.status}</span>
                        <span className={`text-${color}-400`}>{rc.count} ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }}
                          className={`h-full bg-${color}-500 rounded-full`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Emergency Incidents */}
            <div className="bg-red-500/5 border border-red-500/20 rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Emergency Incident Tracker
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {analytics.emergencyIncidents.map(e => (
                  <div key={e.type} className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-center">
                    <p className="text-2xl font-black text-red-400">{e.count}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-red-300/60 mt-1">{e.type}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── DISTRICTS TAB ─────────────────────────────── */}
        {activeTab === 'districts' && analytics && (
          <motion.div key="districts" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-400" /> District Injury Heatmap
              </h3>
              <p className="text-xs text-slate-500">Injury frequency & severity by district. Updates with each new scan.</p>
              <div className="space-y-3">
                {analytics.districtHeatmap.map((d, i) => (
                  <motion.div
                    key={d.district}
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    className={`flex items-center justify-between p-4 rounded-2xl border ${SEVERITY_COLORS[d.severity]}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-center w-8">
                        <p className="text-lg font-black">{i + 1}</p>
                      </div>
                      <div>
                        <p className="font-black italic uppercase tracking-tight">{d.district}</p>
                        <p className="text-[10px] uppercase tracking-widest opacity-70">{d.severity} risk zone</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black">{d.count}</p>
                      <p className="text-[10px] uppercase tracking-widest opacity-60">injuries</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Top Hotspot AI Note */}
            {analytics.districtHeatmap[0] && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-3xl p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-black italic uppercase tracking-tight text-red-300">Hotspot Alert: {analytics.districtHeatmap[0].district}</p>
                    <p className="text-sm text-red-300/70 mt-1">
                      High injury density detected. {analytics.districtHeatmap[0].count} cases recorded.
                      Recommend deploying mobile physiotherapy units and sports safety officers immediately.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ── SPORTS TAB ─────────────────────────────── */}
        {activeTab === 'sports' && analytics && (
          <motion.div key="sports" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {analytics.sportBreakdown.map((s, i) => {
                const max = analytics.sportBreakdown[0]?.count || 1;
                const pct = Math.round((s.count / max) * 100);
                const icons: Record<string, string> = { Football: '⚽', Cricket: '🏏', Basketball: '🏀', Athletics: '🏃', Kabaddi: '🤼', Hockey: '🏑' };
                return (
                  <motion.div
                    key={s.sport}
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.08 }}
                    className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 hover:border-slate-700 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{icons[s.sport] || '🏅'}</span>
                        <div>
                          <p className="font-black italic uppercase tracking-tight text-white">{s.sport}</p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">{s.count} total injuries</p>
                        </div>
                      </div>
                      <span className="text-2xl font-black text-indigo-400">{pct}%</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: i * 0.1 }}
                        className="h-full bg-indigo-500 rounded-full"
                      />
                    </div>
                    <div className="bg-slate-800/50 rounded-xl p-3">
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Most Common Injury</p>
                      <p className="text-sm font-bold text-slate-200">{s.topInjury}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Body Part Breakdown */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" /> Top Injured Body Regions
              </h3>
              {analytics.bodyPartBreakdown.map((b, i) => {
                const max = analytics.bodyPartBreakdown[0]?.count || 1;
                const pct = Math.round((b.count / max) * 100);
                return (
                  <div key={b.part} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-300">{b.part}</span>
                      <span className="text-indigo-400">{b.count} cases</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: i * 0.05 }}
                        className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ── AI INSIGHTS TAB ─────────────────────────────── */}
        {activeTab === 'insights' && analytics && (
          <motion.div key="insights" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

            {aiLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                <p className="text-slate-400 font-bold animate-pulse">AI Analyzing Patterns...</p>
              </div>
            ) : (
              <>
                {/* AI Insights */}
                <div className="space-y-4">
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-indigo-400" /> AI Trend Intelligence
                  </h3>
                  {analytics.insights.map((ins: GovInsight, i: number) => {
                    const Icon = INSIGHT_ICONS[ins.type] || Info;
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                        className={`border rounded-2xl p-5 flex gap-4 ${INSIGHT_COLORS[ins.severity]}`}
                      >
                        <div className="shrink-0 w-9 h-9 rounded-xl bg-current/10 flex items-center justify-center opacity-80">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-black italic uppercase tracking-tight">{ins.title}</p>
                            {ins.metric && (
                              <span className="shrink-0 px-2 py-0.5 bg-current/10 rounded-lg text-xs font-black">{ins.metric}</span>
                            )}
                          </div>
                          <p className="text-sm opacity-80 mt-1 font-medium leading-relaxed">{ins.detail}</p>
                          <span className="text-[9px] uppercase tracking-widest opacity-50 mt-1 inline-block">{ins.type} • {ins.severity}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Policy Recommendations */}
                <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-3xl p-6 space-y-4">
                  <h3 className="text-sm font-black uppercase tracking-widest text-emerald-400 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> AI Policy Recommendations
                  </h3>
                  <div className="space-y-3">
                    {analytics.policyRecommendations.map((rec: string, i: number) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                        className="flex gap-3 items-start"
                      >
                        <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-xs font-black text-emerald-400">{i + 1}</span>
                        </div>
                        <p className="text-sm text-emerald-300/80 font-medium leading-relaxed">{rec}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Attribution */}
                <div className="flex items-center justify-center gap-3 text-slate-600 text-[10px] uppercase tracking-widest">
                  <Zap className="w-3 h-3" />
                  Powered by AthleteShield AI × Gemini Intelligence Engine
                  <Zap className="w-3 h-3" />
                </div>
              </>
            )}
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
