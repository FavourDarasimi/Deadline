import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useStudy } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';

export default function StudyScreen() {
  const { decks, cards } = useStudy();
  const colors = useTheme();

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <View style={styles.center}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              borderTopColor: colors.glassBorder,
            },
          ]}>
          <View style={[styles.iconCircle, { backgroundColor: colors.glassDarkTint }]}>
            <MaterialIcons name="school" size={34} color={colors.text} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Study</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {decks.length === 0
              ? 'Flashcard decks, spaced repetition, and AI-generated quizzes will live here.'
              : `${decks.length} decks and ${cards.length} cards saved in SQLite.`}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    padding: 28,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
