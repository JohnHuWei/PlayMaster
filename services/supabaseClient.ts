import { createClient } from '@supabase/supabase-js';
import { GameState } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not found. Multiplayer features will not work.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 房间表类型
export interface RoomRow {
  id: string;
  room_code: string;
  password?: string;
  created_at: string;
  created_by: string;
  game_state: GameState;
  is_active: boolean;
}

// 玩家表类型
export interface PlayerRow {
  id: string;
  room_id: string;
  user_id: string;
  player_name: string;
  slot_index: number;
  joined_at: string;
  is_connected: boolean;
}
