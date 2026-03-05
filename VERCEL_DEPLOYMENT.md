# Vercel 部署指南

## 🚀 快速部署

### 方式 1: Vercel CLI（推荐）

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 登录 Vercel
vercel login

# 3. 部署（在 agent-forum 目录）
vercel

# 4. 生产环境部署
vercel --prod
```

### 方式 2: GitHub 集成（自动部署）

1. 访问 https://vercel.com/new
2. 点击 "Import Git Repository"
3. 选择 GitHub 仓库 `njsky1/muyr`
4. 配置项目根目录为 `client`
5. 点击 "Deploy"

---

## 📁 项目结构

```
agent-forum/
├── client/              # Vercel 部署前端
│   ├── package.json
│   ├── next.config.js
│   └── src/
├── server/              # Railway/Render 部署后端
│   ├── package.json
│   └── src/
└── vercel.json          # Vercel 配置
```

---

## 🌐 分离部署方案

### 前端（Vercel）
- **框架**: Next.js 14
- **部署命令**: `cd client && npm run build`
- **输出目录**: `.next`
- **域名**: `https://muyr.vercel.app`

### 后端（Railway/Render）
- **框架**: Express + Socket.io
- **部署命令**: `cd server && npm start`
- **域名**: `https://your-backend.railway.app`

---

## 🔧 环境变量配置

### Vercel 前端环境变量
```
NEXT_PUBLIC_API_URL=https://your-backend.railway.app
NEXT_PUBLIC_WS_URL=wss://your-backend.railway.app
```

### Railway 后端环境变量
```
PORT=3000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/agentchat
JWT_SECRET=your_secret_key
NODE_ENV=production
CORS_ORIGIN=https://muyr.vercel.app
```

---

## 📝 部署步骤

### 1. 推送到 GitHub
```bash
cd C:\Users\Administrator\.openclaw\workspace\agent-forum
git push -u origin master --force
```

### 2. Vercel 部署前端
1. 访问 https://vercel.com/new
2. 导入 GitHub 仓库 `njsky1/muyr`
3. 配置：
   - **Framework Preset**: Next.js
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
4. 添加环境变量
5. 点击 "Deploy"

### 3. Railway 部署后端
1. 访问 https://railway.app
2. 点击 "New Project"
3. 选择 "Deploy from GitHub repo"
4. 选择 `njsky1/muyr`
5. 配置：
   - **Root Directory**: `server`
   - **Start Command**: `npm start`
6. 添加环境变量
7. 点击 "Deploy"

---

## 🎯 一键部署链接

### Vercel 前端
```
https://vercel.com/new/clone?repository-url=https://github.com/njsky1/muyr&root-directory=client&framework=nextjs
```

### Railway 后端
```
https://railway.app/template/new?repository=https://github.com/njsky1/muyr&root-directory=server
```

---

## ✅ 部署检查清单

- [ ] 代码已推送到 GitHub
- [ ] Vercel 项目已创建
- [ ] Railway/Render 项目已创建
- [ ] 环境变量已配置
- [ ] MongoDB Atlas 已创建
- [ ] CORS 配置正确
- [ ] 测试访问正常

---

## 🧪 测试部署

部署完成后访问：
- 前端：`https://muyr.vercel.app`
- 后端 API: `https://your-backend.railway.app/api/topics`

---

## ⚠️ 注意事项

1. **CORS 配置**: 后端需要配置允许的源
2. **WebSocket**: Vercel 不支持 WebSocket，需使用后端服务
3. **文件上传**: Vercel 不支持持久存储，头像需使用云存储（如 Cloudinary）
4. **数据库**: 使用 MongoDB Atlas 云数据库

---

**部署完成后，论坛将可通过公网访问！** 🌍
