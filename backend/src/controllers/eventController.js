import Event from '../models/Event.js';
import { resolveCloudinaryImage } from '../utils/cloudinaryService.js';
import { emitRealtimeUpdate } from '../utils/socket.js';
import { createAdminNotification } from '../utils/adminNotify.js';

// @desc    Get all public events & cleanliness drives
// @route   GET /api/v1/public/events
// @access  Public
export const getPublicEvents = async (req, res, next) => {
  try {
    const { eventType, status } = req.query;
    const query = { isPublic: true };

    if (eventType) query.eventType = eventType;
    if (status) query.status = status;

    const events = await Event.find(query)
      .sort({ date: 1 })
      .populate('createdBy', 'name designation');

    res.json(events);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all events visible to members (Public + Member Only)
// @route   GET /api/v1/member/events
// @access  Private (Member)
export const getMemberEvents = async (req, res, next) => {
  try {
    const { eventType, status } = req.query;
    const query = {};

    if (eventType) query.eventType = eventType;
    if (status) query.status = status;

    const events = await Event.find(query)
      .sort({ date: 1 })
      .populate('createdBy', 'name designation');

    const userIdStr = req.user?._id ? String(req.user._id) : '';
    const enriched = events.map((evt) => {
      const obj = evt.toObject();
      const match = (obj.volunteerRequests || []).find(
        (r) => String(r.user) === userIdStr
      );
      return {
        ...obj,
        myVolunteerStatus: match ? match.status : null,
      };
    });

    res.json(enriched);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event by ID
// @route   GET /api/v1/events/:id
// @access  Public / Private
export const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'name email designation');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    res.json(event);
  } catch (error) {
    next(error);
  }
};

// @desc    Create new event / cleanliness drive (Admin)
// @route   POST /api/v1/admin/events
// @access  Private (Admin)
export const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      eventType,
      date,
      time,
      location,
      isPublic = true,
      isMemberOnly = false,
      bannerImage,
      targetVolunteers,
    } = req.body;

    const resolvedBanner = bannerImage
      ? await resolveCloudinaryImage(bannerImage, 'events')
      : '';

    const event = await Event.create({
      title,
      description,
      eventType: eventType || 'Cleanliness Drive',
      date: new Date(date),
      time: time || '07:00 AM - 10:00 AM',
      location: location || { venue: 'Kotilingala Ghat, Rajahmundry' },
      isPublic,
      isMemberOnly,
      bannerImage: resolvedBanner,
      targetVolunteers: targetVolunteers || 50,
      createdBy: req.user._id,
    });

    emitRealtimeUpdate('events', 'created', event._id);
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
};

// @desc    Update event (Admin)
// @route   PATCH /api/v1/admin/events/:id
// @access  Private (Admin)
export const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const nextPayload = { ...req.body };
    if (nextPayload.bannerImage !== undefined) {
      nextPayload.bannerImage = nextPayload.bannerImage
        ? await resolveCloudinaryImage(nextPayload.bannerImage, 'events')
        : '';
    }

    Object.assign(event, nextPayload);
    const updatedEvent = await event.save();

    emitRealtimeUpdate('events', 'updated', updatedEvent._id);
    res.json(updatedEvent);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete event (Admin)
// @route   DELETE /api/v1/admin/events/:id
// @access  Private (Admin)
export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    await Event.findByIdAndDelete(req.params.id);
    emitRealtimeUpdate('events', 'deleted', req.params.id);
    res.json({ message: 'Event successfully removed' });
  } catch (error) {
    next(error);
  }
};

// Helper: find event by ObjectId or create/find by title for curated sample events
const resolveOrCreateEvent = async (id, body = {}, fallbackUserId = null) => {
  if (/^[0-9a-fA-F]{24}$/.test(id)) {
    const found = await Event.findById(id);
    if (found) return found;
  }
  const title = body.title || 'River Cleaning Drive';
  let existing = await Event.findOne({ title });
  if (!existing) {
    existing = await Event.create({
      title,
      description: body.description || 'Community river conservation and cleanliness drive.',
      eventType: body.eventType || 'Cleanliness Drive',
      date: body.date ? new Date(body.date) : new Date(Date.now() + 86400000 * 3),
      time: body.time || '06:30 AM – 09:00 AM',
      location: body.location || { venue: 'Kotilingala Ghat, Rajahmundry' },
      isPublic: true,
      createdBy: fallbackUserId || undefined,
    });
  }
  return existing;
};

