import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { useRealtimeRefresh } from '../../context/SocketContext';
import { recordAdminAction } from '../../services/auditService';
import { uploadImageToCloud, enhanceCloudinaryUrl } from '../../utils/imageUtils';
import { invalidatePublicWebsiteContent } from '../../utils/siteContentCache';
import {
  Building2,
  Target,
  Eye,
  BarChart3,
  Phone,
  Mail,
  MapPin,
  Clock,
  Sparkles,
  Users,
  Recycle,
  Waves,
  TreePine,
  Save,
  CheckCircle2,
  AlertTriangle,
  Landmark,
  ShieldCheck,
  Info,
  Globe,
  Layers,
  Edit2,
  X,
} from 'lucide-react';

const defaultWebsiteData = {
  orgName: 'Godhavari Nadhi Paryavarana Parishubratha',
  logoUrl: '',
  banners: {
    home: '',
    announcements: '',
    initiatives: '',
    about: '',
    contact: '',
  },
  tagline: 'Dedicated to the cleanliness, ecological revival, and purity of the sacred River Godavari',
  mission: 'To restore and protect the sacred Godavari River through sustained community cleanliness drives, riverbed desiltation, plastic pollution prevention, and widespread environmental awareness.',
  vision: 'A pristine, free-flowing, and vibrant River Godavari cherished and guarded by every riverbank community for generations to come.',
  statistics: {
    cleanlinessDrives: 142,
    volunteersActive: 1250,
    wasteRemovedTons: 85,
    ghatsCleaned: 18,
    treesPlanted: 3500,
  },
  contactInfo: {
    email: 'contact@godhavarinadhiorg.in',
    phone: '+91 883 245 7890',
    helpline: '+91 944 012 3456',
    address: 'Godavari Bund Road, Near Kotilingala Ghat, Rajahmundry, Andhra Pradesh - 533101',
    officeHours: 'Monday - Saturday: 9:00 AM - 6:00 PM',
  },
};

const bannerConfigs = [
  { key: 'home', label: 'Home Page' },
  { key: 'announcements', label: 'Announcements' },
  { key: 'initiatives', label: 'Initiatives' },
  { key: 'about', label: 'About Us' },
  { key: 'contact', label: 'Contact Us' },
];

const metricConfigs = [
  { key: 'cleanlinessDrives', label: 'Cleanliness Drives', tag: 'Drives', tagClass: 'green', suffix: 'Drives', footer: 'Total Drives Completed', icon: Sparkles, bg: '#ecfdf5', color: '#059669' },
  { key: 'volunteersActive', label: 'Active Volunteers', tag: 'Volunteers', tagClass: 'blue', suffix: 'Active', footer: 'Registered Stewards', icon: Users, bg: '#eff6ff', color: '#2563eb' },
  { key: 'wasteRemovedTons', label: 'Waste Removed', tag: 'Tons', tagClass: 'amber', suffix: 'Tons', footer: 'Metric Tons Intercepted', icon: Recycle, bg: '#fffbeb', color: '#d97706' },
  { key: 'ghatsCleaned', label: 'Ghats Restored', tag: 'Ghats', tagClass: 'cyan', suffix: 'Ghats', footer: 'Protected Riverfront Ghats', icon: Waves, bg: '#ecfeff', color: '#0891b2' },
  { key: 'treesPlanted', label: 'Trees Planted', tag: 'Trees', tagClass: 'emerald', suffix: 'Trees', footer: 'Riparian Buffer Saplings', icon: TreePine, bg: '#ecfdf5', color: '#047857' },
];

