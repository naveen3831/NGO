import express from 'express';
import {
  unifiedLogin,
  adminLogin,
  memberLogin,
  registerMember,
  getMe,
  updateMyAvatar,
  logoutSession,
  logoutAllSessions,
  getMySessions,
  revokeSessionById,
} from '../controllers/authController.js';
import { uploadImage } from '../controllers/uploadController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authRateLimiter } from '../middlewares/securityMiddleware.js';

const router = express.Router();

router.post('/login', authRateLimiter, unifiedLogin);
router.post('/admin/login', authRateLimiter, adminLogin);
router.post('/member/login', authRateLimiter, memberLogin);
router.post('/register', authRateLimiter, registerMember);
router.post('/logout', logoutSession);
router.post('/logout-all', protect, logoutAllSessions);
router.get('/sessions', protect, getMySessions);
router.delete('/sessions/:id', protect, revokeSessionById);
router.get('/me', protect, getMe);
router.patch('/avatar', protect, updateMyAvatar);
router.post('/upload-image', protect, uploadImage);

export default router;
