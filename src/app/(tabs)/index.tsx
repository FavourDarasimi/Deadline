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
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View entering={FadeInDown.delay(30).springify()} style={styles.headerBlock}>
          <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
            SEMESTER OVERVIEW
          </Text>
          <Text style={[styles.heading, { color: colors.text }]}>
            Stay on top of your week
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).springify()}>
          <Pressable
            onPress={() => router.push('/(tabs)/deadlines')}
            style={({ pressed }) => [
              styles.moduleCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                borderTopColor: colors.glassBorder,
                opacity: pressed ? 0.85 : 1,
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
                    ? `${overdueCount} overdue · ${upcomingCount} upcoming`
                    : `${upcomingCount} upcoming`}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textSecondary} />
            </View>
            {nextDeadline && (
              <View
                style={[
                  styles.highlightRow,
                  { backgroundColor: colors.glassDarkTint, borderColor: colors.border },
                ]}>
                <Text style={[styles.highlightCourse, { color: colors.text }]}>
                  {nextDeadline.courseCode}
                </Text>
                <Text
                  style={[styles.highlightTitle, { color: colors.text }]}
                  numberOfLines={1}>
                  {nextDeadline.title}
                </Text>
                <Text style={[styles.highlightMeta, { color: colors.textSecondary }]}>
                  {formatRelativeDue(nextDeadline.dueAt)}
                </Text>
              </View>
            )}
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(130).springify()}>
          <Pressable
            onPress={() => router.push('/(tabs)/timetable')}
            style={({ pressed }) => [
              styles.moduleCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                borderTopColor: colors.glassBorder,
                opacity: pressed ? 0.85 : 1,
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
                    ? 'No classes added yet'
                    : `${classSlots.length} weekly class slots`}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textSecondary} />
            </View>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(180).springify()}>
          <Pressable
            onPress={() => router.push('/(tabs)/study')}
            style={({ pressed }) => [
              styles.moduleCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                borderTopColor: colors.glassBorder,
                opacity: pressed ? 0.85 : 1,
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
                    ? 'No study decks yet'
                    : `${decks.length} decks · ${dueCardsCount} cards due`}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textSecondary} />
            </View>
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
    padding: 16,
    gap: 14,
  },
  headerBlock: {
    marginBottom: 4,
    gap: 4,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heading: {
    fontSize: 24,
    fontWeight: '800',
  },
  moduleCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTitleWrap: {
    flex: 1,
    gap: 2,
  },
  moduleTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  moduleSub: {
    fontSize: 13,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  highlightCourse: {
    fontSize: 11,
    fontWeight: '800',
  },
  highlightTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  highlightMeta: {
    fontSize: 12,
  },
});
