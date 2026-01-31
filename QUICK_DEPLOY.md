# 🚀 快速部署到 Vercel

## 5 分钟快速部署

### 前置条件
- ✅ 代码已推送到 GitHub/GitLab/Bitbucket
- ✅ 拥有 Google Gemini API Key
- ✅ 已设置 Supabase 数据库（见 [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)）

### 部署步骤

#### 1. 登录 Vercel
访问 [vercel.com](https://vercel.com) 并使用 GitHub 账号登录

#### 2. 导入项目
- 点击 "Add New..." → "Project"
- 选择您的仓库 `playmaster-ai-board-game-moderator`
- 点击 "Import"

#### 3. 配置环境变量
在 "Environment Variables" 部分添加：

```
变量名: GEMINI_API_KEY
值: [您的 Gemini API Key]
环境: Production, Preview, Development (全选)

变量名: VITE_SUPABASE_URL
值: [您的 Supabase Project URL]
环境: Production, Preview, Development (全选)

变量名: VITE_SUPABASE_ANON_KEY
值: [您的 Supabase Anon Key]
环境: Production, Preview, Development (全选)
```

#### 4. 部署
- 点击 "Deploy" 按钮
- 等待 1-3 分钟构建完成
- ✅ 完成！

### 获取 API Key
1. 访问 [Google AI Studio](https://aistudio.google.com/)
2. 登录您的 Google 账号
3. 创建 API Key
4. 复制并粘贴到 Vercel 环境变量中

### 验证部署
部署成功后访问您的 URL，测试：
- ✅ 页面正常加载
- ✅ 可以创建房间
- ✅ 可以上传规则文件
- ✅ AI 功能正常工作

---

**详细说明请查看**: [DEPLOYMENT.md](./DEPLOYMENT.md)
