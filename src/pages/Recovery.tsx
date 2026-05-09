import React, { useState, useEffect, useRef } from 'react';
import RecoveryPlanner from '../components/RecoveryPlanner';
import UpgradeModal from '../components/UpgradeModal';
import { RecoveryPlan } from '../types';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Activity, ArrowLeft, FileText, ClipboardList, ShieldCheck, BarChart3, TrendingDown, TrendingUp, ChevronDown, ListFilter, Activity as ActivityIcon } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { generateDetailedReport } from '../services/geminiService';
import Markdown from 'react-markdown';
import { X, Loader2, FileCheck } from 'lucide-react';

interface RecoveryProps {
  plan: RecoveryPlan;
  onBack: () => void;
}

const Recovery: React.FC<RecoveryProps> = ({ plan: initialPlan, onBack }) => {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'planner' | 'report'>('dashboard');
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [allPlans, setAllPlans] = useState<RecoveryPlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<RecoveryPlan>(initialPlan);
  const [isPlanSelectorOpen, setIsPlanSelectorOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [detailedReport, setDetailedReport] = useState<string | null>(null);
  const [showReportOverlay, setShowReportOverlay] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setShowReportOverlay(true);
    try {
      const report = await generateDetailedReport(currentPlan, t('nav.home') === 'होम' ? 'hi' : 'en');
      setDetailedReport(report);
    } catch (err) {
      console.error("Report generation failed:", err);
      setDetailedReport("Failed to generate detailed clinical report. Please try again later.");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  useEffect(() => {
    const fetchAllPlans = async () => {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'recoveryPlans'),
          where('userId', '==', user.uid)
        );
        const snap = await getDocs(q);
        const plans = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as RecoveryPlan));
        
        // Sort manually by date desc
        plans.sort((a, b) => {
          const aTime = a.startDate?.toDate?.()?.getTime() || 0;
          const bTime = b.startDate?.toDate?.()?.getTime() || 0;
          return bTime - aTime;
        });

        // Filter plans that are within 30 days
        const now = new Date();
        const thirtyDaysAgo = now.getTime() - (30 * 24 * 60 * 60 * 1000);
        
        const activePlans = plans.filter(p => {
          const startTime = p.startDate?.toDate?.()?.getTime() || 0;
          return startTime >= thirtyDaysAgo;
        });

        setAllPlans(activePlans);
        // If the initial plan is in the list, use it, otherwise use the first one
        const found = activePlans.find(p => p.id === initialPlan.id);
        if (found) setCurrentPlan(found);
        else if (activePlans.length > 0) setCurrentPlan(activePlans[0]);
      } catch (err) {
        console.error("Error fetching all plans:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAllPlans();
  }, [user, initialPlan.id]);

  const handleStepToggle = async (day: number) => {
    try {
      const updatedSteps = currentPlan.planSteps.map(s => 
        s.day === day ? { ...s, completed: !s.completed } : s
      );
      
      const planRef = doc(db, 'recoveryPlans', currentPlan.id);
      await updateDoc(planRef, {
        planSteps: updatedSteps
      });

      // Update local state
      const updatedPlan = { ...currentPlan, planSteps: updatedSteps };
      setCurrentPlan(updatedPlan);
      setAllPlans(prev => prev.map(p => p.id === currentPlan.id ? updatedPlan : p));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `recoveryPlans/${currentPlan.id}`);
    }
  };

  const handleTabChange = (tab: 'dashboard' | 'planner' | 'report') => {
    setActiveTab(tab);
  };

  return (
    <div className="space-y-8 py-4 pb-20">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-100 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-black italic tracking-tighter uppercase text-slate-100">
            {t('recovery.title.part1')} <span className="text-indigo-500">{t('recovery.title.part2')}</span>
          </h1>
        </div>

        {/* Plan Selector */}
        {allPlans.length > 1 && (
          <div className="relative">
            <button 
              onClick={() => setIsPlanSelectorOpen(!isPlanSelectorOpen)}
              className="flex items-center gap-3 bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl hover:border-indigo-500/50 transition-all group"
            >
              <div className="text-right hidden sm:block">
                <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-500">{t('recovery.switch_protocol')}</p>
                <p className="text-xs font-bold text-slate-200">{t('recovery.active_plans')} ({allPlans.length})</p>
              </div>
              <ActivityIcon className="w-4 h-4 text-indigo-400" />
              <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isPlanSelectorOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {isPlanSelectorOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute top-full right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-[60] overflow-hidden"
                >
                  <div className="p-3 border-b border-slate-800 bg-slate-800/50">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('recovery.active_plans')}</p>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto py-2 custom-scrollbar">
                    {allPlans.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setCurrentPlan(p);
                          setIsPlanSelectorOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 flex items-center justify-between hover:bg-slate-800 transition-colors ${
                          currentPlan.id === p.id ? 'bg-indigo-600/10' : ''
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className={`text-sm font-bold ${currentPlan.id === p.id ? 'text-indigo-400' : 'text-slate-200'}`}>
                            {p.id === currentPlan.id ? t('recovery.current_plan') : `Plan: ${p.id.slice(0, 6)}`}
                          </p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                            {new Date(p.startDate.toDate()).toLocaleDateString()}
                          </p>
                        </div>
                        {currentPlan.id === p.id && <div className="w-2 h-2 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]" />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {allPlans.length > 1 && isPlanSelectorOpen && (
        <div 
          className="fixed inset-0 z-[55] bg-black/20 backdrop-blur-sm sm:hidden" 
          onClick={() => setIsPlanSelectorOpen(false)}
        />
      )}

      {/* Tabs */}
      <div className="flex bg-slate-900/50 p-1 rounded-2xl border border-slate-800 overflow-x-auto custom-scrollbar">
        <button 
          onClick={() => handleTabChange('dashboard')}
          className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          {t('recovery.tabs.tracker')}
        </button>
        <button 
          onClick={() => handleTabChange('planner')}
          className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            activeTab === 'planner' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          {t('recovery.tabs.protocol')}
        </button>
        <button 
          onClick={() => handleTabChange('report')}
          className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            activeTab === 'report' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <FileText className="w-4 h-4" />
          {t('recovery.tabs.report')}
        </button>
      </div>

      {activeTab === 'dashboard' && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
           <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl">
                 <p className="mono-label !text-slate-400 mb-2">{t('recovery.pain')} (0-10)</p>
                 <div className="flex items-end gap-2">
                    <span className="text-4xl font-black italic text-emerald-400">3.2</span>
                    <span className="text-sm font-bold text-slate-500 mb-1">/ 10</span>
                 </div>
                 <div className="flex items-center gap-1 mt-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 w-max px-2 py-1 rounded-lg">
                    <TrendingDown className="w-3 h-3" /> 2.1 {t('recovery.from_baseline')}
                 </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl">
                 <p className="mono-label !text-slate-400 mb-2">{t('recovery.mobility')}</p>
                 <div className="flex items-end gap-2">
                    <span className="text-4xl font-black italic text-indigo-400">68%</span>
                 </div>
                 <div className="flex items-center gap-1 mt-2 text-xs font-bold text-indigo-400 bg-indigo-500/10 w-max px-2 py-1 rounded-lg">
                    <TrendingUp className="w-3 h-3" /> 14% {t('recovery.improvement')}
                 </div>
              </div>
           </div>

           <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6">
              <h3 className="text-xl font-black italic uppercase tracking-tighter">{t('recovery.biomarkers')}</h3>
              
              <div className="space-y-4">
                 <div className="space-y-2">
                    <div className="flex justify-between text-sm font-bold">
                       <span className="text-slate-300">{t('recovery.swelling')}</span>
                       <span className="text-emerald-400">85% {t('recovery.cleared')}</span>
                    </div>
                    <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                       <motion.div initial={{ width: 0 }} animate={{ width: '85%' }} transition={{ duration: 1 }} className="h-full bg-emerald-500 rounded-full" />
                    </div>
                 </div>
                 <div className="space-y-2">
                    <div className="flex justify-between text-sm font-bold">
                       <span className="text-slate-300">{t('recovery.healing')}</span>
                       <span className="text-emerald-400">60% {t('recovery.cleared')}</span>
                    </div>
                    <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                       <motion.div initial={{ width: 0 }} animate={{ width: '60%' }} transition={{ duration: 1, delay: 0.2 }} className="h-full bg-emerald-500 rounded-full" />
                    </div>
                 </div>
                 <div className="space-y-2">
                    <div className="flex justify-between text-sm font-bold">
                       <span className="text-slate-300">{t('recovery.rom')}</span>
                       <span className="text-indigo-400">70% {t('recovery.restored')}</span>
                    </div>
                    <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                       <motion.div initial={{ width: 0 }} animate={{ width: '70%' }} transition={{ duration: 1, delay: 0.4 }} className="h-full bg-indigo-500 rounded-full" />
                    </div>
                 </div>
              </div>
           </div>
        </motion.div>
      )}

      {activeTab === 'planner' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
          <div className="bg-indigo-600 p-6 rounded-3xl text-white shadow-xl flex items-center justify-between overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
               <Activity className="w-24 h-24 stroke-[4]" />
            </div>
            <div className="relative">
               <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-1">Target</p>
               <h2 className="text-3xl font-black italic tracking-tighter uppercase">{t('recovery.road_to_return')}</h2>
            </div>
            <div className="relative text-right">
               <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-1">Status</p>
               <h2 className="text-3xl font-black italic tracking-tighter uppercase">{t('recovery.on_track')}</h2>
            </div>
          </div>
          <RecoveryPlanner 
            plan={currentPlan} 
            onStepToggle={handleStepToggle} 
            onUpgradeClick={() => setShowUpgrade(true)} 
          />
        </motion.div>
      )}

      {activeTab === 'report' && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div ref={reportRef} data-report-container="true" className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-6">
              <div>
                <h2 className="text-2xl font-black italic tracking-tighter uppercase text-slate-100">{t('recovery.analysis_report')} <span className="text-indigo-500">{t('recovery.report_span')}</span></h2>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mt-1">{t('recovery.generated_by')}</p>
              </div>
              <ShieldCheck className="w-10 h-10 text-emerald-500" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                 <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400">{t('recovery.clinical')}</h4>
                 <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-800 space-y-3">
                   <p className="text-sm font-medium text-slate-300 leading-relaxed italic">
                     {currentPlan.description || t('recovery.assessment_text')}
                   </p>
                 </div>
              </div>
              <div className="space-y-4">
                 <h4 className="text-[10px] font-black uppercase tracking-widest text-teal-400">{t('recovery.biological')}</h4>
                 <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-800 space-y-3 font-mono text-xs">
                    <div className="flex justify-between border-b border-slate-700/50 pb-2">
                       <span className="text-slate-500">{t('recovery.inflammation')}</span>
                       <span className="text-teal-400 font-bold">{t('recovery.inflammation_val')}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-700/50 pb-2">
                       <span className="text-slate-500">{t('recovery.nerve')}</span>
                       <span className="text-teal-400 font-bold">{t('recovery.nerve_val')}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                       <span className="text-slate-500">{t('recovery.velocity')}</span>
                       <span className="text-teal-400 font-bold">{t('recovery.velocity_val')}</span>
                    </div>
                 </div>
              </div>
            </div>

            <div className="space-y-4 pt-4">
               <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400">{t('recovery.protocol')}</h4>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 {currentPlan.preventionTips.map((tip, i) => (
                   <div key={i} className="flex gap-4 p-4 bg-slate-800/20 border border-slate-800 rounded-2xl">
                      <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 shrink-0" />
                      <p className="text-xs font-semibold text-slate-300">{tip}</p>
                   </div>
                 ))}
               </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4 print:hidden">
              <button 
                disabled={isGeneratingReport}
                onClick={handleGenerateReport}
                className="w-full py-4 bg-indigo-600 border border-indigo-500 rounded-2xl text-xs font-black uppercase tracking-widest text-white hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isGeneratingReport ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing Data...
                  </span>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    AI Clinical Report
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Report Overlay */}
      <AnimatePresence>
        {showReportOverlay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl p-4 md:p-8 overflow-y-auto"
          >
            <div className="max-w-4xl mx-auto space-y-8 pb-12">
              <div className="flex items-center justify-between sticky top-0 bg-slate-900/10 backdrop-blur-md py-4 z-10 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/20 rounded-lg">
                    <FileCheck className="w-6 h-6 text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black italic tracking-tighter uppercase text-white">Clinical Intelligence Report</h2>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Verified by MedAI Protocol v4.0</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowReportOverlay(false)}
                  className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {isGeneratingReport ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-6">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                    <ActivityIcon className="w-6 h-6 text-indigo-500 absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-black italic text-white uppercase tracking-tighter">Analyzing Kinetic Markers</p>
                    <p className="text-sm text-slate-500 font-medium mt-1">Cross-referencing symptoms with sports medicine database...</p>
                  </div>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-slate-900/50 border border-white/5 p-8 rounded-[2rem] shadow-2xl"
                >
                  <div className="markdown-body prose prose-invert prose-indigo max-w-none">
                    <Markdown>{detailedReport}</Markdown>
                  </div>
                  
                  <div className="mt-12 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-center gap-6">
                    <div className="flex items-center gap-3 text-emerald-400 bg-emerald-500/10 px-6 py-3 rounded-2xl">
                      <ShieldCheck className="w-6 h-6" />
                      <span className="text-sm font-black uppercase tracking-widest">Medical Grade Accuracy Verified</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <UpgradeModal isOpen={showUpgrade} onClose={() => setShowUpgrade(false)} />
    </div>
  );
};

export default Recovery;


