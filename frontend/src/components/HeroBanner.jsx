import React, { useEffect, useState, useCallback } from 'react';
import heroGodavariBannerImg from '../assets/hero-godavari-banner.jpg';
import bannerAnnouncementsImg from '../assets/banner-announcements.jpg';
import bannerInitiativesImg from '../assets/banner-initiatives.jpg';
import bannerAboutImg from '../assets/banner-about.jpg';
import bannerContactImg from '../assets/banner-contact.jpg';
import { getPublicWebsiteContent } from '../utils/siteContentCache';
import { enhanceCloudinaryUrl } from '../utils/imageUtils';
import { useRealtimeRefresh } from '../context/SocketContext';

const BANNER_FALLBACKS = {
  home: heroGodavariBannerImg,
  announcements: bannerAnnouncementsImg,
  initiatives: bannerInitiativesImg,
  about: bannerAboutImg,
  contact: bannerContactImg,
};

const HeroBanner = ({
  title,
  subtitle = 'Together for a Cleaner and Greener Godavari',
  image,
  bannerKey = 'home',
  align = 'top-center',
}) => {
  const localFallback = image || BANNER_FALLBACKS[bannerKey] || heroGodavariBannerImg;
  const [resolvedImage, setResolvedImage] = useState(localFallback);
  const placement = align || 'top-center';

  const syncBanner = useCallback(
    (force = false) => {
      getPublicWebsiteContent(force)
        .then((data) => {
          const dbBanner = data?.banners?.[bannerKey];
          if (dbBanner && typeof dbBanner === 'string' && dbBanner.trim()) {
            setResolvedImage(dbBanner.trim());
          } else {
            setResolvedImage(localFallback);
          }
        })
        .catch(() => {
          // Keep bundled fallback silently if public content request fails
        });
    },
    [bannerKey, localFallback]
  );

  useEffect(() => {
    setResolvedImage(localFallback);
    syncBanner(false);
  }, [localFallback, syncBanner]);

  useRealtimeRefresh('website', () => syncBanner(true));

  return (
    <section className="eco-hero-master-section">
      <div className="eco-hero-canvas-wrapper">
        <div className="eco-hero-canvas-inner eco-subpage-hero-inner">
          <img
            src={enhanceCloudinaryUrl(resolvedImage, 2200)}
            alt={title}
            className="eco-hero-panorama-img eco-subpage-panorama-img"
            loading="eager"
          />
          <div className={`eco-subpage-hero-scrim scrim-${placement}`} aria-hidden="true" />

          <div className={`eco-subpage-hero-overlay pos-${placement}`}>
            <div className="eco-subpage-hero-textwrap">
              <h1 className="eco-subpage-hero-title">{title}</h1>
              {subtitle && <p className="eco-subpage-hero-subtitle">{subtitle}</p>}
            </div>
          </div>

          <svg
            className="eco-hero-bottom-curve"
            viewBox="0 0 1440 48"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0,12 Q720,48 1440,12 L1440,48 L0,48 Z" fill="#ffffff" />
          </svg>
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
