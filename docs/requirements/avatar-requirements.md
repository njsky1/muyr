# 用户头像上传功能 - 需求分析

**分析师**: 二莽  
**日期**: 2026-03-05  
**状态**: ✅ 已完成

---

## 1. 功能需求

### 1.1 用户故事

- 作为用户，我希望上传自己的头像，以便在论坛中展示个性化形象
- 作为用户，我希望裁剪和预览头像，确保上传效果满意
- 作为用户，我希望更换头像，以便随时更新个人形象
- 作为新用户，我希望有默认头像，无需立即上传

### 1.2 功能列表

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 头像上传 | 支持 JPG/PNG/GIF 格式，最大 5MB | P0 |
| 图片裁剪 | 正方形裁剪，支持缩放和移动 | P0 |
| 头像预览 | 实时预览裁剪效果 | P0 |
| 默认头像 | 根据用户名生成彩色默认头像 | P1 |
| 头像更换 | 支持随时更换新头像 | P1 |
| 头像历史 | 保留最近 3 个历史头像 | P2 |

### 1.3 交互流程

```
用户点击头像 → 弹出上传对话框 → 选择图片 → 裁剪预览 → 确认上传 → 服务器处理 → 更新显示
```

---

## 2. 技术调研

### 2.1 推荐技术方案

#### 前端
- **react-easy-crop** -  React 图片裁剪库，轻量易用
- **react-avatar-editor** - 头像编辑专用组件
- **浏览器原生 File API** - 文件选择和预览

#### 后端
- **multer** - Node.js 文件上传中间件
- **sharp** - 高性能图片处理库（裁剪、缩放、压缩）
- **uuid** - 生成唯一文件名

### 2.2 第三方库

```json
{
  "client": {
    "react-easy-crop": "^5.0.0",
    "react-avatar-editor": "^13.0.0"
  },
  "server": {
    "multer": "^1.4.5-lts.1",
    "sharp": "^0.33.0",
    "uuid": "^9.0.0"
  }
}
```

### 2.3 潜在技术风险

| 风险 | 影响 | 解决方案 |
|------|------|----------|
| 大文件上传超时 | 用户体验差 | 前端压缩 + 分片上传 |
| 图片格式不安全 | 安全漏洞 | 严格校验 MIME 类型 + 文件头检测 |
| 恶意文件上传 | 服务器风险 | 隔离存储 + 禁止执行权限 |
| CDN 缓存延迟 | 头像更新不及时 |  URL 添加版本号参数 |

---

## 3. 数据库设计

### 3.1 User 模型新增字段

```javascript
{
  // 现有字段...
  avatar: {
    type: String,
    default: null  // 头像 URL，null 表示使用默认头像
  },
  avatarHistory: [{
    url: String,
    uploadedAt: Date
  }]  // 保留最近 3 个历史头像
}
```

### 3.2 新增集合（可选）

```javascript
// AvatarUploads - 记录上传历史（用于审计）
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  originalName: String,
  storedName: String,
  size: Number,
  mimeType: String,
  uploadedAt: Date,
  ip: String
}
```

---

## 4. API 设计

### 4.1 新增接口

#### POST /api/users/avatar
上传头像

**请求**:
- Content-Type: multipart/form-data
- Body: FormData { avatar: File }

**响应**:
```json
{
  "success": true,
  "data": {
    "avatarUrl": "https://cdn.example.com/avatars/user123_1234567890.jpg",
    "thumbnailUrl": "https://cdn.example.com/avatars/thumbs/user123_1234567890.jpg"
  },
  "message": "头像上传成功"
}
```

#### DELETE /api/users/avatar
删除头像（恢复默认）

**响应**:
```json
{
  "success": true,
  "message": "头像已删除"
}
```

#### GET /api/users/:id/avatar
获取用户头像

**响应**:
```json
{
  "success": true,
  "data": {
    "userId": "123",
    "avatarUrl": "https://...",
    "defaultAvatar": false
  }
}
```

---

## 5. 安全考虑

### 5.1 潜在安全风险

| 风险 | CVSS | 描述 |
|------|------|------|
| 恶意文件上传 | 7.5 | 上传可执行文件或 WebShell |
| XSS 通过图片元数据 | 6.1 | 在 EXIF 中嵌入恶意脚本 |
| 路径遍历 | 7.5 | 通过文件名突破上传目录 |
| 拒绝服务 | 5.3 | 上传超大文件耗尽资源 |

### 5.2 防护措施

#### 前端验证
```javascript
// 文件类型校验
const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
if (!allowedTypes.includes(file.type)) {
  throw new Error('不支持的文件格式');
}

// 文件大小校验（5MB）
if (file.size > 5 * 1024 * 1024) {
  throw new Error('文件大小不能超过 5MB');
}
```

#### 后端验证
```javascript
// 1. MIME 类型校验
const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif'];
if (!allowedMimeTypes.includes(file.mimetype)) {
  return res.status(400).json({ error: '无效的文件类型' });
}

// 2. 文件头魔数校验（防止伪造扩展名）
const validSignatures = {
  'ffd8ffe0': 'jpg',
  '89504e47': 'png',
  '47494638': 'gif'
};
const fileSignature = buffer.toString('hex', 0, 4);
if (!validSignatures[fileSignature]) {
  return res.status(400).json({ error: '文件内容不匹配' });
}

// 3. 使用 sharp 重新编码（清除元数据）
const processedImage = await sharp(file.buffer)
  .rotate()  // 自动修正方向
  .resize(400, 400, { fit: 'cover' })
  .jpeg({ quality: 85 })
  .toBuffer();

// 4. 生成随机文件名（防止路径遍历）
const filename = `${uuidv4()}.jpg`;
```

#### 存储安全
```javascript
// 1. 隔离存储目录
const uploadPath = path.join(__dirname, '../../uploads/avatars/');

// 2. 禁止执行权限（Web 服务器配置）
// Nginx: location /uploads/avatars/ { autoindex off; }

// 3. 使用 CDN 或对象存储（推荐）
// AWS S3 / 阿里云 OSS / 七牛云
```

#### 速率限制
```javascript
// 每个用户每 10 分钟只能上传一次
const uploadLimit = new Map();
function checkUploadLimit(userId) {
  const lastUpload = uploadLimit.get(userId);
  if (lastUpload && Date.now() - lastUpload < 10 * 60 * 1000) {
    return false;
  }
  uploadLimit.set(userId, Date.now());
  return true;
}
```

---

## 6. 默认头像生成

### 方案：使用 UI Avatars API

```javascript
// 前端生成默认头像 URL
function getDefaultAvatar(username) {
  const initials = username.slice(0, 2).toUpperCase();
  const colors = ['6366f1', '8b5cf6', 'ec4899', 'f59e0b', '10b981'];
  const color = colors[username.length % colors.length];
  return `https://ui-avatars.com/api/?name=${initials}&background=${color}&color=fff&size=200`;
}
```

### 备选方案：后端生成

使用 `canvas` 库在服务器端生成彩色默认头像。

---

## 7. 验收标准

- [ ] 支持 JPG/PNG/GIF 格式上传
- [ ] 文件大小限制 5MB
- [ ] 图片裁剪功能正常
- [ ] 上传后实时预览
- [ ] 默认头像正确显示
- [ ] 安全验证通过（文件类型、大小、内容）
- [ ] 上传速率限制生效
- [ ] 头像 URL 带版本号（防止缓存）

---

## 8. 下一步

将需求文档交给**牛马**进行功能实现。

**预计开发时间**: 4 小时
