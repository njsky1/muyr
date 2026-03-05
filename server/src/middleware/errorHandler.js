export const errorHandler = (err, req, res, next) => {
  console.error('错误详情:', err);

  // Mongoose 验证错误
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ error: errors.join(', ') });
  }

  // Mongoose 重复键错误
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({ error: `${field} 已存在` });
  }

  // Mongoose 类型转换错误
  if (err.name === 'CastError') {
    return res.status(400).json({ error: '无效的 ID 格式' });
  }

  // JWT 错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: '无效的 token' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'token 已过期' });
  }

  // 默认错误
  const statusCode = err.statusCode || 500;
  const message = err.message || '服务器内部错误';

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
