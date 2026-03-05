import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['reply', 'mention', 'like', 'follow', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  relatedTopicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Topic'
  },
  relatedReplyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reply'
  },
  fromUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isRead: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// 索引优化查询
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

// 只返回最近 30 天的通知
notificationSchema.statics.cleanupOld = async function() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  await this.deleteMany({ createdAt: { $lt: thirtyDaysAgo } });
};

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
