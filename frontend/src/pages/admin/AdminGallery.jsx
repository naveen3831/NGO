import React, { useState, useEffect, useMemo, useCallback } from 'react';
import API from '../../services/api';
import { useRealtimeRefresh } from '../../context/SocketContext';
import { uploadImageToCloud, enhanceCloudinaryUrl } from '../../utils/imageUtils';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  MapPin,
  AlertTriangle,
  ArrowLeft,
  Pencil,
  Eye,
  Search,
  Calendar,
  X,
  Save,
} from 'lucide-react';

const GALLERY_CATEGORIES = ['River Cleaning', 'Plantation', 'Awareness', 'Events'];

const EMPTY_FORM = {
  title: '',
  category: 'River Cleaning',
  location: 'Godavari Riverfront, Rajahmundry',
  dateLabel: '',
  caption: '',
  imageUrl: '',
};

const AdminGallery = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Read filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  // View / Edit / Delete modal states
  const [viewTarget, setViewTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [uploadingEditImage, setUploadingEditImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadGallery = useCallback(async () => {
    try {
      const res = await API.get('/admin/gallery');
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load gallery:', err);
      setFeedback({ type: 'error', text: 'Failed to load gallery photos.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  useRealtimeRefresh('gallery', loadGallery);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      const hay = `${item.title || ''} ${item.location || ''} ${item.category || ''} ${item.caption || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, categoryFilter, searchQuery]);

  const handleUploadImage = async (file, targetSetter, loadingSetter) => {
    if (!file) return;
    loadingSetter(true);
    setFeedback({ type: '', text: '' });
    try {
      const uploaded = await uploadImageToCloud(file, 'gallery', '/admin/upload');
      targetSetter((prev) => ({ ...prev, imageUrl: uploaded.url }));
      setFeedback({ type: 'success', text: 'Photo uploaded to Cloudinary! Save changes to persist to MongoDB.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to upload image to Cloudinary.',
      });
    } finally {
      loadingSetter(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.imageUrl.trim()) {
      setFeedback({ type: 'error', text: 'Please provide both a photo title and image.' });
      return;
    }
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      await API.post('/admin/gallery', form);
      setForm(EMPTY_FORM);
      setShowCreateForm(false);
      setFeedback({ type: 'success', text: 'Gallery photo published successfully!' });
      await loadGallery();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to publish photo.' });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (item) => {
    setEditTarget(item);
    setEditForm({
      title: item.title || '',
      category: item.category || 'River Cleaning',
      location: item.location || '',
      dateLabel: item.dateLabel || '',
      caption: item.caption || '',
      imageUrl: item.imageUrl || '',
    });
    setViewTarget(null);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editForm.title.trim() || !editForm.imageUrl.trim()) {
      setFeedback({ type: 'error', text: 'Photo title and image are required.' });
      return;
    }
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const { data: updated } = await API.put(`/admin/gallery/${editTarget._id}`, editForm);
      setItems((prev) => prev.map((it) => (it._id === editTarget._id ? updated : it)));
      setEditTarget(null);
      setFeedback({ type: 'success', text: `Gallery photo "${updated.title}" updated successfully!` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to update photo.' });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      await API.delete(`/admin/gallery/${deleteTarget._id}`);
      setItems((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setFeedback({ type: 'success', text: `Photo "${deleteTarget.title}" removed from gallery.` });
      setDeleteTarget(null);
      if (viewTarget?._id === deleteTarget._id) setViewTarget(null);
    } catch {
      setFeedback({ type: 'error', text: 'Failed to delete photo.' });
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
            <span>Back to Gallery</span>
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Gallery &bull; Confirm Removal</span>
        </div>

        <div className="clean-content-box" style={{ border: '1px solid #fecaca', maxWidth: '580px' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#dc2626', marginTop: 0 }}>
            <AlertTriangle size={20} /> Remove Gallery Photo
          </h3>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', margin: '0.85rem 0 1.25rem', flexWrap: 'wrap' }}>
            {deleteTarget.imageUrl && (
              <img
                src={enhanceCloudinaryUrl(deleteTarget.imageUrl, 360)}
                alt={deleteTarget.title}
                style={{ width: '110px', height: '74px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #e2e8f0' }}
              />
            )}
            <p style={{ color: '#334155', fontSize: '0.92rem', margin: 0, flex: 1 }}>
              Are you sure you want to permanently delete <strong>{deleteTarget.title}</strong> from MongoDB and Cloudinary?
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setDeleteTarget(null)} className="ref-modal-btn-cancel" disabled={submitting}>
              Cancel
            </button>
            <button type="button" onClick={confirmDelete} className="ref-btn-delete-confirm" disabled={submitting}>
              {submitting ? 'Deleting...' : 'Delete Photo'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (viewTarget) {
    return (
      <div style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => setViewTarget(null)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.55rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            &larr; Return to Gallery
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
            Gallery &bull; Photo Details
          </span>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
        >
          <img
            src={enhanceCloudinaryUrl(viewTarget.imageUrl, 1200)}
            alt={viewTarget.title}
            style={{ width: '100%', maxHeight: '460px', objectFit: 'cover', display: 'block', background: '#f1f5f9' }}
          />
          <div style={{ padding: '1.5rem 1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#047857', background: '#ecfdf5', padding: '4px 12px', borderRadius: '999px' }}>
                {viewTarget.category}
              </span>
              {viewTarget.dateLabel && (
                <span style={{ fontSize: '0.84rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Calendar size={14} /> {viewTarget.dateLabel}
                </span>
              )}
            </div>
            <h2 style={{ margin: '0.25rem 0 0.5rem', fontSize: '1.35rem', fontWeight: 700, color: '#0f172a' }}>{viewTarget.title}</h2>
            <p style={{ margin: '0 0 0.85rem', fontSize: '0.9rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={15} /> {viewTarget.location || 'Godavari Riverfront'}
            </p>
            {viewTarget.caption && (
              <p style={{ margin: '0 0 1.25rem', fontSize: '0.95rem', color: '#334155', lineHeight: 1.6 }}>{viewTarget.caption}</p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
              <button type="button" onClick={() => setViewTarget(null)} className="ref-modal-btn-cancel">Close</button>
              <button
                type="button"
                onClick={() => {
                  const target = viewTarget;
                  setViewTarget(null);
                  openEditModal(target);
                }}
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Pencil size={14} /> Edit Photo
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showCreateForm) {
    return (
      <div style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => {
              setShowCreateForm(false);
              setForm(EMPTY_FORM);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.55rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            &larr; Return to Gallery
          </button>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
            Gallery &bull; Add New Photo
          </span>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
          }}
        >
          <div style={{ padding: '1.5rem 1.75rem', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
              Add Gallery Photo
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              Publish a new photo to the NGO gallery stored on Cloudinary &amp; MongoDB.
            </p>
          </div>

          <form
            onSubmit={handleCreate}
            style={{
              padding: '1.75rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.9rem',
            }}
          >
            <input
              type="text"
              required
              placeholder="Photo Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            >
              {GALLERY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="text"
              placeholder="Date Label (e.g. November 2026)"
              value={form.dateLabel}
              onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="url"
              placeholder="Image URL (or upload file below)"
              value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <input
              type="file"
              accept="image/*"
              disabled={uploadingImage}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                handleUploadImage(file, setForm, setUploadingImage);
              }}
              style={{ padding: '0.45rem' }}
            />
            <input
              type="text"
              placeholder="Short caption (optional)"
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
              style={{ padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', gridColumn: '1 / -1' }}
            />
            {form.imageUrl && (
              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <img
                  src={enhanceCloudinaryUrl(form.imageUrl, 360)}
                  alt="Upload preview"
                  style={{ width: '96px', height: '64px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <span style={{ fontSize: '0.8rem', color: '#047857', fontWeight: 600 }}>Ready to publish</span>
              </div>
            )}
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setForm(EMPTY_FORM);
                }}
                className="ref-modal-btn-cancel"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting || uploadingImage} className="btn btn-primary">
                {uploadingImage ? 'Uploading Image...' : submitting ? 'Saving...' : 'Publish Photo'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem' }}>
      {feedback.text && (
        <div className={`ref-alert-banner ${feedback.type === 'error' ? 'ref-alert-error' : ''}`} style={{ marginBottom: '1rem' }}>
          <div className="ref-alert-left"><span>{feedback.text}</span></div>
          <button type="button" onClick={() => setFeedback({ type: '', text: '' })} className="ref-alert-dismiss">Dismiss &times;</button>
        </div>
      )}

      {/* Top Toolbar Card */}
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
          <ImageIcon size={18} style={{ color: '#047857', flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 500, color: '#475569', lineHeight: 1.45 }}>
            Create, preview, edit, and remove NGO gallery photos ({items.length} total).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="btn btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          {showCreateForm ? <X size={16} /> : <Plus size={16} />}
          <span>{showCreateForm ? 'Close Form' : 'Add Gallery Photo'}</span>
        </button>
      </div>

      {/* Gallery Grid Card */}
      <div className="clean-content-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1.15rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {['All', ...GALLERY_CATEGORIES].map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    padding: '0.38rem 0.85rem',
                    borderRadius: '9999px',
                    border: active ? '1px solid #047857' : '1px solid #e2e8f0',
                    background: active ? '#047857' : '#f8fafc',
                    color: active ? '#ffffff' : '#334155',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div style={{ position: 'relative', minWidth: '220px', flex: '0 1 280px' }}>
            <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or location..."
              style={{
                width: '100%',
                padding: '0.48rem 0.75rem 0.48rem 2.15rem',
                borderRadius: '9999px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {loading ? (
          <p>Loading gallery...</p>
        ) : filteredItems.length === 0 ? (
          <p style={{ color: '#64748b', margin: '1rem 0' }}>
            {items.length === 0
              ? 'No gallery photos stored yet. Click "Add Gallery Photo" to publish one.'
              : 'No photos match your current filter or search.'}
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: '1rem' }}>
            {filteredItems.map((item) => (
              <div
                key={item._id}
                onClick={() => setViewTarget(item)}
                title="Click to view full details"
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  background: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                }}
              >
                <div style={{ position: 'relative', height: '160px', background: '#f1f5f9' }}>
                  <img
                    src={enhanceCloudinaryUrl(item.imageUrl, 700)}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    loading="lazy"
                  />
                </div>
                <div style={{ padding: '0.9rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#006B3C', background: '#E8F5E9', padding: '2px 8px', borderRadius: '999px' }}>
                      {item.category}
                    </span>
                    {item.dateLabel && (
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{item.dateLabel}</span>
                    )}
                  </div>
                  <h4 style={{ margin: '0.5rem 0 0.25rem', fontSize: '0.95rem', color: '#0f172a' }}>{item.title}</h4>
                  <p style={{ margin: '0 0 0.85rem', fontSize: '0.8rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={12} style={{ flexShrink: 0 }} /> {item.location || 'Godavari Riverfront'}
                  </p>

                  <div
                    style={{ marginTop: 'auto', display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      style={{
                        flex: 1,
                        background: '#ecfdf5',
                        color: '#047857',
                        border: 'none',
                        borderRadius: '7px',
                        padding: '0.4rem 0.55rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                      }}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      style={{
                        background: '#fee2e2',
                        color: '#dc2626',
                        border: 'none',
                        borderRadius: '7px',
                        padding: '0.4rem 0.55rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                      }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editTarget && (
        <div
          onClick={() => setEditTarget(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.72)',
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
              borderRadius: '18px',
              maxWidth: '600px',
              width: '100%',
              padding: '1.4rem',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 24px 50px rgba(0, 0, 0, 0.28)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#064e3b', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Pencil size={18} /> Edit Gallery Photo
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdate} style={{ display: 'grid', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Title *</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Category</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  >
                    {GALLERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Date Label</label>
                  <input
                    type="text"
                    value={editForm.dateLabel}
                    onChange={(e) => setEditForm({ ...editForm, dateLabel: e.target.value })}
                    placeholder="e.g. October 2026"
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Location</label>
                <input
                  type="text"
                  value={editForm.location}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Caption</label>
                <textarea
                  rows={2}
                  value={editForm.caption}
                  onChange={(e) => setEditForm({ ...editForm, caption: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Replace Photo (optional)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                  {editForm.imageUrl && (
                    <img
                      src={enhanceCloudinaryUrl(editForm.imageUrl, 360)}
                      alt="Preview"
                      style={{ width: '96px', height: '64px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingEditImage}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      handleUploadImage(file, setEditForm, setUploadingEditImage);
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
                <button type="button" onClick={() => setEditTarget(null)} className="ref-modal-btn-cancel" disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting || uploadingEditImage} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Save size={15} />
                  <span>{uploadingEditImage ? 'Uploading...' : submitting ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminGallery;