const normalizeWebsitePayload = (raw = {}) => ({
  orgName: raw.orgName || defaultWebsiteData.orgName,
  logoUrl: raw.logoUrl || '',
  banners: {
    home: raw.banners?.home || '',
    announcements: raw.banners?.announcements || '',
    initiatives: raw.banners?.initiatives || '',
    about: raw.banners?.about || '',
    contact: raw.banners?.contact || '',
  },
  tagline: raw.tagline || defaultWebsiteData.tagline,
  mission: raw.mission || defaultWebsiteData.mission,
  vision: raw.vision || defaultWebsiteData.vision,
  statistics: {
    cleanlinessDrives: raw.statistics?.cleanlinessDrives ?? defaultWebsiteData.statistics.cleanlinessDrives,
    volunteersActive: raw.statistics?.volunteersActive ?? defaultWebsiteData.statistics.volunteersActive,
    wasteRemovedTons: raw.statistics?.wasteRemovedTons ?? defaultWebsiteData.statistics.wasteRemovedTons,
    ghatsCleaned: raw.statistics?.ghatsCleaned ?? defaultWebsiteData.statistics.ghatsCleaned,
    treesPlanted: raw.statistics?.treesPlanted ?? defaultWebsiteData.statistics.treesPlanted,
  },
  contactInfo: {
    email: raw.contactInfo?.email || defaultWebsiteData.contactInfo.email,
    phone: raw.contactInfo?.phone || defaultWebsiteData.contactInfo.phone,
    helpline: raw.contactInfo?.helpline || defaultWebsiteData.contactInfo.helpline,
    address: raw.contactInfo?.address || defaultWebsiteData.contactInfo.address,
    officeHours: raw.contactInfo?.officeHours || defaultWebsiteData.contactInfo.officeHours,
  },
});

