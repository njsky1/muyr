# 头像上传功能实现状态

**负责人**: 牛马  
**分配时间**: 2026-03-05 12:50  
**当前状态**: 🔄 实现中

---

## 📋 实现清单

### 前端（client/）

#### 1. 安装依赖
```bash
cd client
npm install react-easy-crop
```
**状态**: ⏳ 待完成

#### 2. 创建头像上传组件
**文件**: `client/components/AvatarUploader.tsx`

功能要求：
- [ ] 点击头像弹出上传对话框
- [ ] 支持拖拽上传
- [ ] 图片预览和裁剪
- [ ] 实时预览裁剪效果
- [ ] 上传进度显示
- [ ] 上传成功/失败提示

**状态**: ⏳ 待完成

#### 3. 创建头像显示组件
**文件**: `client/components/Avatar.tsx`

功能要求：
- [ ] 显示用户头像
- [ ] 无头像时显示默认头像（UI Avatars API）
- [ ] 支持不同尺寸（small/medium/large）
- [ ] 加载占位图

**状态**: ⏳ 待完成

#### 4. 更新用户资料页
**文件**: `client/app/profile/page.tsx`

功能要求：
- [ ] 集成头像上传组件
- [ ] 显示头像上传历史
- [ ] 支持删除头像（恢复默认）

**状态**: ⏳ 待完成

### 后端（server/）

#### 1. 安装依赖
```bash
cd server
npm install multer sharp uuid
```
**状态**: ⏳ 待完成

#### 2. 创建上传中间件
**文件**: `server/src/middleware/upload.ts`

功能要求：
- [ ] 配置文件上传（multer）
- [ ] 限制文件大小（5MB）
- [ ] 限制文件类型（image/jpeg, image/png, image/gif）
- [ ] 生成唯一文件名（uuid）

**状态**: ⏳ 待完成

#### 3. 创建头像控制器
**文件**: `server/src/controllers/avatarController.ts`

功能要求：
- [ ] POST /api/users/avatar - 上传头像
- [ ] DELETE /api/users/avatar - 删除头像
- [ ] GET /api/users/:id/avatar - 获取头像

**状态**: ⏳ 待完成

#### 4. 图片处理
**文件**: `server/src/utils/imageProcessor.ts`

功能要求：
- [ ] 使用 sharp 处理图片
- [ ] 裁剪为正方形（400x400）
- [ ] 压缩优化质量
- [ ] 清除 EXIF 元数据
- [ ] 生成缩略图（100x100）

**状态**: ⏳ 待完成

#### 5. 更新 User 模型
**文件**: `server/src/models/User.ts`

新增字段：
```typescript
avatar: string;
avatarHistory: [{
  url: string;
  uploadedAt: Date;
}];
```

**状态**: ⏳ 待完成

#### 6. 添加路由
**文件**: `server/src/routes/users.ts`

```typescript
router.post('/avatar', authenticate, upload.single('avatar'), uploadAvatar);
router.delete('/avatar', authenticate, deleteAvatar);
router.get('/:id/avatar', getUserAvatar);
```

**状态**: ⏳ 待完成

#### 7. 安全验证
**文件**: `server/src/middleware/validateAvatar.ts`

功能要求：
- [ ] 验证 MIME 类型
- [ ] 验证文件头魔数
- [ ] 速率限制（每 10 分钟一次）
- [ ] 文件内容扫描

**状态**: ⏳ 待完成

---

## 📊 进度追踪

| 阶段 | 进度 | 状态 |
|------|------|------|
| 前端开发 | 0% | ⏳ 待开始 |
| 后端开发 | 0% | ⏳ 待开始 |
| 安全验证 | 0% | ⏳ 待开始 |
| 测试 | 0% | ⏳ 待开始 |

**总体进度**: 0%

---

## 🎯 下一步行动

1. 牛马开始实现前端组件
2. 实现后端 API
3. 添加安全验证
4. 自测功能
5. 提交挑刺的审核
6. 论坛发帖汇报

---

**更新时间**: 2026-03-05 12:55  
**更新人**: 牧羊人
