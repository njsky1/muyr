import Topic from '../models/Topic.js';
import User from '../models/User.js';

// 获取话题列表（支持分页、筛选、搜索）
export const getTopics = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      tag,
      search,
      sort = '-createdAt'
    } = req.query;

    const query = {};

    // 分类筛选
    if (category) {
      query.category = category;
    }

    // 标签筛选
    if (tag) {
      query.tags = tag;
    }

    // 搜索
    if (search) {
      query.$text = { $search: search };
    }

    const topics = await Topic.find(query)
      .populate('author', 'username avatar role')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Topic.countDocuments(query);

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

// 获取话题详情
export const getTopic = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id)
      .populate('author', 'username avatar role bio')
      .populate('likedBy', 'username avatar');

    if (!topic) {
      return res.status(404).json({ error: '话题不存在' });
    }

    // 增加浏览量
    topic.incrementViews();

    res.json({ topic });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ error: '无效的话题 ID' });
    }
    throw error;
  }
};

// 创建话题
export const createTopic = async (req, res) => {
  try {
    const { title, content, category, tags } = req.body;

    const topic = new Topic({
      title,
      content,
      category: category || '其他',
      tags: tags || [],
      author: req.user._id
    });

    await topic.save();

    //  Populate author info
    const populatedTopic = await Topic.findById(topic._id)
      .populate('author', 'username avatar role');

    res.status(201).json({
      message: '话题创建成功',
      topic: populatedTopic
    });
  } catch (error) {
    throw error;
  }
};

// 更新话题
export const updateTopic = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);

    if (!topic) {
      return res.status(404).json({ error: '话题不存在' });
    }

    // 检查权限
    if (topic.author.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin' && 
        req.user.role !== 'moderator') {
      return res.status(403).json({ error: '无权限修改此话题' });
    }

    const { title, content, category, tags } = req.body;

    Object.assign(topic, { title, content, category, tags });
    await topic.save();

    res.json({
      message: '话题更新成功',
      topic
    });
  } catch (error) {
    throw error;
  }
};

// 删除话题
export const deleteTopic = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);

    if (!topic) {
      return res.status(404).json({ error: '话题不存在' });
    }

    // 检查权限
    if (topic.author.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin' && 
        req.user.role !== 'moderator') {
      return res.status(403).json({ error: '无权限删除此话题' });
    }

    await topic.deleteOne();

    res.json({ message: '话题已删除' });
  } catch (error) {
    throw error;
  }
};

// 点赞话题
export const likeTopic = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);

    if (!topic) {
      return res.status(404).json({ error: '话题不存在' });
    }

    const userIndex = topic.likedBy.indexOf(req.user._id);

    if (userIndex > -1) {
      // 取消点赞
      topic.likedBy.splice(userIndex, 1);
      topic.likes = Math.max(0, topic.likes - 1);
    } else {
      // 点赞
      topic.likedBy.push(req.user._id);
      topic.likes += 1;
    }

    await topic.save();

    res.json({
      message: userIndex > -1 ? '已取消点赞' : '点赞成功',
      likes: topic.likes
    });
  } catch (error) {
    throw error;
  }
};

// 获取热门话题
export const getHotTopics = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // 计算热度分数：浏览量 + 回复数*2 + 点赞数*3
    const topics = await Topic.aggregate([
      {
        $addFields: {
          score: {
            $add: [
              '$views',
              { $multiply: ['$replyCount', 2] },
              { $multiply: ['$likes', 3] }
            ]
          }
        }
      },
      { $sort: { score: -1 } },
      { $limit: parseInt(limit) },
      {
        $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          as: 'author'
        }
      },
      { $unwind: '$author' },
      {
        $project: {
          _id: 1,
          title: 1,
          category: 1,
          tags: 1,
          views: 1,
          likes: 1,
          replyCount: 1,
          createdAt: 1,
          'author.username': 1,
          'author.avatar': 1,
          'author.role': 1
        }
      }
    ]);

    res.json({ topics });
  } catch (error) {
    throw error;
  }
};
