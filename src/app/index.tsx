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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DeadlineCard } from '@/components/DeadlineCard';
import { useDeadlines } from '@/context/DeadlinesContext';
import { useTheme } from '@/hooks/use-theme';
import type { DeadlineItem } from '@/types/deadline';

interface DeadlineSection {
  title: string;
  key: 'overdue' | 'upcoming' | 'done';
  data: DeadlineItem[];
}

export default function HomeScreen() {
  const { items, permissionState, toggleItemStatus } = useDeadlines();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useFocusEffect(
    useCallback(() => {
      setNowMs(Date.now());
      const interval = setInterval(() => setNowMs(Date.now()), 60_000);
      return () => clearInterval(interval);
    }, [])
  );

  const sections = useMemo<DeadlineSection[]>(() => {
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
    return result;
  }, [items, nowMs]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {permissionState === 'denied' && (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
          ]}>
          <MaterialIcons name="notifications-off" size={20} color={colors.warning} />
          <Text style={[styles.bannerText, { color: colors.text }]}>
            Notifications are off. Enable them in system settings to get reminders.
          </Text>
          <Pressable
            onPress={() => Linking.openSettings()}
            style={({ pressed }) => [
              styles.bannerBtn,
              { backgroundColor: colors.warning, opacity: pressed ? 0.8 : 1 },
            ]}>
            <Text style={styles.bannerBtnText}>Settings</Text>
          </Pressable>
        </View>
      )}

      {sections.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="event-available" size={56} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No deadlines yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Tap + to add an assignment, presentation, or exam. Everything stays offline on your
            phone.
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 96 + insets.bottom },
          ]}
          SectionSeparatorComponent={() => <View style={styles.sectionSpacer} />}
          ItemSeparatorComponent={() => <View style={styles.itemSpacer} />}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color:
                      section.key === 'overdue' ? colors.danger : colors.textSecondary,
                  },
                ]}>
                {section.title} ({section.data.length})
              </Text>
            </View>
          )}
          renderItem={({ item, section }) => (
            <DeadlineCard
              item={item}
              isOverdue={section.key === 'overdue'}
              onPress={() => router.push({ pathname: '/item', params: { id: item.id } })}
              onToggleDone={() => toggleItemStatus(item.id)}
            />
          )}
        />
      )}

      <Pressable
        onPress={() => router.push('/item')}
        accessibilityLabel="Add deadline"
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            bottom: 24 + insets.bottom,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          },
        ]}>
        <MaterialIcons name="add" size={28} color={colors.primaryText} />
      </Pressable>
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
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  bannerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bannerBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  sectionHeader: {
    marginTop: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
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
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
});
