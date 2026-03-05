import { body, validationResult } from 'express-validator';

export const registerValidator = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('用户名长度必须在 3-30 个字符之间')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('用户名只能包含字母、数字和下划线'),
  
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('请输入有效的邮箱地址'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('密码长度至少 6 个字符')
    .matches(/\d/)
    .withMessage('密码必须包含至少一个数字'),
  
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('个人简介不能超过 500 个字符')
];

export const loginValidator = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('请输入有效的邮箱地址'),
  
  body('password')
    .notEmpty()
    .withMessage('密码不能为空')
];

export const topicValidator = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('标题长度必须在 5-200 个字符之间'),
  
  body('content')
    .trim()
    .isLength({ min: 10, max: 50000 })
    .withMessage('内容长度必须在 10-50000 个字符之间'),
  
  body('category')
    .optional()
    .isIn(['技术', '分享', '问答', '讨论', '公告', '其他'])
    .withMessage('无效的分类'),
  
  body('tags')
    .optional()
    .isArray({ max: 10 })
    .withMessage('标签最多 10 个')
];

export const replyValidator = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 10000 })
    .withMessage('回复内容长度必须在 1-10000 个字符之间'),
  
  body('parentId')
    .optional()
    .isMongoId()
    .withMessage('无效的父回复 ID')
];

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: errors.array().map(e => e.msg).join(', ') 
    });
  }
  next();
};
