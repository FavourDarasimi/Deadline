import { Platform } from 'react-native';

import type { ItemType } from '@/types/deadline';

export const MonochromeTheme = {
  text: '#000000',
  textSecondary: 'rgba(0, 0, 0, 0.56)',
  textMuted: 'rgba(0, 0, 0, 0.38)',
  background: '#ECECEC',
  glassSurface: 'rgba(255, 255, 255, 0.55)',
  glassSurfaceStrong: 'rgba(255, 255, 255, 0.78)',
  glassSurfaceMuted: 'rgba(255, 255, 255, 0.38)',
  glassDarkTint: 'rgba(0, 0, 0, 0.06)',
  glassDarkTintStrong: 'rgba(0, 0, 0, 0.10)',
  glassBorder: 'rgba(255, 255, 255, 0.92)',
  border: 'rgba(0, 0, 0, 0.11)',
  borderStrong: 'rgba(0, 0, 0, 0.28)',
  primary: '#000000',
  primarySoft: 'rgba(0, 0, 0, 0.07)',
  primaryText: '#FFFFFF',
  // Semantic tokens mapped strictly to black & white
  danger: '#000000',
  dangerBg: 'rgba(0, 0, 0, 0.07)',
  dangerBorder: 'rgba(0, 0, 0, 0.32)',
  warning: '#000000',
  warningBg: 'rgba(255, 255, 255, 0.78)',
  warningBorder: 'rgba(0, 0, 0, 0.22)',
  success: '#000000',
  successBg: 'rgba(255, 255, 255, 0.52)',
  successBorder: 'rgba(0, 0, 0, 0.16)',
  typeColors: {
    assignment: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.06)', text: '#000000' },
    presentation: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.06)', text: '#000000' },
    exam: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.09)', text: '#000000' },
    other: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.05)', text: '#000000' },
  } satisfies Record<ItemType, { accent: string; bg: string; text: string }>,
} as const;

export const Colors = {
  light: MonochromeTheme,
  dark: MonochromeTheme,
} as const;

export type ThemeColor = keyof typeof MonochromeTheme;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
