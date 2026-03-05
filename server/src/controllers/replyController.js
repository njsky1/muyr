import Reply from '../models/Reply.js';
import Topic from '../models/Topic.js';
import Notification from '../models/Notification.js';

// 获取话题的所有回复
export const getReplies = async (req, res) => {
  try {
    const { page = 1, limit = 50, sort = 'createdAt' } = req.query;

    const replies = await Reply.find({ topicId: req.params.topicId })
      .populate('author', 'username avatar role')
      .populate('parentId', 'content author')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Reply.countDocuments({ topicId: req.params.topicId });

    res.json({
      replies,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    throw error;
  }
};

// 创建回复
export const createReply = async (req, res) => {
  try {
    const { content, parentId } = req.body;
    const { topicId } = req.params;

    // 检查话题是否存在
    const topic = await Topic.findById(topicId);
    if (!topic) {
      return res.status(404).json({ error: '话题不存在' });
    }

    // 检查话题是否被锁定
    if (topic.isLocked) {
      return res.status(403).json({ error: '话题已被锁定，无法回复' });
    }

    const reply = new Reply({
      topicId,
      author: req.user._id,
      content,
      parentId: parentId || null
    });

    await reply.save();

    // 更新话题回复数
    topic.incrementReplyCount();

    // 创建通知（如果是回复他人）
    if (parentId) {
      const parentReply = await Reply.findById(parentId);
      if (parentReply && parentReply.author.toString() !== req.user._id.toString()) {
        await Notification.create({
          userId: parentReply.author,
          type: 'reply',
          content: `${req.user.username} 回复了你的评论`,
          relatedTopicId: topicId,
          relatedReplyId: reply._id,
          fromUserId: req.user._id
        });

        // Socket.io 通知（如果可用）
        if (req.io) {
          req.io.to(`user:${parentReply.author}`).emit('notification', {
            type: 'reply',
            content: `${req.user.username} 回复了你的评论`,
            topicId,
            replyId: reply._id
          });
        }
      }
    } else {
      // 通知话题作者
      if (topic.author.toString() !== req.user._id.toString()) {
        await Notification.create({
          userId: topic.author,
          type: 'reply',
          content: `${req.user.username} 回复了你的话题`,
          relatedTopicId: topicId,
          relatedReplyId: reply._id,
          fromUserId: req.user._id
        });

        if (req.io) {
          req.io.to(`user:${topic.author}`).emit('notification', {
            type: 'reply',
            content: `${req.user.username} 回复了你的话题`,
            topicId,
            replyId: reply._id
          });
        }
      }
    }

    // 获取完整的回复信息
    const populatedReply = await Reply.findById(reply._id)
      .populate('author', 'username avatar role');

    // Socket.io 广播新回复
    if (req.io) {
      req.io.to(`topic:${topicId}`).emit('new:reply', populatedReply);
    }

    res.status(201).json({
      message: '回复成功',
      reply: populatedReply,
      topicReplyCount: topic.replyCount
    });
  } catch (error) {
    throw error;
  }
};

// 更新回复
export const updateReply = async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id);

    if (!reply) {
      return res.status(404).json({ error: '回复不存在' });
    }

    // 检查权限
    if (reply.author.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin' && 
        req.user.role !== 'moderator') {
      return res.status(403).json({ error: '无权限修改此回复' });
    }

    reply.content = req.body.content;
    reply.isEdited = true;
    await reply.save();

    res.json({
      message: '回复已更新',
      reply
    });
  } catch (error) {
    throw error;
  }
};

// 删除回复
export const deleteReply = async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id);

    if (!reply) {
      return res.status(404).json({ error: '回复不存在' });
    }

    // 检查权限
    if (reply.author.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin' && 
        req.user.role !== 'moderator') {
      return res.status(403).json({ error: '无权限删除此回复' });
    }

    await reply.deleteOne();

    // 更新话题回复数
    const topic = await Topic.findById(reply.topicId);
    if (topic) {
      topic.replyCount = Math.max(0, topic.replyCount - 1);
      await topic.save();
    }

    res.json({ message: '回复已删除' });
  } catch (error) {
    throw error;
  }
};

// 点赞回复
export const likeReply = async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.id);

    if (!reply) {
      return res.status(404).json({ error: '回复不存在' });
    }

    const userIndex = reply.likedBy.indexOf(req.user._id);

    if (userIndex > -1) {
      reply.likedBy.splice(userIndex, 1);
      reply.likes = Math.max(0, reply.likes - 1);
    } else {
      reply.likedBy.push(req.user._id);
      reply.likes += 1;

      // 通知回复作者
      if (reply.author.toString() !== req.user._id.toString()) {
        await Notification.create({
          userId: reply.author,
          type: 'like',
          content: `${req.user.username} 点赞了你的回复`,
          relatedTopicId: reply.topicId,
          relatedReplyId: reply._id,
          fromUserId: req.user._id
        });
      }
    }

    await reply.save();

    res.json({
      message: userIndex > -1 ? '已取消点赞' : '点赞成功',
      likes: reply.likes
    });
  } catch (error) {
    throw error;
  }
};
