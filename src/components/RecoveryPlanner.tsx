import React from 'react';
import { Calendar, CheckCircle2, ChevronRight, Info, Star, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { RecoveryPlan } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface RecoveryPlannerProps {
  plan: RecoveryPlan;
  onStepToggle: (stepDay: number) => void;
  onUpgradeClick: () => void;
}

const RecoveryPlanner: React.FC<RecoveryPlannerProps> = ({ plan, onStepToggle, onUpgradeClick }) => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const currentDay = Math.floor((Date.now() - plan.startDate.toDate().getTime()) / (1000 * 60 * 60 * 24)) + 1;

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-black italic tracking-tighter uppercase text-slate-100 flex items-center gap-3">
          <Star className="text-indigo-500 fill-indigo-500/20 w-8 h-8" />
          {t('recovery.path')}
        </h2>
        <div className="bg-indigo-600 text-white px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/20">
          {t('recovery.day')} {currentDay}
        </div>
      </div>

      <div className="space-y-4 relative">
        <div className="absolute left-6 top-0 bottom-0 w-px bg-slate-800" />
        {plan.planSteps.map((step, idx) => {
          const isLocked = step.day > 12 && profile?.tier !== 'pro';
          return (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            className={`group rounded-2xl border-2 p-6 transition-all relative z-10 overflow-hidden ${
              isLocked
                ? 'bg-slate-900 border-slate-800'
                : step.completed 
                ? 'bg-emerald-500/5 border-emerald-500/20 opacity-60' 
                : step.day === currentDay 
                  ? 'bg-slate-900 border-indigo-500 shadow-2xl scale-[1.02]' 
                  : 'bg-slate-900/50 border-slate-800'
            }`}
          >
            {isLocked && (
              <div className="absolute inset-0 z-20 backdrop-blur-md bg-slate-950/60 flex flex-col items-center justify-center p-6 text-center">
                <Lock className="w-8 h-8 text-indigo-400 mb-3" />
                <h4 className="text-white font-black italic tracking-tighter uppercase text-xl">Premium Phase</h4>
                <p className="text-slate-300 text-sm font-medium mb-4">Advanced protocols (Day 13+) require Pro access.</p>
                <button 
                  onClick={onUpgradeClick}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-colors shadow-lg shadow-indigo-600/20"
                >
                  Unlock Protocol
                </button>
              </div>
            )}

            <div className={`flex items-start justify-between gap-4 ${isLocked ? 'blur-sm opacity-50 select-none' : ''}`}>
              <div className="flex items-start gap-6 w-full">
                <div className={`w-14 h-14 shrink-0 rounded-xl flex flex-col items-center justify-center font-mono font-black border-2 transition-colors ${
                  step.completed 
                    ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400' 
                    : step.day === currentDay 
                      ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' 
                      : 'bg-slate-800 border-slate-700 text-slate-500'
                }`}>
                  <span className="text-[10px] uppercase tracking-widest opacity-80 mb-0.5">{t('recovery.day')}</span>
                  <span className="text-xl leading-none">{step.day < 10 ? `0${step.day}` : step.day}</span>
                </div>
                <div className="pt-1 w-full">
                  <div className="flex items-center gap-3 mb-1">
                    <p className={`font-black italic tracking-tighter uppercase text-xl ${step.completed ? 'text-emerald-400/50 line-through' : 'text-slate-100'}`}>
                      {step.morn || step.action || 'Advanced Recovery Protocol'}
                    </p>
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest ${
                      step.day === currentDay ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-500'
                    }`}>
                      {step.day === currentDay ? t('recovery.objective') : t('recovery.phase') + ' ' + Math.ceil(step.day / 3)}
                    </span>
                  </div>
                  
                  {step.morn ? (
                    <div className="space-y-3 mt-4">
                       <div className="flex items-start gap-4">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5" />
                          <div>
                             <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Morning</p>
                             <p className="text-sm font-bold text-slate-200">{step.morn}</p>
                          </div>
                       </div>
                       <div className="flex items-start gap-4">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5" />
                          <div>
                             <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Afternoon</p>
                             <p className="text-sm font-bold text-slate-200">{step.aft}</p>
                          </div>
                       </div>
                       <div className="flex items-start gap-4">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-300 mt-1.5" />
                          <div>
                             <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Evening</p>
                             <p className="text-sm font-bold text-slate-200">{step.eve}</p>
                          </div>
                       </div>
                    </div>
                  ) : (
                    <p className={`text-sm leading-relaxed mt-3 font-medium ${step.day === currentDay ? 'text-indigo-100/80' : 'text-slate-400'}`}>
                      {step.details || t('recovery.requires_pro')}
                    </p>
                  )}
                </div>
              </div>
              
              <button 
                onClick={() => !isLocked && onStepToggle(step.day)}
                disabled={isLocked}
                className={`w-12 h-12 shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${
                  isLocked 
                    ? 'bg-slate-900 border-slate-800 text-slate-700 opacity-50'
                    : step.completed 
                    ? 'bg-emerald-500 border-emerald-400 text-white hover:scale-105 active:scale-95' 
                    : 'bg-slate-800/50 border-slate-700 text-slate-500 hover:border-indigo-500 hover:text-indigo-400 hover:scale-105 active:scale-95'
                }`}
              >
                {step.completed ? <CheckCircle2 className="w-6 h-6" /> : <ChevronRight className="w-6 h-6 ml-0.5" />}
              </button>
            </div>
          </motion.div>
        )})}
      </div>

      <section className="bg-slate-900 rounded-[2rem] p-8 border border-slate-800 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/5 rounded-full -mr-24 -mt-24 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
        <h3 className="mono-label !text-indigo-400 mb-6 flex items-center gap-2">
          <Info className="w-4 h-4" />
          {t('recovery.prevention_logic')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {plan.preventionTips.map((tip, idx) => (
            <div key={idx} className="flex gap-4 items-start">
              <div className="w-6 h-6 rounded-lg bg-indigo-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <ChevronRight className="w-3 h-3 text-indigo-500" />
              </div>
              <p className="text-xs text-slate-400 font-medium leading-relaxed">{tip}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default RecoveryPlanner;
