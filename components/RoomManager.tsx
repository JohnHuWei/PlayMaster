
import React, { useState } from 'react';

interface RoomManagerProps {
  onCreate: (code: string, userId: string, password: string | null) => void;
  onJoin: (code: string, userId: string, password: string | null) => void;
}

const RoomManager: React.FC<RoomManagerProps> = ({ onCreate, onJoin }) => {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');

  const generateUserId = () => Math.random().toString(36).substring(7);

  return (
    <div className="w-full max-w-md mx-auto space-y-8 mt-12">
      <div className="text-center">
        <h2 className="text-4xl font-black mb-2">Welcome to PlayMaster</h2>
        <p className="text-slate-400">Transform your tabletop into a digital arena.</p>
      </div>

      <div className="bg-slate-800 p-8 rounded-3xl border border-slate-700 shadow-2xl space-y-6">
        <div>
          <label className="block text-sm font-semibold text-slate-400 mb-2 uppercase tracking-wider">Room Code</label>
          <input 
            type="text" 
            value={code} 
            onChange={e => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. ALPHA-123"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg font-mono focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-400 mb-2 uppercase tracking-wider">Room Password</label>
          <input 
            type="password" 
            value={password} 
            onChange={e => setPassword(e.target.value)}
            placeholder="Keep it secret"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4">
          <button 
            onClick={() => onCreate(code, generateUserId(), password || null)}
            disabled={!code}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create Room
          </button>
          <button 
            onClick={() => onJoin(code, generateUserId(), password || null)}
            disabled={!code}
            className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Join Room
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoomManager;
