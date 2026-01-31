
import React, { useState, useEffect, useRef } from 'react';
import { GameState, GameStage, PlayerData, InteractionRequest, CardData, GameAction } from './types';
import * as gemini from './services/geminiService';
import * as roomService from './services/roomService';
import RoomManager from './components/RoomManager';
import RuleUploader from './components/RuleUploader';
import Narrator from './components/Narrator';
import Card from './components/Card';
import { motion, AnimatePresence } from 'framer-motion';

const App: React.FC = () => {
  const [stage, setStage] = useState<GameStage>(GameStage.Lobby);
  const [isMuted, setIsMuted] = useState(false);
  const [gameState, setGameState] = useState<GameState>({
    roomCode: '',
    currentPhase: 'Waiting',
    activePlayerId: '',
    turnCount: 0,
    players: [],
    config: null,
    logs: [],
    pendingInteractions: []
  });
  const [myId, setMyId] = useState<string>('');
  const [roomId, setRoomId] = useState<string>('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string>('');
  const unsubscribeRefs = useRef<Array<() => void>>([]);
  const isUpdatingRef = useRef(false);

  // 清理订阅
  useEffect(() => {
    return () => {
      unsubscribeRefs.current.forEach(unsub => unsub());
      if (roomId && myId) {
        roomService.disconnectPlayer(roomId, myId);
      }
    };
  }, [roomId, myId]);

  // 订阅房间状态变化
  useEffect(() => {
    if (!roomId) return;

    const unsubscribe = roomService.subscribeToRoom(roomId, (newGameState) => {
      if (!isUpdatingRef.current) {
        setGameState(newGameState);
      }
    });
    unsubscribeRefs.current.push(unsubscribe);

    return () => {
      unsubscribe();
    };
  }, [roomId]);

  // 订阅玩家列表变化
  useEffect(() => {
    if (!roomId) return;

    const unsubscribe = roomService.subscribeToPlayers(roomId, async (players) => {
      setGameState(prev => {
        // 保留每个玩家的私有卡片和状态
        const updatedPlayers = players.map(p => {
          const existingPlayer = prev.players.find(ep => ep.id === p.id);
          return existingPlayer ? { ...p, privateCards: existingPlayer.privateCards, publicStats: existingPlayer.publicStats, isAlive: existingPlayer.isAlive, role: existingPlayer.role } : p;
        });
        return { ...prev, players: updatedPlayers };
      });
    });
    unsubscribeRefs.current.push(unsubscribe);

    return () => {
      unsubscribe();
    };
  }, [roomId]);

  // 同步游戏状态到数据库
  const syncGameState = async (newState: GameState) => {
    if (!roomId || isUpdatingRef.current) return;
    
    isUpdatingRef.current = true;
    await roomService.updateRoomGameState(roomId, newState);
    isUpdatingRef.current = false;
  };

  const handleCreateRoom = async (code: string, userId: string, password: string | null = null) => {
    setIsConnecting(true);
    setConnectionError('');
    
    const playerName = 'Admin';
    const result = await roomService.createRoom(code, password, userId, playerName);
    
    if (result.success && result.roomId) {
      setMyId(userId);
      setRoomId(result.roomId);
      
      // 获取初始状态
      const initialState = await roomService.getRoomGameState(result.roomId);
      if (initialState) {
        setGameState(initialState);
      }
      
      // 获取玩家列表
      const players = await roomService.getRoomPlayers(result.roomId);
      setGameState(prev => ({ ...prev, players, roomCode: code.toUpperCase() }));
      
      setStage(GameStage.Setup);
    } else {
      setConnectionError(result.error || 'Failed to create room');
    }
    
    setIsConnecting(false);
  };

  const handleJoinRoom = async (code: string, userId: string, password: string | null = null) => {
    setIsConnecting(true);
    setConnectionError('');
    
    const playerName = `Player ${Date.now().toString().slice(-4)}`;
    const result = await roomService.joinRoom(code, password, userId, playerName);
    
    if (result.success && result.roomId) {
      setMyId(userId);
      setRoomId(result.roomId);
      
      // 获取当前游戏状态
      const currentState = await roomService.getRoomGameState(result.roomId);
      if (currentState) {
        setGameState(currentState);
      }
      
      // 获取玩家列表
      const players = await roomService.getRoomPlayers(result.roomId);
      setGameState(prev => ({ ...prev, players, roomCode: code.toUpperCase() }));
      
      setStage(GameStage.Setup);
    } else {
      setConnectionError(result.error || 'Failed to join room');
    }
    
    setIsConnecting(false);
  };

  const handleRulesParsed = async (config: any) => {
    setGameState(prev => {
      const newState = { ...prev, config, currentPhase: 'Setup' };
      const intro = `Rules for ${config.name} loaded. Victory requires: ${config.victoryConditions}. Starting positions mapped.`;
      const finalState = { ...newState, lastNarration: intro };
      syncGameState(finalState);
      return finalState;
    });
  };

  const startGame = async () => {
    if (!gameState.config) return;
    setIsAiProcessing(true);
    
    const rolesPool: any[] = [];
    gameState.config.roles.forEach(r => {
      for (let i = 0; i < r.count; i++) {
        rolesPool.push({ name: r.name, description: r.description });
      }
    });

    for (let i = rolesPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rolesPool[i], rolesPool[j]] = [rolesPool[j], rolesPool[i]];
    }

    const cardsPerPlayer = (gameState.config as any).cardsPerPlayer || 1;
    let roleIdx = 0;

    const updatedPlayers = gameState.players.map((p) => {
      const privateCards: CardData[] = [];
      for (let i = 0; i < cardsPerPlayer; i++) {
        const role = rolesPool[roleIdx % rolesPool.length];
        privateCards.push({
          id: `c-${p.id}-${i}`,
          title: role.name,
          description: role.description,
          state: 'Hidden',
          ownerId: p.id
        });
        roleIdx++;
      }

      return { 
        ...p, 
        role: privateCards.length > 0 ? privateCards[0].title : 'Unknown', 
        privateCards,
        publicStats: { ...gameState.config?.initialAssets }
      };
    });

    setGameState(prev => {
      const newState = {
        ...prev,
        players: updatedPlayers,
        currentPhase: gameState.config?.phases[0] || 'Start',
        activePlayerId: updatedPlayers[0].id,
        lastNarration: `Initialization complete. Assets and identities assigned.`
      };
      syncGameState(newState);
      return newState;
    });
    setStage(GameStage.InProgress);
    setIsAiProcessing(false);
  };

  const handleAction = async (action: GameAction | string, payload?: any) => {
    setIsAiProcessing(true);
    const actionName = typeof action === 'string' ? action : action.name;
    const actionId = typeof action === 'string' ? action : action.id;

    const result = await gemini.decideNextMove(gameState, { actionId, actionName, payload, actor: myId });
    
    if (result.rejected) {
      setGameState(prev => {
        const newState = {
          ...prev,
          lastNarration: result.narration,
          logs: [...prev.logs, `REJECTED: ${prev.players.find(p => p.id === myId)?.name} attempted ${actionName}.`]
        };
        syncGameState(newState);
        return newState;
      });
    } else {
      setGameState(prev => {
        const newState = {
          ...prev,
          ...result.updates,
          lastNarration: result.narration,
          logs: [...prev.logs, `${prev.players.find(p => p.id === myId)?.name}: ${actionName}`],
          pendingInteractions: result.interactions.map((i: any) => ({
              playerId: i.playerId,
              component: 'Button',
              label: i.label,
              options: i.options || [],
              context: actionId
          }))
        };
        syncGameState(newState);
        return newState;
      });
    }
    setIsAiProcessing(false);
  };

  const me = gameState.players.find(p => p.id === myId);

  return (
    <div className="min-h-screen p-4 flex flex-col items-center">
      <header className="w-full max-w-5xl flex justify-between items-center mb-8 border-b border-slate-800 pb-4">
        <h1 className="text-3xl fancy-title text-indigo-400">PlayMaster AI</h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 transition-colors"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            )}
          </button>
          {gameState.roomCode && (
            <div className="text-sm bg-slate-800 px-3 py-1 rounded-full text-slate-400">
              Room: <span className="text-indigo-300 font-mono">{gameState.roomCode}</span>
            </div>
          )}
        </div>
      </header>

      <main className="w-full max-w-5xl">
        {stage === GameStage.Lobby && (
          <>
            <RoomManager onCreate={handleCreateRoom} onJoin={handleJoinRoom} />
            {isConnecting && (
              <div className="mt-4 text-center text-indigo-400">
                <div className="inline-flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                  <span>Connecting...</span>
                </div>
              </div>
            )}
            {connectionError && (
              <div className="mt-4 p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-center">
                {connectionError}
              </div>
            )}
          </>
        )}

        {stage === GameStage.Setup && (
          <div className="space-y-8">
            <RuleUploader 
              onParsed={handleRulesParsed} 
              isMuted={isMuted} 
              onToggleMute={() => setIsMuted(!isMuted)} 
            />
            {gameState.config && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-slate-800/50 p-6 rounded-xl border border-slate-700 shadow-2xl">
                <h3 className="text-xl font-bold mb-4 text-indigo-300">{gameState.config.name}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700">
                    <p className="text-slate-500 uppercase tracking-widest text-[10px] mb-1">Players</p>
                    <p className="text-lg font-bold">{gameState.players.length}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700">
                    <p className="text-slate-500 uppercase tracking-widest text-[10px] mb-1">Roles</p>
                    <p className="text-lg font-bold">{gameState.config.roles.length}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700 md:col-span-2">
                    <p className="text-slate-500 uppercase tracking-widest text-[10px] mb-1">Win Condition</p>
                    <p className="text-xs truncate">{gameState.config.victoryConditions}</p>
                  </div>
                </div>
                <button 
                  onClick={startGame}
                  className="mt-6 w-full py-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition-all active:scale-95 shadow-lg shadow-indigo-600/20"
                >
                  START SESSION
                </button>
              </motion.div>
            )}
          </div>
        )}

        {stage === GameStage.InProgress && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
                <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">{gameState.currentPhase}</h2>
                    <p className="text-slate-500 text-sm font-mono tracking-tighter">Turn: {gameState.turnCount + 1}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Current Turn</p>
                    <p className="text-indigo-400 font-bold bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                      {gameState.players.find(p => p.id === gameState.activePlayerId)?.name || 'Master'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                  {gameState.players.map(p => (
                    <div key={p.id} className={`p-3 rounded-xl border transition-all ${p.id === gameState.activePlayerId ? 'border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-500/10' : 'border-slate-800 bg-slate-800/30'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className={`text-xs font-bold ${p.id === gameState.activePlayerId ? 'text-indigo-300' : 'text-slate-400'}`}>P{p.slotIndex} {p.name}</span>
                        <div className={`w-2 h-2 rounded-full ${p.isAlive ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(p.publicStats).map(([key, val]) => (
                          <div key={key} className="text-[10px] bg-slate-950/50 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-1">
                            <span className="text-slate-500 uppercase">{key}</span>
                            <span className="text-amber-400 font-bold">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-950/80 p-5 rounded-xl border border-slate-800/50 text-sm text-indigo-100/90 leading-relaxed shadow-inner">
                  <div className="flex items-center gap-2 mb-2 border-b border-indigo-500/20 pb-1">
                    <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></div>
                    <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Master Transmission</p>
                  </div>
                  "{gameState.lastNarration}"
                </div>
              </div>

              <div className="bg-indigo-950/10 border border-indigo-500/20 rounded-2xl p-6 backdrop-blur-sm shadow-xl">
                <div className="flex justify-between items-center mb-6">
                   <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Your Private Console</h3>
                   <div className="text-[10px] text-slate-500 bg-slate-800 px-2 py-1 rounded">SECURE CHANNEL</div>
                </div>

                {me ? (
                  <div className="space-y-8">
                    <div className="flex flex-wrap justify-center sm:justify-start gap-6">
                      {me.privateCards.map(c => (
                        <Card 
                          key={c.id} 
                          data={c} 
                          isOwner={true} 
                          highlight={gameState.pendingInteractions.some(i => i.playerId === myId)} 
                        />
                      ))}
                    </div>
                    
                    <div className="space-y-4">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Available Operations</p>
                        <div className="flex flex-wrap gap-3">
                        {gameState.activePlayerId === myId ? (
                            gameState.config?.actions.map(action => (
                                <button 
                                    key={action.id}
                                    onClick={() => handleAction(action)} 
                                    title={action.description}
                                    className="px-5 py-3 bg-slate-800 hover:bg-indigo-600 border border-slate-700 hover:border-indigo-400 rounded-xl font-bold transition-all active:scale-95 disabled:opacity-50"
                                    disabled={isAiProcessing}
                                >
                                    {action.name}
                                </button>
                            ))
                        ) : (
                            <div className="w-full p-8 border border-dashed border-slate-800 rounded-2xl text-center text-slate-600 font-mono text-sm uppercase">
                                [ Channel Idle: Waiting for Turn ]
                            </div>
                        )}
                        </div>
                    </div>

                    <AnimatePresence>
                      {gameState.pendingInteractions.filter(i => i.playerId === myId).map((interaction, idx) => (
                        <motion.div 
                          key={`inter-${idx}`}
                          initial={{ y: 20, opacity: 0, scale: 0.95 }}
                          animate={{ y: 0, opacity: 1, scale: 1 }}
                          exit={{ scale: 0.9, opacity: 0 }}
                          className="p-6 bg-amber-500/5 border border-amber-500/30 rounded-2xl flex flex-col gap-4"
                        >
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></div>
                             <p className="font-bold text-amber-500 uppercase text-xs tracking-wider">{interaction.label}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {interaction.options.length > 0 ? (
                              interaction.options.map(opt => (
                                <button 
                                  key={opt.id}
                                  onClick={() => handleAction('INTERACTION_RESPONSE', { id: interaction.context, value: opt.value || opt.id })}
                                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50"
                                  disabled={isAiProcessing}
                                >
                                  {opt.label}
                                </button>
                              ))
                            ) : (
                                <button 
                                    onClick={() => handleAction('CONFIRM', true)} 
                                    className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-sm font-bold disabled:opacity-50"
                                    disabled={isAiProcessing}
                                >
                                    Confirm
                                </button>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-500">Initializing Neural Link...</div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-[450px] flex flex-col shadow-inner">
                <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 border-b border-slate-800 pb-2">Event Sequence</h3>
                <div className="flex-1 overflow-y-auto space-y-3 font-mono text-[11px] pr-2 custom-scrollbar">
                  {gameState.logs.length === 0 && <p className="text-slate-700 italic">No events recorded.</p>}
                  {gameState.logs.map((log, i) => (
                    <div key={i} className={`border-l-2 pl-3 py-1 transition-colors ${log.startsWith('REJECTED') ? 'text-rose-400 border-rose-500 bg-rose-500/5' : 'text-slate-400 border-slate-800 hover:border-indigo-500'}`}>
                      <span className="text-indigo-500/50 mr-2">[{String(i+1).padStart(2,'0')}]</span>
                      {log}
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="bg-indigo-950/20 border border-indigo-900/50 rounded-2xl p-6 shadow-xl">
                <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-4">Master Cortex</h3>
                <div className="flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${isAiProcessing ? 'bg-indigo-500 animate-pulse' : 'bg-slate-700'}`}></div>
                  <span className="text-xs font-mono text-slate-400 uppercase">
                    {isAiProcessing ? 'Verifying Rules...' : 'Awaiting Input'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Narrator text={gameState.lastNarration} isMuted={isMuted} />
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }
      `}</style>
    </div>
  );
};

export default App;
