// Photography is bundled in /public/images so the app works without a CDN.
const CATEGORY_IMAGES = {
  concert: ['/images/concert.jpg', '/images/concert-alt.jpg'],
  conference: ['/images/conference.jpg', '/images/conference-alt.jpg'],
  sports: ['/images/sports.jpg'],
  theatre: ['/images/theatre.jpg'],
};

export const HERO_IMAGE = '/images/hero-hall.jpg';
export const AUTH_IMAGE = '/images/auth.jpg';

/** The lead photograph for a category, used by category banners and cards. */
export function categoryImage(category) {
  return CATEGORY_IMAGES[category]?.[0] || HERO_IMAGE;
}

/** A small stable string hash (djb2), so each event keeps the same photograph. */
function hashKey(value) {
  let hash = 5381;

  for (const character of value) {
    hash = ((hash << 5) + hash) ^ character.charCodeAt(0);
  }

  return hash >>> 0;
}

/** Picks a stable image per event, so repeated categories usually alternate. */
export function eventImage(event) {
  const images = CATEGORY_IMAGES[event?.category];

  if (!images) {
    return HERO_IMAGE;
  }

  const key = event.eventCode || event.name || '';

  return images[hashKey(key) % images.length];
}
