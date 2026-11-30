import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const TOP_LEVEL_PATHS = new Set([
  '/',
  '/announcements',
  '/initiatives',
  '/activities',
  '/events',
  '/gallery',
  '/about',
  '/about/ngo',
  '/contact',
  '/more',
  '/register',
  '/register/member',
  '/register/volunteer',
]);

const KNOWN_MULTI_SEGMENT_SUBPAGES = new Set([
  '/announcements/news',
  '/announcements/press',
  '/events/upcoming',
  '/events/volunteer-meetings',
  '/events/past-reports',
  '/about/mission',
  '/about/objectives',
]);

/**
 * Renders a crisp Back bar on detail and category subpages (Activities, Awareness,
 * About Mission/Objectives, Event/Announcement sub-routes), while leaving top-level
 * tabs and pages with built-in Back buttons untouched.
 */
const SubpageBackBar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  if (TOP_LEVEL_PATHS.has(pathname)) {
    return null;
  }

  // AnnouncementDetails (/announcements/:id) and EventDetails (/events/:id) render their own Back button
  const isDetailRouteWithOwnBack =
    (pathname.startsWith('/announcements/') || pathname.startsWith('/events/')) &&
    !KNOWN_MULTI_SEGMENT_SUBPAGES.has(pathname);

  if (isDetailRouteWithOwnBack) {
    return null;
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    if (pathname.startsWith('/about/')) {
      navigate('/about');
    } else if (pathname.startsWith('/announcements/')) {
      navigate('/announcements');
    } else {
      navigate('/initiatives');
    }
  };

  return (
    <div
      style={{
        background: '#ffffff',
        borderBottom: '1px solid #f1f5f9',
        padding: '0.65rem 1.25rem',
      }}
    >
      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        <button
          type="button"
          onClick={handleBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: '#f8fafc',
            color: '#064e3b',
            border: '1px solid #e2e8f0',
            borderRadius: '9999px',
            padding: '0.38rem 0.9rem',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
};

export default SubpageBackBar;
