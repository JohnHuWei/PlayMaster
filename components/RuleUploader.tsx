
import React, { useState } from 'react';
import * as gemini from '../services/geminiService';
import LoadingOverlay from './LoadingOverlay';

interface RuleUploaderProps {
  onParsed: (config: any) => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

const RuleUploader: React.FC<RuleUploaderProps> = ({ onParsed, isMuted, onToggleMute }) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);

  const handleParse = async () => {
    if (!text) return;
    setLoading(true);
    try {
      const config = await gemini.parseRules(text);
      onParsed(config);
    } catch (err) {
      console.error(err);
      alert('Failed to parse rules. Check console.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExtracting(true);
    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const typedarray = new Uint8Array(ev.target?.result as ArrayBuffer);
        
        // @ts-ignore - pdfjsLib is loaded from CDN
        const pdf = await window.pdfjsLib.getDocument(typedarray).promise;
        let fullText = '';
        
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map((item: any) => item.str).join(' ');
          fullText += pageText + '\n';
        }
        
        setText(fullText);
        setExtracting(false);
      };
      reader.readAsArrayBuffer(file);
    } catch (err) {
      console.error("PDF extraction failed", err);
      setExtracting(false);
      alert("Failed to extract text from PDF. Please paste manually.");
    }
  };

  return (
    <>
      <LoadingOverlay isVisible={loading} isMuted={isMuted} onToggleMute={onToggleMute} />
      
      <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl">
        <h2 className="text-2xl font-bold mb-4">Rulebook Analysis</h2>
        <p className="text-slate-400 mb-6">Upload your game's PDF rulebook. PlayMaster will automatically study the game logic and narrate the setup.</p>
        
        <div className="space-y-4">
          <div className="relative">
              <textarea 
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Game rules will appear here after PDF upload, or paste them manually..."
                className="w-full h-48 bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-mono transition-all"
              />
              {extracting && (
                  <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center rounded-xl backdrop-blur-sm">
                      <div className="text-center">
                          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                          <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest">Extracting Rules...</p>
                      </div>
                  </div>
              )}
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <label className="w-full sm:flex-1 flex items-center justify-center border-2 border-dashed border-slate-800 rounded-xl py-4 cursor-pointer hover:bg-slate-800/30 transition-all">
              <span className="text-sm text-slate-400 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {extracting ? 'Processing...' : 'Upload PDF Instruction'}
              </span>
              <input 
                  type="file" 
                  className="hidden" 
                  onChange={handleFileUpload} 
                  accept=".pdf,.txt" 
                  disabled={extracting}
              />
            </label>
            
            <button 
              onClick={handleParse}
              disabled={loading || !text || extracting}
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 px-8 py-4 rounded-xl font-bold transition-all shadow-lg min-w-[140px] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  Synthesizing...
                </>
              ) : (
                'Master the Rules'
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default RuleUploader;
