import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DeadlineCard } from '@/components/DeadlineCard';
import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useDeadlines } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';
import type { DeadlineItem } from '@/types/deadline';

interface DeadlineSection {
  title: string;
  key: 'overdue' | 'upcoming' | 'done';
  data: DeadlineItem[];
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function DeadlinesScreen() {
  const { items, permissionState, toggleItemStatus } = useDeadlines();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const fabScale = useSharedValue(1);

  const fabAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  useFocusEffect(
    useCallback(() => {
      setNowMs(Date.now());
      const interval = setInterval(() => setNowMs(Date.now()), 60_000);
      return () => clearInterval(interval);
    }, [])
  );

  const { sections, counts } = useMemo(() => {
    const overdue: DeadlineItem[] = [];
    const upcoming: DeadlineItem[] = [];
    const done: DeadlineItem[] = [];

    for (const item of items) {
      if (item.status === 'done') {
        done.push(item);
      } else if (new Date(item.dueAt).getTime() < nowMs) {
        overdue.push(item);
      } else {
        upcoming.push(item);
      }
    }

    const byNearestDue = (a: DeadlineItem, b: DeadlineItem) =>
      new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();

    overdue.sort(byNearestDue);
    upcoming.sort(byNearestDue);
    done.sort((a, b) => new Date(b.dueAt).getTime() - new Date(a.dueAt).getTime());

    const result: DeadlineSection[] = [];
    if (overdue.length > 0) result.push({ title: 'Overdue', key: 'overdue', data: overdue });
    if (upcoming.length > 0) result.push({ title: 'Upcoming', key: 'upcoming', data: upcoming });
    if (done.length > 0) result.push({ title: 'Done', key: 'done', data: done });

    return {
      sections: result,
      counts: {
        overdue: overdue.length,
        upcoming: upcoming.length,
        done: done.length,
      },
    };
  }, [items, nowMs]);

  return (
    <View style={styles.container}>
      <GlassBackdrop />

      {permissionState === 'denied' && (
        <Animated.View
          entering={FadeInDown.springify()}
          style={[
            styles.banner,
            {
              backgroundColor: colors.glassSurfaceStrong,
              borderColor: colors.borderStrong,
            },
          ]}>
          <MaterialIcons name="notifications-off" size={20} color={colors.text} />
          <Text style={[styles.bannerText, { color: colors.text }]}>
            Notifications are off. Enable them in system settings to get reminders.
          </Text>
          <Pressable
            onPress={() => Linking.openSettings()}
            style={({ pressed }) => [
              styles.bannerBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
            ]}>
            <Text style={[styles.bannerBtnText, { color: colors.primaryText }]}>
              Settings
            </Text>
          </Pressable>
        </Animated.View>
      )}

      {sections.length === 0 ? (
        <Animated.View entering={FadeIn.duration(350)} style={styles.emptyContainer}>
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                borderTopColor: colors.glassBorder,
              },
            ]}>
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: colors.glassDarkTint, borderColor: colors.border },
              ]}>
              <MaterialIcons name="event-available" size={40} color={colors.text} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              All clear for now
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Track assignments, presentations, and exams offline with custom reminder
              schedules.
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/deadlines/item')}
              style={({ pressed }) => [
                styles.emptyCta,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <MaterialIcons name="add" size={20} color={colors.primaryText} />
              <Text style={[styles.emptyCtaText, { color: colors.primaryText }]}>
                Add your first deadline
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Animated.View entering={FadeInDown.duration(300)} style={styles.statsRow}>
              <View
                style={[
                  styles.statCard,
                  {
                    backgroundColor:
                      counts.overdue > 0 ? colors.primary : colors.glassSurface,
                    borderColor:
                      counts.overdue > 0 ? colors.primary : colors.border,
                    borderTopColor:
                      counts.overdue > 0 ? colors.primary : colors.glassBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.statNumber,
                    { color: counts.overdue > 0 ? colors.primaryText : colors.text },
                  ]}>
                  {counts.overdue}
                </Text>
                <Text
                  style={[
                    styles.statLabel,
                    {
                      color:
                        counts.overdue > 0
                          ? colors.primaryText
                          : colors.textSecondary,
                    },
                  ]}>
                  Overdue
                </Text>
              </View>

              <View
                style={[
                  styles.statCard,
                  {
                    backgroundColor: colors.glassSurface,
                    borderColor: colors.border,
                    borderTopColor: colors.glassBorder,
                  },
                ]}>
                <Text style={[styles.statNumber, { color: colors.text }]}>
                  {counts.upcoming}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  Upcoming
                </Text>
              </View>

              <View
                style={[
                  styles.statCard,
                  {
                    backgroundColor: colors.glassSurface,
                    borderColor: colors.border,
                    borderTopColor: colors.glassBorder,
                  },
                ]}>
                <Text style={[styles.statNumber, { color: colors.text }]}>
                  {counts.done}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  Done
                </Text>
              </View>
            </Animated.View>
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 104 + insets.bottom },
          ]}
          SectionSeparatorComponent={() => <View style={styles.sectionSpacer} />}
          ItemSeparatorComponent={() => <View style={styles.itemSpacer} />}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <View style={styles.sectionLeft}>
                <View
                  style={[
                    styles.sectionDot,
                    {
                      backgroundColor:
                        section.key === 'done' ? colors.textMuted : colors.primary,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.sectionTitle,
                    {
                      color:
                        section.key === 'overdue' ? colors.text : colors.textSecondary,
                    },
                  ]}>
                  {section.title}
                </Text>
              </View>
              <View
                style={[
                  styles.countPill,
                  {
                    backgroundColor: colors.glassSurfaceStrong,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.countPillText, { color: colors.text }]}>
                  {section.data.length}
                </Text>
              </View>
            </View>
          )}
          renderItem={({ item, index, section }) => (
            <DeadlineCard
              item={item}
              index={index}
              isOverdue={section.key === 'overdue'}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/deadlines/item',
                  params: { id: item.id },
                })
              }
              onToggleDone={() => toggleItemStatus(item.id)}
            />
          )}
        />
      )}

      <Animated.View
        entering={ZoomIn.delay(150).springify().damping(14)}
        style={[styles.fabWrapper, { bottom: 20 }]}>
        <AnimatedPressable
          onPress={() => router.push('/(tabs)/deadlines/item')}
          onPressIn={() => {
            fabScale.value = withSpring(0.9, { damping: 14, stiffness: 320 });
          }}
          onPressOut={() => {
            fabScale.value = withSpring(1, { damping: 14, stiffness: 320 });
          }}
          accessibilityLabel="Add deadline"
          style={[
            styles.fab,
            fabAnimatedStyle,
            {
              backgroundColor: colors.primary,
              borderColor: colors.glassBorder,
            },
          ]}>
          <MaterialIcons name="add" size={28} color={colors.primaryText} />
        </AnimatedPressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  bannerBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  bannerBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 8,
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionSpacer: {
    height: 8,
  },
  itemSpacer: {
    height: 10,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyCard: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 14,
  },
  emptyCtaText: {
    fontSize: 15,
    fontWeight: '700',
  },
  fabWrapper: {
    position: 'absolute',
    right: 20,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
  },
});
