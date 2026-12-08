import API from '../services/api';
import { enhanceCloudinaryUrl } from './imageUtils';

let cachedPromise = null;
let cachedContent = null;
let preloadedBanners = false;

const preloadBannerUrls = (data) => {
  if (preloadedBanners || typeof window === 'undefined' || !data?.banners) return;
  preloadedBanners = true;
  Object.values(data.banners).forEach((rawUrl) => {
    if (rawUrl && typeof rawUrl === 'string' && rawUrl.trim()) {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = enhanceCloudinaryUrl(rawUrl.trim(), 1440);
    }
  });
};

/**
 * Fetches `/public/content` once per session (sharing the in-flight request)
 * so every page reads the latest database-stored branding & banner URLs.
 */
export const getPublicWebsiteContent = async (forceRefresh = false) => {
  if (!forceRefresh && cachedContent) {
    return cachedContent;
  }
  if (!forceRefresh && cachedPromise) {
    return cachedPromise;
  }

  cachedPromise = API.get('/public/content')
    .then((res) => {
      cachedContent = res.data || null;
      preloadBannerUrls(cachedContent);
      return cachedContent;
    })
    .catch((err) => {
      cachedPromise = null;
      throw err;
    });

  return cachedPromise;
};

export const invalidatePublicWebsiteContent = () => {
  cachedContent = null;
  cachedPromise = null;
  preloadedBanners = false;
};
