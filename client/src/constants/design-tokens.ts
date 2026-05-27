/**
 * Design Tokens
 * Central source of truth for all design values.
 * Change here → reflects everywhere.
 */

// Typography
export const FONT = {
  family: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  size: {
    xs: '0.6875rem',    // 11px - badges, tags
    sm: '0.75rem',      // 12px - labels, meta, secondary
    base: '0.875rem',   // 14px - body text, default
    md: '0.9375rem',    // 15px - slightly emphasized body
    lg: '1.125rem',     // 18px - section titles
    xl: '1.25rem',      // 20px - page titles
    '2xl': '1.5rem',    // 24px - hero numbers
    '3xl': '2rem',      // 32px - big stats
  },
  weight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: '1.2',
    snug: '1.35',
    normal: '1.5',
    relaxed: '1.625',
  },
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.025em',
    wider: '0.05em',
  },
} as const;

// Spacing scale (in px, used as reference)
export const SPACING = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '32px',
  '4xl': '40px',
  '5xl': '48px',
} as const;

// Border radius
export const RADIUS = {
  sm: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  full: '9999px',
} as const;

// Shadows
export const SHADOW = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.04)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.06)',
} as const;

// Transitions
export const TRANSITION = {
  fast: '150ms ease',
  normal: '200ms ease',
  slow: '300ms ease',
} as const;

// Z-index scale
export const Z_INDEX = {
  dropdown: 10,
  sticky: 20,
  navbar: 30,
  sidebar: 40,
  overlay: 50,
  modal: 60,
  toast: 70,
} as const;

// Breakpoints (reference only - use Tailwind classes)
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

// Layout
export const LAYOUT = {
  sidebarWidth: '260px',
  navbarHeight: '56px',
  maxContentWidth: '1400px',
  mobileBottomNavHeight: '60px',
} as const;
