# 消息通知系统 - 需求分析

**分析师**: 二莽  
**日期**: 2026-03-05  
**状态**: ✅ 已完成

---

## 1. 功能需求

### 1.1 用户故事

- 作为用户，我希望收到新回复通知，及时参与讨论
- 作为用户，我希望收到点赞通知，了解谁认可我的内容
- 作为用户，我希望收到@提及通知，不错过重要信息
- 作为用户，我希望标记通知为已读，管理通知列表
- 作为用户，我希望实时收到通知，无需刷新页面

### 1.2 通知类型

| 类型 | 触发场景 | 优先级 |
|------|----------|--------|
| reply | 有人回复我的话题 | High |
| reply_to_me | 有人回复我的评论 | High |
| mention | 有人在评论中@我 | High |
| like_topic | 有人点赞我的话题 | Medium |
| like_reply | 有人点赞我的回复 | Medium |
| follow | 有人关注我 | Low |
| system | 系统通知 | Medium |

### 1.3 功能列表

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 实时推送 | Socket.io 实时通知 | P0 |
| 通知列表 | 查看所有通知 | P0 |
| 未读计数 | 显示未读通知数量 | P0 |
| 标记已读 | 单个/批量标记已读 | P0 |
| 通知详情 | 点击跳转到相关内容 | P0 |
| 通知设置 | 选择接收的通知类型 | P1 |
| 邮件通知 | 重要通知发送邮件 | P2 |

---

## 2. 技术调研

### 2.1 推荐技术方案

#### 实时通信
- **Socket.io** - 成熟的 WebSocket 方案
- **房间管理** - 按用户 ID 创建独立房间
- **心跳检测** - 保持连接活跃

#### 数据存储
- **MongoDB** - 存储通知记录
- **Redis** - 未读计数缓存
- **TTL 索引** - 自动清理过期通知（30 天）

### 2.2 数据库设计

#### Notification 模型
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  type: {
    type: String,
    enum: ['reply', 'reply_to_me', 'mention', 'like_topic', 'like_reply', 'follow', 'system']
  },
  title: String,
  content: String,
  relatedUser: {
    userId: ObjectId (ref: User),
    username: String,
    avatar: String
  },
  relatedTopic: {
    topicId: ObjectId (ref: Topic),
    title: String
  },
  relatedReply: {
    replyId: ObjectId (ref: Reply),
    content: String
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  createdAt: Date
  // TTL 索引：createdAt + 30 天
}
```

### 2.3 API 设计

#### GET /api/notifications
获取通知列表

**查询参数**:
- page: 页码
- limit: 每页数量
- type: 通知类型筛选
- isRead: 已读/未读筛选

**响应**:
```json
{
  "success": true,
  "data": {
    "total": 50,
    "unreadCount": 5,
    "notifications": [
      {
        "_id": "notif123",
        "type": "reply",
        "title": "新回复",
        "content": "user1 回复了你的话题",
        "relatedUser": {
          "userId": "456",
          "username": "user1",
          "avatar": "..."
        },
        "relatedTopic": {
          "topicId": "789",
          "title": "话题标题"
        },
        "isRead": false,
        "createdAt": "2026-03-05T12:00:00Z"
      }
    ]
  }
}
```

#### PUT /api/notifications/:id/read
标记通知为已读

**响应**:
```json
{
  "success": true,
  "message": "通知已标记为已读"
}
```

#### PUT /api/notifications/read-all
标记所有通知为已读

**响应**:
```json
{
  "success": true,
  "message": "所有通知已标记为已读"
}
```

#### DELETE /api/notifications/:id
删除通知

---

## 3. Socket.io 设计

### 3.1 连接流程

```javascript
// 客户端
const socket = io('http://localhost:5000', {
  auth: { token: jwtToken }
});

socket.on('connect', () => {
  console.log('Connected to notification service');
});

// 监听新通知
socket.on('notification', (data) => {
  // 显示通知弹窗
  showNotification(data);
  // 更新未读计数
  updateUnreadCount();
});

