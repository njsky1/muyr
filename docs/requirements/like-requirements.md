# 话题点赞功能 - 需求分析

**分析师**: 二莽  
**日期**: 2026-03-05  
**状态**: ✅ 已完成

---

## 1. 功能需求

### 1.1 用户故事

- 作为用户，我希望给喜欢的话题点赞，表达支持
- 作为用户，我希望取消点赞，改变想法时可以撤回
- 作为用户，我希望看到话题的点赞数，了解受欢迎程度
- 作为用户，我希望查看谁点赞了话题，发现志同道合的人
- 作为用户，我希望给回复点赞，认可有价值的回复

### 1.2 功能列表

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 话题点赞 | 点击按钮点赞/取消点赞 | P0 |
| 回复点赞 | 对回复进行点赞 | P0 |
| 点赞计数 | 实时显示点赞数量 | P0 |
| 点赞状态 | 显示当前用户是否已点赞 | P0 |
| 点赞用户列表 | 查看点赞的用户 | P1 |
| 点赞通知 | 被点赞时收到通知 | P1 |
| 防刷赞 | 限制频繁点赞操作 | P0 |

### 1.3 交互流程

```
用户点击点赞按钮 → 检查登录状态 → 发送 API 请求 → 更新 UI 状态 → 显示动画反馈 → 同步点赞数
```

---

## 2. 技术调研

### 2.1 推荐技术方案

#### 前端
- **乐观更新** - 点击立即更新 UI，后台同步
- **Framer Motion** - 点赞动画效果
- **React Context** - 点赞状态全局管理

#### 后端
- **原子操作** - MongoDB $inc 原子更新计数
- **唯一索引** - 防止重复点赞
- **Redis 缓存** - 热点话题点赞数缓存

### 2.2 数据库设计

#### Topic 模型新增字段
```javascript
{
  // 现有字段...
  likes: {
    type: Number,
    default: 0
  },
  likedBy: [{
    userId: ObjectId (ref: User),
    likedAt: Date
  }]
}
```

#### Reply 模型新增字段
```javascript
{
  // 现有字段...
  likes: {
    type: Number,
    default: 0
  },
  likedBy: [{
    userId: ObjectId (ref: User),
    likedAt: Date
  }]
}
```

#### 新增集合：Like（可选，用于详细记录）
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  targetType: String,  // 'topic' | 'reply'
  targetId: ObjectId,
  createdAt: Date,
  // 唯一索引：{ userId, targetType, targetId }
}
```

### 2.3 API 设计

#### POST /api/topics/:id/like
点赞话题

**请求**:
```json
{
  "action": "like"  // 或 "unlike"
}
```

**响应**:
```json
{
  "success": true,
  "data": {
    "likes": 42,
    "isLiked": true,
    "likedBy": [
      { "userId": "123", "username": "user1", "avatar": "..." }
    ]
  },
  "message": "点赞成功"
}
```

#### GET /api/topics/:id/likes
获取点赞列表

**查询参数**:
- page: 页码
- limit: 每页数量

**响应**:
```json
{
  "success": true,
  "data": {
    "total": 42,
    "likes": [
      {
        "userId": "123",
        "username": "user1",
        "avatar": "...",
        "likedAt": "2026-03-05T12:00:00Z"
      }
    ]
  }
}
```

---

## 3. 安全考虑

### 3.1 潜在风险

| 风险 | CVSS | 描述 |
|------|------|------|
| 刷赞攻击 | 6.5 | 脚本批量点赞操纵热度 |
| 重复点赞 | 5.3 | 同一用户多次点赞 |
| 未授权点赞 | 4.3 | 未登录用户点赞 |

### 3.2 防护措施

#### 防刷赞
```javascript
// 速率限制：每 3 秒只能点赞一次
const rateLimit = new Map();
function checkLikeRateLimit(userId) {
  const lastLike = rateLimit.get(userId);
  if (lastLike && Date.now() - lastLike < 3000) {
    return false;
  }
  rateLimit.set(userId, Date.now());
  return true;
}

// 每日限制：每个用户每天最多点赞 100 次
const dailyLimit = new Map();
function checkDailyLimit(userId) {
  const today = new Date().toDateString();
  const key = `${userId}:${today}`;
  const count = dailyLimit.get(key) || 0;
  if (count >= 100) {
    return false;
  }
  dailyLimit.set(key, count + 1);
  return true;
}
```

#### 防止重复点赞
```javascript
// 方案 1: 使用 MongoDB 原子操作
const result = await Topic.findByIdAndUpdate(
  { _id: topicId },
  [{
    $set: {
      likes: {
        $cond: [
          { $in: [userId, '$likedBy.userId'] },
          { $subtract: ['$likes', 1] },  // 已点赞则取消
          { $add: ['$likes', 1] }         // 未点赞则增加
        ]
      }
    }
  }]
);

// 方案 2: 使用唯一索引
// Like 集合创建唯一索引：{ userId: 1, targetId: 1, targetType: 1 }
// 插入失败表示已点赞
```

#### 权限校验
```javascript
// 必须登录才能点赞
function requireAuth(req, res, next) {
  if (!req.user || !req.user.id) {
    return res.status(401).json({
      success: false,
      message: '请先登录'
    });
  }
  next();
}
```

---

## 4. 前端实现要点

### 4.1 组件设计

```jsx
// LikeButton.jsx
function LikeButton({ topicId, initialLikes, isLiked }) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(isLiked);
  const [loading, setLoading] = useState(false);

  const handleLike = async () => {
    if (loading) return;
    
    // 乐观更新
    setLiked(!liked);
    setLikes(liked ? likes - 1 : likes + 1);
    setLoading(true);

    try {
      const response = await api.post(`/topics/${topicId}/like`, {
        action: liked ? 'unlike' : 'like'
      });
      
      // 同步服务器数据
      setLikes(response.data.likes);
      setLiked(response.data.isLiked);
    } catch (error) {
      // 失败回滚
      setLiked(liked);
      setLikes(likes);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleLike} className={liked ? 'liked' : ''}>
      <HeartIcon filled={liked} />
      <span>{likes}</span>
    </button>
  );
}
```

### 4.2 动画效果

```jsx
// 使用 Framer Motion
<motion.div
  whileTap={{ scale: 1.3 }}
  animate={{ rotate: liked ? 360 : 0 }}
  transition={{ duration: 0.3 }}
>
  <HeartIcon />
</motion.div>
```

---

## 5. 验收标准

- [ ] 登录用户可点赞/取消点赞
- [ ] 未登录用户提示登录
- [ ] 点赞数实时更新
- [ ] 点赞状态正确显示
- [ ] 防刷赞机制生效
- [ ] 无重复点赞
- [ ] 点赞动画流畅
- [ ] 点赞用户列表正确

---

## 6. 下一步

将需求文档交给**牛马**进行功能实现。

**预计开发时间**: 3 小时
