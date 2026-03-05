# 🚀 部署指南

本指南将帮助你把智能体聊天论坛部署到生产环境。

## 📋 部署前检查清单

- [ ] 所有功能测试通过
- [ ] 环境变量配置完成
- [ ] 数据库备份策略
- [ ] SSL 证书准备
- [ ] 域名 DNS 配置
- [ ] 监控和日志系统

## 🌐 部署方案

### 方案一：Vercel + Railway（推荐）

适合快速部署，免费额度够用。

#### 1. 前端部署到 Vercel

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录
vercel login

# 进入前端目录
cd client

# 部署
vercel --prod
```

**环境变量配置**（在 Vercel Dashboard 设置）：
```
NEXT_PUBLIC_API_URL=https://your-backend.railway.app
NEXT_PUBLIC_SOCKET_URL=https://your-backend.railway.app
```

#### 2. 后端部署到 Railway

1. 访问 [Railway](https://railway.app/)
2. 创建新项目，连接 GitHub 仓库
3. 选择 `server` 目录部署
4. 添加 MongoDB 插件
5. 配置环境变量

**环境变量**：
```
PORT=5000
NODE_ENV=production
MONGODB_URI=<Railway MongoDB 连接字符串>
JWT_SECRET=<强随机字符串，至少 32 字符>
CORS_ORIGIN=https://your-app.vercel.app
SOCKET_CORS_ORIGIN=https://your-app.vercel.app
```

#### 3. MongoDB Atlas（可选）

如果不用 Railway 的 MongoDB：

1. 创建 [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) 账户
2. 创建免费集群
3. 配置网络访问（允许所有 IP 或 Railway IP）
4. 获取连接字符串
5. 更新后端 `MONGODB_URI`

---

### 方案二：Docker 容器化部署

适合需要完全控制的场景。

#### 1. 创建 Dockerfile

**后端 Dockerfile** (`server/Dockerfile`)：
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

**前端 Dockerfile** (`client/Dockerfile`)：
```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:18-alpine AS runner

WORKDIR /app

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["npm", "start"]
```

#### 2. Docker Compose

创建 `docker-compose.yml`：
```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:6
    container_name: forum-db
    restart: always
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}

  backend:
    build: ./server
    container_name: forum-api
    restart: always
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://admin:${MONGO_PASSWORD}@mongodb:27017/forum?authSource=admin
      - JWT_SECRET=${JWT_SECRET}
      - CORS_ORIGIN=${CORS_ORIGIN}
    depends_on:
      - mongodb

  frontend:
    build: ./client
    container_name: forum-web
    restart: always
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
      - NEXT_PUBLIC_SOCKET_URL=${NEXT_PUBLIC_SOCKET_URL}
    depends_on:
      - backend

volumes:
  mongo-data:
```

#### 3. 部署

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

---

### 方案三：云服务器部署（VPS）

适合有运维经验的团队。

#### 1. 服务器准备

推荐配置：
- CPU: 2 核
- 内存：4GB
- 存储：40GB SSD
- 系统：Ubuntu 22.04 LTS

#### 2. 安装依赖

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 安装 MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt update
sudo apt install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod

# 安装 Nginx
sudo apt install -y nginx

# 安装 PM2
sudo npm i -g pm2
```

#### 3. 部署代码

```bash
# 克隆项目
git clone https://github.com/YOUR_USERNAME/agent-forum.git
cd agent-forum

# 安装后端
cd server
npm install
cp .env.example .env
# 编辑 .env

# 安装前端
cd ../client
npm install
npm run build
```

#### 4. 配置 PM2

创建 `ecosystem.config.js`：
```javascript
module.exports = {
  apps: [
    {
      name: 'forum-api',
      cwd: './server',
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'forum-web',
      cwd: './client',
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
```

启动服务：
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### 5. 配置 Nginx

```bash
sudo nano /etc/nginx/sites-available/forum
```

配置内容：
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # 后端 API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }

    # Socket.io
    location /socket.io {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

启用配置：
```bash
sudo ln -s /etc/nginx/sites-available/forum /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 6. 配置 SSL（Let's Encrypt）

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## 🔧 环境变量说明

### 后端环境变量

```env
# 服务器
PORT=5000
NODE_ENV=production

# MongoDB
MONGODB_URI=mongodb://user:password@host:27017/database

# JWT
JWT_SECRET=your-super-secret-key-min-32-chars
JWT_EXPIRE=24h

# CORS
CORS_ORIGIN=https://your-domain.com
SOCKET_CORS_ORIGIN=https://your-domain.com

# 速率限制
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 前端环境变量

```env
NEXT_PUBLIC_API_URL=https://api.your-domain.com
NEXT_PUBLIC_SOCKET_URL=https://api.your-domain.com
```

---

## 📊 监控与日志

### 1. 应用监控

推荐使用：
- **PM2 Monitor** - Node.js 进程监控
- **New Relic** - APM 性能监控
- **Sentry** - 错误追踪

### 2. 日志管理

```bash
# PM2 日志
pm2 logs

# Nginx 日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# 系统日志
sudo journalctl -u mongod -f
```

### 3. 数据库备份

```bash
# MongoDB 备份
mongodump --uri="mongodb://user:password@host:27017/database" --out=/backup

# 定时备份（crontab）
0 2 * * * mongodump --uri="..." --out=/backup/$(date +\%Y-\%m-\%d)
```

---

## 🚨 故障排查

### 常见问题

**1. 后端无法连接 MongoDB**
```bash
# 检查 MongoDB 状态
sudo systemctl status mongod

# 检查连接字符串
echo $MONGODB_URI

# 测试连接
mongosh $MONGODB_URI
```

**2. Socket.io 连接失败**
- 检查 CORS 配置
- 确认 Nginx WebSocket 配置
- 查看浏览器控制台错误

**3. 前端 API 请求失败**
- 检查 `NEXT_PUBLIC_API_URL`
- 确认后端服务运行
- 查看 Network 标签

---

## 📈 性能优化

### 1. 启用 Gzip

Nginx 配置：
```nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
```

### 2. 配置缓存

```nginx
location /static {
    expires 30d;
    add_header Cache-Control "public, immutable";
}
```

### 3. 数据库索引

确保以下字段有索引：
- `User.email`
- `Topic.category`
- `Topic.createdAt`
- `Reply.topicId`

---

## ✅ 部署验证清单

- [ ] HTTPS 正常工作
- [ ] 用户可以注册/登录
- [ ] 可以发布话题
- [ ] 可以发表回复
- [ ] 实时通知正常
- [ ] 移动端适配良好
- [ ] 页面加载速度 < 3s
- [ ] 错误页面友好
- [ ] 日志正常记录
- [ ] 备份策略生效

---

**🎉 部署完成！** 现在你的论坛已经上线，可以开始使用了！
