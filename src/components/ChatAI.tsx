import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, MessageSquare, X, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { chatWithGemini } from '../services/geminiService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

const ChatAI: React.FC = () => {
  const { profile, user } = useAuth();
  const { language, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [injuryHistory, setInjuryHistory] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      const fetchHistory = async () => {
        try {
          console.log("Fetching injuries for user:", user.uid);
          const q = query(
            collection(db, 'injuries'),
            where('userId', '==', user.uid),
            orderBy('timestamp', 'desc'),
            limit(10)
          );
          const snap = await getDocs(q);
          const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setInjuryHistory(data);
        } catch (error) {
          console.warn("Ordered fetch failed (maybe missing index), trying fallback:", error);
          // Fallback if index is missing: just fetch without order
          try {
            const q = query(
              collection(db, 'injuries'),
              where('userId', '==', user.uid),
              limit(10)
            );
            const snap = await getDocs(q);
            console.log("Fallback found injuries:", snap.size);
            const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setInjuryHistory(data);
          } catch (err) {
            console.error("Critical error fetching injury history:", err);
          }
        }
      };
      fetchHistory();
    }
  }, [user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const userContext = `User Profile: ${profile?.displayName || 'Unknown Athlete'}, Sports: ${profile?.sports?.join(', ') || 'Various'}. 
      Injury History: ${injuryHistory.length > 0 
        ? injuryHistory.map(i => `${i.area || 'Unknown Area'}: ${i.triageResult?.diagnosis || i.diagnosis || 'Unknown'} (Severity Score: ${i.triageResult?.severityScore || i.severity || 'N/A'})`).join('; ')
        : 'No previous injuries recorded in system.'}`;
      
      console.log("Sending context to AI:", userContext);
      const response = await chatWithGemini(userMessage, messages, userContext, language);
      if (response) {
        setMessages(prev => [...prev, { role: 'assistant', text: response }]);
      }
    } catch (error: any) {
      console.error("Chat Error:", error);
      const errorMessage = error?.message?.includes("API_KEY") 
        ? "AI API Key is missing. Please add GEMINI_API_KEY to Settings." 
        : (language === 'hi' ? "मुझे अभी कुछ समस्या हो रही है। कृपया पुनः प्रयास करें।" : "I'm having trouble connecting to my brain right now. Please try again.");
      setMessages(prev => [...prev, { role: 'assistant', text: errorMessage }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Trigger Button */}
      <motion.button
        id="chat-ai-button"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-16 h-16 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center z-50 group hover:bg-indigo-500 transition-all border-4 border-white/10 print:hidden"
      >
        <MessageSquare className="w-8 h-8 group-hover:rotate-12 transition-transform" />
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900 animate-pulse" />
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 100 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 100 }}
            className="fixed bottom-24 right-6 w-[90vw] md:w-96 h-[500px] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden print:hidden"
          >
            {/* Header */}
            <div className="p-4 bg-slate-800/80 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white italic tracking-tighter uppercase">{t('chat.title')}</h4>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                    <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">{t('chat.active')}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages Area */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar"
            >
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 opacity-50">
                  <Sparkles className="w-12 h-12 text-indigo-400 animate-pulse" />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-loose">
                    {t('chat.welcome').replace('{name}', profile?.displayName?.split(' ')[0] || '')}
                  </p>
                </div>
              )}
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-indigo-600 text-white rounded-tr-none' 
                      : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700'
                  }`}>
                    {msg.role === 'assistant' ? (
                      <div className="prose prose-invert prose-xs max-w-none prose-p:leading-relaxed prose-strong:text-indigo-400">
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                    ) : (
                      msg.text
                    )}
                  </div>
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 p-3 rounded-2xl rounded-tl-none border border-slate-700">
                    <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-4 bg-slate-800/40 border-t border-slate-800">
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="relative"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t('chat.placeholder')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl py-3 px-4 pr-12 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-indigo-400 hover:text-indigo-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatAI;
