import React, { useState, useEffect, useMemo, useCallback } from 'react';
import API from '../../services/api';
import { useRealtimeRefresh } from '../../context/SocketContext';
import {
  Mail,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Phone,
  Clock,
  Search,
  Eye,
  Edit2,
  X,
  Save,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';

const STATUS_OPTIONS = ['New', 'Reviewed', 'Resolved'];

const getStatusBadgeStyle = (status = 'New') => {
  if (status === 'Resolved') {
    return { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
  }
  if (status === 'Reviewed') {
    return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
  }
  return { bg: '#fffbeb', color: '#b45309', border: '#fde68a' };
};

const AdminContacts = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Filter & Search
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // View / Update Status / Delete states
  const [viewTarget, setViewTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editStatus, setEditStatus] = useState('New');
  const [editNotes, setEditNotes] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadMessages = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await API.get('/admin/contacts');
      setMessages(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load contact messages:', err);
      setFeedback({ type: 'error', text: 'Failed to load contact inquiries.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useRealtimeRefresh('contacts', () => loadMessages(true));

  const statusCounts = useMemo(() => {
    const counts = { All: messages.length, New: 0, Reviewed: 0, Resolved: 0 };
    messages.forEach((m) => {
      const st = m.status || 'New';
      if (counts[st] !== undefined) counts[st] += 1;
    });
    return counts;
  }, [messages]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      const st = m.status || 'New';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      const hay = `${m.subject || ''} ${m.name || ''} ${m.email || ''} ${m.phone || ''} ${m.message || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [messages, statusFilter, searchQuery]);

  const openUpdateModal = (msg) => {
    setEditTarget(msg);
    setEditStatus(msg.status || 'New');
    setEditNotes(msg.adminNotes || '');
    setViewTarget(null);
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const { data: updated } = await API.patch(`/admin/contacts/${editTarget._id}`, {
        status: editStatus,
        adminNotes: editNotes.trim(),
      });
      setMessages((prev) => prev.map((m) => (m._id === editTarget._id ? updated : m)));
      setEditTarget(null);
      setFeedback({
        type: 'success',
        text: updated.emailSent
          ? `Inquiry from "${updated.name}" updated to ${updated.status} and email sent to ${updated.email}.`
          : `Inquiry from "${updated.name}" updated to ${updated.status}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update inquiry status.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      await API.delete(`/admin/contacts/${deleteTarget._id}`);
      setMessages((prev) => prev.filter((m) => m._id !== deleteTarget._id));
      setFeedback({ type: 'success', text: 'Contact inquiry deleted.' });
      setDeleteTarget(null);
      if (viewTarget?._id === deleteTarget._id) setViewTarget(null);
    } catch {
      setFeedback({ type: 'error', text: 'Failed to delete inquiry.' });
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (deleteTarget) {
    return (
      <div className="ref-members-page">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="ref-btn-enroll"
            style={{ backgroundColor: '#ffffff', color: '#334155', border: '1px solid #cbd5e1', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Contact Inquiries</span>
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Contact Messages &bull; Confirm Delete</span>
        </div>

        <div className="clean-content-box" style={{ border: '1px solid #fecaca', maxWidth: '580px' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#dc2626', marginTop: 0 }}>
            <AlertTriangle size={20} /> Delete Contact Inquiry
          </h3>
          <p style={{ color: '#334155', fontSize: '0.92rem', margin: '0.75rem 0 1.25rem' }}>
            Are you sure you want to delete the inquiry <strong>{deleteTarget.subject}</strong> from <strong>{deleteTarget.name}</strong>?
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setDeleteTarget(null)} className="ref-modal-btn-cancel" disabled={submitting}>
              Cancel
            </button>
            <button type="button" onClick={confirmDelete} className="ref-btn-delete-confirm" disabled={submitting}>
              {submitting ? 'Deleting...' : 'Delete Inquiry'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ref-members-page">
      {/* 1. Compact Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '0.9rem 1.25rem',
          marginBottom: '1.25rem',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: '1 1 280px' }}>
          <Mail size={18} style={{ color: '#047857', flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 500, color: '#475569', lineHeight: 1.45 }}>
            Review public inquiries, track resolution status, and record secretariat notes.
          </p>
        </div>

        <div className="ref-header-actions">
          <button
            type="button"
            onClick={loadMessages}
            disabled={loading}
            className="eco-cms-btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. Feedback Alert */}
      {feedback.text && (
        <div className={`ref-alert-banner ${feedback.type === 'error' ? 'ref-alert-error' : ''}`} style={{ marginBottom: '1rem' }}>
          <div className="ref-alert-left">
            {feedback.type === 'error' ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback({ type: '', text: '' })} className="ref-alert-dismiss">
            Dismiss &times;
          </button>
        </div>
      )}

      {/* 3. Status Filter Tabs & Search */}
      <div className="clean-content-box" style={{ marginBottom: '1.15rem', padding: '1rem 1.2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {['All', ...STATUS_OPTIONS].map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  style={{
                    padding: '0.42rem 0.9rem',
                    borderRadius: '9999px',
                    border: active ? '1px solid #047857' : '1px solid #e2e8f0',
                    background: active ? '#047857' : '#f8fafc',
                    color: active ? '#ffffff' : '#334155',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {st} ({statusCounts[st] ?? 0})
                </button>
              );
            })}
          </div>

          <div style={{ position: 'relative', minWidth: '230px', flex: '0 1 300px' }}>
            <Search size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, subject, email..."
              style={{
                width: '100%',
                padding: '0.48rem 0.8rem 0.48rem 2.2rem',
                borderRadius: '9999px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>
      </div>

      {/* 4. Inquiries List */}
      <div className="clean-content-box">
        {loading ? (
          <p style={{ color: '#64748b', margin: '1rem 0' }}>Loading inquiries...</p>
        ) : filteredMessages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#64748b' }}>
            <MessageSquare size={28} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
            <p style={{ margin: 0, fontWeight: 600 }}>
              {messages.length === 0 ? 'No contact inquiries submitted yet.' : 'No inquiries match your current filter.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {filteredMessages.map((msg) => {
              const badge = getStatusBadgeStyle(msg.status);
              const dateStr = new Date(msg.createdAt || Date.now()).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });

              return (
                <div
                  key={msg._id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '14px',
                    padding: '1.1rem 1.25rem',
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', minWidth: 0 }}>
                      <h3 style={{ margin: 0, fontSize: '1.02rem', color: '#0f172a', fontWeight: 700 }}>{msg.subject}</h3>
                      <span
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          padding: '2px 10px',
                          borderRadius: '999px',
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                        }}
                      >
                        {msg.status || 'New'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => setViewTarget(msg)}
                        style={{
                          background: '#f1f5f9',
                          color: '#334155',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0.42rem 0.75rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                        }}
                      >
                        <Eye size={13} /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => openUpdateModal(msg)}
                        style={{
                          background: '#ecfdf5',
                          color: '#047857',
                          border: '1px solid #a7f3d0',
                          borderRadius: '8px',
                          padding: '0.42rem 0.8rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                        }}
                      >
                        <Edit2 size={13} /> Update Status
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(msg)}
                        style={{
                          background: '#fee2e2',
                          color: '#dc2626',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0.42rem 0.75rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                        }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                    <span>
                      From: <strong style={{ color: '#334155' }}>{msg.name}</strong>
                    </span>
                    <a href={`mailto:${msg.email}`} style={{ color: '#047857', textDecoration: 'none', fontWeight: 600 }}>
                      {msg.email}
                    </a>
                    {msg.phone && (
                      <a href={`tel:${msg.phone}`} style={{ color: '#475569', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px', whiteSpace: 'nowrap' }}>
                        <Phone size={12} /> {msg.phone}
                      </a>
                    )}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', whiteSpace: 'nowrap' }}>
                      <Clock size={12} /> {dateStr}
                    </span>
                  </div>

                  <p style={{ margin: 0, color: '#334155', fontSize: '0.9rem', lineHeight: 1.55 }}>{msg.message}</p>

                  {msg.adminNotes && (
                    <div
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '0.55rem 0.85rem',
                        fontSize: '0.82rem',
                        color: '#475569',
                      }}
                    >
                      <strong style={{ color: '#0f172a' }}>Admin Note:</strong> {msg.adminNotes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* View Inquiry Modal */}
      {viewTarget && (
        <div
          onClick={() => setViewTarget(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '580px',
              width: '100%',
              padding: '1.4rem',
              boxShadow: '0 24px 50px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
              <h3 style={{ margin: 0, color: '#0f172a' }}>{viewTarget.subject}</h3>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '0.85rem', display: 'grid', gap: '0.25rem' }}>
              <div><strong>Sender:</strong> {viewTarget.name}</div>
              <div><strong>Email:</strong> {viewTarget.email}</div>
              {viewTarget.phone && <div><strong>Phone:</strong> {viewTarget.phone}</div>}
              <div><strong>Status:</strong> {viewTarget.status || 'New'}</div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.9rem', color: '#1e293b', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '1rem', whiteSpace: 'pre-line' }}>
              {viewTarget.message}
            </div>
            {viewTarget.adminNotes && (
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '0.75rem 0.9rem', color: '#065f46', fontSize: '0.85rem', marginBottom: '1rem' }}>
                <strong>Admin Note:</strong> {viewTarget.adminNotes}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setViewTarget(null)} className="ref-modal-btn-cancel">Close</button>
              <button type="button" onClick={() => openUpdateModal(viewTarget)} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Edit2 size={14} /> Update Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Status & Notes Modal */}
      {editTarget && (
        <div
          onClick={() => setEditTarget(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '520px',
              width: '100%',
              padding: '1.4rem',
              boxShadow: '0 24px 50px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#064e3b', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Edit2 size={18} /> Update Inquiry Status
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveStatus} style={{ display: 'grid', gap: '0.95rem' }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 0.9rem', fontSize: '0.84rem', color: '#475569' }}>
                <strong style={{ color: '#0f172a' }}>{editTarget.subject}</strong> &bull; {editTarget.name}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                  Inquiry Status *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                  {STATUS_OPTIONS.map((st) => {
                    const active = editStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEditStatus(st)}
                        style={{
                          padding: '0.55rem',
                          borderRadius: '10px',
                          border: active ? '2px solid #047857' : '1px solid #cbd5e1',
                          background: active ? '#ecfdf5' : '#ffffff',
                          color: active ? '#047857' : '#334155',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                        }}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Admin Follow-Up Notes (optional)
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Record response summary, coordinator assigned, or follow-up notes..."
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
                <button type="button" onClick={() => setEditTarget(null)} className="ref-modal-btn-cancel" disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Save size={15} />
                  <span>{submitting ? 'Updating...' : 'Save Status'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminContacts;
