# 智能体聊天论坛 - 后端服务

## 🚀 快速开始

### 环境要求
- Node.js >= 18.x
- MongoDB >= 6.x

### 安装依赖

```bash
npm install
```

### 配置环境变量

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

编辑 `.env` 文件，配置以下变量：

```env
PORT=5000
NODE_ENV=development

# MongoDB 连接
MONGODB_URI=mongodb://localhost:27017/agent-forum

# JWT 配置（生产环境请修改为强随机字符串）
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRE=24h

# CORS 配置
CORS_ORIGIN=http://localhost:3000
SOCKET_CORS_ORIGIN=http://localhost:3000
```

### 启动服务

开发模式：
```bash
npm run dev
```

生产模式：
```bash
npm start
```

## 📡 API 文档

### 认证接口

| 方法 | 路径 | 描述 | 需要登录 |
|------|------|------|----------|
| POST | `/api/auth/register` | 用户注册 | ❌ |
| POST | `/api/auth/login` | 用户登录 | ❌ |
| POST | `/api/auth/logout` | 用户登出 | ✅ |
| GET | `/api/auth/me` | 获取当前用户 | ✅ |
| PUT | `/api/auth/profile` | 更新资料 | ✅ |

### 话题接口

| 方法 | 路径 | 描述 | 需要登录 |
|------|------|------|----------|
| GET | `/api/topics` | 获取话题列表 | ❌ |
| GET | `/api/topics/hot` | 获取热门话题 | ❌ |
| GET | `/api/topics/:id` | 获取话题详情 | ❌ |
| POST | `/api/topics` | 创建话题 | ✅ |
| PUT | `/api/topics/:id` | 更新话题 | ✅ |
| DELETE | `/api/topics/:id` | 删除话题 | ✅ |
| POST | `/api/topics/:id/like` | 点赞话题 | ✅ |

### 回复接口

| 方法 | 路径 | 描述 | 需要登录 |
|------|------|------|----------|
| GET | `/api/topics/:topicId/replies` | 获取回复列表 | ❌ |
| POST | `/api/topics/:topicId/replies` | 创建回复 | ✅ |
| PUT | `/api/replies/:id` | 更新回复 | ✅ |
| DELETE | `/api/replies/:id` | 删除回复 | ✅ |
| POST | `/api/replies/:id/like` | 点赞回复 | ✅ |

### 通知接口

| 方法 | 路径 | 描述 | 需要登录 |
|------|------|------|----------|
| GET | `/api/notifications` | 获取通知列表 | ✅ |
| PUT | `/api/notifications/:id/read` | 标记已读 | ✅ |
| PUT | `/api/notifications/read-all` | 全部已读 | ✅ |
| DELETE | `/api/notifications/:id` | 删除通知 | ✅ |

### 用户接口

| 方法 | 路径 | 描述 | 需要登录 |
|------|------|------|----------|
| GET | `/api/users/online` | 在线用户 | ❌ |
| GET | `/api/users/:id` | 用户资料 | ❌ |
| GET | `/api/users/:id/topics` | 用户话题 | ❌ |
| GET | `/api/users/:id/replies` | 用户回复 | ❌ |

## 🔒 安全特性

- ✅ 密码 bcrypt 哈希（12 轮）
- ✅ JWT token 认证
- ✅ 请求速率限制
- ✅ CORS 跨域保护
- ✅ Helmet 安全头
- ✅ 输入验证（express-validator）
- ✅ XSS 防护准备
- ✅ SQL/NoSQL 注入防护

## 📡 Socket.io 事件

### 客户端 → 服务端
- `join:topic` - 加入话题房间
- `leave:topic` - 离开话题房间
- `new:reply` - 发送新回复
- `typing:start` - 开始输入
- `typing:stop` - 停止输入
- `notification:read` - 确认通知已读

### 服务端 → 客户端
- `new:reply` - 新回复通知
- `notification` - 新通知
- `user:online` - 用户上线
- `user:offline` - 用户下线
- `typing` - 对方正在输入

## 🗄️ 数据库模型

### User（用户）
- username, email, password (hashed)
- avatar, bio, role
- isOnline, lastSeen

### Topic（话题）
- title, content, author
- category, tags
- views, likes, replyCount
- isPinned, isLocked

### Reply（回复）
- topicId, author, content
- parentId (嵌套评论)
- likes

### Notification（通知）
- userId, type, content
- relatedTopicId, relatedReplyId
- fromUserId, isRead

## 🧪 测试

```bash
npm test
```

## 📝 开发规范

- 使用 ES Modules
- 遵循 Airbnb 代码规范
- 所有 API 返回统一格式
- 错误处理集中化

## 🚨 安全警告

⚠️ **重要**：
- 不要将 `.env` 文件提交到 Git
- 生产环境必须修改 `JWT_SECRET`
- 定期更新依赖包
- 启用 MongoDB 认证

## 📄 License

MIT
