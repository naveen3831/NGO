import { Server } from 'socket.io';

let ioInstance = null;

/**
 * Initialize Socket.IO on the shared HTTP server.
 * Broadcasts lightweight invalidation events so connected public, member,
 * and admin views stay synchronized in real time without manual refreshes.
 */
export const initSocket = (httpServer, allowedOrigins = []) => {
  if (ioInstance) return ioInstance;

  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error('Socket CORS policy: Origin not permitted'));
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.on('connection', (socket) => {
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
    });
  });

  return ioInstance;
};

export const getIO = () => ioInstance;

/**
 * Emit a real-time data change event to all connected clients.
 * Only lightweight metadata (resource, action, id, timestamp) is broadcast;
 * protected pages re-fetch through their authenticated API endpoints.
 */
export const emitRealtimeUpdate = (resource, action = 'updated', id = null, meta = {}) => {
  if (!ioInstance || !resource) return;
  const payload = {
    resource,
    action,
    id: id ? String(id) : null,
    meta,
    timestamp: Date.now(),
  };
  ioInstance.emit('realtime:update', payload);
  ioInstance.emit(`realtime:${resource}`, payload);
};
