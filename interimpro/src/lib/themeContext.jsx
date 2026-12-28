import React, { createContext, useContext, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

// Map color name → HSL values for CSS variable
const COLOR_HSL_MAP = {
  blue:      '221 83% 53%',
  indigo:    '239 84% 67%',
  violet:    '258 90% 66%',
  purple:    '271 81% 56%',
  fuchsia:   '292 91% 73%',
  rose:      '350 89% 60%',
  pink:      '330 81% 60%',
  red:       '0 84% 60%',
  'rose-600':'346 77% 50%',
  orange:    '25 95% 53%',
  amber:     '38 92% 50%',
  yellow:    '48 96% 53%',
  'yellow-300': '54 97% 60%',
  lime:      '84 85% 48%',
  green:     '142 71% 45%',
  emerald:   '152 76% 40%',
  teal:      '187 92% 41%',
  cyan:      '189 94% 43%',
  sky:       '199 89% 48%',
  'sky-300': '199 95% 66%',
  slate:     '215 25% 27%',
  gray:      '220 9% 46%',
  zinc:      '240 4% 46%',
  neutral:   '0 0% 46%',
};

const ThemeContext = createContext({
  darkMode: true,
  setDarkMode: () => {},
  langue: 'fr',
  setLangue: () => {},
  accentColor: 'teal',
  setAccentColor: () => {},
  prefsLoaded: false,
});

// --- Contraste (WCAG AA) ---
function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
function luminance([r, g, b]) {
  const c = [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(l1, l2) {
  const [a, b] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (a + 0.05) / (b + 0.05);
}
const WHITE_LUM = 1;
const DARK_FG = '228 25% 7%';
const DARK_FG_LUM = luminance(hslToRgb(228, 25, 7));

// Retourne la couleur d'accent lisible et la couleur de texte à poser dessus
function readableAccent(hslStr, isDark) {
  const [h, s, l] = hslStr.split(' ').map(parseFloat);
  let light = l;
  if (!isDark) {
    // Mode clair : on fonce l'accent jusqu'à un contraste >= 4.7 avec le blanc
    while (light > 18 && contrast(WHITE_LUM, luminance(hslToRgb(h, s, light))) < 4.7) light -= 1;
    return { primary: `${h} ${s}% ${light}%`, foreground: '0 0% 100%' };
  }
  // Mode sombre : on garde la couleur et on choisit le texte (blanc ou sombre) le plus lisible
  const lum = luminance(hslToRgb(h, s, l));
  const fg = contrast(WHITE_LUM, lum) >= contrast(DARK_FG_LUM, lum) ? '0 0% 100%' : DARK_FG;
  return { primary: `${h} ${s}% ${l}%`, foreground: fg };
}

export function ThemeProvider({ children }) {
  const [darkMode, setDarkModeState] = useState(false);
  const [langue, setLangueState] = useState('fr');
  const [accentColor, setAccentColorState] = useState('pink');
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const currentAccent = React.useRef(null);

  const applyDark = (dark) => {
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    // Le contraste dépend du mode : on recalcule l'accent courant
    if (currentAccent.current) applyAccent(currentAccent.current);
  };

  const applyAccent = (color) => {
    currentAccent.current = color;
    const isDark = document.documentElement.classList.contains('dark');
    const baseHsl = COLOR_HSL_MAP[color] || COLOR_HSL_MAP['teal'];
    const { primary: hsl, foreground } = readableAccent(baseHsl, isDark);
    // Parse H S L to create nuances
    const [h, s, l] = hsl.split(' ');
    const hNum = parseFloat(h);
    const sNum = parseFloat(s);
    const lNum = parseFloat(l);
    // Lighter shade (for soft backgrounds)
    const hslLight = `${hNum} ${Math.max(sNum - 10, 30)}% ${Math.min(lNum + 20, 75)}%`;
    // Darker shade
    const hslDark = `${hNum} ${sNum} ${Math.max(lNum - 10, 20)}%`;
    // Muted (lower saturation)
    const hslMuted = `${hNum} ${Math.max(sNum - 25, 25)}% ${Math.min(lNum + 10, 65)}%`;
    document.documentElement.style.setProperty('--primary', hsl);
    document.documentElement.style.setProperty('--primary-foreground', foreground);
    document.documentElement.style.setProperty('--sidebar-primary-foreground', foreground);
    document.documentElement.style.setProperty('--primary-light', hslLight);
    document.documentElement.style.setProperty('--primary-dark', hslDark);
    document.documentElement.style.setProperty('--primary-muted', hslMuted);
    document.documentElement.style.setProperty('--ring', hsl);
    document.documentElement.style.setProperty('--sidebar-primary', hsl);
    document.documentElement.style.setProperty('--sidebar-ring', hsl);
    document.documentElement.style.setProperty('--chart-1', hsl);
    document.documentElement.style.setProperty('--chart-2', hslLight);
    document.documentElement.style.setProperty('--chart-3', hslMuted);
  };

  useEffect(() => {
    base44.auth.me().then(user => {
      if (!user?.email) { applyDark(true); applyAccent('teal'); setPrefsLoaded(true); return; }
      return base44.entities.UserPreferences.filter({ created_by: user.email });
    }).then(list => {
      if (!list) return;
      if (list.length > 0) {
        const p = list[0];
        const dark = p.mode_sombre !== false;
        const color = p.couleur_theme || 'teal';
        const lang = p.langue || 'fr';
        setDarkModeState(dark);
        setLangueState(lang);
        setAccentColorState(color);
        applyDark(dark);
        applyAccent(color);
      } else {
        applyDark(false);
        applyAccent('pink');
      }
      setPrefsLoaded(true);
    }).catch(() => { applyDark(false); applyAccent('pink'); setPrefsLoaded(true); });
  }, []);

  const setDarkMode = (val) => { setDarkModeState(val); applyDark(val); };
  const setLangue = (val) => setLangueState(val);
  const setAccentColor = (val) => { setAccentColorState(val); applyAccent(val); };

  return (
    <ThemeContext.Provider value={{ darkMode, setDarkMode, langue, setLangue, accentColor, setAccentColor, prefsLoaded }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);