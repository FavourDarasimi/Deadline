import { Platform } from 'react-native';

import type { ItemType } from '@/types/deadline';

export const Colors = {
  light: {
    text: '#141413',
    background: '#F7F5F0',
    backgroundElement: '#FFFFFF',
    backgroundSubtle: '#EFECE6',
    backgroundSelected: '#E6E2D8',
    textSecondary: '#6B6A65',
    border: '#E5E1D8',
    primary: '#4F46E5',
    primarySoft: '#EEF2FF',
    primaryText: '#FFFFFF',
    danger: '#E11D48',
    dangerBg: '#FFF1F2',
    dangerBorder: '#FECDD3',
    warning: '#D97706',
    warningBg: '#FFFBEB',
    warningBorder: '#FDE68A',
    success: '#059669',
    successBg: '#ECFDF5',
    successBorder: '#A7F3D0',
    typeColors: {
      assignment: { accent: '#4F46E5', bg: '#EEF2FF', text: '#4338CA' },
      presentation: { accent: '#EA580C', bg: '#FFF7ED', text: '#C2410C' },
      exam: { accent: '#E11D48', bg: '#FFF1F2', text: '#BE123C' },
      other: { accent: '#0D9488', bg: '#F0FDFA', text: '#0F766E' },
    } satisfies Record<ItemType, { accent: string; bg: string; text: string }>,
  },
  dark: {
    text: '#F5F4F0',
    background: '#0D0E12',
    backgroundElement: '#161820',
    backgroundSubtle: '#1E212B',
    backgroundSelected: '#262A36',
    textSecondary: '#9CA3AF',
    border: '#252834',
    primary: '#6366F1',
    primarySoft: '#1E1B4B',
    primaryText: '#FFFFFF',
    danger: '#FB7185',
    dangerBg: '#2B1219',
    dangerBorder: '#881337',
    warning: '#FBBF24',
    warningBg: '#291E0B',
    warningBorder: '#78350F',
    success: '#34D399',
    successBg: '#0B291F',
    successBorder: '#065F46',
    typeColors: {
      assignment: { accent: '#818CF8', bg: '#1E1B4B', text: '#A5B4FC' },
      presentation: { accent: '#FB923C', bg: '#2C1608', text: '#FDBA74' },
      exam: { accent: '#FB7185', bg: '#2B1219', text: '#FDA4AF' },
      other: { accent: '#2DD4BF', bg: '#0B2926', text: '#5EEAD4' },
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
