# Supabase 设置指南

本指南将帮助您设置 Supabase 数据库以支持多人游戏功能。

## 📋 前置条件

- 拥有 Supabase 账号（免费版即可）
- 已创建 Supabase 项目

## 🚀 设置步骤

### 步骤 1: 创建 Supabase 项目

1. 访问 [supabase.com](https://supabase.com)
2. 登录或注册账号
3. 点击 "New Project"
4. 填写项目信息：
   - **Name**: playmaster-ai（或您喜欢的名称）
   - **Database Password**: 设置一个强密码（请保存好）
   - **Region**: 选择离您最近的区域
5. 点击 "Create new project"
6. 等待项目创建完成（约 2 分钟）

### 步骤 2: 获取 API 凭证

1. 在项目 Dashboard 中，点击左侧菜单的 **Settings** → **API**
2. 找到以下信息：
   - **Project URL** (例如: `https://xxxxx.supabase.co`)
   - **anon/public key** (一个很长的字符串)

### 步骤 3: 创建数据库表

1. 在 Supabase Dashboard 中，点击左侧菜单的 **SQL Editor**
2. 点击 **New Query**
3. 复制 `supabase/schema.sql` 文件中的所有内容
4. 粘贴到 SQL Editor 中
5. 点击 **Run** 执行 SQL
6. 确认看到 "Success. No rows returned" 消息

### 步骤 4: 配置环境变量

#### 本地开发

在项目根目录创建 `.env.local` 文件：

```bash
# Gemini API Key
GEMINI_API_KEY=your-gemini-api-key-here

# Supabase 配置
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

#### Vercel 部署

1. 在 Vercel Dashboard 中，进入您的项目
2. 点击 **Settings** → **Environment Variables**
3. 添加以下变量：

   ```
   GEMINI_API_KEY = your-gemini-api-key
   VITE_SUPABASE_URL = https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY = your-anon-key
   ```

4. 选择应用到所有环境（Production, Preview, Development）
5. 重新部署项目

### 步骤 5: 验证设置

1. 在 Supabase Dashboard 中，点击 **Table Editor**
2. 您应该能看到两个表：
   - `rooms` - 游戏房间表
   - `players` - 玩家表

3. 运行项目：
   ```bash
   npm install
   npm run dev
   ```

4. 测试创建房间功能，检查 Supabase Dashboard 的 **Table Editor** 中是否有新数据

## 🔒 安全设置

### Row Level Security (RLS)

数据库表已经配置了基本的 RLS 策略，允许：
- 所有人读取活跃的房间
- 所有人创建房间和加入房间
- 玩家更新自己的连接状态

如果您需要更严格的安全策略，可以在 Supabase Dashboard 的 **Authentication** → **Policies** 中自定义。

## 📊 数据库结构

### rooms 表
- `id` - 房间唯一标识
- `room_code` - 房间代码（用户输入）
- `password` - 房间密码（可选）
- `created_by` - 创建者用户 ID
- `game_state` - 游戏状态的 JSON 数据
- `is_active` - 房间是否活跃
- `created_at` / `updated_at` - 时间戳

### players 表
- `id` - 玩家记录唯一标识
- `room_id` - 所属房间 ID
- `user_id` - 用户 ID
- `player_name` - 玩家名称
- `slot_index` - 玩家位置索引
- `is_connected` - 是否在线
- `joined_at` - 加入时间

## 🐛 常见问题

### 问题 1: 无法连接到 Supabase
**解决**: 
- 检查环境变量是否正确设置
- 确认 Supabase 项目 URL 和 Key 是否正确
- 检查网络连接

### 问题 2: 创建房间失败
**解决**:
- 检查数据库表是否已创建
- 查看 Supabase Dashboard 的 **Logs** 查看错误信息
- 确认 RLS 策略已正确配置

### 问题 3: 实时同步不工作
**解决**:
- 确认 Supabase Realtime 已启用（默认启用）
- 检查浏览器控制台是否有错误
- 确认网络连接正常

## 📚 相关资源

- [Supabase 文档](https://supabase.com/docs)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)

---

完成设置后，您的应用就可以支持真正的多人游戏了！🎮