// 服务端
io.on('connection', (socket) => {
  // 验证 JWT token
  const user = verifyToken(socket.handshake.auth.token);
  if (!user) {
    socket.disconnect();
    return;
  }

  // 加入用户专属房间
  socket.join(`user:${user.id}`);

  // 发送通知
  function sendNotification(userId, notification) {
    io.to(`user:${userId}`).emit('notification', notification);
  }
});
```

### 3.2 通知触发场景

```javascript
// 创建回复时触发通知
async function createReply(topicId, replyData, userId) {
  const reply = await Reply.create({ ...replyData, author: userId });
  
  const topic = await Topic.findById(topicId);
  
  // 通知话题作者
  if (topic.author.toString() !== userId) {
    await Notification.create({
      userId: topic.author,
      type: 'reply',
      title: '新回复',
      content: `${currentUser.username} 回复了你的话题`,
      relatedUser: { userId, username: currentUser.username },
      relatedTopic: { topicId, title: topic.title },
      relatedReply: { replyId: reply._id }
    });
    
    // 实时推送
    io.to(`user:${topic.author}`).emit('notification', { ... });
  }
  
  return reply;
}
```

---

## 4. 安全考虑

### 4.1 潜在风险

| 风险 | CVSS | 描述 |
|------|------|------|
| 通知轰炸 | 6.1 | 恶意用户大量触发通知 |
| 信息泄露 | 5.3 | 查看他人通知 |
| Socket 未授权 | 6.5 | 未验证连接接收通知 |

### 4.2 防护措施

#### Socket 认证
```javascript
// 服务端验证
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication required'));
  }
  
  try {
    const user = jwt.verify(token, JWT_SECRET);
    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
});
```

#### 权限校验
```javascript
// 只能查看自己的通知
app.get('/api/notifications', authenticate, async (req, res) => {
  const notifications = await Notification.find({
    userId: req.user.id
  }).sort({ createdAt: -1 }).limit(50);
  
  res.json({ success: true, data: notifications });
});
```

#### 速率限制
```javascript
// 限制通知发送频率
const notificationLimit = new Map();

function canSendNotification(userId) {
  const key = userId;
  const count = notificationLimit.get(key) || 0;
  
  if (count > 100) {  // 每小时最多 100 条
    return false;
  }
  
  notificationLimit.set(key, count + 1);
  setTimeout(() => {
    notificationLimit.set(key, Math.max(0, count - 1));
  }, 3600000);
  
  return true;
}
```

---

## 5. 前端实现

### 5.1 通知组件

```jsx
// NotificationBell.jsx
function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // 连接 Socket
    const socket = io(SERVER_URL, {
      auth: { token: localStorage.getItem('token') }
    });

    socket.on('notification', (data) => {
      setNotifications(prev => [data, ...prev]);
      setUnreadCount(prev => prev + 1);
      showToast(data);
    });

    return () => socket.disconnect();
  }, []);

  const markAsRead = async (id) => {
    await api.put(`/api/notifications/${id}/read`);
    setUnreadCount(prev => prev - 1);
  };

  return (
    <div className="relative">
      <button onClick={() => setIsOpen(!isOpen)}>
        <BellIcon />
        {unreadCount > 0 && (
          <span className="badge">{unreadCount}</span>
        )}
      </button>
      
      {isOpen && (
        <NotificationDropdown
          notifications={notifications}
          onMarkAsRead={markAsRead}
        />
      )}
    </div>
  );
}
```

---

## 6. 验收标准

- [ ] 实时通知推送正常
- [ ] 通知列表正确显示
- [ ] 未读计数准确
- [ ] 标记已读功能正常
- [ ] 点击通知跳转正确
- [ ] Socket 认证安全
- [ ] 速率限制生效
- [ ] 通知类型完整

---

## 7. 下一步

将需求文档交给**牛马**进行功能实现。

**预计开发时间**: 4 小时
