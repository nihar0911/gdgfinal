import React from 'react';
import { motion } from 'motion/react';
import { X, Trophy, Activity, ShieldPlus, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose }) => {
  const { profile, user } = useAuth();
  const { t } = useLanguage();

  if (!isOpen || !profile) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-slate-900 border border-slate-800 p-8 rounded-3xl max-w-md w-full shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16" />
        
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-6">
          <div className="w-24 h-24 rounded-full bg-slate-800 p-1 border-2 border-indigo-500 relative">
            <img 
              src={user?.photoURL || `https://ui-avatars.com/api/?name=${profile.displayName}&background=4f46e5&color=fff`} 
              alt="Avatar" 
              className="w-full h-full rounded-full object-cover"
            />
            <div className="absolute -bottom-1 -right-1 bg-indigo-600 p-1.5 rounded-full border-2 border-slate-900 shadow-lg">
              <User className="w-3 h-3 text-white" />
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">
              {profile.displayName}
            </h3>
            <p className="text-xs font-black uppercase tracking-widest text-indigo-400">{profile.tier} {t('profile.athlete')}</p>
          </div>

          <div className="w-full space-y-4">
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-800 flex items-start gap-4">
              <Trophy className="w-5 h-5 text-indigo-400 mt-1 flex-shrink-0" />
              <div className="text-left space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('profile.sports')}</span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {profile.sports.map(s => (
                    <span key={s} className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded-md text-[10px] font-bold text-indigo-300 uppercase underline decoration-indigo-500/30">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-800 flex items-start gap-4">
              <Activity className="w-5 h-5 text-emerald-400 mt-1 flex-shrink-0" />
              <div className="text-left space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('profile.injuries')}</span>
                <p className="text-xs font-medium text-slate-300 leading-relaxed pt-1">
                  {profile.pastInjuries || t('profile.no_history')}
                </p>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-800 flex items-start gap-4">
              <ShieldPlus className="w-5 h-5 text-red-400 mt-1 flex-shrink-0" />
              <div className="text-left space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('profile.chronic')}</span>
                <p className="text-xs font-medium text-slate-300 leading-relaxed pt-1">
                  {profile.chronicDiseases || t('profile.none')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ProfileModal;
