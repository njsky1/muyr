import express from 'express';
import { uploadAvatar, deleteAvatar, upload } from '../controllers/uploadController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// POST /api/upload/avatar - 上传头像
router.post('/avatar', protect, upload.single('avatar'), uploadAvatar);

// DELETE /api/upload/avatar - 删除头像
router.delete('/avatar', protect, deleteAvatar);

export default router;
