import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import API from '../../services/api';
import { useRealtimeRefresh } from '../../context/SocketContext';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Video,
  MapPin,
  X,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Search,
  Filter,
  Users,
  ShieldCheck,
  ExternalLink,
  ArrowLeft,
  Edit2,
  Save,
} from 'lucide-react';

const AdminMeetings = () => {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewingMeeting, setViewingMeeting] = useState(null);
  const [editingMeeting, setEditingMeeting] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');

  const [formData, setFormData] = useState({
    title: '',
    meetingType: 'Executive Committee',
    agenda: '',
    date: '',
    time: '05:30 PM - 07:00 PM',
    location: 'NGO Central Secretariat, Bund Road, Rajahmundry',
    isVirtual: false,
    meetingLink: '',
    targetAudience: 'All Members',
  });

  const [editFormData, setEditFormData] = useState({
    title: '',
    meetingType: 'Executive Committee',
    agenda: '',
    date: '',
    time: '05:30 PM - 07:00 PM',
    location: '',
    isVirtual: false,
    meetingLink: '',
    targetAudience: 'All Members',
    status: 'Scheduled',
  });

  const fetchMeetings = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await API.get('/admin/meetings');
      setMeetings(data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: 'Failed to load meetings from database.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  useRealtimeRefresh('meetings', () => fetchMeetings(true));

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await API.post('/admin/meetings', formData);
      setFeedback({ type: 'success', text: `Meeting "${formData.title}" scheduled successfully!` });
      setShowAddModal(false);
      setFormData({
        title: '',
        meetingType: 'Executive Committee',
        agenda: '',
        date: '',
        time: '05:30 PM - 07:00 PM',
        location: 'NGO Central Secretariat, Bund Road, Rajahmundry',
        isVirtual: false,
        meetingLink: '',
        targetAudience: 'All Members',
      });
      fetchMeetings();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Error scheduling meeting',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditMeeting = (meeting) => {
    setViewingMeeting(null);
    setEditingMeeting(meeting);
    let formattedDate = '';
    try {
      if (meeting.date) {
        formattedDate = new Date(meeting.date).toISOString().split('T')[0];
      }
    } catch {
      formattedDate = '';
    }
    setEditFormData({
      title: meeting.title || '',
      meetingType: meeting.meetingType || 'Executive Committee',
      agenda: meeting.agenda || '',
      date: formattedDate,
      time: meeting.time || '05:30 PM - 07:00 PM',
      location: meeting.location || 'NGO Central Secretariat, Bund Road, Rajahmundry',
      isVirtual: Boolean(meeting.isVirtual),
      meetingLink: meeting.meetingLink || '',
      targetAudience: meeting.targetAudience || 'All Members',
      status: meeting.status || 'Scheduled',
    });
  };

  const handleUpdateMeeting = async (e) => {
    e.preventDefault();
    if (!editingMeeting?._id) return;
    setSubmitting(true);
    try {
      const { data: updated } = await API.patch(`/admin/meetings/${editingMeeting._id}`, editFormData);
      setFeedback({ type: 'success', text: `Meeting "${updated.title || editFormData.title}" updated successfully!` });
      setEditingMeeting(null);
      fetchMeetings(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Error updating meeting details',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await API.delete(`/admin/meetings/${deleteTarget.id}`);
      setFeedback({ type: 'success', text: `Meeting "${deleteTarget.title}" removed successfully.` });
      setDeleteTarget(null);
      fetchMeetings();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Failed to remove meeting from database.' });
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMeetings = meetings.filter((m) => {
    const matchesSearch =
      !search ||
      m.title?.toLowerCase().includes(search.toLowerCase()) ||
      m.agenda?.toLowerCase().includes(search.toLowerCase()) ||
      m.location?.toLowerCase().includes(search.toLowerCase());

    const matchesType = filterType === 'All' || m.meetingType === filterType;

    return matchesSearch && matchesType;
  });

  const resetFilters = () => {
    setSearch('');
    setFilterType('All');
  };

  const hasActiveFilters = search !== '' || filterType !== 'All';

  // Dynamic counts
  const totalCount = meetings.length;
  const execCount = meetings.filter((m) => m.meetingType === 'Executive Committee').length;
  const generalCount = meetings.filter(
    (m) => m.meetingType === 'General Body' || m.meetingType === 'Annual General Meeting'
  ).length;
  const virtualCount = meetings.filter((m) => m.isVirtual).length;

  if (deleteTarget) {
    return (
      <div className="ref-members-page">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="ref-btn-enroll"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              padding: '0.55rem 1.15rem',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
          >
            <ArrowLeft size={16} />
            <span>Return to Meetings</span>
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
            Meetings &bull; Confirm Removal
          </span>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #fecaca', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '1.4rem 1.75rem', borderBottom: '1px solid #fee2e2', background: '#fef2f2', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <AlertTriangle size={22} className="text-red-600" />
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#991b1b' }}>
              Remove Scheduled Meeting
            </h3>
          </div>
          <div style={{ padding: '1.75rem' }}>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.95rem', color: '#334155', lineHeight: 1.6 }}>
              Are you sure you want to permanently remove the meeting <strong className="text-slate-900">{deleteTarget.title}</strong>?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="ref-modal-btn-cancel"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="ref-btn-delete-confirm"
                disabled={submitting}
              >
                {submitting ? 'Removing...' : 'Delete Meeting'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewingMeeting) {
    const meetingDate = new Date(viewingMeeting.date);
    const isUpcoming = meetingDate >= new Date();
    const statusLabel =
      viewingMeeting.status === 'Cancelled'
        ? 'Cancelled'
        : viewingMeeting.status === 'Completed' || !isUpcoming
        ? 'Concluded'
        : 'Scheduled';

    return (
      <div className="ref-members-page">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => setViewingMeeting(null)}
            className="ref-btn-enroll"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              padding: '0.55rem 1.15rem',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
          >
            <ArrowLeft size={16} />
            <span>Return to Meetings</span>
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
            Meetings &bull; Full Session Details
          </span>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '18px',
            overflow: 'hidden',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1.75rem 2rem',
              borderBottom: '1px solid #e2e8f0',
              background: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '1.25rem',
            }}
          >
            <div style={{ flex: '1 1 320px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                <span className="eco-tier-pill eco-tier-patron">{viewingMeeting.meetingType}</span>
                <span className="eco-id-tag">{viewingMeeting.targetAudience}</span>
                <span className={`eco-status-pill ${statusLabel === 'Scheduled' ? 'status-active' : 'status-suspended'}`}>
                  <span className="status-dot-indicator"></span>
                  {statusLabel}
                </span>
              </div>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}>
                {viewingMeeting.title}
              </h2>
              {viewingMeeting.createdBy?.name && (
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
                  Scheduled by <strong style={{ color: '#334155' }}>{viewingMeeting.createdBy.name}</strong>
                  {viewingMeeting.createdBy.designation ? ` (${viewingMeeting.createdBy.designation})` : ''}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => openEditMeeting(viewingMeeting)}
                className="eco-cms-btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <Edit2 size={14} />
                <span>Edit Meeting</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = { id: viewingMeeting._id, title: viewingMeeting.title };
                  setViewingMeeting(null);
                  setDeleteTarget(target);
                }}
                className="eco-btn-delete-card"
                style={{ padding: '0.58rem 0.95rem' }}
              >
                <Trash2 size={14} />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Body */}
          <div style={{ padding: '1.75rem 2rem', display: 'grid', gap: '1.5rem' }}>
            {/* Key Details Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div style={{ padding: '1.1rem 1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  Date &amp; Timing
                </div>
                <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem' }}>
                  <Calendar size={15} className="text-emerald-700" />
                  <span>{meetingDate.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}</span>
                </div>
                <div style={{ fontSize: '0.86rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Clock size={14} className="text-amber-600" />
                  <span>{viewingMeeting.time}</span>
                </div>
              </div>

              <div style={{ padding: '1.1rem 1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  Session Mode &amp; Location
                </div>
                <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  {viewingMeeting.isVirtual ? <Video size={15} className="text-purple-600" /> : <MapPin size={15} className="text-blue-600" />}
                  <span>{viewingMeeting.isVirtual ? 'Online Virtual Session' : 'In-Person Meeting'}</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.3rem', lineHeight: 1.45 }}>
                  {viewingMeeting.location}
                </div>
              </div>

              <div style={{ padding: '1.1rem 1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  Audience &amp; Governance
                </div>
                <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem' }}>
                  <Users size={15} className="text-emerald-700" />
                  <span>{viewingMeeting.targetAudience}</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={14} className="text-emerald-700" />
                  <span>{viewingMeeting.meetingType}</span>
                </div>
              </div>
            </div>

            {/* Agenda Panel */}
            <div style={{ padding: '1.25rem 1.4rem', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#ffffff' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#064e3b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.6rem' }}>
                Agenda &amp; Discussion Points
              </div>
              <p style={{ margin: 0, fontSize: '0.95rem', color: '#1e293b', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {viewingMeeting.agenda}
              </p>
            </div>

            {/* Virtual Meeting CTA if present */}
            {viewingMeeting.meetingLink && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <a
                  href={viewingMeeting.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="eco-cms-btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', textDecoration: 'none' }}
                >
                  <ExternalLink size={15} />
                  <span>Join Virtual Meeting</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (editingMeeting) {
    return (
      <div className="ref-members-page">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => setEditingMeeting(null)}
            className="ref-btn-enroll"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              padding: '0.55rem 1.15rem',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
          >
            <ArrowLeft size={16} />
            <span>Return to Meetings</span>
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
            Meetings &bull; Edit Meeting Details
          </span>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '1.4rem 1.75rem', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#064e3b' }}>
              Edit Meeting Details
            </h3>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              Update the schedule, agenda, venue/link, or status for &ldquo;{editingMeeting.title}&rdquo;.
            </p>
          </div>

          <form onSubmit={handleUpdateMeeting} className="eco-modal-form" style={{ padding: '1.75rem' }}>
            <div className="eco-form-field">
              <label className="eco-field-label">Meeting Title *</label>
              <input
                type="text"
                required
                value={editFormData.title}
                onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                className="eco-field-input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="eco-form-field">
                <label className="eco-field-label">Meeting Type</label>
                <select
                  value={editFormData.meetingType}
                  onChange={(e) => setEditFormData({ ...editFormData, meetingType: e.target.value })}
                  className="eco-field-select"
                >
                  <option value="Executive Committee">Executive Committee</option>
                  <option value="General Body">General Body</option>
                  <option value="Annual General Meeting">Annual General Meeting</option>
                  <option value="Volunteer Briefing">Volunteer Briefing</option>
                </select>
              </div>

              <div className="eco-form-field">
                <label className="eco-field-label">Target Audience</label>
                <select
                  value={editFormData.targetAudience}
                  onChange={(e) => setEditFormData({ ...editFormData, targetAudience: e.target.value })}
                  className="eco-field-select"
                >
                  <option value="All Members">All Members</option>
                  <option value="Executive Committee Only">Executive Committee Only</option>
                  <option value="Volunteers Only">Volunteers Only</option>
                  <option value="Life Members">Life Members</option>
                </select>
              </div>

              <div className="eco-form-field">
                <label className="eco-field-label">Status</label>
                <select
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  className="eco-field-select"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="eco-form-field">
                <label className="eco-field-label">Date *</label>
                <input
                  type="date"
                  required
                  value={editFormData.date}
                  onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                  className="eco-field-input"
                />
              </div>

              <div className="eco-form-field">
                <label className="eco-field-label">Timing *</label>
                <input
                  type="text"
                  required
                  value={editFormData.time}
                  onChange={(e) => setEditFormData({ ...editFormData, time: e.target.value })}
                  className="eco-field-input"
                />
              </div>
            </div>

            <div className="eco-form-field">
              <label className="eco-field-label">Meeting Mode *</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setEditFormData({
                      ...editFormData,
                      isVirtual: false,
                      meetingLink: '',
                      location:
                        editFormData.location === 'Online Video Conference'
                          ? 'NGO Central Secretariat, Bund Road, Rajahmundry'
                          : editFormData.location,
                    })
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    border: !editFormData.isVirtual ? '2px solid #063b2c' : '1px solid #e2e8f0',
                    background: !editFormData.isVirtual ? '#f0fdf4' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <MapPin size={18} style={{ color: !editFormData.isVirtual ? '#063b2c' : '#64748b', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>Offline Meeting</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>In-person at a physical venue</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setEditFormData({
                      ...editFormData,
                      isVirtual: true,
                      location: 'Online Video Conference',
                    })
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    border: editFormData.isVirtual ? '2px solid #063b2c' : '1px solid #e2e8f0',
                    background: editFormData.isVirtual ? '#f0fdf4' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Video size={18} style={{ color: editFormData.isVirtual ? '#063b2c' : '#64748b', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>Online Meeting</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Virtual session with meeting link</div>
                  </div>
                </button>
              </div>
            </div>

            {!editFormData.isVirtual ? (
              <div className="eco-form-field">
                <label className="eco-field-label">Venue / Physical Location *</label>
                <input
                  type="text"
                  required
                  value={editFormData.location}
                  onChange={(e) => setEditFormData({ ...editFormData, location: e.target.value })}
                  className="eco-field-input"
                />
              </div>
            ) : (
              <div className="eco-form-field">
                <label className="eco-field-label">Online Meeting Link *</label>
                <input
                  type="url"
                  required
                  value={editFormData.meetingLink}
                  onChange={(e) => setEditFormData({ ...editFormData, meetingLink: e.target.value })}
                  className="eco-field-input"
                />
              </div>
            )}

            <div className="eco-form-field">
              <label className="eco-field-label">Key Agenda Points *</label>
              <textarea
                rows="3"
                required
                value={editFormData.agenda}
                onChange={(e) => setEditFormData({ ...editFormData, agenda: e.target.value })}
                className="eco-field-textarea"
              ></textarea>
            </div>

            <div className="eco-modal-footer">
              <button
                type="button"
                onClick={() => setEditingMeeting(null)}
                className="eco-modal-btn-cancel"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="eco-cms-btn-primary"
              >
                <Save size={15} />
                <span>{submitting ? 'Saving Changes...' : 'Save Meeting Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (showAddModal) {
    return (
      <div className="ref-members-page">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => setShowAddModal(false)}
            className="ref-btn-enroll"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              padding: '0.55rem 1.15rem',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
          >
            <ArrowLeft size={16} />
            <span>Return to Meetings</span>
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
            Meetings &bull; Schedule New Session
          </span>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '1.5rem 1.75rem', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
              Schedule New Meeting
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              Plan executive discussions, volunteer briefings, and general body sessions.
            </p>
          </div>

          <form onSubmit={handleCreateMeeting}>
            <div style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div className="eco-form-field">
                <label className="eco-field-label">Meeting Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Monthly Executive Committee Meeting"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="eco-field-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="eco-form-field">
                  <label className="eco-field-label">Meeting Category</label>
                  <select
                    value={formData.meetingType}
                    onChange={(e) => setFormData({ ...formData, meetingType: e.target.value })}
                    className="eco-field-select"
                  >
                    <option value="Executive Committee">Executive Committee</option>
                    <option value="General Body">General Body</option>
                    <option value="Volunteer Briefing">Volunteer Briefing</option>
                    <option value="Annual General Meeting">Annual General Meeting</option>
                  </select>
                </div>

                <div className="eco-form-field">
                  <label className="eco-field-label">Target Audience</label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                    className="eco-field-select"
                  >
                    <option value="All Members">All Members</option>
                    <option value="Executive Committee Only">Executive Committee Only</option>
                    <option value="Volunteers Only">Volunteers Only</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="eco-form-field">
                  <label className="eco-field-label">Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="eco-field-input"
                  />
                </div>

                <div className="eco-form-field">
                  <label className="eco-field-label">Timing *</label>
                  <input
                    type="text"
                    required
                    placeholder="05:30 PM - 07:00 PM"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="eco-field-input"
                  />
                </div>
              </div>

              {/* Meeting Mode: Offline vs Online */}
              <div className="eco-form-field">
                <label className="eco-field-label">Meeting Mode *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        isVirtual: false,
                        meetingLink: '',
                        location:
                          formData.location === 'Online Video Conference'
                            ? 'NGO Central Secretariat, Bund Road, Rajahmundry'
                            : formData.location,
                      })
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.85rem 1rem',
                      borderRadius: '12px',
                      border: !formData.isVirtual ? '2px solid #063b2c' : '1px solid #e2e8f0',
                      background: !formData.isVirtual ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <MapPin size={18} style={{ color: !formData.isVirtual ? '#063b2c' : '#64748b', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                        Offline Meeting
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        In-person at a physical venue
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        isVirtual: true,
                        location: 'Online Video Conference',
                      })
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.85rem 1rem',
                      borderRadius: '12px',
                      border: formData.isVirtual ? '2px solid #063b2c' : '1px solid #e2e8f0',
                      background: formData.isVirtual ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Video size={18} style={{ color: formData.isVirtual ? '#063b2c' : '#64748b', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                        Online Meeting
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Virtual session with meeting link
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {!formData.isVirtual ? (
                <div className="eco-form-field">
                  <label className="eco-field-label">Venue / Physical Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="NGO Central Secretariat, Bund Road, Rajahmundry"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="eco-field-input"
                  />
                </div>
              ) : (
                <div className="eco-form-field">
                  <label className="eco-field-label">Online Meeting Link *</label>
                  <input
                    type="url"
                    required
                    placeholder="Paste meeting link (e.g. https://meet.google.com/xyz or Zoom link)"
                    value={formData.meetingLink}
                    onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                    className="eco-field-input"
                  />
                </div>
              )}

              <div className="eco-form-field">
                <label className="eco-field-label">Key Agenda Points *</label>
                <textarea
                  rows="3"
                  required
                  placeholder="1. Action item review  2. Waste management budget  3. Upcoming river cleaning drive..."
                  value={formData.agenda}
                  onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
                  className="eco-field-textarea"
                ></textarea>
              </div>
            </div>

            <div style={{ padding: '1.15rem 1.75rem', borderTop: '1px solid #f1f5f9', background: '#f8fafc', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="eco-cms-btn-secondary"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="eco-cms-btn-primary"
              >
                {submitting ? 'Scheduling...' : 'Save & Schedule'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="eco-cms-page">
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
          <Clock size={18} style={{ color: '#047857', flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 500, color: '#475569', lineHeight: 1.45 }}>
            Schedule executive committee meetings, volunteer briefings, and general body sessions for the NGO.
          </p>
        </div>

        <div className="eco-cms-header-actions">
          <button
            onClick={() => setShowAddModal(true)}
            className="eco-cms-btn-primary"
          >
            <Plus size={16} />
            <span>Schedule Meeting</span>
          </button>
        </div>
      </div>

      {/* 3. Feedback Banner */}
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
            onClick={() => setFeedback({ type: '', text: '' })}
            className="text-xs opacity-70 hover:opacity-100 font-semibold cursor-pointer border-none bg-transparent"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4. Four Pastel Metric KPI Cards */}
      <section className="eco-kpi-4-strip">
        <div className="eco-stat-card eco-stat-blue">
          <div className="eco-stat-icon-bubble bg-blue-bubble">
            <Clock size={20} className="text-blue-icon" />
          </div>
          <div className="eco-stat-details">
            <span className="eco-stat-label">Total Meetings</span>
            <div className="eco-stat-number">{totalCount}</div>
            <span className="eco-stat-trend text-blue-icon">Scheduled Sessions</span>
          </div>
        </div>

        <div className="eco-stat-card eco-stat-green">
          <div className="eco-stat-icon-bubble bg-green-bubble">
            <ShieldCheck size={20} className="text-green-icon" />
          </div>
          <div className="eco-stat-details">
            <span className="eco-stat-label">Executive Committee</span>
            <div className="eco-stat-number">{execCount}</div>
            <span className="eco-stat-trend text-trend-green">Governance</span>
          </div>
        </div>

        <div className="eco-stat-card eco-stat-orange">
          <div className="eco-stat-icon-bubble bg-orange-bubble">
            <Users size={20} className="text-orange-icon" />
          </div>
          <div className="eco-stat-details">
            <span className="eco-stat-label">General Body</span>
            <div className="eco-stat-number">{generalCount}</div>
            <span className="eco-stat-trend text-orange-icon">All Members</span>
          </div>
        </div>

        <div className="eco-stat-card eco-stat-purple">
          <div className="eco-stat-icon-bubble bg-purple-bubble">
            <Video size={20} className="text-purple-icon" />
          </div>
          <div className="eco-stat-details">
            <span className="eco-stat-label">Virtual Sessions</span>
            <div className="eco-stat-number">{virtualCount}</div>
            <span className="eco-stat-trend text-purple-icon">Online Meets</span>
          </div>
        </div>
      </section>

      {/* 5. Filter & Search Bar */}
      <section className="eco-events-filter-bar">
        <div className="eco-filter-left">
          <div className="eco-search-bar">
            <Search size={16} className="eco-search-icon" />
            <input
              type="text"
              placeholder="Search by meeting title, agenda, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="eco-search-input"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="eco-search-clear-btn"
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="eco-filter-right">
          <div className="eco-filter-group">
            <label className="eco-filter-label">
              <Filter size={12} className="inline mr-1" /> Category:
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="eco-filter-select"
            >
              <option value="All">All Categories</option>
              <option value="Executive Committee">Executive Committee</option>
              <option value="General Body">General Body</option>
              <option value="Volunteer Briefing">Volunteer Briefing</option>
              <option value="Annual General Meeting">Annual General Meeting</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="eco-reset-filters-btn"
              title="Reset all filters"
            >
              <X size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      {/* 6. Meetings Card Grid */}
      {loading ? (
        <div className="eco-table-card p-12 text-center text-muted">
          <RefreshCw size={28} className="animate-spin inline mb-3 text-emerald-700" />
          <p className="font-semibold text-slate-700">Loading scheduled meetings...</p>
        </div>
      ) : filteredMeetings.length === 0 ? (
        <div className="eco-table-card p-12 text-center text-muted">
          <Clock size={36} className="mx-auto mb-3 opacity-40 text-slate-500" />
          <p className="font-semibold text-base text-slate-700 mb-1">
            No meetings found matching your criteria.
          </p>
          <span className="text-sm text-slate-500">
            Schedule a new meeting or reset your filters.
          </span>
          <div className="mt-4 flex justify-center gap-2">
            {hasActiveFilters && (
              <button onClick={resetFilters} className="eco-reset-filters-btn">
                Reset Filters
              </button>
            )}
            <button
              onClick={() => setShowAddModal(true)}
              className="eco-cms-btn-primary"
            >
              <Plus size={15} /> Schedule Meeting
            </button>
          </div>
        </div>
      ) : (
        <div className="eco-events-grid">
          {filteredMeetings.map((m) => {
            const meetingDate = new Date(m.date);
            const isUpcoming = meetingDate >= new Date();

            return (
              <div
                key={m._id}
                className="eco-event-card"
                onClick={() => setViewingMeeting(m)}
                style={{ cursor: 'pointer' }}
                title="Click to view full meeting details"
              >
                <div>
                  <div className="eco-event-card-header">
                    <span className="eco-tier-pill eco-tier-patron">
                      {m.meetingType}
                    </span>
                    <span className="eco-id-tag">
                      {m.targetAudience}
                    </span>
                  </div>

                  <h3 className="eco-event-title">{m.title}</h3>
                  <p className="eco-event-desc">
                    <strong>Agenda:</strong> {m.agenda}
                  </p>

                  <div className="eco-event-meta-box">
                    <div className="eco-meta-row">
                      <Calendar size={14} className="eco-meta-icon text-emerald-700" />
                      <span>
                        {meetingDate.toLocaleDateString('en-IN', {
                          weekday: 'short',
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="eco-meta-row">
                      <Clock size={14} className="eco-meta-icon text-amber-600" />
                      <span>{m.time}</span>
                    </div>

                    <div className="eco-meta-row">
                      {m.isVirtual ? (
                        <Video size={14} className="eco-meta-icon text-purple-600" />
                      ) : (
                        <MapPin size={14} className="eco-meta-icon text-blue-600" />
                      )}
                      <span>{m.location}</span>
                    </div>

                    {m.meetingLink && (
                      <div className="eco-meta-row">
                        <ExternalLink size={14} className="eco-meta-icon text-blue-600" />
                        <a
                          href={m.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-blue-700 font-semibold underline text-xs"
                        >
                          Join Virtual Meeting
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="eco-event-card-footer">
                  <span
                    className={`eco-status-pill ${
                      m.status === 'Cancelled'
                        ? 'status-suspended'
                        : m.status === 'Completed' || !isUpcoming
                        ? 'status-suspended'
                        : 'status-active'
                    }`}
                  >
                    <span className="status-dot-indicator"></span>
                    {m.status === 'Cancelled'
                      ? 'Cancelled'
                      : m.status === 'Completed' || !isUpcoming
                      ? 'Concluded'
                      : 'Scheduled'}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditMeeting(m);
                      }}
                      className="ref-btn-action"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.4rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        background: '#ffffff',
                        color: '#0f172a',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                      title="Edit this meeting"
                    >
                      <Edit2 size={13} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget({ id: m._id, title: m.title });
                      }}
                      className="eco-btn-delete-card"
                      title="Delete this meeting"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default AdminMeetings;
