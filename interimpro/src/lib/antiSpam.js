// Protection anti-spam côté navigateur : limite d'envois par fenêtre de temps.
// Ne remplace pas une protection serveur, mais freine les clics répétés et les scripts simples.

const PREFIX = 'interimpro_rl_';

function read(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function isRateLimited(key, max, windowMs) {
  const now = Date.now();
  return read(key).filter((t) => now - t < windowMs).length >= max;
}

export function recordSend(key, windowMs) {
  const now = Date.now();
  const list = read(key).filter((t) => now - t < windowMs);
  list.push(now);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(list));
  } catch {
    // stockage indisponible : on ignore
  }
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;