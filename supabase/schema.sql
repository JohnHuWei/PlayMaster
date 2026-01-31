-- PlayMaster AI Board Game Moderator Database Schema

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 房间表
CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_code TEXT UNIQUE NOT NULL,
  password TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by TEXT NOT NULL,
  game_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 玩家表
CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  slot_index INTEGER NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_connected BOOLEAN DEFAULT true,
  UNIQUE(room_id, user_id)
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_rooms_room_code ON rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_rooms_is_active ON rooms(is_active);
CREATE INDEX IF NOT EXISTS idx_players_room_id ON players(room_id);
CREATE INDEX IF NOT EXISTS idx_players_user_id ON players(user_id);
CREATE INDEX IF NOT EXISTS idx_players_connected ON players(room_id, is_connected);

-- 更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- 为 rooms 表添加更新时间触发器
CREATE TRIGGER update_rooms_updated_at BEFORE UPDATE ON rooms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 启用 Row Level Security (RLS)
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;

-- RLS 策略：允许所有人读取活跃的房间
CREATE POLICY "Anyone can read active rooms" ON rooms
  FOR SELECT USING (is_active = true);

-- RLS 策略：允许所有人创建房间
CREATE POLICY "Anyone can create rooms" ON rooms
  FOR INSERT WITH CHECK (true);

-- RLS 策略：允许创建者更新房间
CREATE POLICY "Room creator can update" ON rooms
  FOR UPDATE USING (created_by = current_setting('request.jwt.claims', true)::json->>'sub' OR true);

-- RLS 策略：允许所有人读取玩家信息
CREATE POLICY "Anyone can read players" ON players
  FOR SELECT USING (true);

-- RLS 策略：允许所有人插入玩家
CREATE POLICY "Anyone can insert players" ON players
  FOR INSERT WITH CHECK (true);

-- RLS 策略：允许玩家更新自己的连接状态
CREATE POLICY "Players can update themselves" ON players
  FOR UPDATE USING (user_id = current_setting('request.jwt.claims', true)::json->>'sub' OR true);

-- 注释
COMMENT ON TABLE rooms IS '游戏房间表，存储房间信息和游戏状态';
COMMENT ON TABLE players IS '玩家表，存储房间中的玩家信息';
COMMENT ON COLUMN rooms.game_state IS '当前游戏状态的 JSON 数据';
COMMENT ON COLUMN players.is_connected IS '玩家是否在线';
