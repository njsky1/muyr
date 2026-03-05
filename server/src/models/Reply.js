import mongoose from 'mongoose';

const replySchema = new mongoose.Schema({
  topicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Topic',
    required: true,
    index: true
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: [true, '回复内容不能为空'],
    maxlength: [10000, '回复内容不能超过 10000 个字符']
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reply',
    default: null
  },
  likes: {
    type: Number,
    default: 0
  },
  likedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isEdited: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// 索引优化
replySchema.index({ topicId: 1, createdAt: 1 });
replySchema.index({ author: 1, createdAt: -1 });
replySchema.index({ parentId: 1 });

// 转换为 JSON 时格式化
replySchema.methods.toJSON = function() {
  const reply = this.toObject();
  delete reply.__v;
  return reply;
};

const Reply = mongoose.model('Reply', replySchema);

export default Reply;
