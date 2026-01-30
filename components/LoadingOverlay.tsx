
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LoadingOverlayProps {
  isVisible: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
}

const MESSAGES = [
  "Initializing neural link with the rulebook...",
  "Extracting core game mechanics and win conditions...",
  "Synthesizing player roles and asset distributions...",
  "Calibrating the Master's logic for your gaming session...",
  "Mapping the tactical landscape of the rules...",
  "PlayMaster is finalizing its understanding of the realm...",
  "Readying the digital arena for your party..."
];

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ isVisible, isMuted, onToggleMute }) => {
  const [index, setIndex] = useState(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!isVisible) return;

    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [isVisible]);

  useEffect(() => {
    if (isVisible && !isMuted) {
      speak(MESSAGES[index]);
    } else {
      window.speechSynthesis.cancel();
    }
  }, [index, isVisible, isMuted]);

  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 0.7; // Deep, authoritative voice
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural')));
    if (preferred) utterance.voice = preferred;
    
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center"
        >
          {/* Background FX */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-600/10 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-20 animate-[scan_3s_linear_infinite]"></div>
          </div>

          <div className="relative z-10 space-y-12 max-w-2xl">
            <div className="flex justify-center">
              <div className="relative">
                <div className="w-24 h-24 border-4 border-indigo-500/20 rounded-full"></div>
                <div className="absolute inset-0 w-24 h-24 border-t-4 border-indigo-400 rounded-full animate-spin"></div>
                <div className="absolute inset-4 bg-indigo-500/10 rounded-full animate-pulse flex items-center justify-center">
                   <div className="w-2 h-2 bg-indigo-400 rounded-full"></div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="fancy-title text-3xl text-indigo-300 tracking-wider">PlayMaster is Synthesizing</h2>
              <div className="h-12 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="text-xl text-slate-100 font-light"
                  >
                    "{MESSAGES[index]}"
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            <p className="text-slate-500 font-mono text-[10px] uppercase tracking-[0.3em]">
              Processing Rules with Gemini 3 Neural Engine
            </p>
          </div>

          <button
            onClick={onToggleMute}
            className="fixed bottom-12 right-12 p-4 bg-slate-900 border border-slate-800 rounded-full hover:bg-slate-800 transition-all active:scale-95 shadow-2xl z-[110]"
            title={isMuted ? "Unmute Master Voice" : "Mute Master Voice"}
          >
            {isMuted ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            )}
          </button>

          <style>{`
            @keyframes scan {
              from { transform: translateY(-100vh); }
              to { transform: translateY(100vh); }
            }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoadingOverlay;
