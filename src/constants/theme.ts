import { Platform } from 'react-native';

import type { ItemType } from '@/types/deadline';

export const Colors = {
  light: {
    text: '#000000',
    textSecondary: 'rgba(0, 0, 0, 0.56)',
    textMuted: 'rgba(0, 0, 0, 0.38)',
    background: '#ECECEC',
    backgroundElement: 'rgba(255, 255, 255, 0.72)',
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
    orbPrimary: 'rgba(0, 0, 0, 0.08)',
    orbSecondary: 'rgba(0, 0, 0, 0.06)',
    orbRingBorder: 'rgba(255, 255, 255, 0.85)',
    orbRingBg: 'rgba(0, 0, 0, 0.04)',
    orbTertiary: 'rgba(0, 0, 0, 0.055)',
    typeColors: {
      assignment: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.06)', text: '#000000' },
      presentation: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.06)', text: '#000000' },
      exam: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.09)', text: '#000000' },
      other: { accent: '#000000', bg: 'rgba(0, 0, 0, 0.05)', text: '#000000' },
    } satisfies Record<ItemType, { accent: string; bg: string; text: string }>,
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.62)',
    textMuted: 'rgba(255, 255, 255, 0.40)',
    background: '#0D0D0F',
    backgroundElement: 'rgba(28, 28, 32, 0.78)',
    glassSurface: 'rgba(255, 255, 255, 0.07)',
    glassSurfaceStrong: 'rgba(255, 255, 255, 0.12)',
    glassSurfaceMuted: 'rgba(255, 255, 255, 0.04)',
    glassDarkTint: 'rgba(255, 255, 255, 0.08)',
    glassDarkTintStrong: 'rgba(255, 255, 255, 0.14)',
    glassBorder: 'rgba(255, 255, 255, 0.22)',
    border: 'rgba(255, 255, 255, 0.12)',
    borderStrong: 'rgba(255, 255, 255, 0.28)',
    primary: '#FFFFFF',
    primarySoft: 'rgba(255, 255, 255, 0.10)',
    primaryText: '#000000',
    orbPrimary: 'rgba(255, 255, 255, 0.06)',
    orbSecondary: 'rgba(255, 255, 255, 0.04)',
    orbRingBorder: 'rgba(255, 255, 255, 0.08)',
    orbRingBg: 'rgba(255, 255, 255, 0.03)',
    orbTertiary: 'rgba(255, 255, 255, 0.04)',
    typeColors: {
      assignment: { accent: '#FFFFFF', bg: 'rgba(255, 255, 255, 0.09)', text: '#FFFFFF' },
      presentation: { accent: '#FFFFFF', bg: 'rgba(255, 255, 255, 0.09)', text: '#FFFFFF' },
      exam: { accent: '#FFFFFF', bg: 'rgba(255, 255, 255, 0.14)', text: '#FFFFFF' },
      other: { accent: '#FFFFFF', bg: 'rgba(255, 255, 255, 0.07)', text: '#FFFFFF' },
    } satisfies Record<ItemType, { accent: string; bg: string; text: string }>,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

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
