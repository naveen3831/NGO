import express from 'express';
import { protect, requireAdmin } from '../middlewares/authMiddleware.js';
import {
  getAllMembers,
  createMemberByAdmin,
  getMemberById,
  updateMemberById,
  updateMembershipStatus,
  reviewMembershipTierRequest,
  deleteMemberById,
  getAllMemberships,
  updateMembershipById,
  deleteMembershipById,
} from '../controllers/memberController.js';
import {
  createEvent,
  updateEvent,
  deleteEvent,
  getMemberEvents,
  reviewVolunteerRequest,
} from '../controllers/eventController.js';
import {
  getAllMeetings,
  createMeeting,
  updateMeeting,
  deleteMeeting,
} from '../controllers/meetingController.js';
import {
  getAllAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController.js';
import {
  sendNotification,
  getAllNotifications,
  streamAdminNotifications,
  getAdminInboxNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  deleteNotification,
} from '../controllers/notificationController.js';
import {
  getAuditLogs,
  createAuditLog,
} from '../controllers/auditController.js';
import {
  getRbacOverview,
  assignUserAccess,
  updateUserStatus,
} from '../controllers/rbacController.js';
import {
  getAdminStats,
  getWebsiteContent,
  updateWebsiteContent,
} from '../controllers/websiteController.js';
import { updateAdminSettings } from '../controllers/authController.js';
import { uploadImage } from '../controllers/uploadController.js';
import {
  getAllContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
  getPublicGallery,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
  getAllDonations,
  createDonation,
  deleteDonation,
} from '../controllers/communityController.js';

const router = express.Router();

// Enforce Admin protection on all routes in this file
router.use(protect, requireAdmin);

// Dashboard Metrics, Uploads & Settings
router.get('/stats', getAdminStats);
router.patch('/settings', updateAdminSettings);
router.post('/upload', uploadImage);

// Website CMS Management (stored in database)
router.route('/website').get(getWebsiteContent).patch(updateWebsiteContent);
router.patch('/content', updateWebsiteContent);

// Members CRUD
router.route('/members').get(getAllMembers).post(createMemberByAdmin);
router
  .route('/members/:id')
  .get(getMemberById)
  .put(updateMemberById)
  .patch(updateMemberById)
  .delete(deleteMemberById);
router.patch('/members/:id/membership', updateMembershipStatus);
router.patch('/members/:id/tier-request', reviewMembershipTierRequest);

// Memberships Management
router.route('/memberships').get(getAllMemberships);
router.route('/memberships/:id').patch(updateMembershipById).delete(deleteMembershipById);

// Events CRUD
router.route('/events').get(getMemberEvents).post(createEvent);
router.route('/events/:id').patch(updateEvent).delete(deleteEvent);
router.patch('/events/:id/volunteers/:requestId', reviewVolunteerRequest);

// Meetings CRUD
router.route('/meetings').get(getAllMeetings).post(createMeeting);
router.route('/meetings/:id').patch(updateMeeting).delete(deleteMeeting);

// Announcements CRUD
router.route('/announcements').get(getAllAnnouncements).post(createAnnouncement);
router.route('/announcements/:id').patch(updateAnnouncement).put(updateAnnouncement).delete(deleteAnnouncement);

// Notifications
router.get('/notifications/stream', streamAdminNotifications);
router.get('/notifications/admin-inbox', getAdminInboxNotifications);
router.patch('/notifications/read-all', markAllAdminNotificationsRead);
router.patch('/notifications/:id/read', markAdminNotificationRead);
router.route('/notifications').get(getAllNotifications).post(sendNotification);
router.delete('/notifications/:id', deleteNotification);

// Live Audit Logs (Real-time admin actions)
router.route('/audit-logs').get(getAuditLogs).post(createAuditLog);

// Role-Based Access Control (RBAC) System
router.get('/rbac/overview', getRbacOverview);
router.post('/rbac/assign', assignUserAccess);
router.patch('/rbac/users/:id/status', updateUserStatus);

// Contact Messages Management
router.get('/contacts', getAllContactMessages);
router.patch('/contacts/:id', updateContactMessageStatus);
router.delete('/contacts/:id', deleteContactMessage);

// Gallery Management
router.route('/gallery').get(getPublicGallery).post(createGalleryItem);
router
  .route('/gallery/:id')
  .put(updateGalleryItem)
  .patch(updateGalleryItem)
  .delete(deleteGalleryItem);

// Donations Management
router.route('/donations').get(getAllDonations).post(createDonation);
router.delete('/donations/:id', deleteDonation);

export default router;
