import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useStudy } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';

const FEATURES = [
  {
    icon: 'style' as const,
    title: 'Flashcards',
    detail: 'Keep course concepts close at hand.',
  },
  {
    icon: 'autorenew' as const,
    title: 'Spaced review',
    detail: 'Build a steady rhythm that sticks.',
  },
  {
    icon: 'auto-awesome' as const,
    title: 'Quick quizzes',
    detail: 'Turn what you know into practice.',
  },
];

export default function StudyScreen() {
  const { decks, cards } = useStudy();
  const colors = useTheme();
  const hasStudyData = decks.length > 0;

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <Animated.View
          entering={FadeInDown.duration(220)}
          style={[styles.hero, { backgroundColor: colors.primary }]}>
          <View style={styles.heroIcon}>
            <MaterialIcons name="school" size={23} color={colors.primary} />
          </View>
          <Text style={[styles.eyebrow, { color: 'rgba(255,255,255,0.64)' }]}>
            STUDY TOOLS IN PROGRESS
          </Text>
          <Text style={[styles.title, { color: colors.primaryText }]}>
            A little more focus,
            {'\n'}one day at a time.
          </Text>
          <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.72)' }]}>
            Flashcards and focused review tools are taking shape.
          </Text>
          {hasStudyData && (
            <View
              style={[
                styles.studySummary,
                {
                  backgroundColor: 'rgba(255,255,255,0.10)',
                  borderColor: 'rgba(255,255,255,0.18)',
                },
              ]}>
              <Text style={[styles.summaryValue, { color: colors.primaryText }]}>
                {decks.length}
              </Text>
              <Text style={[styles.summaryLabel, { color: 'rgba(255,255,255,0.7)' }]}>
                {decks.length === 1 ? 'deck' : 'decks'}
              </Text>
              <View style={[styles.summaryDivider, { backgroundColor: 'rgba(255,255,255,0.22)' }]} />
              <Text style={[styles.summaryValue, { color: colors.primaryText }]}>
                {cards.length}
              </Text>
              <Text style={[styles.summaryLabel, { color: 'rgba(255,255,255,0.7)' }]}>
                {cards.length === 1 ? 'card' : 'cards'}
              </Text>
            </View>
          )}
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(70).duration(200)}
          style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionEyebrow, { color: colors.textSecondary }]}>
              COMING INTO FOCUS
            </Text>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              A better way to review
            </Text>
          </View>
          <MaterialIcons name="north-east" size={20} color={colors.textSecondary} />
        </Animated.View>

        {FEATURES.map((feature, index) => (
          <Animated.View
            key={feature.title}
            entering={FadeInDown.delay(100 + index * 35).duration(180)}
            style={[
              styles.featureCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
              },
            ]}>
            <View style={[styles.featureIcon, { backgroundColor: colors.glassDarkTint }]}>
              <MaterialIcons name={feature.icon} size={21} color={colors.text} />
            </View>
            <View style={styles.featureCopy}>
              <Text style={[styles.featureTitle, { color: colors.text }]}>
                {feature.title}
              </Text>
              <Text style={[styles.featureDetail, { color: colors.textSecondary }]}>
                {feature.detail}
              </Text>
            </View>
            <MaterialIcons name="schedule" size={18} color={colors.textMuted} />
          </Animated.View>
        ))}

        <Text style={[styles.footer, { color: colors.textSecondary }]}>
          {hasStudyData
            ? 'Your study data is saved on this device.'
            : 'Your study tools are getting ready. Your study data will stay on this device.'}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 30,
    gap: 12,
  },
  hero: {
    padding: 23,
    borderRadius: 28,
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 5,
  },
  heroIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1.2,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: -3,
    maxWidth: 280,
  },
  studySummary: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 15,
    marginTop: 5,
  },
  summaryValue: {
    fontSize: 17,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
  },
  summaryDivider: {
    width: 1,
    height: 20,
    marginHorizontal: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 2,
  },
  sectionEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  featureCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 1,
  },
  featureIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureCopy: {
    flex: 1,
    gap: 3,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  featureDetail: {
    fontSize: 12,
  },
  footer: {
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 4,
  },
});
