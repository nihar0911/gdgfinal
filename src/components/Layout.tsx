import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ShieldAlert, User, LogOut, Settings, ChevronDown, BarChart2, Sparkles, Crown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ProfileModal from './ProfileModal';
import SettingsModal from './SettingsModal';

const Layout: React.FC<{ children: React.ReactNode; onGovDashboard?: () => void }> = ({ children, onGovDashboard }) => {
  const { user, profile, logout } = useAuth();
  const { t } = useLanguage();
  const [showProfile, setShowProfile] = React.useState(false);
  const [showSettings, setShowSettings] = React.useState(false);
  const [showMenu, setShowMenu] = React.useState(false);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans aurora-bg">
      <ProfileModal isOpen={showProfile} onClose={() => setShowProfile(false)} />
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />

      {/* ── HEADER ── */}
      <header className="sticky top-0 z-50">
        {/* Glass header bar */}
        <div className="bg-slate-950/70 backdrop-blur-2xl border-b border-white/[0.05] shadow-xl shadow-black/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            
            {/* Logo */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="relative">
                <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
                  <ShieldAlert className="text-white w-5 h-5" />
                </div>
                <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-950 animate-pulse" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-base font-black italic tracking-tighter uppercase text-white leading-none">
                  Athlete<span className="text-indigo-400">.AI</span>
                </h1>
                <p className="mono-label leading-none mt-0.5">Sports Intelligence</p>
              </div>
            </div>

            {/* Center — Gov Intel pill */}
            {onGovDashboard && (
              <button
                onClick={onGovDashboard}
                className="hidden md:flex items-center gap-2.5 px-4 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 hover:border-indigo-500/40 text-indigo-300 hover:text-indigo-200 rounded-xl text-xs font-bold uppercase tracking-wider transition-all group"
              >
                <BarChart2 className="w-3.5 h-3.5 text-indigo-400 group-hover:scale-110 transition-transform" />
                Gov Health Intel
                <span className="badge-live text-[8px] py-0.5 px-2">Live</span>
              </button>
            )}

            {/* Right — User Menu */}
            {user && (
              <div className="flex items-center gap-3">
                {/* Tier badge */}
                {profile?.tier === 'pro' && (
                  <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                    <Crown className="w-3 h-3 text-amber-400" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">Pro</span>
                  </div>
                )}

                {/* Avatar dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="flex items-center gap-2 rounded-xl bg-slate-900/80 border border-white/[0.06] p-1.5 pr-3 hover:border-indigo-500/20 transition-all group"
                  >
                    <div className="relative w-7 h-7 rounded-lg overflow-hidden border border-indigo-500/30">
                      <img
                        src={user.photoURL || `https://ui-avatars.com/api/?name=${profile?.displayName}&background=4f46e5&color=fff&bold=true`}
                        alt="avatar"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="hidden sm:block text-xs font-bold text-slate-300 max-w-[80px] truncate">
                      {profile?.displayName || 'Athlete'}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${showMenu ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {showMenu && (
                      <>
                        {/* Backdrop */}
                        <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.95 }}
                          transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute right-0 top-full mt-2 w-52 z-20 overflow-hidden"
                          style={{ borderRadius: '1rem' }}
                        >
                          <div className="bg-slate-900/95 backdrop-blur-xl border border-white/[0.07] rounded-2xl shadow-2xl shadow-black/60 overflow-hidden">
                            {/* User info */}
                            <div className="px-4 py-3 border-b border-white/[0.05]">
                              <p className="text-xs font-bold text-white truncate">{profile?.displayName || user.email}</p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">{user.email}</p>
                            </div>

                            <div className="py-1">
                              {onGovDashboard && (
                                <button
                                  onClick={() => { onGovDashboard(); setShowMenu(false); }}
                                  className="w-full px-4 py-2.5 text-left text-sm font-bold text-indigo-300 hover:bg-indigo-500/10 flex items-center gap-3 transition-colors"
                                >
                                  <BarChart2 className="w-4 h-4" /> Gov Intel Dashboard
                                </button>
                              )}
                              <button
                                onClick={() => { setShowProfile(true); setShowMenu(false); }}
                                className="w-full px-4 py-2.5 text-left text-sm font-bold text-slate-300 hover:bg-white/[0.04] flex items-center gap-3 transition-colors"
                              >
                                <User className="w-4 h-4" /> {t('nav.profile')}
                              </button>
                              <button
                                onClick={() => { setShowSettings(true); setShowMenu(false); }}
                                className="w-full px-4 py-2.5 text-left text-sm font-bold text-slate-300 hover:bg-white/[0.04] flex items-center gap-3 transition-colors"
                              >
                                <Settings className="w-4 h-4" /> {t('nav.settings')}
                              </button>
                            </div>

                            <div className="border-t border-white/[0.05] py-1">
                              <button
                                onClick={logout}
                                className="w-full px-4 py-2.5 text-left text-sm font-bold text-red-400 hover:bg-red-500/[0.08] flex items-center gap-3 transition-colors"
                              >
                                <LogOut className="w-4 h-4" /> {t('nav.logout')}
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Thin gradient line under header */}
        <div className="h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
      </header>

      {/* ── MAIN ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32 relative z-10">
        {children}
      </main>
    </div>
  );
};

export default Layout;
