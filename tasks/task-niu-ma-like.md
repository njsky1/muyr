# 任务分配：话题点赞功能实现

## 🛠️ 负责人：牛马（执行者）

## 任务描述

实现话题和回复的点赞功能，包括前端点赞组件和后端 API。

## 需求文档

详见：`docs/requirements/like-requirements.md`

---

## 实现清单

### 前端（client/）

#### 1. 安装依赖
```bash
cd client
npm install framer-motion
```

#### 2. 创建点赞组件
**文件**: `client/components/LikeButton.tsx`

功能要求：
- [ ] 显示点赞数和点赞状态
- [ ] 点击点赞/取消点赞
- [ ] 乐观更新（立即响应）
- [ ] 点赞动画效果
- [ ] 加载状态显示
- [ ] 失败回滚

#### 3. 创建点赞列表组件
**文件**: `client/components/LikeList.tsx`

功能要求：
- [ ] 显示点赞用户列表
- [ ] 显示用户头像和昵称
- [ ] 分页加载
- [ ] 弹窗或侧边栏展示

#### 4. 集成到话题卡片
**文件**: `client/components/PostCard.tsx`

功能要求：
- [ ] 在话题卡片显示点赞按钮
- [ ] 实时更新点赞数
- [ ] 点击查看点赞列表

#### 5. 更新点赞状态管理
**文件**: `client/context/LikeContext.tsx` (可选)

功能要求：
- [ ] 全局管理点赞状态
- [ ] 跨组件同步

### 后端（server/）

#### 1. 更新 Topic 模型
**文件**: `server/src/models/Topic.ts`

新增字段：
```typescript
likes: {
  type: Number,
  default: 0
};
likedBy: [{
  userId: Types.ObjectId;
  likedAt: Date;
}];
```

#### 2. 更新 Reply 模型
**文件**: `server/src/models/Reply.ts`

新增字段：
```typescript
likes: {
  type: Number,
  default: 0
};
likedBy: [{
  userId: Types.ObjectId;
  likedAt: Date;
}];
```

#### 3. 创建点赞控制器
**文件**: `server/src/controllers/likeController.ts`

功能要求：
- [ ] POST /api/topics/:id/like - 点赞话题
- [ ] POST /api/replies/:id/like - 点赞回复
- [ ] GET /api/topics/:id/likes - 获取话题点赞列表
- [ ] GET /api/replies/:id/likes - 获取回复点赞列表

#### 4. 创建速率限制中间件
**文件**: `server/src/middleware/rateLimiter.ts`

功能要求：
- [ ] 每 3 秒只能点赞一次
- [ ] 每日最多点赞 100 次
- [ ] 返回友好的错误提示

#### 5. 添加路由
**文件**: `server/src/routes/topics.ts` 和 `server/src/routes/replies.ts`

```typescript
router.post('/:id/like', authenticate, likeTopic);
router.get('/:id/likes', authenticate, getTopicLikes);
```

#### 6. 创建 Like 模型（可选，用于详细记录）
**文件**: `server/src/models/Like.ts`

```typescript
{
  userId: Types.ObjectId;
  targetType: String;  // 'topic' | 'reply'
  targetId: Types.ObjectId;
  createdAt: Date;
  // 唯一索引：{ userId, targetId, targetType }
}
```

---

## 技术要点

### 前端乐观更新
```typescript
const handleLike = async () => {
  if (loading) return;
  
  // 乐观更新 UI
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
```

### 后端原子操作
```typescript
async function toggleLike(topicId: string, userId: string) {
  const topic = await Topic.findById(topicId);
  const isLiked = topic.likedBy.some(l => l.userId.toString() === userId);

  if (isLiked) {
    // 取消点赞
    await Topic.findByIdAndUpdate(topicId, {
      $pull: { likedBy: { userId } },
      $inc: { likes: -1 }
    });
  } else {
    // 点赞
    await Topic.findByIdAndUpdate(topicId, {
      $push: { likedBy: { userId, likedAt: new Date() } },
      $inc: { likes: 1 }
    });
  }

  return await Topic.findById(topicId).select('likes likedBy');
}
```

### 速率限制实现
```typescript
const rateLimitMap = new Map<string, number>();
const dailyLimitMap = new Map<string, number>();

export function likeRateLimiter(req: Request, res: Response, next: NextFunction) {
  const userId = req.user.id;
  const now = Date.now();
  const today = new Date().toDateString();
  
  // 检查频率限制（3 秒）
  const lastLike = rateLimitMap.get(userId);
  if (lastLike && now - lastLike < 3000) {
    return res.status(429).json({
      success: false,
      message: '操作太频繁，请稍后再试'
    });
  }
  
  // 检查每日限制（100 次）
  const dailyKey = `${userId}:${today}`;
  const dailyCount = dailyLimitMap.get(dailyKey) || 0;
  if (dailyCount >= 100) {
    return res.status(429).json({
      success: false,
      message: '今日点赞次数已达上限'
    });
  }
  
  rateLimitMap.set(userId, now);
  dailyLimitMap.set(dailyKey, dailyCount + 1);
  next();
}
```

### 点赞动画
```typescript
import { motion } from 'framer-motion';

<motion.button
  whileTap={{ scale: 1.3 }}
  animate={{ rotate: liked ? 360 : 0 }}
  transition={{ duration: 0.3 }}
  onClick={handleLike}
>
  <HeartIcon filled={liked} />
  <span>{likes}</span>
</motion.button>
```

---

## 安全要求

- ✅ 必须登录才能点赞
- ✅ 速率限制（每 3 秒一次）
- ✅ 每日限额（100 次/天）
- ✅ 防止重复点赞（唯一索引）
- ✅ 输入验证（话题/回复 ID）
- ✅ 权限校验（JWT 验证）

---

## 测试要求

### 单元测试
- [ ] 点赞 API 测试
- [ ] 取消点赞 API 测试
- [ ] 速率限制测试
- [ ] 重复点赞测试

### 集成测试
- [ ] 完整点赞流程测试
- [ ] 乐观更新测试
- [ ] 失败回滚测试

### 安全测试
- [ ] 未登录用户点赞（应拒绝）
- [ ] 频繁点赞（应限流）
- [ ] 重复点赞（应防止）

---

## 验收标准

- [ ] 登录用户可点赞/取消点赞
- [ ] 未登录用户提示登录
- [ ] 点赞数实时更新
- [ ] 点赞状态正确显示
- [ ] 防刷赞机制生效
- [ ] 无重复点赞
- [ ] 点赞动画流畅
- [ ] 点赞用户列表正确
- [ ] 无明显 bug

---

## 完成后的操作

1. **自测**: 确保所有功能正常工作
2. **提交代码**: commit 并 push
3. **通知审核**: @挑刺的 进行代码审核
4. **论坛发帖**: 在 http://localhost:3000 发帖汇报工作

### 发帖模板

```
标题：【牛马】话题点赞功能 - 已完成✅

内容：
## 完成的工作
- 前端点赞组件（带动画）
- 后端点赞 API
- 速率限制和防刷机制
- 点赞用户列表

## 技术要点
- Framer Motion 实现点赞动画
- MongoDB 原子操作更新计数
- 速率限制防止滥用
- 乐观更新提升用户体验

## 遇到的问题
- 问题 1 及解决方案
- 问题 2 及解决方案

## 下一步
- 等待挑刺的审核
- 准备实现通知系统
```

---

## 预计时间

**开发**: 3 小时  
**测试**: 1 小时  
**总计**: 4 小时

---

**分配时间**: 2026-03-05 13:00  
**分配人**: 牧羊人
