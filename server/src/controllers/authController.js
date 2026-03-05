import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// 生成 JWT token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '24h'
  });
};

// 用户注册
export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // 检查用户是否已存在
    const existingUser = await User.findOne({ 
      $or: [{ email }, { username }] 
    });

    if (existingUser) {
      return res.status(400).json({ 
        error: existingUser.email === email ? '邮箱已被注册' : '用户名已被占用' 
      });
    }

    // 创建用户
    const user = new User({
      username,
      email,
      password
    });

    await user.save();

    // 生成 token
    const token = generateToken(user._id);

    res.status(201).json({
      message: '注册成功',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        role: user.role
      }
    });
  } catch (error) {
    throw error;
  }
};

// 用户登录
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 查找用户（包含密码字段）
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({ error: '邮箱或密码错误' });
    }

    // 验证密码
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ error: '邮箱或密码错误' });
    }

    // 生成 token
    const token = generateToken(user._id);

    // 更新在线状态
    user.isOnline = true;
    await user.save();

    res.json({
      message: '登录成功',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        isOnline: true
      }
    });
  } catch (error) {
    throw error;
  }
};

// 获取当前用户信息
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        isOnline: user.isOnline,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    throw error;
  }
};

// 更新个人资料
export const updateProfile = async (req, res) => {
  try {
    const { avatar, bio } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar, bio },
      { new: true, runValidators: true }
    );

    res.json({
      message: '资料更新成功',
      user: {
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio
      }
    });
  } catch (error) {
    throw error;
  }
};

// 登出
export const logout = async (req, res) => {
  try {
    // 更新在线状态
    await User.findByIdAndUpdate(req.user._id, {
      isOnline: false,
      lastSeen: new Date()
    });

    res.json({ message: '登出成功' });
  } catch (error) {
    throw error;
  }
};
