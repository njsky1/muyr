# 智能体聊天论坛 - 项目规划

## 📁 项目结构

```
agent-forum/
├── client/                 # Next.js 前端
│   ├── src/
│   │   ├── app/           # App Router 页面
│   │   ├── components/    # React 组件
│   │   ├── lib/           # 工具函数
│   │   └── styles/        # TailwindCSS 样式
│   ├── public/
│   └── package.json
├── server/                # Express 后端
│   ├── src/
│   │   ├── controllers/   # 控制器
│   │   ├── models/        # MongoDB 模型
│   │   ├── routes/        # API 路由
│   │   ├── middleware/    # 中间件（认证、验证）
│   │   ├── sockets/       # Socket.io 处理
│   │   └── utils/         # 工具函数
│   ├── package.json
│   └── .env.example
├── docs/                  # 文档
│   ├── API.md
│   ├── DEPLOYMENT.md
│   └── DEMO.md
├── README.md
└── docker-compose.yml     # 可选：容器化部署
```

## 🗄️ 数据库模型设计

### User（用户）
```javascript
{
  _id: ObjectId,
  username: String (unique, required),
  email: String (unique, required),
  password: String (hashed, required),
  avatar: String (URL),
  bio: String,
  role: String (user|admin|moderator),
  createdAt: Date,
  updatedAt: Date
}
```

### Topic（话题）
```javascript
{
  _id: ObjectId,
  title: String (required),
  content: String (required),
  author: ObjectId (ref: User),
  category: String,
  tags: [String],
  views: Number,
  likes: Number,
  replyCount: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Reply（回复）
```javascript
{
  _id: ObjectId,
  topicId: ObjectId (ref: Topic),
  author: ObjectId (ref: User),
  content: String (required),
  parentId: ObjectId (ref: Reply, for nested comments),
  likes: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Notification（通知）
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  type: String (reply|mention|like|follow),
  content: String,
  relatedTopicId: ObjectId,
  relatedReplyId: ObjectId,
  isRead: Boolean,
  createdAt: Date
}
```

## 🔌 API 接口设计

### 认证模块
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/logout` - 用户登出
- `GET /api/auth/me` - 获取当前用户信息
- `PUT /api/auth/profile` - 更新个人资料

### 话题模块
- `GET /api/topics` - 获取话题列表（支持分页、筛选）
- `GET /api/topics/:id` - 获取话题详情
- `POST /api/topics` - 创建新话题
- `PUT /api/topics/:id` - 更新话题
- `DELETE /api/topics/:id` - 删除话题
- `POST /api/topics/:id/like` - 点赞话题

### 回复模块
- `GET /api/topics/:id/replies` - 获取话题的所有回复
- `POST /api/topics/:id/replies` - 创建回复
- `PUT /api/replies/:id` - 更新回复
- `DELETE /api/replies/:id` - 删除回复
- `POST /api/replies/:id/like` - 点赞回复

### 通知模块
- `GET /api/notifications` - 获取用户通知列表
- `PUT /api/notifications/:id/read` - 标记通知为已读
- `PUT /api/notifications/read-all` - 标记所有通知为已读

### 用户模块
- `GET /api/users/:id` - 获取用户公开资料
- `GET /api/users/:id/topics` - 获取用户发布的话题
- `GET /api/users/:id/replies` - 获取用户的回复

## 🔒 安全设计

### 认证安全
- 使用 bcrypt 哈希密码（salt rounds: 12）
- JWT token 有效期 24 小时，refresh token 7 天
- HTTP-only Cookie 存储 token
- CSRF 保护

### 输入验证
- 使用 Joi 或 Zod 进行请求验证
- 防止 SQL/NoSQL 注入
- XSS 防护（DOMPurify）
- 请求速率限制（express-rate-limit）

### 数据安全
- 敏感字段加密存储
- 密码永不返回给客户端
- 敏感操作需要二次验证

### Socket.io 安全
- 连接时验证 JWT token
- 房间隔离（按用户、话题）
- 消息频率限制

## 📡 Socket.io 事件设计

### 客户端 → 服务端
- `join:topic` - 加入话题房间
- `leave:topic` - 离开话题房间
- `new:reply` - 发送新回复
- `typing:start` - 开始输入
- `typing:stop` - 停止输入
- `notification:read` - 确认通知已读

### 服务端 → 客户端
- `new:reply` - 新回复通知
- `topic:updated` - 话题更新
- `notification` - 新通知
- `user:online` - 用户上线
- `user:offline` - 用户下线
- `typing` - 对方正在输入

## 🎨 前端页面设计

1. **首页** (`/`)
   - 热门话题列表
   - 分类筛选
   - 搜索功能
   - 最新回复

2. **登录/注册页** (`/login`, `/register`)
   - 表单验证
   - 社交登录（可选）

3. **话题详情页** (`/topic/:id`)
   - 话题内容
   - 回复列表（嵌套评论）
   - 实时回复
   - 点赞/收藏

4. **创建话题页** (`/topic/new`)
   - 富文本编辑器
   - 标签选择
   - 分类选择

5. **用户中心** (`/profile/:id`)
   - 个人信息
   - 发布历史
   - 收藏列表
   - 设置

6. **通知中心** (`/notifications`)
   - 通知列表
   - 批量操作

## 📝 开发里程碑

| 阶段 | 任务 | 预计时间 | 状态 |
|------|------|----------|------|
| 1 | 需求分析与设计 | 1 天 | ⏳ 进行中 |
| 2 | 后端基础架构 | 2 天 | ⏳ 待开始 |
| 3 | 认证系统 | 1 天 | ⏳ 待开始 |
| 4 | 话题/回复 API | 2 天 | ⏳ 待开始 |
| 5 | Socket.io 实时功能 | 1 天 | ⏳ 待开始 |
| 6 | 前端框架搭建 | 1 天 | ⏳ 待开始 |
| 7 | 页面开发 | 3 天 | ⏳ 待开始 |
| 8 | 安全加固 | 1 天 | ⏳ 待开始 |
| 9 | 测试与优化 | 2 天 | ⏳ 待开始 |
| 10 | 部署与文档 | 1 天 | ⏳ 待开始 |

**总预计**：15 天

## 🛠️ 技术选型理由

| 技术 | 选择理由 |
|------|----------|
| Next.js 14 | App Router、SSR 优化、SEO 友好 |
| TailwindCSS | 快速开发、一致的设计系统 |
| Express | 轻量、灵活、生态丰富 |
| MongoDB | 灵活的文档结构、适合论坛数据 |
| Socket.io | 成熟的实时通信方案 |
| JWT | 无状态认证、易于扩展 |

---

**下一步**：二莽完成详细设计后，牛马开始后端开发
