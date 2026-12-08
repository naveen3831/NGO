import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import API from '../services/api';
import { useRealtimeRefresh } from '../context/SocketContext';
import HeroBanner from '../components/HeroBanner';
import PreFooterCTA from '../components/PreFooterCTA';
import { enhanceCloudinaryUrl } from '../utils/imageUtils';
const announceStreamNewsImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1080,c_limit/v1796724997/godhavari-ngo/assets/announce-stream-news.jpg';
const eventsScheduleCleanImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1080,c_limit/v1796725033/godhavari-ngo/assets/events-schedule-clean.jpg';
const heroPlantImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1440,c_limit/v1796725077/godhavari-ngo/assets/hero-plant.jpg';
import {
  ArrowRight,
  Calendar,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

const curatedAnnouncements = [
  {
    _id: 'ann-world-env',
    title: 'World Environment Day Celebrations',
    summary:
      'Join citizens, students, and riverfront volunteers across Rajahmundry ghats for a morning pledge, biodiversity walk, and zero-plastic awareness campaign.',
    category: 'Event Notice',
    priority: 'Important',
    publishedAt: '2025-06-05T09:00:00.000Z',
    dateLabel: '05 Jun 2025',
    image: announceStreamNewsImg,
  },
  {
    _id: 'ann-river-clean',
    title: 'River Cleaning Drive Success',
    summary:
      'A heartfelt thank you to every volunteer who helped clear silt, single-use plastics, and floral waste along Pushkar and Kotilingala ghats.',
    category: 'Drive Report',
    priority: 'Normal',
    publishedAt: '2025-05-25T09:00:00.000Z',
    dateLabel: '25 May 2025',
    image: eventsScheduleCleanImg,
  },
  {
    _id: 'ann-tree-plant',
    title: 'Tree Plantation Program',
    summary:
      'Together with local schools and nature clubs, we are planting native shade and riparian saplings along the Godavari flood bunds this season.',
    category: 'Plantation',
    priority: 'Normal',
    publishedAt: '2025-05-15T09:00:00.000Z',
    dateLabel: '15 May 2025',
    image: heroPlantImg,
  },
];

const getCategoryBadgeStyle = (category = '') => {
  const normalized = category.toLowerCase();
  if (normalized.includes('alert') || normalized.includes('clean')) {
    return {
      bg: '#ecfdf5',
      color: '#047857',
      border: '#a7f3d0',
    };
  }
  if (normalized.includes('event') || normalized.includes('notice')) {
    return {
      bg: '#eff6ff',
      color: '#1d4ed8',
      border: '#bfdbfe',
    };
  }
  if (normalized.includes('plant')) {
    return {
      bg: '#f0fdf4',
      color: '#15803d',
      border: '#bbf7d0',
    };
  }
  return {
    bg: '#f8fafc',
    color: '#334155',
    border: '#e2e8f0',
  };
};

const Announcements = () => {
  const [announcements, setAnnouncements] = useState(curatedAnnouncements);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchAnnouncements = useCallback(async () => {
    try {
      const { data } = await API.get('/public/announcements');
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.announcements)
        ? data.announcements
        : [];
      if (Array.isArray(list)) {
        const enriched = list.map((item, idx) => ({
          ...item,
          summary: (item.summary || item.content || item.message || '').trim(),
          category: item.category || 'Official Notice',
          priority: item.priority || 'Normal',
          image:
            item.image ||
            item.imageUrl ||
            [announceStreamNewsImg, eventsScheduleCleanImg, heroPlantImg][idx % 3],
        }));
        setAnnouncements(enriched);
      }
    } catch (err) {
      setAnnouncements(curatedAnnouncements);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  useRealtimeRefresh('announcements', fetchAnnouncements);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        announcements
          .map((item) => (item.category || '').trim())
          .filter(Boolean)
      )
    );
    return ['All', ...unique];
  }, [announcements]);

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements.filter((item) => {
      const cat = (item.category || 'Official Notice').trim();
      const matchesCat = activeCategory === 'All' || cat === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = `${item.title || ''} ${item.summary || ''} ${item.content || ''} ${cat}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [announcements, activeCategory, searchQuery]);

  return (
    <div
      className="clean-page-wrapper"
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #f8faf9 0%, #ffffff 280px, #ffffff 100%)',
        color: '#1e293b',
      }}
    >
      {/* 1. ANNOUNCEMENTS HERO BANNER */}
      <HeroBanner
        bannerKey="announcements"
        title="Announcements"
        subtitle="Official Circulars, Riverfront Alerts & Community Updates"
      />

      {/* 2. EDITORIAL TOOLBAR + ANNOUNCEMENTS FEED */}
      <section className="eco-ref-announcements-section">
        <div className="container" style={{ maxWidth: '1080px' }}>
          {/* Simple & Clean Filter Bar */}
          <div className="eco-announcements-toolbar">
            {categories.length > 1 && (
              <div className="eco-announcements-filter-pills" role="tablist" aria-label="Announcement categories">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`eco-ref-filter-pill eco-toolbar-pill ${
                      activeCategory === cat ? 'active' : ''
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            <div className="eco-announcements-search-wrap">
              <Search size={15} className="eco-announcements-search-icon" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search announcements..."
                className="eco-announcements-search-input"
                aria-label="Search announcements"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="eco-announcements-search-clear"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Editorial Announcement Cards */}
          {filteredAnnouncements.length === 0 ? (
            <div className="eco-announcements-empty">
              <Sparkles size={28} color="#047857" />
              <h3>No matching announcements</h3>
              <p>Try clearing your search keyword or switching back to all updates.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setSearchQuery('');
                }}
                className="eco-ref-announcement-btn"
                style={{ border: 'none', cursor: 'pointer' }}
              >
                Show All Updates
              </button>
            </div>
          ) : (
            <div className="eco-ref-announcements-list">
              {filteredAnnouncements.map((item) => {
                const dateText =
                  item.dateLabel ||
                  new Date(item.publishedAt || item.createdAt || Date.now()).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });

                const categoryLabel = (item.category || 'Official Notice').trim();
                const badgeStyle = getCategoryBadgeStyle(categoryLabel);
                const isUrgent =
                  String(item.priority || '').toLowerCase() === 'urgent' ||
                  String(item.priority || '').toLowerCase() === 'high';

                return (
                  <article
                    key={item._id}
                    className="eco-ref-announcement-row"
                  >
                    <div className="eco-ref-announcement-thumb-wrap">
                      <img
                        src={enhanceCloudinaryUrl(item.image || announceStreamNewsImg, 800)}
                        alt={item.title}
                        className="eco-ref-announcement-thumb"
                        loading="lazy"
                      />
                    </div>

                    <div className="eco-ref-announcement-info">
                      <div className="eco-announcement-meta-row">
                        <span
                          className="eco-announcement-cat-badge"
                          style={{
                            backgroundColor: badgeStyle.bg,
                            color: badgeStyle.color,
                            borderColor: badgeStyle.border,
                          }}
                        >
                          {categoryLabel}
                        </span>
                        {isUrgent && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#b91c1c', letterSpacing: '0.03em' }}>
                            &bull; Priority
                          </span>
                        )}
                      </div>

                      <h3 className="eco-ref-announcement-title">{item.title}</h3>
                      <p className="eco-ref-announcement-desc">
                        {item.summary || item.content || item.message}
                      </p>
                    </div>

                    <div className="eco-ref-announcement-actions-col">
                      <div className="eco-ref-announcement-date">
                        <Calendar size={13} className="eco-date-icon" />
                        <span>{dateText}</span>
                      </div>

                      <Link
                        to={`/announcements/${item._id}`}
                        className="eco-ref-announcement-btn"
                      >
                        <span>Read Notice</span>
                        <ArrowRight size={14} className="eco-btn-arrow" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <PreFooterCTA
        badge="STAY ENGAGED"
        title="Join Our Riverfront Initiatives"
        subtitle="Participate in upcoming weekend ghat cleanups, tree plantations, and awareness drives announced above."
        primaryLabel="Register Free as Volunteer"
        primaryTo="/register/volunteer"
        secondaryLabel="Contact Our Coordinators"
        secondaryTo="/contact"
      />
    </div>
  );
};

export default Announcements;
