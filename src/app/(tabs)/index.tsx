import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useDeadlines, useStudy, useTimetable } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';
import { formatRelativeDue } from '@/utils/reminders';

export default function HomeDashboardScreen() {
  const { items } = useDeadlines();
  const { classSlots } = useTimetable();
  const { decks, cards } = useStudy();
  const colors = useTheme();

  const { overdueCount, upcomingCount, nextDeadline } = useMemo(() => {
    const now = Date.now();
    const pending = items.filter((i) => i.status === 'pending');
    const overdue = pending.filter((i) => new Date(i.dueAt).getTime() < now);
    const upcoming = pending
      .filter((i) => new Date(i.dueAt).getTime() >= now)
      .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());

    return {
      overdueCount: overdue.length,
      upcomingCount: upcoming.length,
      nextDeadline: upcoming[0] ?? overdue[0] ?? null,
    };
  }, [items]);

  const dueCardsCount = useMemo(() => {
    const now = Date.now();
    return cards.filter((c) => new Date(c.dueAt).getTime() <= now).length;
  }, [cards]);

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <Animated.View
          entering={FadeInDown.duration(220)}
          style={[
            styles.hero,
            {
              backgroundColor: colors.primary,
              shadowColor: colors.text,
            },
          ]}>
          <View style={styles.heroTop}>
            <View style={styles.brandMark}>
              <MaterialIcons name="auto-awesome" size={14} color={colors.primary} />
            </View>
            <Text style={[styles.heroEyebrow, { color: 'rgba(255,255,255,0.68)' }]}>
              SEMESTER / OVERVIEW
            </Text>
          </View>
          <Text style={[styles.heroHeading, { color: colors.primaryText }]}>
            A clearer view
            {'\n'}of what&apos;s next.
          </Text>
          <Text style={[styles.heroSubtext, { color: 'rgba(255,255,255,0.72)' }]}>
            Your classes, deadlines, and study time — all in one place.
          </Text>

          <View
            style={[
              styles.heroHighlight,
              {
                backgroundColor: 'rgba(255,255,255,0.10)',
                borderColor: 'rgba(255,255,255,0.18)',
              },
            ]}>
            <View style={styles.heroHighlightCopy}>
              <Text style={[styles.heroHighlightLabel, { color: 'rgba(255,255,255,0.64)' }]}>
                {nextDeadline ? 'UP NEXT' : 'LOOKING GOOD'}
              </Text>
              <Text
                style={[styles.heroHighlightTitle, { color: colors.primaryText }]}
                numberOfLines={1}>
                {nextDeadline?.title ?? 'Nothing due right now'}
              </Text>
              <Text
                style={[styles.heroHighlightMeta, { color: 'rgba(255,255,255,0.72)' }]}
                numberOfLines={1}>
                {nextDeadline
                  ? `${nextDeadline.courseCode}  ·  ${formatRelativeDue(nextDeadline.dueAt)}`
                  : `${classSlots.length} weekly classes · ${decks.length} study decks`}
              </Text>
            </View>
            <MaterialIcons name="arrow-outward" size={20} color={colors.primaryText} />
          </View>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatValue, { color: colors.primaryText }]}>
                {upcomingCount}
              </Text>
              <Text style={[styles.heroStatLabel, { color: 'rgba(255,255,255,0.64)' }]}>
                upcoming
              </Text>
            </View>
            <View style={[styles.heroStatDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatValue, { color: colors.primaryText }]}>
                {overdueCount}
              </Text>
              <Text style={[styles.heroStatLabel, { color: 'rgba(255,255,255,0.64)' }]}>
                overdue
              </Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(70).duration(200)}
          style={styles.sectionHeading}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
              YOUR SPACE
            </Text>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Everything in its place
            </Text>
          </View>
          <MaterialIcons name="dashboard-customize" size={21} color={colors.textSecondary} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(200)}>
          <Pressable
            onPress={() => router.push('/(tabs)/deadlines')}
            style={({ pressed }) => [
              styles.moduleCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}>
            <View style={styles.moduleHeader}>
              <View style={[styles.iconBadge, { backgroundColor: colors.glassDarkTint }]}>
                <MaterialIcons name="event-note" size={20} color={colors.text} />
              </View>
              <View style={styles.moduleTitleWrap}>
                <Text style={[styles.moduleTitle, { color: colors.text }]}>Deadlines</Text>
                <Text style={[styles.moduleSub, { color: colors.textSecondary }]}>
                  {overdueCount > 0
                    ? `${overdueCount} overdue · ${upcomingCount} coming up`
                    : `${upcomingCount} coming up`}
                </Text>
              </View>
              <View style={[styles.moduleCount, { backgroundColor: colors.glassDarkTint }]}>
                <Text style={[styles.moduleCountText, { color: colors.text }]}>
                  {items.length}
                </Text>
              </View>
            </View>
            <MaterialIcons name="arrow-outward" size={16} color={colors.textSecondary} style={styles.moduleArrow} />
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140).duration(200)}>
          <Pressable
            onPress={() => router.push('/(tabs)/timetable')}
            style={({ pressed }) => [
              styles.moduleCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}>
            <View style={styles.moduleHeader}>
              <View style={[styles.iconBadge, { backgroundColor: colors.glassDarkTint }]}>
                <MaterialIcons name="calendar-today" size={18} color={colors.text} />
              </View>
              <View style={styles.moduleTitleWrap}>
                <Text style={[styles.moduleTitle, { color: colors.text }]}>Timetable</Text>
                <Text style={[styles.moduleSub, { color: colors.textSecondary }]}>
                  {classSlots.length === 0
                    ? 'Your week, beautifully planned'
                    : `${classSlots.length} classes this week`}
                </Text>
              </View>
              <View style={[styles.moduleCount, { backgroundColor: colors.glassDarkTint }]}>
                <Text style={[styles.moduleCountText, { color: colors.text }]}>
                  {classSlots.length}
                </Text>
              </View>
            </View>
            <MaterialIcons name="arrow-outward" size={16} color={colors.textSecondary} style={styles.moduleArrow} />
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(180).duration(200)}>
          <Pressable
            onPress={() => router.push('/(tabs)/study')}
            style={({ pressed }) => [
              styles.moduleCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}>
            <View style={styles.moduleHeader}>
              <View style={[styles.iconBadge, { backgroundColor: colors.glassDarkTint }]}>
                <MaterialIcons name="school" size={20} color={colors.text} />
              </View>
              <View style={styles.moduleTitleWrap}>
                <Text style={[styles.moduleTitle, { color: colors.text }]}>Study</Text>
                <Text style={[styles.moduleSub, { color: colors.textSecondary }]}>
                  {decks.length === 0
                    ? 'A calm space for focused study'
                    : `${decks.length} decks · ${dueCardsCount} cards due`}
                </Text>
              </View>
              <View style={[styles.moduleCount, { backgroundColor: colors.glassDarkTint }]}>
                <Text style={[styles.moduleCountText, { color: colors.text }]}>
                  {decks.length}
                </Text>
              </View>
            </View>
            <MaterialIcons name="arrow-outward" size={16} color={colors.textSecondary} style={styles.moduleArrow} />
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 12,
  },
  hero: {
    padding: 22,
    borderRadius: 28,
    overflow: 'hidden',
    gap: 15,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 5,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 25,
    height: 25,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heroHeading: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1.3,
  },
  heroSubtext: {
    maxWidth: 280,
    fontSize: 13,
    lineHeight: 19,
    marginTop: -7,
  },
  heroHighlight: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  heroHighlightCopy: {
    flex: 1,
    gap: 3,
  },
  heroHighlightLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  heroHighlightTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  heroHighlightMeta: {
    fontSize: 11,
    fontWeight: '500',
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 2,
  },
  heroStat: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  heroStatValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  heroStatLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  heroStatDivider: {
    width: 1,
    height: 19,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 3,
  },
  moduleCard: {
    minHeight: 82,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 1,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTitleWrap: {
    flex: 1,
    gap: 3,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  moduleSub: {
    fontSize: 12,
  },
  moduleCount: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleCountText: {
    fontSize: 12,
    fontWeight: '800',
  },
  moduleArrow: {
    position: 'absolute',
    bottom: 13,
    right: 14,
  },
});
