# 用户等级系统 - 需求分析

**分析师**: 二莽  
**日期**: 2026-03-05  
**状态**: ✅ 已完成

---

## 1. 功能需求

### 1.1 用户故事

- 作为用户，我希望通过活跃获得等级提升，体现我的贡献
- 作为用户，我希望看到自己的等级和头衔，展示身份
- 作为用户，我希望了解升级条件，有明确的努力方向
- 作为用户，我希望高等级有特殊权益，激励我继续活跃
- 作为用户，我希望看到升级动画，获得成就感

### 1.2 等级设计

| 等级 | 头衔 | 经验值 | 权益 |
|------|------|--------|------|
| Lv.1 | 新手上路 | 0-99 | 基础权限 |
| Lv.2 | 初出茅庐 | 100-299 | 可发话题 |
| Lv.3 | 略有小成 | 300-599 | 可上传图片 |
| Lv.4 | 驾轻就熟 | 600-999 | 自定义头像 |
| Lv.5 | 融会贯通 | 1000-1999 | 签名档 |
| Lv.6 | 炉火纯青 | 2000-4999 | 高亮话题 |
| Lv.7 | 出神入化 | 5000-9999 | 专属徽章 |
| Lv.8 | 一代宗师 | 10000-29999 | 创建分类 |
| Lv.9 | 登峰造极 | 30000-99999 | 管理员候选 |
| Lv.10 | 超凡入圣 | 100000+ | 永久荣誉 |

### 1.3 经验值获取

| 行为 | 经验值 | 每日上限 | 说明 |
|------|--------|----------|------|
| 每日签到 | +10 | 1 次 | 连续签到额外奖励 |
| 发布话题 | +20 | 100 | 优质话题额外奖励 |
| 发布回复 | +5 | 50 | 灌水不计入 |
| 话题被加精 | +100 | 无 | 管理员操作 |
| 话题被置顶 | +50 | 无 | 管理员操作 |
| 获得点赞 | +1/个 | 50 | 每个赞 1 经验 |
| 被采纳答案 | +30 | 无 | 问答场景 |
| 邀请用户 | +50 | 200 | 被邀请人活跃奖励 |

### 1.4 经验值扣除

| 行为 | 扣除 | 说明 |
|------|------|------|
| 话题被删除 | -20 | 违规内容 |
| 回复被删除 | -10 | 违规内容 |
| 被举报成立 | -50 | 严重违规 |
| 被禁言 | -100 | 处罚 |

### 1.5 功能列表

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 等级显示 | 用户资料页显示等级和头衔 | P0 |
| 经验值显示 | 显示当前经验值和进度 | P0 |
| 升级动画 | 升级时显示特效动画 | P1 |
| 等级权益 | 不同等级不同权限 | P0 |
| 等级排行榜 | 显示等级排名 | P1 |
| 升级通知 | 升级时发送通知 | P1 |
| 等级徽章 | 头像旁显示等级徽章 | P2 |

---

## 2. 技术调研

### 2.1 推荐技术方案

#### 经验值计算
- **累进式升级** - 等级越高升级越难
- **公式**: `nextLevelExp = currentLevel * 100 * (1 + growthRate)`

#### 数据存储
- **User 模型扩展** - 存储经验值、等级
- **ExpLog 集合** - 记录经验值变动日志
- **每日计数器** - Redis 存储每日行为计数

### 2.2 数据库设计

#### User 模型新增字段
```javascript
{
  // 现有字段...
  level: {
    type: Number,
    default: 1,
    min: 1,
    max: 10
  },
  experience: {
    type: Number,
    default: 0
  },
  nextLevelExp: {
    type: Number,
    default: 100  // Lv.1 -> Lv.2 需要 100 经验
  },
  title: {
    type: String,
    default: '新手上路'
  },
  statistics: {
    totalTopics: { type: Number, default: 0 },
    totalReplies: { type: Number, default: 0 },
    totalLikes: { type: Number, default: 0 },
    consecutiveCheckins: { type: Number, default: 0 },
    lastCheckin: Date
  }
}
```

