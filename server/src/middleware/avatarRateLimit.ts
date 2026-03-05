import { Request, Response, NextFunction } from 'express';
import NodeCache from 'node-cache';

// 创建缓存实例，TTL 为 10 分钟
const rateLimitCache = new NodeCache({ stdTTL: 600, checkperiod: 60 });

interface RateLimitInfo {
  count: number;
  firstAttempt: number;
}

/**
 * 头像上传速率限制中间件
 * 限制：每 10 分钟最多上传 1 次
 */
export const avatarRateLimit = (req: Request, res: Response, next: NextFunction) => {
  // @ts-ignore - userId 来自 auth 中间件
  const userId = req.userId;
  
  if (!userId) {
    return res.status(401).json({
      success: false,
      error: '请先登录'
    });
  }
  
  const now = Date.now();
  const limitInfo = rateLimitCache.get<RateLimitInfo>(userId);
  
  if (!limitInfo) {
    // 第一次上传
    rateLimitCache.set(userId, {
      count: 1,
      firstAttempt: now
    });
    next();
  } else if (limitInfo.count >= 1) {
    // 已达到限制
    const timeSinceFirst = now - limitInfo.firstAttempt;
    const waitTime = Math.ceil((600000 - timeSinceFirst) / 1000); // 转换为秒
    
    return res.status(429).json({
      success: false,
      error: `上传过于频繁，请${waitTime > 60 ? `${Math.ceil(waitTime / 60)}分钟` : `${waitTime}秒`}后再试`,
      retryAfter: waitTime
    });
  } else {
    // 增加计数
    limitInfo.count += 1;
    rateLimitCache.set(userId, limitInfo);
    next();
  }
};
