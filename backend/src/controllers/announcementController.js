import Announcement from '../models/Announcement.js';
import { resolveCloudinaryImage } from '../utils/cloudinaryService.js';
import { emitRealtimeUpdate } from '../utils/socket.js';
import { createAdminNotification } from '../utils/adminNotify.js';

// @desc    Get public announcements
// @route   GET /api/v1/public/announcements
// @access  Public
export const getPublicAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find({
      isPublished: true,
      visibility: { $in: ['Public', 'All'] },
    })
      .sort({ publishedAt: -1 })
      .populate('createdBy', 'name designation');
    res.json(announcements);
  } catch (error) {
    next(error);
  }
};

// @desc    Get member announcements (Members Only + All + Public)
// @route   GET /api/v1/member/announcements
// @access  Private (Member)
export const getMemberAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find({ isPublished: true })
      .sort({ publishedAt: -1 })
      .populate('createdBy', 'name designation');
    res.json(announcements);
  } catch (error) {
    next(error);
  }
};

// @desc    Create announcement by volunteer / member
// @route   POST /api/v1/member/announcements
// @access  Private (Member)
export const createMemberAnnouncement = async (req, res, next) => {
  try {
    const { title, content, category, priority } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: 'Please provide announcement title and content' });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      content: content.trim(),
      category: category || 'Cleanliness Alert',
      priority: priority || 'Normal',
      visibility: 'Volunteers Only',
      isPublished: true,
      createdBy: req.user._id,
    });

    await announcement.populate('createdBy', 'name designation');
    emitRealtimeUpdate('announcements', 'created', announcement._id);
    await createAdminNotification({
      title: `New Member Bulletin: ${announcement.title}`,
      message: `${req.user?.name || 'Member'} posted a ${announcement.category} bulletin.`,
      type: 'Member Announcement',
      link: '/admin/announcements',
      recipient: req.user?._id,
      sentBy: req.user?._id,
    });
    res.status(201).json(announcement);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all announcements (Admin)
// @route   GET /api/v1/admin/announcements
// @access  Private (Admin)
export const getAllAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find()
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name designation');
    res.json(announcements);
  } catch (error) {
    next(error);
  }
};

// @desc    Create announcement (Admin)
// @route   POST /api/v1/admin/announcements
// @access  Private (Admin)
export const createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, category, priority, visibility, expiresAt, imageUrl, attachmentUrl } = req.body;

    const resolvedImageUrl = imageUrl
      ? await resolveCloudinaryImage(imageUrl, 'announcements')
      : '';
    const resolvedAttachmentUrl =
      attachmentUrl && typeof attachmentUrl === 'string' && attachmentUrl.startsWith('data:image/')
        ? await resolveCloudinaryImage(attachmentUrl, 'announcements')
        : attachmentUrl;

    const announcement = await Announcement.create({
      title,
      content,
      category: category || 'General Update',
      priority: priority || 'Normal',
      visibility: visibility || 'All',
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      imageUrl: resolvedImageUrl,
      ...(resolvedAttachmentUrl !== undefined ? { attachmentUrl: resolvedAttachmentUrl } : {}),
      createdBy: req.user._id,
    });

    emitRealtimeUpdate('announcements', 'created', announcement._id);
    res.status(201).json(announcement);
  } catch (error) {
    next(error);
  }
};

// @desc    Update announcement (Admin)
// @route   PATCH /api/v1/admin/announcements/:id
// @access  Private (Admin)
export const updateAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    const nextPayload = { ...req.body };
    if (nextPayload.imageUrl !== undefined) {
      nextPayload.imageUrl = nextPayload.imageUrl
        ? await resolveCloudinaryImage(nextPayload.imageUrl, 'announcements')
        : '';
    }
    if (
      typeof nextPayload.attachmentUrl === 'string' &&
      nextPayload.attachmentUrl.startsWith('data:image/')
    ) {
      nextPayload.attachmentUrl = await resolveCloudinaryImage(
        nextPayload.attachmentUrl,
        'announcements'
      );
    }

    Object.assign(announcement, nextPayload);
    const updatedAnnouncement = await announcement.save();

    emitRealtimeUpdate('announcements', 'updated', updatedAnnouncement._id);
    res.json(updatedAnnouncement);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete announcement (Admin)
// @route   DELETE /api/v1/admin/announcements/:id
// @access  Private (Admin)
export const deleteAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    await Announcement.findByIdAndDelete(req.params.id);
    emitRealtimeUpdate('announcements', 'deleted', req.params.id);
    res.json({ message: 'Announcement successfully removed' });
  } catch (error) {
    next(error);
  }
};

