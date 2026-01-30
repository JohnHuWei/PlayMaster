
import { GoogleGenAI, Type } from "@google/genai";
import { GameConfig, GameState, PlayerData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY || '' });

const SYSTEM_INSTRUCTION = `You are PlayMaster, an elite AI board game moderator. 
CRITICAL RULES: 
1. ALWAYS communicate in English.
2. Be clinical, direct, and concise. No fluff.
3. You are a strict judge. You MUST validate every action against the current game state and the uploaded rules.
4. If a player lacks the resources (coins, life, cards) or the correct phase to perform an action, you MUST reject the action and explain why based on the rules.
5. You act as the absolute truth of the game state. Do not allow illegal moves.
6. Only announce important game information.`;

export const parseRules = async (text: string): Promise<GameConfig> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analyze these board game rules and extract a structured JSON configuration for an AI moderator. 
    Focus on: 
    1. Game Name.
    2. Roles (name, description, count).
    3. Initial assets (e.g., coins: 2, life: 3).
    4. Key phases (e.g., Draw, Action, Cleanup).
    5. Victory conditions.
    6. Common Actions (Include cost or requirements if specified).
    7. Cards Per Player.
    
    Rules: ${text}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          cardsPerPlayer: { type: Type.NUMBER },
          roles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                count: { type: Type.NUMBER }
              },
              required: ["name", "description", "count"]
            }
          },
          initialAssets: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                assetName: { type: Type.STRING },
                amount: { type: Type.NUMBER }
              },
              required: ["assetName", "amount"]
            }
          },
          phases: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          victoryConditions: { type: Type.STRING },
          actions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                description: { type: Type.STRING }
              },
              required: ["id", "name", "description"]
            }
          }
        },
        required: ["name", "roles", "initialAssets", "phases", "victoryConditions", "actions", "cardsPerPlayer"]
      }
    }
  });

  const rawData = JSON.parse(response.text || '{}');
  
  const initialAssets: { [key: string]: number } = {};
  if (Array.isArray(rawData.initialAssets)) {
    rawData.initialAssets.forEach((item: any) => {
      if (item.assetName) {
        initialAssets[item.assetName] = item.amount;
      }
    });
  }

  return {
    ...rawData,
    initialAssets
  };
};

export const decideNextMove = async (
  gameState: GameState,
  lastAction: any
): Promise<{
  narration: string;
  updates: Partial<GameState>;
  interactions: any[];
  rejected?: boolean;
}> => {
  const actor = gameState.players.find(p => p.id === lastAction.actor);
  
  const prompt = `Current Game: ${gameState.config?.name}
  Rules Summary: 
  - Victory: ${gameState.config?.victoryConditions}
  - Actions: ${JSON.stringify(gameState.config?.actions)}

  Phase: ${gameState.currentPhase}
  Current Active Player ID: ${gameState.activePlayerId}
  
  ATTEMPTED ACTION:
  - Actor: Player ${actor?.slotIndex} (${actor?.name})
  - Action: ${lastAction.actionName}
  - Payload: ${JSON.stringify(lastAction.payload)}
  - Actor Current Stats: ${JSON.stringify(actor?.publicStats)}
  - Actor Private Identity: ${JSON.stringify(actor?.privateCards.map(c => c.title))}

  All Players State: ${JSON.stringify(gameState.players.map(p => ({ id: p.id, slot: p.slotIndex, stats: p.publicStats, isAlive: p.isAlive })))}

  TASK: 
  1. Validate if this action is LEGAL according to the rules and current stats. 
  2. If illegal (e.g. not enough coins), set rejected: true and narrate the error.
  3. If legal, calculate the NEW state of all players and narrate the outcome.
  4. Ensure narration is clinical and direct.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          rejected: { type: Type.BOOLEAN, description: "True if the action violates game rules." },
          narration: { type: Type.STRING, description: "The clinical announcement of the outcome or the reason for rejection." },
          phaseChange: { type: Type.STRING },
          nextActivePlayerId: { type: Type.STRING },
          playerUpdates: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                playerId: { type: Type.STRING },
                stats: { 
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      value: { type: Type.NUMBER }
                    },
                    required: ["name", "value"]
                  }
                },
                isAlive: { type: Type.BOOLEAN }
              },
              required: ["playerId"]
            }
          },
          interactions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                playerId: { type: Type.STRING },
                type: { type: Type.STRING },
                label: { type: Type.STRING },
                options: { 
                    type: Type.ARRAY, 
                    items: { 
                        type: Type.OBJECT, 
                        properties: { 
                            id: { type: Type.STRING }, 
                            label: { type: Type.STRING },
                            value: { type: Type.STRING }
                        },
                        required: ["id", "label"]
                    } 
                }
              },
              required: ["playerId", "type", "label"]
            }
          }
        },
        required: ["narration"]
      }
    }
  });

  const decision = JSON.parse(response.text || '{}');
  
  if (decision.rejected) {
    return {
      narration: decision.narration,
      updates: {},
      interactions: [],
      rejected: true
    };
  }

  const updatedPlayers = [...gameState.players];
  if (decision.playerUpdates) {
    decision.playerUpdates.forEach((upd: any) => {
      const idx = updatedPlayers.findIndex(p => p.id === upd.playerId);
      if (idx !== -1) {
        if (upd.stats) {
          upd.stats.forEach((s: any) => {
            updatedPlayers[idx].publicStats = {
              ...updatedPlayers[idx].publicStats,
              [s.name]: s.value
            };
          });
        }
        if (upd.isAlive !== undefined) {
          updatedPlayers[idx].isAlive = upd.isAlive;
        }
      }
    });
  }

  return {
    narration: decision.narration || "Action resolved.",
    updates: {
      currentPhase: decision.phaseChange || gameState.currentPhase,
      activePlayerId: decision.nextActivePlayerId || gameState.activePlayerId,
      players: updatedPlayers
    },
    interactions: decision.interactions || []
  };
};
