import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Activity, Home, User, LogOut, ShieldAlert, Settings, ChevronDown, BarChart2 } from 'lucide-react';
import { auth } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import ProfileModal from './ProfileModal';
import SettingsModal from './SettingsModal';

const Layout: React.FC<{ children: React.ReactNode; onGovDashboard?: () => void }> = ({ children, onGovDashboard }) => {
  const { user, profile, logout } = useAuth();
  const { t } = useLanguage();
  const [showProfile, setShowProfile] = React.useState(false);
  const [showSettings, setShowSettings] = React.useState(false);
  const [showMenu, setShowMenu] = React.useState(false);

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <ProfileModal isOpen={showProfile} onClose={() => setShowProfile(false)} />
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldAlert className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-100">Athlete.AI <span className="text-slate-500 font-normal">/ {t('nav.active')}</span></h1>
              {profile && (
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">{t('nav.pro_athlete')}: {profile.displayName}</p>
              )}
            </div>
          </div>
          
          {user && (
            <div className="flex items-center gap-3">
              {/* Gov Intel button */}
              {onGovDashboard && (
                <button
                  onClick={onGovDashboard}
                  className="hidden sm:flex items-center gap-2 px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 hover:border-indigo-500/60 text-indigo-300 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                >
                  <BarChart2 className="w-3.5 h-3.5" /> Gov Intel
                </button>
              )}
              <div className="relative">
                <button 
                  onClick={() => setShowMenu(!showMenu)}
                  className="flex items-center gap-2 rounded-2xl bg-slate-900 border border-slate-800 p-1.5 pr-3 hover:border-slate-700 transition-all"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 p-0.5 border border-indigo-500/30 overflow-hidden">
                    <img 
                      src={user.photoURL || `https://ui-avatars.com/api/?name=${profile?.displayName}&background=4f46e5&color=fff`} 
                      alt="avatar" 
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${showMenu ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {showMenu && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-48 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden py-1"
                    >
                      <button 
                        onClick={() => { setShowProfile(true); setShowMenu(false); }}
                        className="w-full px-4 py-3 text-left text-sm font-bold text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-3 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        {t('nav.profile')}
                      </button>
                      <button 
                        onClick={() => { setShowSettings(true); setShowMenu(false); }}
                        className="w-full px-4 py-3 text-left text-sm font-bold text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-3 transition-colors"
                      >
                        <Settings className="w-4 h-4" />
                        {t('nav.settings')}
                      </button>
                      <div className="border-t border-slate-800 my-1" />
                      <button 
                        onClick={handleLogout}
                        className="w-full px-4 py-3 text-left text-sm font-bold text-red-400 hover:bg-slate-800 flex items-center gap-3 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        {t('nav.logout')}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8 pb-32">
        {children}
      </main>

      {/* Bottom Nav / Mobile Status Bar (Simulated Footer from Design) */}
    </div>
  );
};

export default Layout;
