import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Megaphone,
  Compass,
  Phone,
  MoreHorizontal,
} from 'lucide-react';

const mobileNavSections = [
  {
    id: 'home',
    label: 'Home',
    path: '/',
    icon: Home,
  },
  {
    id: 'announcements',
    label: 'Announcements',
    path: '/announcements',
    icon: Megaphone,
  },
  {
    id: 'initiatives',
    label: 'Initiatives',
    path: '/initiatives',
    icon: Compass,
  },
  {
    id: 'contact',
    label: 'Contact',
    path: '/contact',
    icon: Phone,
  },
  {
    id: 'more',
    label: 'More',
    path: '/more',
    icon: MoreHorizontal,
  },
];

const MobileBottomNav = () => {
  const location = useLocation();

  const isSectionActive = (section) => {
    if (section.id === 'home') {
      return location.pathname === '/';
    }
    if (section.id === 'announcements') {
      return location.pathname.startsWith('/announcements');
    }
    if (section.id === 'initiatives') {
      return (
        location.pathname.startsWith('/initiatives') ||
        location.pathname.startsWith('/activities') ||
        location.pathname.startsWith('/events') ||
        location.pathname.startsWith('/gallery') ||
        location.pathname.startsWith('/awareness')
      );
    }
    if (section.id === 'contact') {
      return location.pathname.startsWith('/contact');
    }
    if (section.id === 'more') {
      return (
        location.pathname === '/more' ||
        location.pathname.startsWith('/about') ||
        location.pathname.startsWith('/register')
      );
    }
    return location.pathname.startsWith(section.path);
  };

  return (
    <nav className="mobile-app-bottom-dock" aria-label="Mobile Bottom Navigation">
      <div className="mobile-dock-inner">
        {mobileNavSections.map((sec) => {
          const IconComponent = sec.icon;
          const active = isSectionActive(sec);

          return (
            <Link
              key={sec.id}
              to={sec.path}
              className={`mobile-dock-item ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <div className="mobile-dock-icon-wrap">
                <IconComponent size={19} strokeWidth={active ? 2.4 : 1.9} />
              </div>
              <span className="mobile-dock-label">{sec.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
