import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { useRealtimeRefresh } from '../../context/SocketContext';
import {
  Bell,
  Send,
  CheckCircle,
  Smartphone,
  AlertTriangle,
  RefreshCw,
  Calendar,
  Users,
  Radio,
  Search,
  X,
  Clock,
  Check,
  ArrowRight,
  Inbox,
  Trash2,
} from 'lucide-react';

const AdminNotifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [unreadInboxCount, setUnreadInboxCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [historySearch, setHistorySearch] = useState('');
  const [filterType, setFilterType] = useState('All');

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'General Announcement',
    targetAudience: 'All Members',
    channel: 'In-App',
  });

  const fetchAllNotifications = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [broadcastRes, inboxRes] = await Promise.all([
        API.get('/admin/notifications'),
        API.get('/admin/notifications/admin-inbox').catch(() => ({
          data: { notifications: [], unreadCount: 0 },
        })),
      ]);
      setNotifications(Array.isArray(broadcastRes.data) ? broadcastRes.data : []);
      setInbox(Array.isArray(inboxRes.data?.notifications) ? inboxRes.data.notifications : []);
      setUnreadInboxCount(inboxRes.data?.unreadCount || 0);
    } catch {
      if (!silent) {
        setFeedback({ type: 'error', text: 'Failed to load notifications from database.' });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllNotifications();

    const handleRealtime = () => {
      fetchAllNotifications({ silent: true });
    };
    window.addEventListener('ngo-admin-realtime', handleRealtime);
    return () => window.removeEventListener('ngo-admin-realtime', handleRealtime);
  }, []);

  useRealtimeRefresh(['notifications', 'members', 'contacts', 'events', 'donations'], () => {
    fetchAllNotifications({ silent: true });
  });

  const getNotificationAction = (notif) => {
    const t = notif?.type || '';
    if (notif?.link === '/admin/contacts' || t === 'Contact Inquiry') {
      return { path: '/admin/contacts', label: 'Open Contact Messages' };
    }
    if (notif?.link === '/admin/events' || t === 'Event Join Request') {
      return { path: '/admin/events', label: 'Review in Events' };
    }
    if (notif?.link === '/admin/donations' || t === 'Donation') {
      return { path: '/admin/donations', label: 'View Donations' };
    }
    if (notif?.link === '/admin/announcements' || t === 'Member Announcement') {
      return { path: '/admin/announcements', label: 'View Announcements' };
    }
    if (notif?.link === '/admin/notifications' || t === 'Newsletter') {
      return null;
    }
    return { path: notif?.link || '/admin/members', label: 'Verify in Members' };
  };

  const handleMarkInboxRead = async (notif, targetPath = null) => {
    if (!notif.isRead) {
      try {
        await API.patch(`/admin/notifications/${notif._id}/read`);
        setInbox((prev) =>
          prev.map((item) => (item._id === notif._id ? { ...item, isRead: true } : item))
        );
        setUnreadInboxCount((prev) => Math.max(0, prev - 1));
        window.dispatchEvent(new Event('ngo-admin-notifications-sync'));
      } catch {
        // Ignore
      }
    }
    if (targetPath) {
      navigate(targetPath);
    }
  };

  const handleDeleteInboxNotif = async (notifId) => {
    try {
      await API.delete(`/admin/notifications/${notifId}`);
      setInbox((prev) => prev.filter((item) => item._id !== notifId));
      window.dispatchEvent(new Event('ngo-admin-notifications-sync'));
    } catch {
      setFeedback({ type: 'error', text: 'Failed to delete notification.' });
    }
  };

  const handleMarkAllInboxRead = async () => {
    try {
      await API.patch('/admin/notifications/read-all');
      setInbox((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadInboxCount(0);
      window.dispatchEvent(new Event('ngo-admin-notifications-sync'));
    } catch {
      setFeedback({ type: 'error', text: 'Failed to mark notifications as read.' });
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', text: '' });

    try {
      await API.post('/admin/notifications', formData);
      setFeedback({
        type: 'success',
        text: 'Notification dispatched successfully to all member devices!',
      });
      setFormData({
        title: '',
        message: '',
        type: 'General Announcement',
        targetAudience: 'All Members',
        channel: 'In-App',
      });
      fetchAllNotifications();
    } catch {
      setFeedback({ type: 'error', text: 'Failed to dispatch notification to members.' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredHistory = notifications.filter((n) => {
    const matchesSearch =
      !historySearch ||
      n.title?.toLowerCase().includes(historySearch.toLowerCase()) ||
      n.message?.toLowerCase().includes(historySearch.toLowerCase());

    const matchesType = filterType === 'All' || n.type === filterType;
    return matchesSearch && matchesType;
  });

  const totalCount = notifications.length;
  const alertCount = notifications.filter((n) => n.type === 'Alert').length;
  const eventReminderCount = notifications.filter((n) => n.type === 'Event Reminder').length;
  const broadcastCount = notifications.filter((n) => n.channel !== 'In-App').length;

  const getCategoryBadgeClass = (type) => {
    switch (type) {
      case 'Alert':
        return 'eco-priority-urgent';
      case 'Event Reminder':
        return 'eco-tier-volunteer';
      case 'Meeting Notice':
        return 'eco-tier-patron';
      case 'General Announcement':
      default:
        return 'eco-tier-annual';
    }
  };

  return (
    <div className="eco-cms-page">

      {/* 2. Feedback Alert Banner */}
      {feedback.text && (
        <div
          className={`eco-cms-alert-banner ${
            feedback.type === 'error' ? 'alert-danger' : 'alert-success'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertTriangle size={18} className="text-red-600 flex-shrink-0" />
            ) : (
              <CheckCircle size={18} className="text-green-600 flex-shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', text: '' })}
            className="text-xs opacity-70 hover:opacity-100 font-semibold cursor-pointer border-none bg-transparent"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3. Full-Page Incoming Registration & Admin Inbox Notifications */}
      <section
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          overflow: 'hidden',
          marginBottom: '1.5rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div
          className="eco-card-header-bar"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}
        >
          <h3 className="eco-card-header-title">
            <Inbox size={18} className="text-emerald-700" />
            <span>Incoming Admin Alerts &amp; New Registrations</span>
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {unreadInboxCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllInboxRead}
                className="eco-cms-btn-secondary"
                style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem' }}
              >
                <Check size={13} />
                <span>Mark All Read</span>
              </button>
            )}
            <span
              style={{
                background: unreadInboxCount > 0 ? '#dcfce7' : '#f1f5f9',
                color: unreadInboxCount > 0 ? '#065f46' : '#475569',
                borderRadius: '9999px',
                padding: '0.2rem 0.7rem',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              {unreadInboxCount} Unread
            </span>
          </div>
        </div>

        <div style={{ padding: '1rem 1.25rem' }}>
          {loading ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
              <RefreshCw size={20} className="animate-spin inline mr-2 text-emerald-700" />
              Loading live inbox notifications...
            </div>
          ) : inbox.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
              No incoming registration or admin notifications yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {inbox.map((notif) => (
                <div
                  key={notif._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                    padding: '0.95rem 1.15rem',
                    borderRadius: '12px',
                    border: '1px solid',
                    borderColor: notif.isRead ? '#e2e8f0' : '#86efac',
                    background: notif.isRead ? '#ffffff' : '#f0fdf4',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1, minWidth: '240px' }}>
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: notif.isRead ? '#cbd5e1' : '#059669',
                        marginTop: '6px',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>
                        {notif.title}
                      </div>
                      <div style={{ fontSize: '0.83rem', color: '#475569', marginTop: '3px', lineHeight: 1.45 }}>
                        {notif.message}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '5px' }}>
                        {new Date(notif.createdAt).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {!notif.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkInboxRead(notif, null)}
                        style={{
                          background: '#ffffff',
                          color: '#065f46',
                          border: '1px solid #a7f3d0',
                          borderRadius: '8px',
                          padding: '0.4rem 0.75rem',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Mark Read
                      </button>
                    )}
                    {(() => {
                      const action = getNotificationAction(notif);
                      return action ? (
                        <button
                          type="button"
                          onClick={() => handleMarkInboxRead(notif, action.path)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            background: '#059669',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '0.42rem 0.85rem',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <span>{action.label}</span>
                          <ArrowRight size={13} />
                        </button>
                      ) : null;
                    })()}
                    <button
                      type="button"
                      onClick={() => handleDeleteInboxNotif(notif._id)}
                      className="eco-btn-delete-card"
                      title="Delete notification"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default AdminNotifications;
