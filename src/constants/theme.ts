export interface AppThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
}

export const LIGHT_COLORS: AppThemeColors = {
  background: '#F4F8FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF5FA',
  primary: '#0B6E99',
  primaryDark: '#074F70',
  primaryLight: '#E3F2FA',
  accent: '#0EA5E9',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  border: '#DCE6EE',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  error: '#B91C1C',
  errorBg: '#FEE2E2',
};

export const DARK_COLORS: AppThemeColors = {
  background: '#0B1220',
  surface: '#141E30',
  surfaceAlt: '#1B2840',
  primary: '#38BDF8',
  primaryDark: '#0284C7',
  primaryLight: '#17334D',
  accent: '#22D3EE',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  border: '#263650',
  success: '#4ADE80',
  successBg: '#123624',
  warning: '#FBBF24',
  warningBg: '#3D2E10',
  error: '#F87171',
  errorBg: '#3F181D',
};

// Backwards-compatible default palette used by static StyleSheets.
export const COLORS = LIGHT_COLORS;
