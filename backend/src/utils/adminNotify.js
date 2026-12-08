import Notification from '../models/Notification.js';
import { emitRealtimeUpdate } from './socket.js';
import { broadcastAdminEvent } from './realtimeHub.js';

/**
 * Create an Admin Inbox notification and broadcast it in real time via Socket.IO & SSE.
 */
export const createAdminNotification = async ({
  title,
  message,
  type = 'General Announcement',
  link = '/admin/members',
  recipient = null,
  sentBy = null,
}) => {
  try {
    const doc = await Notification.create({
      title,
      message,
      type,
      link,
      targetAudience: 'Admins',
      channel: 'In-App',
      ...(recipient ? { recipient } : {}),
      ...(sentBy ? { sentBy } : {}),
    });

    emitRealtimeUpdate('notifications', 'created', doc._id);
    broadcastAdminEvent('new_registration', { notification: doc });
    return doc;
  } catch (err) {
    console.warn('Failed to create admin notification:', err.message);
    return null;
  }
};
