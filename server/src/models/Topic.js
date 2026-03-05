import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, '话题标题不能为空'],
    trim: true,
    maxlength: [200, '标题不能超过 200 个字符']
  },
  content: {
    type: String,
    required: [true, '话题内容不能为空'],
    maxlength: [50000, '内容不能超过 50000 个字符']
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    enum: ['技术', '分享', '问答', '讨论', '公告', '其他'],
    default: '其他'
  },
  tags: [{
    type: String,
    trim: true
  }],
  views: {
    type: Number,
    default: 0
  },
  likes: {
    type: Number,
    default: 0
  },
  likedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  replyCount: {
    type: Number,
    default: 0
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  isLocked: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// 索引优化查询性能
topicSchema.index({ category: 1, createdAt: -1 });
topicSchema.index({ tags: 1 });
topicSchema.index({ author: 1, createdAt: -1 });
topicSchema.index({ title: 'text', content: 'text' }); // 全文搜索

// 更新回复计数
topicSchema.methods.incrementReplyCount = function() {
  this.replyCount += 1;
  return this.save();
};

// 更新浏览量
topicSchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save();
};

const Topic = mongoose.model('Topic', topicSchema);

export default Topic;