const AdminWebsite = () => {
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBannerKey, setUploadingBannerKey] = useState('');
  const [activeTab, setActiveTab] = useState('branding');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [formData, setFormData] = useState(defaultWebsiteData);
  const [savedSnapshot, setSavedSnapshot] = useState(defaultWebsiteData);
  const [editingSections, setEditingSections] = useState({
    branding: false,
    metrics: false,
    contact: false,
  });

  const isAnyEditing = editingSections.branding || editingSections.metrics || editingSections.contact;

  const fetchWebsiteData = useCallback(async () => {
    try {
      const res = await api.get('/admin/website');
      if (res.data) {
        const normalized = normalizeWebsitePayload(res.data);
        setFormData(normalized);
        setSavedSnapshot(normalized);
      }
    } catch {
      setFormData(defaultWebsiteData);
      setSavedSnapshot(defaultWebsiteData);
    }
  }, []);

  useEffect(() => {
    fetchWebsiteData();
  }, [fetchWebsiteData]);

  useRealtimeRefresh('website', () => {
    if (!isAnyEditing) fetchWebsiteData();
  });

  const startSectionEdit = (sectionKey) => {
    setEditingSections((prev) => ({ ...prev, [sectionKey]: true }));
  };

  const cancelSectionEdit = (sectionKey) => {
    setFormData((prev) => {
      if (sectionKey === 'branding') {
        return {
          ...prev,
          orgName: savedSnapshot.orgName,
          logoUrl: savedSnapshot.logoUrl,
          banners: { ...savedSnapshot.banners },
          tagline: savedSnapshot.tagline,
          mission: savedSnapshot.mission,
          vision: savedSnapshot.vision,
        };
      }
      if (sectionKey === 'metrics') {
        return { ...prev, statistics: { ...savedSnapshot.statistics } };
      }
      if (sectionKey === 'contact') {
        return { ...prev, contactInfo: { ...savedSnapshot.contactInfo } };
      }
      return prev;
    });
    setEditingSections((prev) => ({ ...prev, [sectionKey]: false }));
  };

  const handleSubmit = async (e, sectionToClose = null) => {
    if (e && e.preventDefault) e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const { data: saved } = await api.patch('/admin/website', formData);
      invalidatePublicWebsiteContent();
      const normalized = normalizeWebsitePayload(saved || formData);
      setFormData(normalized);
      setSavedSnapshot(normalized);
      window.dispatchEvent(
        new CustomEvent('ngo-logo-updated', { detail: { logoUrl: normalized.logoUrl } })
      );

      if (sectionToClose) {
        setEditingSections((prev) => ({ ...prev, [sectionToClose]: false }));
      } else {
        setEditingSections({ branding: false, metrics: false, contact: false });
      }

      setFeedback({
        type: 'success',
        message: 'Website content & live configuration successfully updated in MongoDB!',
      });
      recordAdminAction({
        action: 'Updated website branding, metrics, or contact details',
        category: 'CMS',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to save website content.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatChange = (key, val) => {
    const num = val === '' ? '' : Math.max(0, parseInt(val, 10) || 0);
    setFormData((prev) => ({
      ...prev,
      statistics: { ...prev.statistics, [key]: num },
    }));
  };

  const handleContactChange = (key, val) => {
    setFormData((prev) => ({
      ...prev,
      contactInfo: { ...prev.contactInfo, [key]: val },
    }));
  };

  const renderSectionAction = (sectionKey) => {
    const isEditing = editingSections[sectionKey];
    if (!isEditing) {
      return (
        <button
          type="button"
          onClick={() => startSectionEdit(sectionKey)}
          className="ref-btn-edit-action"
          style={{
            height: '34px',
            padding: '0 0.9rem',
            gap: '0.4rem',
            backgroundColor: '#f0fdf4',
            borderColor: '#a7f3d0',
            color: '#047857',
            fontWeight: 700,
          }}
        >
          <Edit2 size={14} />
          <span>Edit Details</span>
        </button>
      );
    }

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={() => cancelSectionEdit(sectionKey)}
          className="ref-modal-btn-cancel"
          disabled={saving}
          style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <X size={14} />
          <span>Cancel</span>
        </button>
        <button
          type="button"
          onClick={(e) => handleSubmit(e, sectionKey)}
          className="ref-btn-enroll"
          disabled={saving || uploadingLogo || Boolean(uploadingBannerKey)}
          style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
        >
          <Save size={14} />
          <span>{saving ? 'Updating...' : 'Save & Update'}</span>
        </button>
      </div>
    );
  };

  const readOnlyBoxStyle = {
    padding: '0.7rem 0.9rem',
    borderRadius: '10px',
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    color: '#0f172a',
    fontSize: '0.92rem',
    lineHeight: 1.5,
  };

  return (
    <div className="ref-members-page">
      {/* 1. Compact Action Bar */}
      <div
        className="no-print"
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
          <Globe size={18} style={{ color: '#047857', flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 500, color: '#475569', lineHeight: 1.45 }}>
            View live website settings or click Edit Details on any section to update.
          </p>
        </div>

        {isAnyEditing && (
          <div className="ref-header-actions">
            <button
              type="button"
              onClick={(e) => handleSubmit(e)}
              className="ref-btn-enroll"
              disabled={saving}
            >
              <Save size={15} />
              <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. Feedback Alert Banner */}
      {feedback.message && (
        <div className={`ref-alert-banner ${feedback.type === 'danger' ? 'ref-alert-error' : ''}`}>
          <div className="ref-alert-left">
            {feedback.type === 'danger' ? (
              <AlertTriangle size={18} className="text-red-500 flex-shrink-0" />
            ) : feedback.type === 'info' ? (
              <Info size={18} className="text-blue-500 flex-shrink-0" />
            ) : (
              <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', message: '' })}
            className="ref-alert-dismiss"
            title="Dismiss notification"
          >
            &times;
          </button>
        </div>
      )}

      {/* 3. Section Navigation Tabs */}
      <div className="ref-filter-tabs no-print">
        <button
          type="button"
          onClick={() => setActiveTab('branding')}
          className={`ref-tab-btn ${activeTab === 'branding' ? 'active' : ''}`}
        >
          <Building2 size={15} />
          <span>Branding &amp; Identity</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('metrics')}
          className={`ref-tab-btn ${activeTab === 'metrics' ? 'active' : ''}`}
        >
          <BarChart3 size={15} />
          <span>Impact Numbers (5)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('contact')}
          className={`ref-tab-btn ${activeTab === 'contact' ? 'active' : ''}`}
        >
          <Phone size={15} />
          <span>Contact &amp; Helplines</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`ref-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
        >
          <Layers size={15} />
          <span>All Sections</span>
        </button>
      </div>

      <form onSubmit={(e) => handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* SECTION 1: Organization Branding & Core Identity */}
        {(activeTab === 'all' || activeTab === 'branding') && (
          <div className="cms-section-card">
            <div className="cms-section-header">
              <div className="cms-section-header-left">
                <div className="cms-section-icon-box emerald">
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 className="cms-section-title">Organization Identity &amp; Branding</h3>
                  <p className="cms-section-desc">Official legal organization identity, hero tagline, mission/vision, and page banners.</p>
                </div>
              </div>
              {renderSectionAction('branding')}
            </div>

            <div className="cms-section-body">
              {/* Organization Logo */}
              <div className="cms-field" style={{ marginBottom: '1rem' }}>
                <label className="cms-label">
                  <Sparkles size={14} className="text-emerald-700" />
                  <span>Organization Logo</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '14px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {formData.logoUrl ? (
                      <img src={enhanceCloudinaryUrl(formData.logoUrl, 240)} alt="Organization Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#047857', textAlign: 'center' }}>Default SVG</span>
                    )}
                  </div>

                  {editingSections.branding ? (
                    <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', flex: 1, alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingLogo}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadingLogo(true);
                          setFeedback({ type: '', message: '' });
                          try {
                            const uploaded = await uploadImageToCloud(file, 'branding', '/admin/upload');
                            setFormData((prev) => ({ ...prev, logoUrl: uploaded.url }));
                            setFeedback({
                              type: 'success',
                              message: 'Logo uploaded to Cloudinary. Click Save & Update to publish.',
                            });
                          } catch (err) {
                            setFeedback({
                              type: 'danger',
                              message: err.response?.data?.message || err.message || 'Failed to upload logo.',
                            });
                          } finally {
                            setUploadingLogo(false);
                          }
                        }}
                        className="cms-input"
                        style={{ flex: '1 1 200px', padding: '0.45rem 0.65rem' }}
                      />
                      {uploadingLogo && (
                        <span style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 600 }}>Uploading...</span>
                      )}
                      {formData.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, logoUrl: '' }))}
                          className="eco-cms-btn-secondary"
                          style={{ padding: '0.45rem 0.85rem', fontSize: '0.78rem' }}
                        >
                          Reset to Default
                        </button>
                      )}
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
                      {formData.logoUrl ? 'Custom Cloudinary logo active' : 'Using default built-in emblem'}
                    </span>
                  )}
                </div>
              </div>

              {/* Official Name & Tagline */}
              <div className="ref-form-grid-2">
                <div className="cms-field">
                  <label className="cms-label">
                    <Landmark size={14} className="text-emerald-700" />
                    <span>Organization Official Name</span>
                  </label>
                  {editingSections.branding ? (
                    <div className="cms-input-group">
                      <Landmark size={16} className="cms-input-icon" />
                      <input
                        type="text"
                        required
                        value={formData.orgName}
                        onChange={(e) => setFormData({ ...formData, orgName: e.target.value })}
                        className="cms-input"
                      />
                    </div>
                  ) : (
                    <div style={{ ...readOnlyBoxStyle, fontWeight: 600 }}>{formData.orgName}</div>
                  )}
                </div>

                <div className="cms-field">
                  <label className="cms-label">
                    <Sparkles size={14} className="text-emerald-700" />
                    <span>Header / Hero Tagline</span>
                  </label>
                  {editingSections.branding ? (
                    <textarea
                      rows={2}
                      required
                      value={formData.tagline}
                      onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                      className="cms-textarea"
                    />
                  ) : (
                    <div style={readOnlyBoxStyle}>{formData.tagline}</div>
                  )}
                </div>
              </div>

              {/* Mission & Vision */}
              <div className="ref-form-grid-2">
                <div className="cms-field">
                  <label className="cms-label">
                    <Target size={14} className="text-emerald-700" />
                    <span>Mission Statement</span>
                  </label>
                  {editingSections.branding ? (
                    <textarea
                      rows={4}
                      required
                      value={formData.mission}
                      onChange={(e) => setFormData({ ...formData, mission: e.target.value })}
                      className="cms-textarea"
                    />
                  ) : (
                    <div style={readOnlyBoxStyle}>{formData.mission}</div>
                  )}
                </div>

                <div className="cms-field">
                  <label className="cms-label">
                    <Eye size={14} className="text-emerald-700" />
                    <span>Vision Statement</span>
                  </label>
                  {editingSections.branding ? (
                    <textarea
                      rows={4}
                      required
                      value={formData.vision}
                      onChange={(e) => setFormData({ ...formData, vision: e.target.value })}
                      className="cms-textarea"
                    />
                  ) : (
                    <div style={readOnlyBoxStyle}>{formData.vision}</div>
                  )}
                </div>
              </div>

              {/* Page Hero Banners */}
              <div className="cms-field" style={{ paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                <label className="cms-label" style={{ marginBottom: '0.5rem' }}>
                  <Globe size={14} className="text-emerald-700" />
                  <span>Public Page Hero Banners (Cloudinary + MongoDB)</span>
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                  {bannerConfigs.map((item) => {
                    const url = formData.banners?.[item.key] || '';
                    const isUploading = uploadingBannerKey === item.key;
                    return (
                      <div
                        key={item.key}
                        style={{
                          border: '1px solid #e2e8f0',
                          borderRadius: '12px',
                          padding: '0.65rem',
                          background: '#f8fafc',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.5rem',
                        }}
                      >
                        <div
                          style={{
                            height: '86px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            background: '#e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {url ? (
                            <img src={enhanceCloudinaryUrl(url, 600)} alt={`${item.label} banner`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Not synced</span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>{item.label}</span>
                          {editingSections.branding && (
                            <label
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                color: '#047857',
                                cursor: isUploading ? 'wait' : 'pointer',
                                textDecoration: 'underline',
                              }}
                            >
                              {isUploading ? 'Uploading...' : 'Replace'}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploading}
                                style={{ display: 'none' }}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  if (!file) return;
                                  setUploadingBannerKey(item.key);
                                  setFeedback({ type: '', message: '' });
                                  try {
                                    const uploaded = await uploadImageToCloud(file, 'banners', '/admin/upload');
                                    setFormData((prev) => ({
                                      ...prev,
                                      banners: { ...(prev.banners || {}), [item.key]: uploaded.url },
                                    }));
                                    setFeedback({
                                      type: 'success',
                                      message: `${item.label} banner uploaded. Click Save & Update to persist in MongoDB.`,
                                    });
                                  } catch (err) {
                                    setFeedback({
                                      type: 'danger',
                                      message: err.response?.data?.message || err.message || 'Failed to upload banner.',
                                    });
                                  } finally {
                                    setUploadingBannerKey('');
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: Impact Metrics */}
        {(activeTab === 'all' || activeTab === 'metrics') && (
          <div className="cms-section-card">
            <div className="cms-section-header">
              <div className="cms-section-header-left">
                <div className="cms-section-icon-box blue">
                  <BarChart3 size={20} />
                </div>
                <div>
                  <h3 className="cms-section-title">Public Impact Metrics</h3>
                  <p className="cms-section-desc">Live conservation counters displayed across the public homepage.</p>
                </div>
              </div>
              {renderSectionAction('metrics')}
            </div>

            <div className="cms-section-body">
              <div className="cms-metrics-row">
                {metricConfigs.map((m) => {
                  const Icon = m.icon;
                  const val = formData.statistics?.[m.key] ?? 0;
                  return (
                    <div key={m.key} className="cms-metric-card">
                      <div className="cms-metric-card-top">
                        <div className="cms-metric-bubble" style={{ backgroundColor: m.bg, color: m.color }}>
                          <Icon size={16} />
                        </div>
                        <span className={`metric-tag-pill ${m.tagClass}`}>{m.tag}</span>
                      </div>
                      <span className="cms-metric-card-label">{m.label}</span>
                      {editingSections.metrics ? (
                        <div className="cms-metric-input-container">
                          <input
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) => handleStatChange(m.key, e.target.value)}
                            className="cms-metric-val-input"
                          />
                          <span className="cms-metric-suffix">{m.suffix}</span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', margin: '0.35rem 0' }}>
                          <span style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a' }}>
                            {Number(val || 0).toLocaleString()}
                          </span>
                          <span className="cms-metric-suffix">{m.suffix}</span>
                        </div>
                      )}
                      <span className="cms-metric-footer-note">{m.footer}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 3: Contact & Helplines */}
        {(activeTab === 'all' || activeTab === 'contact') && (
          <div className="cms-section-card">
            <div className="cms-section-header">
              <div className="cms-section-header-left">
                <div className="cms-section-icon-box amber">
                  <Phone size={20} />
                </div>
                <div>
                  <h3 className="cms-section-title">Secretariat Contact &amp; Helplines</h3>
                  <p className="cms-section-desc">Public contact details displayed on Contact Us and the website Footer.</p>
                </div>
              </div>
              {renderSectionAction('contact')}
            </div>

            <div className="cms-section-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                <div className="cms-field">
                  <label className="cms-label">
                    <Mail size={14} className="text-emerald-700" />
                    <span>Official Email Address</span>
                  </label>
                  {editingSections.contact ? (
                    <div className="cms-input-group">
                      <Mail size={16} className="cms-input-icon" />
                      <input
                        type="email"
                        required
                        value={formData.contactInfo.email}
                        onChange={(e) => handleContactChange('email', e.target.value)}
                        className="cms-input"
                      />
                    </div>
                  ) : (
                    <div style={readOnlyBoxStyle}>{formData.contactInfo.email}</div>
                  )}
                </div>

                <div className="cms-field">
                  <label className="cms-label">
                    <Phone size={14} className="text-emerald-700" />
                    <span>Office Landline / Phone</span>
                  </label>
                  {editingSections.contact ? (
                    <div className="cms-input-group">
                      <Phone size={16} className="cms-input-icon" />
                      <input
                        type="text"
                        required
                        value={formData.contactInfo.phone}
                        onChange={(e) => handleContactChange('phone', e.target.value)}
                        className="cms-input"
                      />
                    </div>
                  ) : (
                    <div style={readOnlyBoxStyle}>{formData.contactInfo.phone}</div>
                  )}
                </div>

                <div className="cms-field">
                  <label className="cms-label">
                    <AlertTriangle size={14} className="text-rose-600" />
                    <span className="text-rose-800">Emergency River Helpline</span>
                  </label>
                  {editingSections.contact ? (
                    <div className="cms-input-group">
                      <Phone size={16} className="cms-input-icon text-rose-600" />
                      <input
                        type="text"
                        required
                        value={formData.contactInfo.helpline}
                        onChange={(e) => handleContactChange('helpline', e.target.value)}
                        className="cms-input"
                      />
                    </div>
                  ) : (
                    <div style={{ ...readOnlyBoxStyle, fontWeight: 600 }}>{formData.contactInfo.helpline}</div>
                  )}
                </div>
              </div>

              <div className="ref-form-grid-2" style={{ marginTop: '0.75rem' }}>
                <div className="cms-field">
                  <label className="cms-label">
                    <MapPin size={14} className="text-emerald-700" />
                    <span>Head Office Physical Address</span>
                  </label>
                  {editingSections.contact ? (
                    <div className="cms-input-group">
                      <MapPin size={16} className="cms-input-icon" />
                      <input
                        type="text"
                        required
                        value={formData.contactInfo.address}
                        onChange={(e) => handleContactChange('address', e.target.value)}
                        className="cms-input"
                      />
                    </div>
                  ) : (
                    <div style={readOnlyBoxStyle}>{formData.contactInfo.address}</div>
                  )}
                </div>

                <div className="cms-field">
                  <label className="cms-label">
                    <Clock size={14} className="text-emerald-700" />
                    <span>Office Operating Hours</span>
                  </label>
                  {editingSections.contact ? (
                    <div className="cms-input-group">
                      <Clock size={16} className="cms-input-icon" />
                      <input
                        type="text"
                        required
                        value={formData.contactInfo.officeHours}
                        onChange={(e) => handleContactChange('officeHours', e.target.value)}
                        className="cms-input"
                      />
                    </div>
                  ) : (
                    <div style={readOnlyBoxStyle}>{formData.contactInfo.officeHours}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom status bar */}
        <div className="eco-cms-bottom-bar">
          <div className="eco-cms-bottom-meta">
            <ShieldCheck size={18} className="text-emerald-600" />
            <span>
              {isAnyEditing
                ? 'Editing enabled — click Save & Update to persist changes to MongoDB.'
                : 'Read-only view. Click Edit Details on any section above to make updates.'}
            </span>
          </div>

          {isAnyEditing && (
            <div className="eco-cms-bottom-actions">
              <button type="submit" disabled={saving} className="ref-btn-enroll">
                <Save size={16} />
                <span>{saving ? 'Saving...' : 'Save & Publish All'}</span>
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};

export default AdminWebsite;
