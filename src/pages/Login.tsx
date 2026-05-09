import React, { useState } from 'react';
import { ShieldAlert, Zap, AlertTriangle, ArrowRight, Mail, Lock, UserPlus, LogIn, Sparkles, Eye, EyeOff } from 'lucide-react';
import { signUpWithEmail, signInWithEmail } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';

const FEATURES = [
  { icon: '🧠', label: 'AI Injury Analysis', desc: 'Gemini-powered scan diagnosis' },
  { icon: '🗺️', label: 'Gov Intel Dashboard', desc: 'Live district injury heatmaps' },
  { icon: '🚑', label: 'Emergency Dispatch', desc: 'Real-time ambulance tracking' },
  { icon: '📅', label: '21-Day Recovery', desc: 'AI-personalized rehab plans' },
];

const Login = () => {
  const { language, setLanguage, t } = useLanguage();
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { enableDemoMode } = useAuth();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError(t('login.error_missing')); return; }
    try {
      setError(null);
      setIsLoading(true);
      if (isSignUp) await signUpWithEmail(email, password);
      else await signInWithEmail(email, password);
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex aurora-bg bg-slate-950 overflow-hidden">
      
      {/* ── LEFT PANEL (desktop) ── */}
      <div className="hidden lg:flex flex-col justify-between w-[48%] p-12 relative border-r border-white/[0.04]">
        {/* Ambient orbs */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-violet-600/8 rounded-full blur-[100px] translate-x-1/3 translate-y-1/3 pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/30 glow-indigo">
              <ShieldAlert className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="font-black italic tracking-tighter text-xl text-white uppercase">Athlete<span className="text-indigo-400">.AI</span></p>
              <p className="mono-label">Sports Health Intelligence</p>
            </div>
          </div>
        </div>

        {/* Hero text */}
        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <div className="badge-live">System Active</div>
            <h2 className="hero-title text-5xl text-white leading-none">
              The Future<br />of <span className="gradient-text">Sports</span><br />Health Intel
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed max-w-sm font-medium">
              AI-powered injury detection, real-time government analytics, and emergency dispatch — all in one platform.
            </p>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-2 gap-3">
            {FEATURES.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                className="glass-card p-4 space-y-1"
              >
                <div className="text-xl">{f.icon}</div>
                <p className="text-white font-bold text-sm">{f.label}</p>
                <p className="text-slate-500 text-xs">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10">
          <p className="mono-label">Powered by Google Gemini AI</p>
        </div>
      </div>

      {/* ── RIGHT PANEL (auth form) ── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 lg:p-12 relative">
        {/* Top ambient */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-600/8 rounded-full blur-[100px] pointer-events-none" />
        
        {/* Language toggle */}
        <div className="absolute top-6 right-6 z-50">
          <div className="bg-slate-900/60 backdrop-blur-md border border-white/[0.06] rounded-2xl p-1 flex items-center gap-1">
            {['en', 'hi'].map(lang => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang as 'en' | 'hi')}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${language === lang ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md space-y-8"
        >
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-3 justify-center">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <ShieldAlert className="text-white w-5 h-5" />
            </div>
            <p className="font-black italic tracking-tighter text-lg text-white uppercase">Athlete<span className="text-indigo-400">.AI</span></p>
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span className="mono-label text-indigo-400">{isSignUp ? 'Create your account' : 'Welcome back'}</span>
            </div>
            <h1 className="hero-title text-4xl text-white">
              {isSignUp ? 'Join the' : 'Access'}<br />
              <span className="gradient-text">{isSignUp ? 'Platform' : 'Dashboard'}</span>
            </h1>
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-500/8 border border-red-500/20 p-4 rounded-2xl text-red-400 text-sm font-bold overflow-hidden"
              >
                <div className="flex items-center gap-3 mb-3">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={enableDemoMode}
                  className="text-xs font-black uppercase tracking-widest text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 transition-colors"
                >
                  <Zap className="w-3 h-3" /> {t('login.enter_demo')}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleAuth} className="space-y-5">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="mono-label ml-1">{t('login.email')}</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="athlete@team.com"
                  className="input-field w-full py-4 pl-11 pr-4 text-sm font-medium"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="mono-label ml-1">{t('login.password')}</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field w-full py-4 pl-11 pr-12 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full py-4 flex items-center justify-center gap-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isSignUp ? (
                <><UserPlus className="w-5 h-5" /> {t('login.signup')}</>
              ) : (
                <><LogIn className="w-5 h-5" /> {t('login.signin')}</>
              )}
            </button>

            {/* Switch */}
            <button
              type="button"
              onClick={() => { setIsSignUp(!isSignUp); setError(null); }}
              className="w-full text-center text-slate-500 text-sm font-medium hover:text-indigo-400 transition-colors flex items-center justify-center gap-2 py-2"
            >
              {isSignUp ? t('login.have_account') : t('login.need_account')}
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Demo Mode */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/[0.06]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-slate-950 px-3 mono-label">or</span>
              </div>
            </div>
            <button
              type="button"
              onClick={enableDemoMode}
              className="btn-secondary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-bold"
            >
              <Zap className="w-4 h-4" />
              Continue in Demo Mode
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