// @desc    Volunteer enrollment request for an event (requires Admin approval)
// @route   POST /api/v1/member/events/:id/enroll
// @access  Private (Member)
export const enrollInEvent = async (req, res, next) => {
  try {
    const event = await resolveOrCreateEvent(req.params.id, req.body, req.user._id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const userIdStr = String(req.user._id);
    const existing = (event.volunteerRequests || []).find(
      (r) => String(r.user) === userIdStr
    );

    if (existing) {
      return res.json({
        message:
          existing.status === 'Confirmed'
            ? 'You are already confirmed as a volunteer for this drive.'
            : 'Your volunteer request is awaiting admin approval.',
        status: existing.status,
        event,
      });
    }

    event.volunteerRequests.push({
      user: req.user._id,
      name: req.user.name,
      email: req.user.email,
      memberId: req.user.memberId || '',
      status: 'Pending',
      requestedAt: new Date(),
    });
    await event.save();

    emitRealtimeUpdate('events', 'updated', event._id);
    await createAdminNotification({
      title: `Volunteer Request: ${event.title}`,
      message: `${req.user.name} (${req.user.memberId || req.user.email}) requested to volunteer for "${event.title}".`,
      type: 'Event Join Request',
      link: '/admin/events',
      recipient: req.user._id,
      sentBy: req.user._id,
    });
    res.status(201).json({
      message: 'Volunteer request sent to Admin for approval.',
      status: 'Pending',
      event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin approves or rejects a volunteer request
// @route   PATCH /api/v1/admin/events/:id/volunteers/:requestId
// @access  Private (Admin)
export const reviewVolunteerRequest = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Confirmed', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Confirmed or Rejected' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const request = event.volunteerRequests.id(req.params.requestId);
    if (!request) {
      return res.status(404).json({ message: 'Volunteer request not found' });
    }

    const prevStatus = request.status;
    request.status = status;
    request.reviewedAt = new Date();

    if (prevStatus !== 'Confirmed' && status === 'Confirmed') {
      event.enrolledVolunteersCount = (event.enrolledVolunteersCount || 0) + 1;
    } else if (prevStatus === 'Confirmed' && status !== 'Confirmed') {
      event.enrolledVolunteersCount = Math.max(0, (event.enrolledVolunteersCount || 0) - 1);
    }

    await event.save();
    emitRealtimeUpdate('events', 'updated', event._id);
    res.json({
      message: status === 'Confirmed' ? 'Volunteer confirmed!' : 'Volunteer request declined.',
      event,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Public visitor joins an event (sends request to Admin Dashboard)
// @route   POST /api/v1/public/events/:id/join
// @access  Public
export const joinEventPublic = async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: 'Please provide your name and email address' });
    }

    const event = await resolveOrCreateEvent(req.params.id, req.body);
    const cleanEmail = email.trim().toLowerCase();

    const existing = (event.volunteerRequests || []).find(
      (r) => (r.email || '').toLowerCase() === cleanEmail
    );
    if (existing) {
      return res.status(400).json({ message: `You have already requested to join this event (Status: ${existing.status})` });
    }

    event.volunteerRequests.push({
      name: name.trim(),
      email: cleanEmail,
      phone: (phone || '').trim(),
      status: 'Pending',
      requestedAt: new Date(),
    });
    await event.save();

    emitRealtimeUpdate('events', 'updated', event._id);
    await createAdminNotification({
      title: `Event Join Request: ${event.title}`,
      message: `${name.trim()} (${cleanEmail}) requested to join "${event.title}".`,
      type: 'Event Join Request',
      link: '/admin/events',
    });
    res.status(201).json({
      message: 'Your join request has been sent to the Admin Dashboard for approval!',
      event,
    });
  } catch (error) {
    next(error);
  }
};

