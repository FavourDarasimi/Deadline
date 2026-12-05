import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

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
    backgroundColor: '#F6F6F4',
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbTopRight: {
    width: 250,
    height: 250,
    top: -95,
    right: -100,
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
  },
  orbMidLeft: {
    width: 200,
    height: 200,
    top: 270,
    left: -120,
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 22,
  },
  ringBottomRight: {
    width: 230,
    height: 230,
    bottom: 35,
    right: -115,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  orbBottomLeft: {
    width: 145,
    height: 145,
    bottom: -55,
    left: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.055)',
  },
});
