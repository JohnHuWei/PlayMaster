
import React, { useEffect, useRef } from 'react';

interface NarratorProps {
  text?: string;
  isMuted?: boolean;
}

const Narrator: React.FC<NarratorProps> = ({ text, isMuted = false }) => {
  const lastSpokenRef = useRef<string>("");

  useEffect(() => {
    if (text && text !== lastSpokenRef.current && !isMuted) {
      lastSpokenRef.current = text;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 0.85; // Deep mysterious voice for the master
      utterance.lang = 'en-US'; 
      
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => (v.name.includes('Google') || v.name.includes('Natural')) && v.lang.startsWith('en'));
      const fallback = voices.find(v => v.lang.startsWith('en'));
      
      if (preferred) utterance.voice = preferred;
      else if (fallback) utterance.voice = fallback;

      window.speechSynthesis.speak(utterance);
    }
  }, [text, isMuted]);

  return null;
};

export default Narrator;
