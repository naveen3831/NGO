import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { invalidatePublicWebsiteContent } from '../utils/siteContentCache';

const SocketContext = createContext({
  socket: null,
  connected: false,
  lastEvent: null,
});

const resolveSocketUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      return undefined;
    }
  }
  return undefined;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);

  useEffect(() => {
    const socketUrl = resolveSocketUrl();
    const client = io(socketUrl, {
      withCredentials: true,
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    client.on('connect', () => {
      setConnected(true);
    });

    client.on('disconnect', () => {
      setConnected(false);
    });

    client.on('realtime:update', (payload) => {
      if (payload?.resource === 'website') {
        invalidatePublicWebsiteContent();
      }
      setLastEvent(payload);
    });

    setSocket(client);

    return () => {
      client.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected, lastEvent }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);

/**
 * Subscribe a component/page to real-time WebSocket invalidation events
 * for one or more backend resources (e.g. ['events', 'website'] or '*').
 * Automatically debounces burst updates and keeps the latest callback ref.
 */
export const useRealtimeRefresh = (resources, callback) => {
  const { socket } = useSocket();
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const resourceKey = Array.isArray(resources) ? resources.join(',') : String(resources || '*');

  useEffect(() => {
    if (!socket || typeof callbackRef.current !== 'function') return undefined;

    const targetList =
      resourceKey === '*'
        ? ['*']
        : resourceKey
            .split(',')
            .map((r) => r.trim())
            .filter(Boolean);

    let timerId = null;

    const handleUpdate = (payload) => {
      if (!payload) return;
      if (targetList.includes('*') || targetList.includes(payload.resource)) {
        if (timerId) clearTimeout(timerId);
        timerId = setTimeout(() => {
          callbackRef.current?.(payload);
        }, 80);
      }
    };

    socket.on('realtime:update', handleUpdate);

    return () => {
      if (timerId) clearTimeout(timerId);
      socket.off('realtime:update', handleUpdate);
    };
  }, [socket, resourceKey]);
};
