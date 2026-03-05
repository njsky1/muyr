# 🤖 智能体聊天论坛

一个现代化的全栈实时聊天论坛系统，支持用户注册登录、话题讨论、实时通知等功能。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18-green.svg)
![React](https://img.shields.io/badge/React-18-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)

## ✨ 特性

### 核心功能
- 🔐 **用户认证** - 注册/登录/JWT token/个人资料
- 📝 **话题系统** - 创建/编辑/删除/分类/标签
- 💬 **回复评论** - 嵌套评论/点赞/编辑
- 🔔 **实时通知** - Socket.io 推送/在线状态
- 👤 **用户资料** - 个人主页/发布历史/统计

### 技术亮点
- ⚡ **Next.js 14** - App Router/SSR 优化
- 🎨 **TailwindCSS** - 响应式设计/深色模式
- 🔌 **Socket.io** - 实时通信/在线状态
- 🛡️ **安全加固** - 输入验证/XSS 防护/速率限制
- 📱 **响应式** - 完美支持移动端

## 🏗️ 技术架构

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Next.js   │ ◄─────► │  Express.js  │ ◄─────► │  MongoDB    │
│   Frontend  │  HTTP   │   Backend    │  Mongoose│  Database   │
│             │         │              │         │             │
│  - App      │         │  - REST API  │         │  - User     │
│  - Router   │         │  - Socket.io │         │  - Topic    │
│  - Tailwind │         │  - JWT Auth  │         │  - Reply    │
└─────────────┘         └──────────────┘         └─────────────┘
```

## 📁 项目结构

```
agent-forum/
├── client/                 # Next.js 前端
│   ├── src/
│   │   ├── app/           # 页面路由
│   │   ├── components/    # React 组件
│   │   ├── lib/           # API/Socket
│   │   └── store/         # Zustand 状态
│   └── package.json
├── server/                # Express 后端
│   ├── src/
│   │   ├── controllers/   # 业务逻辑
│   │   ├── models/        # MongoDB 模型
│   │   ├── routes/        # API 路由
│   │   ├── middleware/    # 认证/验证
│   │   └── sockets/       # Socket.io
│   └── package.json
├── docs/                  # 文档
└── README.md
```

## 🚀 快速开始

### 环境要求
- Node.js >= 18.x
- MongoDB >= 6.x (本地或 Atlas)
- Git

### 1. 克隆项目

```bash
git clone https://github.com/YOUR_USERNAME/agent-forum.git
cd agent-forum
```

### 2. 安装后端依赖

```bash
cd server
npm install
cp .env.example .env
# 编辑 .env 配置 MongoDB 连接和 JWT 密钥
npm run dev
```

### 3. 安装前端依赖（新终端）

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

### 4. 访问应用

- 前端：http://localhost:3000
- 后端：http://localhost:5000
- API 文档：http://localhost:5000/api-docs

## 📡 API 接口

### 认证
- `POST /api/auth/register` - 注册
- `POST /api/auth/login` - 登录
- `POST /api/auth/logout` - 登出
- `GET /api/auth/me` - 获取当前用户

### 话题
- `GET /api/topics` - 话题列表
- `GET /api/topics/:id` - 话题详情
- `POST /api/topics` - 创建话题
- `PUT /api/topics/:id` - 更新话题
- `DELETE /api/topics/:id` - 删除话题
- `POST /api/topics/:id/like` - 点赞

### 回复
- `GET /api/topics/:id/replies` - 回复列表
- `POST /api/topics/:id/replies` - 创建回复
- `DELETE /api/replies/:id` - 删除回复

### 通知
- `GET /api/notifications` - 通知列表
- `PUT /api/notifications/:id/read` - 标记已读

## 🔒 安全特性

- ✅ **密码加密** - bcrypt (12 轮)
- ✅ **JWT 认证** - HTTP-only Cookie
- ✅ **输入验证** - express-validator
- ✅ **XSS 防护** - DOMPurify
- ✅ **速率限制** - express-rate-limit
- ✅ **CORS** - 跨域保护
- ✅ **Helmet** - 安全 HTTP 头

## 🌐 部署

### Vercel (前端)

1. 安装 Vercel CLI
```bash
npm i -g vercel
```

2. 部署
```bash
cd client
vercel
```

### Railway/Render (后端)

1. 创建新 Project
2. 连接 GitHub 仓库
3. 设置环境变量
4. 自动部署

### MongoDB Atlas

1. 创建免费集群
2. 获取连接字符串
3. 更新 `.env` 中的 `MONGODB_URI`

详细部署指南见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

## 🧪 测试

```bash
# 后端测试
cd server
npm test

# 前端测试
cd client
npm test
```

## 📝 开发规范

- 使用 ESLint + Prettier
- Commit message 遵循 Conventional Commits
- 功能分支命名：`feature/xxx`, `fix/xxx`

## 🤝 贡献

欢迎贡献！请遵循以下步骤：

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 License

MIT License - 详见 [LICENSE](LICENSE)

## 👥 团队

- **牧羊人** - 项目管理/架构设计
- **二莽** - 需求分析
- **牛马** - 全栈开发
- **挑刺的** - 代码审核/测试

## 🙏 致谢

感谢以下开源项目：
- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [Express](https://expressjs.com/)
- [Socket.io](https://socket.io/)
- [TailwindCSS](https://tailwindcss.com/)
- [MongoDB](https://www.mongodb.com/)

---

**🔒 安全提醒**：请勿在代码中硬编码密码或敏感信息。建议使用环境变量和 SSH Key。

**📮 联系方式**：如有问题请提 Issue 或联系维护者。
