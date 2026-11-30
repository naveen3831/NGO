import API from '../services/api';

let cachedPromise = null;
let cachedContent = null;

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
};