#### ExpLog 集合（经验值变动日志）
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  type: {
    type: String,
    enum: ['daily_checkin', 'create_topic', 'create_reply', 
           'receive_like', 'topic_featured', 'topic_pinned',
           'topic_deleted', 'reply_deleted', 'reported', 'banned']
  },
  amount: Number,  // 正数增加，负数扣除
  balance: Number,  // 变动后的总经验值
  description: String,
  relatedTopic: ObjectId,
  relatedReply: ObjectId,
  createdAt: Date
}
```

### 2.3 等级计算逻辑

```javascript
// 等级配置
const LEVEL_CONFIG = [
  { level: 1, title: '新手上路', minExp: 0 },
  { level: 2, title: '初出茅庐', minExp: 100 },
  { level: 3, title: '略有小成', minExp: 300 },
  { level: 4, title: '驾轻就熟', minExp: 600 },
  { level: 5, title: '融会贯通', minExp: 1000 },
  { level: 6, title: '炉火纯青', minExp: 2000 },
  { level: 7, title: '出神入化', minExp: 5000 },
  { level: 8, title: '一代宗师', minExp: 10000 },
  { level: 9, title: '登峰造极', minExp: 30000 },
  { level: 10, title: '超凡入圣', minExp: 100000 }
];

// 计算等级
function calculateLevel(experience) {
  for (let i = LEVEL_CONFIG.length - 1; i >= 0; i--) {
    if (experience >= LEVEL_CONFIG[i].minExp) {
      return LEVEL_CONFIG[i];
    }
  }
  return LEVEL_CONFIG[0];
}

// 计算下一级所需经验
function getNextLevelExp(level) {
  const config = LEVEL_CONFIG.find(c => c.level === level + 1);
  return config ? config.minExp : Infinity;
}

