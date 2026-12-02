import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * Monochrome, gradient-free backdrop with soft translucent geometric shapes
 * so glassmorphic cards have visible depth behind them in light & dark mode.
 */
export function GlassBackdrop() {
  const colors = useTheme();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      pointerEvents="none">
      <View
        style={[
          styles.orb,
          styles.orbTopRight,
          { backgroundColor: colors.orbPrimary },
        ]}
      />
      <View
        style={[
          styles.orb,
          styles.orbMidLeft,
          { backgroundColor: colors.orbSecondary },
        ]}
      />
      <View
        style={[
          styles.ring,
          styles.ringBottomRight,
          {
            borderColor: colors.orbRingBorder,
            backgroundColor: colors.orbRingBg,
          },
        ]}
      />
      <View
        style={[
          styles.orb,
          styles.orbBottomLeft,
          { backgroundColor: colors.orbTertiary },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#ECECEC',
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbTopRight: {
    width: 280,
    height: 280,
    top: -70,
    right: -80,
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
  },
  orbMidLeft: {
    width: 220,
    height: 220,
    top: 240,
    left: -90,
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 28,
  },
  ringBottomRight: {
    width: 260,
    height: 260,
    bottom: 60,
    right: -95,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  orbBottomLeft: {
    width: 160,
    height: 160,
    bottom: -40,
    left: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.055)',
  },
});
