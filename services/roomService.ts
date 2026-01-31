import { supabase, RoomRow, PlayerRow } from './supabaseClient';
import { GameState, PlayerData } from '../types';

/**
 * 创建房间
 */
export const createRoom = async (
  roomCode: string,
  password: string | null,
  userId: string,
  playerName: string
): Promise<{ success: boolean; roomId?: string; error?: string }> => {
  try {
    // 检查房间代码是否已存在
    const { data: existingRoom } = await supabase
      .from('rooms')
      .select('id')
      .eq('room_code', roomCode.toUpperCase())
      .eq('is_active', true)
      .single();

    if (existingRoom) {
      return { success: false, error: 'Room code already exists' };
    }

    // 创建初始游戏状态
    const initialGameState: GameState = {
      roomCode: roomCode.toUpperCase(),
      currentPhase: 'Waiting',
      activePlayerId: '',
      turnCount: 0,
      players: [],
      config: null,
      logs: [],
      pendingInteractions: []
    };

    // 创建房间
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .insert({
        room_code: roomCode.toUpperCase(),
        password: password || null,
        created_by: userId,
        game_state: initialGameState,
        is_active: true
      })
      .select()
      .single();

    if (roomError) throw roomError;

    // 添加创建者为玩家
    const { error: playerError } = await supabase
      .from('players')
      .insert({
        room_id: room.id,
        user_id: userId,
        player_name: playerName,
        slot_index: 1,
        is_connected: true
      });

    if (playerError) throw playerError;

    return { success: true, roomId: room.id };
  } catch (error: any) {
    console.error('Error creating room:', error);
    return { success: false, error: error.message || 'Failed to create room' };
  }
};

/**
 * 加入房间
 */
export const joinRoom = async (
  roomCode: string,
  password: string | null,
  userId: string,
  playerName: string
): Promise<{ success: boolean; roomId?: string; error?: string }> => {
  try {
    // 查找房间
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('id, password, game_state')
      .eq('room_code', roomCode.toUpperCase())
      .eq('is_active', true)
      .single();

    if (roomError || !room) {
      return { success: false, error: 'Room not found' };
    }

    // 验证密码
    if (room.password && room.password !== password) {
      return { success: false, error: 'Incorrect password' };
    }

    // 检查玩家是否已加入
    const { data: existingPlayer } = await supabase
      .from('players')
      .select('id')
      .eq('room_id', room.id)
      .eq('user_id', userId)
      .single();

    if (!existingPlayer) {
      // 获取当前玩家数量
      const { count } = await supabase
        .from('players')
        .select('*', { count: 'exact', head: true })
        .eq('room_id', room.id);

      const slotIndex = (count || 0) + 1;

      // 添加玩家
      const { error: playerError } = await supabase
        .from('players')
        .insert({
          room_id: room.id,
          user_id: userId,
          player_name: playerName,
          slot_index: slotIndex,
          is_connected: true
        });

      if (playerError) throw playerError;
    } else {
      // 更新连接状态
      await supabase
        .from('players')
        .update({ is_connected: true })
        .eq('id', existingPlayer.id);
    }

    return { success: true, roomId: room.id };
  } catch (error: any) {
    console.error('Error joining room:', error);
    return { success: false, error: error.message || 'Failed to join room' };
  }
};

/**
 * 获取房间的游戏状态
 */
export const getRoomGameState = async (roomId: string): Promise<GameState | null> => {
  try {
    const { data, error } = await supabase
      .from('rooms')
      .select('game_state')
      .eq('id', roomId)
      .single();

    if (error) throw error;
    return data?.game_state || null;
  } catch (error) {
    console.error('Error getting game state:', error);
    return null;
  }
};

/**
 * 更新房间的游戏状态
 */
export const updateRoomGameState = async (
  roomId: string,
  gameState: GameState
): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('rooms')
      .update({ game_state: gameState })
      .eq('id', roomId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error updating game state:', error);
    return false;
  }
};

/**
 * 获取房间的所有玩家
 */
export const getRoomPlayers = async (roomId: string): Promise<PlayerData[]> => {
  try {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomId)
      .eq('is_connected', true)
      .order('slot_index');

    if (error) throw error;

    return (data || []).map((p: PlayerRow) => ({
      id: p.user_id,
      slotIndex: p.slot_index,
      name: p.player_name,
      privateCards: [],
      publicStats: {},
      isAlive: true
    }));
  } catch (error) {
    console.error('Error getting players:', error);
    return [];
  }
};

/**
 * 订阅房间状态变化
 */
export const subscribeToRoom = (
  roomId: string,
  callback: (gameState: GameState) => void
) => {
  const channel = supabase
    .channel(`room:${roomId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${roomId}`
      },
      (payload) => {
        if (payload.new?.game_state) {
          callback(payload.new.game_state as GameState);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

/**
 * 订阅玩家列表变化
 */
export const subscribeToPlayers = (
  roomId: string,
  callback: (players: PlayerData[]) => void
) => {
  const channel = supabase
    .channel(`players:${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `room_id=eq.${roomId}`
      },
      async () => {
        const players = await getRoomPlayers(roomId);
        callback(players);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

/**
 * 断开玩家连接
 */
export const disconnectPlayer = async (roomId: string, userId: string): Promise<void> => {
  try {
    await supabase
      .from('players')
      .update({ is_connected: false })
      .eq('room_id', roomId)
      .eq('user_id', userId);
  } catch (error) {
    console.error('Error disconnecting player:', error);
  }
};
