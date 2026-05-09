import React from 'react';
import { motion } from 'motion/react';
import { X, Languages, Check } from 'lucide-react';
import { useLanguage, Language } from '../context/LanguageContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { language, setLanguage, t } = useLanguage();

  if (!isOpen) return null;

  const languages: { code: Language; label: string; sub: string }[] = [
    { code: 'en', label: 'English', sub: 'Standard Instruction Set' },
    { code: 'hi', label: 'हिन्दी', sub: 'मानक निर्देश सेट' }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-slate-900 border border-slate-800 p-8 rounded-3xl max-w-sm w-full shadow-2xl relative overflow-hidden"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b border-white/5 pb-6">
            <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center text-indigo-400">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-black italic uppercase tracking-tighter text-white">{t('settings.title')}</h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('settings.config')}</p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-black uppercase tracking-widest text-slate-400">{t('settings.language')}</label>
            <div className="space-y-2">
              {languages.map(lang => (
                <button 
                  key={lang.code}
                  onClick={() => {
                    setLanguage(lang.code);
                    // onClose(); // Keep open to see the change
                  }}
                  className={`w-full p-4 rounded-2xl border transition-all flex items-center justify-between group ${
                    language === lang.code 
                    ? 'bg-indigo-600 border-indigo-400 text-white' 
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="text-left">
                    <p className={`font-black uppercase tracking-tight ${language === lang.code ? 'text-white' : 'text-slate-200 group-hover:text-white'}`}>
                      {lang.label}
                    </p>
                    <p className={`text-[10px] uppercase font-bold tracking-widest opacity-60`}>
                      {lang.sub}
                    </p>
                  </div>
                  {language === lang.code && <Check className="w-5 h-5 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default SettingsModal;
