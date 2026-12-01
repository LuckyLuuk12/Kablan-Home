const COOKIE_NAME = 'kablan_tree_seed';
const MAX_AGE_SECONDS = 60 * 60 * 24;

/**
 * Returns the tree seed for this visit. A new random seed is stored in a
 * first-party cookie for 24 hours, so a visitor sees the same tree while
 * browsing and a different one on a later visit. `?seed=123` overrides it
 * (handy for sharing or testing a specific tree) without touching the cookie.
 */
export function getVisitSeed(): number {
  const override = new URLSearchParams(window.location.search).get('seed');
  if (override && /^\d{1,10}$/.test(override)) return Number(override) >>> 0;

  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=(\\d{1,10})`));
  if (match) return Number(match[1]) >>> 0;

  const seed = window.crypto?.getRandomValues
    ? window.crypto.getRandomValues(new Uint32Array(1))[0]
    : Math.floor(Math.random() * 4294967296);
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_NAME}=${seed}; Max-Age=${MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
  return seed;
}
