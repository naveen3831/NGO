import express from 'express';
import { getWebsiteContent } from '../controllers/websiteController.js';
import { getPublicEvents, getEventById, joinEventPublic } from '../controllers/eventController.js';
import { getPublicAnnouncements } from '../controllers/announcementController.js';
import { getStoredImage, getStoredImageByKey } from '../controllers/uploadController.js';
import {
  submitContactMessage,
  getPublicGallery,
  createDonation,
  subscribeNewsletter,
  getPublicAnnouncementById,
} from '../controllers/communityController.js';
import { seedDatabase } from '../utils/seeder.js';

const router = express.Router();

router.get('/content', getWebsiteContent);
router.get('/images/asset/:key', getStoredImageByKey);
router.get('/images/:id', getStoredImage);
router.get('/events', getPublicEvents);
router.get('/events/:id', getEventById);
router.post('/events/:id/join', joinEventPublic);
router.get('/announcements', getPublicAnnouncements);
router.get('/announcements/:id', getPublicAnnouncementById);
router.get('/gallery', getPublicGallery);
router.post('/contact', submitContactMessage);
router.post('/donations', createDonation);
router.post('/newsletter', subscribeNewsletter);

// Endpoint to quickly seed or reset initial NGO data
router.post('/seed', async (req, res, next) => {
  try {
    await seedDatabase();
    res.json({ message: 'Sample Godhavari NGO data seeded successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;

