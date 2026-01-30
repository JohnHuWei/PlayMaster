# Vercel 部署指南

本文档将指导您将 PlayMaster AI Board Game Moderator 部署到 Vercel。

## 📋 项目概览

这是一个使用以下技术栈构建的前端应用：
- **框架**: React 19 + TypeScript
- **构建工具**: Vite 6
- **UI库**: Tailwind CSS + Framer Motion
- **AI服务**: Google Gemini API

## 🚀 部署步骤

### 方法一：通过 Vercel Dashboard（推荐）

#### 步骤 1: 准备代码仓库
1. 确保您的代码已推送到 GitHub、GitLab 或 Bitbucket
2. 如果没有，请在项目根目录执行：
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

#### 步骤 2: 登录 Vercel
1. 访问 [vercel.com](https://vercel.com)
2. 使用 GitHub/GitLab/Bitbucket 账号登录

#### 步骤 3: 导入项目
1. 点击 "Add New..." → "Project"
2. 选择您的代码仓库
3. Vercel 会自动检测到这是一个 Vite 项目

#### 步骤 4: 配置项目设置
在项目配置页面，确认以下设置：

**Framework Preset**: Vite（应该自动检测）

**Build Command**: `npm run build`（默认）

**Output Directory**: `dist`（默认）

**Install Command**: `npm install`（默认）

#### 步骤 5: 配置环境变量
在 "Environment Variables" 部分，添加：

- **变量名**: `GEMINI_API_KEY`
- **值**: 您的 Google Gemini API Key
- **环境**: 选择所有环境（Production, Preview, Development）

> ⚠️ **重要**: 请确保您的 API Key 已正确设置，否则应用将无法调用 Gemini API。

#### 步骤 6: 部署
1. 点击 "Deploy" 按钮
2. 等待构建完成（通常需要 1-3 分钟）
3. 部署成功后，Vercel 会提供一个 URL（例如：`your-project.vercel.app`）

### 方法二：通过 Vercel CLI

#### 步骤 1: 安装 Vercel CLI
```bash
npm i -g vercel
```

#### 步骤 2: 登录 Vercel
```bash
vercel login
```

#### 步骤 3: 在项目目录中部署
```bash
cd /Users/hywpredp/Desktop/Hackathon/playmaster-ai-board-game-moderator
vercel
```

#### 步骤 4: 配置环境变量
```bash
vercel env add GEMINI_API_KEY
```
按提示输入您的 Gemini API Key，并选择应用到所有环境。

#### 步骤 5: 重新部署
```bash
vercel --prod
```

## 🔧 配置说明

### vercel.json
项目已包含 `vercel.json` 配置文件，包含以下设置：
- 构建命令和输出目录
- SPA 路由重写规则（所有路由指向 index.html）

### 环境变量
- **GEMINI_API_KEY**: Google Gemini API 密钥（必需）

### 构建配置
- **Node.js 版本**: Vercel 会自动使用合适的版本（推荐 18.x 或更高）
- **构建时间**: 通常 1-3 分钟

## ✅ 部署后检查清单

部署完成后，请验证以下内容：

- [ ] 网站可以正常访问
- [ ] 页面加载无错误（检查浏览器控制台）
- [ ] 可以创建/加入房间
- [ ] 可以上传规则文件
- [ ] AI 功能正常工作（需要有效的 API Key）

## 🐛 常见问题

### 问题 1: 构建失败
**原因**: 可能是依赖安装问题
**解决**: 
- 检查 `package.json` 中的依赖版本
- 确保 Node.js 版本兼容（推荐 18+）

### 问题 2: API 调用失败
**原因**: 环境变量未正确设置
**解决**:
- 在 Vercel Dashboard 中检查环境变量
- 确保变量名是 `GEMINI_API_KEY`
- 重新部署项目

### 问题 3: 路由 404 错误
**原因**: SPA 路由未正确配置
**解决**: 
- 检查 `vercel.json` 中的 `rewrites` 配置
- 确保所有路由都重定向到 `index.html`

### 问题 4: 样式未加载
**原因**: Tailwind CSS 可能未正确构建
**解决**:
- 检查构建日志
- 确保 `index.html` 中正确引用了 Tailwind CDN

## 📝 后续步骤

1. **自定义域名**: 在 Vercel Dashboard 中配置自定义域名
2. **环境变量管理**: 为不同环境（开发/预览/生产）设置不同的 API Key
3. **监控**: 使用 Vercel Analytics 监控应用性能
4. **CI/CD**: 每次推送到主分支会自动触发部署

## 🔗 相关链接

- [Vercel 文档](https://vercel.com/docs)
- [Vite 部署指南](https://vitejs.dev/guide/static-deploy.html)
- [Google Gemini API](https://ai.google.dev/)

---

如有问题，请检查 Vercel 构建日志或联系支持。
