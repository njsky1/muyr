import User from '../models/User.js';
import Topic from '../models/Topic.js';
import Reply from '../models/Reply.js';

// 获取用户公开资料
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password');

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 统计用户数据
    const topicCount = await Topic.countDocuments({ author: user._id });
    const replyCount = await Reply.countDocuments({ author: user._id });

    res.json({
      user: {
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        isOnline: user.isOnline,
        lastSeen: user.lastSeen,
        createdAt: user.createdAt,
        stats: {
          topicCount,
          replyCount
        }
      }
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: '无效的用户 ID' });
    }
    throw error;
  }
};

// 获取用户发布的话题
export const getUserTopics = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const topics = await Topic.find({ author: req.params.id })
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('author', 'username avatar role');

    const count = await Topic.countDocuments({ author: req.params.id });

    res.json({
      topics,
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

// 获取用户的回复
export const getUserReplies = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const replies = await Reply.find({ author: req.params.id })
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('author', 'username avatar role')
      .populate('topicId', 'title');

    const count = await Reply.countDocuments({ author: req.params.id });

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

// 获取所有在线用户
export const getOnlineUsers = async (req, res) => {
  try {
    const users = await User.find({ isOnline: true })
      .select('username avatar role lastSeen');

    res.json({ users, count: users.length });
  } catch (error) {
    throw error;
  }
};
