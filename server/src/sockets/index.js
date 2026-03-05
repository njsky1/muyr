import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const setupSocketHandlers = (io) => {
  // Socket.io 中间件 - 验证连接
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        // 允许未认证连接，但功能受限
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return next(new Error('用户不存在'));
      }

      socket.userId = user._id.toString();
      socket.username = user.username;
      next();
    } catch (error) {
      next(new Error('认证失败'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`🔌 用户连接：${socket.username || '匿名'} (${socket.id})`);

    // 用户上线
    if (socket.userId) {
      // 加入个人房间
      socket.join(`user:${socket.userId}`);
      
      // 更新在线状态
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: true,
        lastSeen: new Date()
      });

      // 广播用户上线
      io.emit('user:online', {
        userId: socket.userId,
        username: socket.username
      });
    }

    // 加入话题房间
    socket.on('join:topic', (topicId) => {
      socket.join(`topic:${topicId}`);
      console.log(`用户 ${socket.username} 加入话题房间：${topicId}`);
    });

    // 离开话题房间
    socket.on('leave:topic', (topicId) => {
      socket.leave(`topic:${topicId}`);
    });

    // 发送新回复（通过 Socket.io）
    socket.on('new:reply', async (data) => {
      if (!socket.userId) {
        socket.emit('error', { message: '请先登录' });
        return;
      }

      const { topicId, content, parentId } = data;

      // 广播给话题房间的所有人（除了自己）
      socket.to(`topic:${topicId}`).emit('new:reply', {
        topicId,
        content,
        author: {
          id: socket.userId,
          username: socket.username
        },
        parentId,
        createdAt: new Date()
      });
    });

    // 正在输入
    socket.on('typing:start', (data) => {
      socket.to(`topic:${data.topicId}`).emit('typing', {
        userId: socket.userId,
        username: socket.username,
        isTyping: true
      });
    });

    socket.on('typing:stop', (data) => {
      socket.to(`topic:${data.topicId}`).emit('typing', {
        userId: socket.userId,
        username: socket.username,
        isTyping: false
      });
    });

    // 确认通知已读
    socket.on('notification:read', async (data) => {
      if (!socket.userId) return;
      
      // 这里可以更新数据库中的通知状态
      console.log(`用户 ${socket.username} 已读通知：${data.notificationId}`);
    });

    // 断开连接
    socket.on('disconnect', async () => {
      console.log(`🔌 用户断开：${socket.username || '匿名'} (${socket.id})`);

      if (socket.userId) {
        // 更新在线状态
        await User.findByIdAndUpdate(socket.userId, {
          isOnline: false,
          lastSeen: new Date()
        });

        // 广播用户下线
        io.emit('user:offline', {
          userId: socket.userId,
          username: socket.username
        });
      }
    });

    // 错误处理
    socket.on('error', (error) => {
      console.error(`Socket 错误：${socket.username}`, error);
    });
  });

  console.log('✅ Socket.io 处理器已设置');
};
