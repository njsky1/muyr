import Notification from '../models/Notification.js';

// 获取用户通知列表
export const getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 30, unreadOnly = false } = req.query;

    const query = { userId: req.user._id };
    
    if (unreadOnly === 'true') {
      query.isRead = false;
    }

    const notifications = await Notification.find(query)
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('fromUserId', 'username avatar')
      .populate('relatedTopicId', 'title')
      .populate('relatedReplyId', 'content');

    const count = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({ 
      userId: req.user._id, 
      isRead: false 
    });

    res.json({
      notifications,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit)
      },
      unreadCount
    });
  } catch (error) {
    throw error;
  }
};

// 标记通知为已读
export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { 
        _id: req.params.id,
        userId: req.user._id 
      },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ error: '通知不存在' });
    }

    res.json({ message: '已标记为已读', notification });
  } catch (error) {
    throw error;
  }
};

// 标记所有通知为已读
export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({ message: '所有通知已标记为已读' });
  } catch (error) {
    throw error;
  }
};

// 删除通知
export const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!notification) {
      return res.status(404).json({ error: '通知不存在' });
    }

    res.json({ message: '通知已删除' });
  } catch (error) {
    throw error;
  }
};
