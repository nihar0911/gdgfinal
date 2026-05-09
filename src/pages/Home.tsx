import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useAmbulance } from '../context/AmbulanceContext';
import BodyMap from '../components/BodyMap';
import ChatAI from '../components/ChatAI';
import { BodyPart, Injury, RecoveryPlan } from '../types';
import { ShieldPlus, Info, Plus, ChevronRight, Activity, Zap, Star, PhoneCall, MapPin, Truck, BarChart2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

interface HomeProps {
  onStartTriage: (part: BodyPart) => void;
  onViewRecovery: (plan: RecoveryPlan) => void;
  onStartReinjuryScanner?: () => void;
  onGovDashboard?: () => void;
}

const Home: React.FC<HomeProps> = ({ onStartTriage, onViewRecovery, onStartReinjuryScanner, onGovDashboard }) => {
  const { profile, user } = useAuth();
  const { t } = useLanguage();
  const { booking, clear: clearAmbulance } = useAmbulance();
  const [activePlans, setActivePlans] = useState<RecoveryPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveEta, setLiveEta] = useState<number | null>(null);

  // Calculate live ETA for ambulance
  useEffect(() => {
    if (!booking) return;
    const calcEta = () => {
      const elapsedMs = Date.now() - booking.dispatchedAt;
      const elapsedMins = Math.floor(elapsedMs / 60000);
      const remaining = booking.etaMinutes - elapsedMins;
      setLiveEta(Math.max(0, remaining));
    };
    calcEta();
    const int = setInterval(calcEta, 30000);
    return () => clearInterval(int);
  }, [booking]);

  useEffect(() => {
    const fetchActivePlans = async () => {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'recoveryPlans'),
          where('userId', '==', user.uid)
        );
        const querySnapshot = await getDocs(q);
        const plans = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RecoveryPlan));
        
        // Filter: Only active plans created within the last 30 days
        const now = new Date();
        const thirtyDaysAgo = now.getTime() - (30 * 24 * 60 * 60 * 1000);
        
        const filteredPlans = plans.filter(p => {
          const startTime = p.startDate?.toDate?.()?.getTime() || 0;
          const isActive = p.status === 'active' || !p.status; // Default to active if status is missing
          return startTime >= thirtyDaysAgo && isActive;
        });

        // Sort manually by date desc
        filteredPlans.sort((a, b) => {
          const aTime = a.startDate?.toDate?.()?.getTime() || 0;
          const bTime = b.startDate?.toDate?.()?.getTime() || 0;
          return bTime - aTime;
        });
        setActivePlans(filteredPlans);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'recoveryPlans');
      } finally {
        setLoading(false);
      }
    };
    fetchActivePlans();
  }, [user]);

  const recommendedKit = profile?.sports.includes('Football') || profile?.sports.includes('Cricket')
    ? ['Ankle Strapping Tape', 'Instant Cold Packs', 'Antiseptic Sprays', 'Sterile Gauze', 'Elastic Bandages']
    : ['Recovery Muscle Cream', 'Joint Support Sleeves', 'Hydration Salts', 'Blister Pads'];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.15 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 30, filter: 'blur(10px)' },
    show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { type: 'spring' as const, stiffness: 300, damping: 24 } }
  };

  const [showPainAlert, setShowPainAlert] = useState(false);
  const [painReported, setPainReported] = useState(false);

  const handlePainReset = () => {
    setShowPainAlert(false);
    setPainReported(false);
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-8 pb-12">
      <AnimatePresence>
        {showPainAlert && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-slate-900 border border-red-500/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 mx-auto">
                <ShieldPlus className="w-8 h-8" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">{t('home.critical_alert')}</h3>
                <p className="text-slate-400 text-sm font-medium">{t('home.pain_msg')}</p>
              </div>
              
              {painReported ? (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-center">
                  <p className="text-emerald-400 text-sm font-bold">{t('home.alert_sent')}</p>
                  <p className="text-slate-500 text-[10px] uppercase tracking-widest mt-1">{t('home.seek_help')}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => setPainReported(true)}
                    className="w-full py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-black uppercase tracking-widest transition-all"
                  >
                    {t('home.confirm_alert')}
                  </button>
                  <button 
                    onClick={() => setShowPainAlert(false)}
                    className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-black uppercase tracking-widest transition-all"
                  >
                    {t('home.cancel')}
                  </button>
                </div>
              )}

              {painReported && (
                <button 
                  onClick={handlePainReset}
                  className="w-full py-2 text-slate-500 hover:text-slate-300 text-xs font-black uppercase tracking-widest transition-colors"
                >
                  {t('home.close')}
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* ── HERO WELCOME ── */}
      <motion.div variants={itemVariants} className="relative overflow-hidden rounded-3xl">
        <div className="glass-panel p-6 md:p-8 flex items-center justify-between gap-6">
          {/* Ambient glow */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/12 rounded-full blur-3xl -mr-24 -mt-24 pointer-events-none" />
          <div className="absolute bottom-0 left-1/2 w-64 h-32 bg-violet-600/6 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <div className="badge-live">System Active</div>
              {profile?.tier === 'pro' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-[10px] font-black uppercase tracking-wider text-amber-400">
                  <span>👑</span> Pro
                </span>
              )}
            </div>
            <h1 className="hero-title text-3xl md:text-4xl text-slate-100">
              {t('home.title.part1')} <span className="gradient-text-primary">{t('home.title.part2')}</span>
            </h1>
            <p className="mono-label flex items-center gap-2 mt-2">
              <span className="text-slate-600">•</span>
              {profile?.displayName}
              <span className="text-indigo-400">{profile?.tier === 'pro' ? '/ PRO ACCESS' : '/ TRIAL'}</span>
            </p>
          </div>

          <div className="relative flex-shrink-0 -space-x-2 hidden sm:flex">
            {profile?.sports.slice(0, 3).map((sport, i) => (
              <div key={i}
                title={sport}
                className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center text-base shadow-lg"
                style={{ zIndex: 3 - i }}
              >
                {sport === 'Football' ? '⚽' : sport === 'Cricket' ? '🏏' : sport === 'Basketball' ? '🏀' : sport === 'Tennis' ? '🎾' : '🏅'}
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── SCANNER BANNER ── */}
      <motion.button
        variants={itemVariants}
        onClick={onStartReinjuryScanner}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="w-full relative overflow-hidden rounded-3xl group cursor-pointer"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/80 via-violet-900/60 to-slate-900 rounded-3xl" />
        <div className="absolute inset-0 border border-indigo-500/20 rounded-3xl group-hover:border-indigo-500/40 transition-colors" />
        {/* Glow blobs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/15 rounded-full blur-3xl -mr-32 -mt-32 group-hover:bg-indigo-500/25 transition-all duration-700" />
        <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-violet-500/10 rounded-full blur-3xl group-hover:bg-violet-500/20 transition-all duration-700" />
        {/* Scan line animation */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-400/60 to-transparent translate-x-full group-hover:translate-x-[-100%] transition-transform duration-1000" />

        <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-indigo-500/20 rounded-xl flex items-center justify-center border border-indigo-500/20">
                <Sparkles className="w-4 h-4 text-indigo-400" />
              </div>
              <span className="badge-live text-[9px]">{t('home.new_ai')}</span>
            </div>
            <h2 className="hero-title text-2xl md:text-3xl text-white">{t('home.scanner_title')}</h2>
            <p className="text-indigo-200/70 font-medium text-sm max-w-lg leading-relaxed">{t('home.scanner_desc')}</p>
          </div>
          <div className="shrink-0 flex items-center gap-3 px-6 py-3.5 bg-indigo-600 group-hover:bg-indigo-500 text-white rounded-2xl font-black uppercase tracking-wider text-sm transition-all shadow-xl shadow-indigo-600/30">
            {t('home.init_scanner')} <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </motion.button>

      {/* ── GOV INTEL MOBILE BANNER ── */}
      <motion.button
        variants={itemVariants}
        onClick={onGovDashboard}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="sm:hidden w-full relative overflow-hidden rounded-2xl group cursor-pointer"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 to-indigo-950/90 rounded-2xl" />
        <div className="absolute inset-0 border border-indigo-500/15 rounded-2xl group-hover:border-indigo-500/30 transition-colors" />
        <div className="relative z-10 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-500/15 rounded-xl flex items-center justify-center border border-indigo-500/15">
              <BarChart2 className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-left">
              <p className="mono-label text-indigo-400">Government Intelligence</p>
              <p className="text-sm font-black italic uppercase tracking-tight text-white">Live Sports Health Dashboard</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-1 transition-transform shrink-0" />
        </div>
      </motion.button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Body Map Focus */}
        <motion.div variants={itemVariants} className="lg:col-span-5 space-y-6">
          <div className="glass-panel p-8 shadow-2xl flex flex-col items-center">
            <h3 className="mono-label mb-8 w-full text-center">{t('home.triage')}</h3>
            <BodyMap onPartClick={(part) => onStartTriage(part)} />
          </div>
        </motion.div>

        {/* Right Column: Active Status & Gear */}
        <motion.div variants={itemVariants} className="lg:col-span-7 space-y-8">
          
          {/* Active Ambulance Notification */}
          <AnimatePresence>
            {booking && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-red-600 rounded-3xl p-6 shadow-[0_0_40px_rgba(220,38,38,0.3)] relative overflow-hidden border-2 border-red-400/50"
              >
                <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -mr-24 -mt-24 blur-3xl animate-pulse" />
                <div className="relative flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                       <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center border border-white/30 relative">
                         <span className="absolute top-0 right-0 w-3 h-3 bg-white rounded-full animate-ping" />
                         <Truck className="w-6 h-6 text-white" />
                       </div>
                       <div>
                         <p className="text-white font-black italic uppercase tracking-tighter text-xl">AMBULANCE DISPATCHED</p>
                         <p className="text-red-200 text-sm font-bold flex items-center gap-1">
                           <MapPin className="w-3 h-3" /> To: {booking.location}
                         </p>
                       </div>
                    </div>
                    <button 
                      onClick={clearAmbulance}
                      className="w-8 h-8 rounded-full bg-red-900/40 flex items-center justify-center text-red-200 hover:bg-white hover:text-red-600 transition-colors"
                      title="Dismiss Tracker"
                    >
                      <Plus className="w-5 h-5 rotate-45" />
                    </button>
                  </div>
                  
                  <div className="bg-red-950/40 rounded-2xl p-4 flex items-center justify-between border border-red-500/50">
                     <div>
                       <p className="text-[10px] text-red-300 font-black uppercase tracking-widest">Target Hospital</p>
                       <p className="text-white font-bold">{booking.hospitalName}</p>
                     </div>
                     <div className="text-right">
                       <p className="text-[10px] text-red-300 font-black uppercase tracking-widest">Live ETA</p>
                       <p className="text-2xl font-black italic text-white leading-none">
                         {liveEta === 0 ? 'ARRIVING' : `${liveEta} min`}
                       </p>
                     </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Active Recovery Notification */}
          <AnimatePresence>
            {activePlans.length > 0 && (
              <div className="space-y-4">
                {activePlans.map((plan, idx) => (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => onViewRecovery(plan)}
                    className="bg-indigo-600 rounded-3xl p-6 shadow-2xl shadow-indigo-600/20 relative overflow-hidden cursor-pointer group hover:bg-indigo-500 transition-all border border-indigo-400/30"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/30 transition-all" />
                    <div className="relative flex items-center justify-between">
                       <div className="space-y-1">
                         <span className="text-[10px] font-black uppercase tracking-widest text-indigo-200">
                           {plan.area ? plan.area.replace(/_/g, ' ') : 'General'} {t('home.recovery_active')}
                         </span>
                         <h3 className="text-xl font-black text-white italic tracking-tighter uppercase">
                           {t('home.protocol')}: {plan.id.slice(0, 6)}
                         </h3>
                       </div>
                       <ChevronRight className="text-white w-6 h-6 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </motion.div>
                ))}

                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  onClick={() => setShowPainAlert(true)}
                  className="w-full p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between hover:bg-red-500/10 hover:border-red-500/30 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-500 group-hover:bg-red-500 group-hover:text-white transition-colors">
                      <ShieldPlus className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-red-400">{t('home.bio_feedback')}</p>
                      <p className="text-sm font-bold text-slate-200">{t('home.report_pain')}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-700 group-hover:text-red-500 transition-colors" />
                </motion.button>
              </div>
            )}
          </AnimatePresence>

          {/* Pro Gear Bento */}
          <div className="space-y-4">
             <h3 className="mono-label flex items-center gap-2">
               <ShieldPlus className="w-4 h-4 text-indigo-400" />
               {t('home.pro_gear')}
             </h3>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               {recommendedKit.map((item, idx) => (
                 <div key={idx} className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 flex items-center gap-3 hover:border-slate-700 hover:bg-slate-900 transition-all group">
                    <div className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center text-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      {idx + 1}
                    </div>
                    <span className="text-xs font-bold text-slate-300">{item}</span>
                 </div>
               ))}
             </div>
          </div>

          {/* Pro Tips / Precautions */}
          <div className="bg-emerald-500/5 rounded-3xl p-6 border border-emerald-500/10 space-y-4 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
               <Zap className="w-16 h-16 text-emerald-400 fill-emerald-400" />
            </div>
            <h3 className="mono-label !text-emerald-400 flex items-center gap-2">
               <Info className="w-4 h-4" />
               {t('home.precautions')}
            </h3>
            <div className="space-y-3 relative">
               <div className="flex gap-3 items-start">
                  <div className="w-1 h-1 bg-emerald-400 rounded-full mt-2" />
                  <p className="text-sm text-emerald-400/80 font-medium leading-relaxed">
                    {t('home.precaution_1')}
                  </p>
               </div>
               <div className="flex gap-3 items-start">
                  <div className="w-1 h-1 bg-emerald-400 rounded-full mt-2" />
                  <p className="text-sm text-emerald-400/80 font-medium leading-relaxed">
                    {t('home.precaution_2')}
                  </p>
               </div>
            </div>
          </div>
        </motion.div>
      </div>
      <ChatAI />
    </motion.div>
  );
};

export default Home;
