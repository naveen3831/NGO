import React, { useEffect, useState, useCallback } from 'react';
const heroGodavariBannerImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1440,c_limit/v1796725075/godhavari-ngo/assets/hero-godavari-banner.jpg';
const bannerAnnouncementsImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1440,c_limit/v1796725013/godhavari-ngo/assets/banner-announcements.jpg';
const bannerInitiativesImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1440,c_limit/v1796725014/godhavari-ngo/assets/banner-initiatives.jpg';
const bannerAboutImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1440,c_limit/v1796725009/godhavari-ngo/assets/banner-about.jpg';
const bannerContactImg = 'https://res.cloudinary.com/ddgjubbbx/image/upload/f_auto,q_auto:good,w_1440,c_limit/v1796725015/godhavari-ngo/assets/banner-contact.jpg';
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
      let cancelled = false;
      getPublicWebsiteContent(force)
        .then((data) => {
          if (cancelled) return;
          const dbBanner = data?.banners?.[bannerKey];
          if (dbBanner && typeof dbBanner === 'string' && dbBanner.trim()) {
            const optimized = enhanceCloudinaryUrl(dbBanner.trim(), 1440);
            // Preload remote banner before swapping src so localFallback stays visible with zero blank flash
            const loader = new window.Image();
            loader.decoding = 'async';
            loader.onload = () => {
              if (!cancelled) setResolvedImage(optimized);
            };
            loader.src = optimized;
          } else {
            setResolvedImage(localFallback);
          }
        })
        .catch(() => {
          // Keep bundled fallback silently if public content request fails
        });
      return () => {
        cancelled = true;
      };
    },
    [bannerKey, localFallback]
  );

  useEffect(() => {
    setResolvedImage(localFallback);
    const cleanup = syncBanner(false);
    return cleanup;
  }, [localFallback, syncBanner]);

  useRealtimeRefresh('website', () => syncBanner(true));

  return (
    <section className="eco-hero-master-section">
      <div className="eco-hero-canvas-wrapper">
        <div className="eco-hero-canvas-inner eco-subpage-hero-inner">
          <img
            src={enhanceCloudinaryUrl(resolvedImage, 1440)}
            alt={title}
            className="eco-hero-panorama-img eco-subpage-panorama-img"
            loading="eager"
            decoding="async"
            fetchPriority="high"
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