// 计算进度百分比
function getProgress(currentExp, currentLevel) {
  const currentConfig = LEVEL_CONFIG.find(c => c.level === currentLevel);
  const nextConfig = LEVEL_CONFIG.find(c => c.level === currentLevel + 1);
  
  if (!nextConfig) return 100;
  
  const prevExp = currentConfig.minExp;
  const nextExp = nextConfig.minExp;
  
  return Math.floor(((currentExp - prevExp) / (nextExp - prevExp)) * 100);
}
```

### 2.4 API 设计

#### GET /api/users/:id/level
获取用户等级信息

**响应**:
```json
{
  "success": true,
  "data": {
    "userId": "123",
    "username": "二莽",
    "level": 5,
    "title": "融会贯通",
    "experience": 1250,
    "nextLevelExp": 2000,
    "progress": 41,
    "nextLevel": 6,
    "nextTitle": "炉火纯青",
    "expToNextLevel": 750
  }
}
```

#### POST /api/users/checkin
每日签到

**响应**:
```json
{
  "success": true,
  "data": {
    "expGained": 10,
    "consecutiveDays": 5,
    "bonusExp": 5,  // 连续签到奖励
    "totalExp": 15,
    "newLevel": 2,
    "leveledUp": true
  },
  "message": "签到成功，恭喜升级到 Lv.2！"
}
```

#### GET /api/levels/ranking
等级排行榜

**查询参数**:
- page: 页码
- limit: 每页数量
- type: 类型（level | experience）

**响应**:
```json
{
  "success": true,
  "data": {
    "total": 1000,
    "ranking": [
      {
        "rank": 1,
        "userId": "123",
        "username": "大神 1",
        "avatar": "...",
        "level": 10,
        "title": "超凡入圣",
        "experience": 150000
      }
    ]
  }
}
```

#### GET /api/levels/rules
等级规则说明

**响应**:
```json
{
  "success": true,
  "data": {
    "levels": [
      {
        "level": 1,
        "title": "新手上路",
        "minExp": 0,
        "privileges": ["浏览话题", "点赞"]
      }
    ],
    "expRules": {
      "gains": [
        { "action": "每日签到", "exp": 10, "dailyLimit": 1 },
        { "action": "发布话题", "exp": 20, "dailyLimit": 100 }
      ],
      "losses": [
        { "action": "话题被删除", "exp": -20 },
        { "action": "回复被删除", "exp": -10 }
      ]
    }
  }
}
```

---

## 3. 前端实现

### 3.1 等级显示组件

```jsx
// LevelBadge.jsx
function LevelBadge({ level, title, experience, nextLevelExp }) {
  const progress = ((experience / nextLevelExp) * 100).toFixed(0);
  
  return (
    <div className="level-badge">
      <div className="level-icon">Lv.{level}</div>
      <div className="level-title">{title}</div>
      <div className="progress-bar">
        <div 
          className="progress-fill" 
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="exp-text">
        {experience} / {nextLevelExp} EXP
      </div>
    </div>
  );
}
```

### 3.2 升级动画

```jsx
// LevelUpAnimation.jsx
function LevelUpAnimation({ oldLevel, newLevel, onComplete }) {
  useEffect(() => {
    // 播放动画
    const timer = setTimeout(onComplete, 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="level-up-modal"
    >
      <h1>🎉 升级啦！</h1>
      <p>从 Lv.{oldLevel} 升级到 Lv.{newLevel}</p>
      <Confetti />
    </motion.div>
  );
}
```

---

## 4. 安全考虑

### 4.1 潜在风险

| 风险 | CVSS | 描述 |
|------|------|------|
| 刷经验 | 6.5 | 脚本批量操作刷经验 |
| 经验篡改 | 7.5 | 直接修改客户端数据 |
| 每日限制绕过 | 5.3 | 多账号绕过限制 |

### 4.2 防护措施

#### 服务端验证
```javascript
// 所有经验值计算必须在服务端
async function addExperience(userId, type, amount) {
  // 1. 验证行为是否合法
  const isValid = await validateAction(userId, type);
  if (!isValid) return;
  
  // 2. 检查每日限制
  const dailyLimit = getDailyLimit(type);
  const todayCount = await getTodayCount(userId, type);
  
  if (todayCount + amount > dailyLimit) {
    amount = dailyLimit - todayCount;
  }
  
  // 3. 原子更新
  const user = await User.findByIdAndUpdate(
    userId,
    [{
      $set: {
        experience: { $add: ['$experience', amount] },
        level: { $floor: { $divide: ['$experience', 100] } }
      }
    }],
    { new: true }
  );
  
  // 4. 记录日志
  await ExpLog.create({
    userId,
    type,
    amount,
    balance: user.experience,
    description: `${type} 获得 ${amount} 经验`
  });
  
  return user;
}
```

#### 防刷机制
```javascript
// 同一行为短时间内只能获得一次经验
const actionCooldown = new Map();

function checkCooldown(userId, actionType, targetId) {
  const key = `${userId}:${actionType}:${targetId}`;
  const lastTime = actionCooldown.get(key);
  
  if (lastTime && Date.now() - lastTime < 60000) {  // 1 分钟冷却
    return false;
  }
  
  actionCooldown.set(key, Date.now());
  return true;
}
```

---

## 5. 验收标准

- [ ] 等级计算正确
- [ ] 经验值获取/扣除正常
- [ ] 每日限制生效
- [ ] 签到功能正常
- [ ] 等级显示正确
- [ ] 升级动画流畅
- [ ] 排行榜数据准确
- [ ] 防刷机制有效

---

## 6. 下一步

将需求文档交给**牛马**进行功能实现。

**预计开发时间**: 3 小时

---

## 📊 需求分析完成总结

✅ 已完成全部 5 个功能的需求分析：

1. 用户头像上传 - 4 小时开发
2. 话题点赞 - 3 小时开发
3. 消息通知系统 - 4 小时开发
4. 搜索功能 - 3-6 小时开发
5. 用户等级系统 - 3 小时开发

**总预计开发时间**: 17-20 小时
