import { io } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
  }

  connect(token) {
    if (this.socket && this.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('✅ Socket 连接成功');
      this.connected = true;
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Socket 断开连接');
      this.connected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket 连接错误:', error);
      this.connected = false;
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  // 话题房间
  joinTopic(topicId) {
    if (this.socket) {
      this.socket.emit('join:topic', topicId);
    }
  }

  leaveTopic(topicId) {
    if (this.socket) {
      this.socket.emit('leave:topic', topicId);
    }
  }

  // 发送回复
  sendReply(data) {
    if (this.socket) {
      this.socket.emit('new:reply', data);
    }
  }

  // 输入状态
  startTyping(topicId) {
    if (this.socket) {
      this.socket.emit('typing:start', { topicId });
    }
  }

  stopTyping(topicId) {
    if (this.socket) {
      this.socket.emit('typing:stop', { topicId });
    }
  }

  // 通知已读
  markNotificationRead(notificationId) {
    if (this.socket) {
      this.socket.emit('notification:read', { notificationId });
    }
  }

  // 事件监听
  onNewReply(callback) {
    if (this.socket) {
      this.socket.on('new:reply', callback);
    }
  }

  onNotification(callback) {
    if (this.socket) {
      this.socket.on('notification', callback);
    }
  }

  onUserOnline(callback) {
    if (this.socket) {
      this.socket.on('user:online', callback);
    }
  }

  onUserOffline(callback) {
    if (this.socket) {
      this.socket.on('user:offline', callback);
    }
  }

  onTyping(callback) {
    if (this.socket) {
      this.socket.on('typing', callback);
    }
  }

  onError(callback) {
    if (this.socket) {
      this.socket.on('error', callback);
    }
  }

  // 移除监听
  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

// 单例模式
export const socketService = new SocketService();
export default socketService;
