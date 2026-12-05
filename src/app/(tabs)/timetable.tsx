import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useTimetable } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';
import type { ClassSlot } from '@/types/semester';

const DAYS = [
  { day: 1, short: 'Mon', full: 'Monday' },
  { day: 2, short: 'Tue', full: 'Tuesday' },
  { day: 3, short: 'Wed', full: 'Wednesday' },
  { day: 4, short: 'Thu', full: 'Thursday' },
  { day: 5, short: 'Fri', full: 'Friday' },
  { day: 6, short: 'Sat', full: 'Saturday' },
  { day: 7, short: 'Sun', full: 'Sunday' },
];

function normalizedDay(day: number): number {
  return day === 0 ? 7 : day;
}

function overlaps(a: ClassSlot, b: ClassSlot): boolean {
  return a.startTime < b.endTime && b.startTime < a.endTime;
}

export default function TimetableScreen() {
  const { classSlots } = useTimetable();
  const colors = useTheme();
  const today = new Date().getDay() || 7;
  const [selectedDay, setSelectedDay] = useState(today);

  const daySlots = useMemo(
    () =>
      classSlots
        .filter((slot) => normalizedDay(slot.day) === selectedDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [classSlots, selectedDay]
  );
  const selectedDayLabel = DAYS.find((entry) => entry.day === selectedDay)?.full ?? 'Day';

  const openClass = (id?: string) => {
    router.push(id ? { pathname: '/class-edit', params: { id } } : '/class-edit');
  };
  const openImport = () => router.push('/timetable-import');

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <View style={styles.headingRow}>
          <View style={styles.headingCopy}>
            <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
              WEEKLY SCHEDULE
            </Text>
            <Text style={[styles.heading, { color: colors.text }]}>Timetable</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a class manually"
            onPress={() => openClass()}
            style={({ pressed }) => [
              styles.addButton,
              {
                backgroundColor: colors.primary,
                opacity: pressed ? 0.78 : 1,
              },
            ]}>
            <MaterialIcons name="add" size={21} color={colors.primaryText} />
            <Text style={[styles.addButtonText, { color: colors.primaryText }]}>
              Add class
            </Text>
          </Pressable>
        </View>

        <View
          accessibilityRole="tablist"
          style={[
            styles.dayTabs,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
            },
          ]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dayTabScroller}>
            {DAYS.map(({ day, short }) => {
              const selected = day === selectedDay;
              const hasClasses = classSlots.some(
                (slot) => normalizedDay(slot.day) === day
              );
              return (
                <Pressable
                  key={day}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${short}${hasClasses ? ', classes scheduled' : ''}`}
                  onPress={() => setSelectedDay(day)}
                  style={({ pressed }) => [
                    styles.dayTab,
                    {
                      backgroundColor: selected ? colors.primary : 'transparent',
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.dayTabText,
                      { color: selected ? colors.primaryText : colors.textSecondary },
                    ]}>
                    {short}
                  </Text>
                  <View
                    style={[
                      styles.dayDot,
                      {
                        backgroundColor: selected
                          ? colors.primaryText
                          : hasClasses
                            ? colors.primary
                            : 'transparent',
                      },
                    ]}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {classSlots.length === 0 ? (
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
                styles.emptyIcon,
                { backgroundColor: colors.glassDarkTint },
              ]}>
              <MaterialIcons name="calendar-month" size={34} color={colors.text} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Build your weekly timetable
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Paste a schedule or add classes one at a time. Your timetable stays on
              this device.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={openImport}
              style={({ pressed }) => [
                styles.primaryAction,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <MaterialIcons name="auto-awesome" size={19} color={colors.primaryText} />
              <Text style={[styles.primaryActionText, { color: colors.primaryText }]}>
                Paste timetable
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => openClass()}
              style={({ pressed }) => [
                styles.secondaryAction,
                {
                  backgroundColor: colors.glassSurfaceStrong,
                  borderColor: colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <MaterialIcons name="edit-calendar" size={18} color={colors.text} />
              <Text style={[styles.secondaryActionText, { color: colors.text }]}>
                Add class manually
              </Text>
            </Pressable>
          </View>
        ) : daySlots.length === 0 ? (
          <View
            style={[
              styles.dayEmpty,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
              },
            ]}>
            <MaterialIcons name="event-available" size={25} color={colors.textSecondary} />
            <Text style={[styles.dayEmptyText, { color: colors.textSecondary }]}>
              No classes on {selectedDayLabel}
            </Text>
            <Pressable onPress={() => openClass()}>
              <Text style={[styles.dayEmptyLink, { color: colors.text }]}>
                Add a class
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.slotList}>
            {daySlots.map((slot) => {
              const hasClash = daySlots.some(
                (other) =>
                  other.id !== slot.id &&
                  overlaps(slot, other)
              );
              return (
                <Pressable
                  key={slot.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${slot.courseCode}, ${slot.startTime} to ${slot.endTime}${hasClash ? ', schedule clash' : ''}. Edit class`}
                  onPress={() => openClass(slot.id)}
                  style={({ pressed }) => [
                    styles.slotCard,
                    {
                      backgroundColor: colors.glassSurface,
                      borderColor: hasClash ? colors.borderStrong : colors.border,
                      borderTopColor: colors.glassBorder,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}>
                  <View
                    style={[
                      styles.slotAccent,
                      { backgroundColor: hasClash ? colors.text : colors.primary },
                    ]}
                  />
                  <View style={styles.slotContent}>
                    <View style={styles.slotTopRow}>
                      <Text style={[styles.courseCode, { color: colors.text }]}>
                        {slot.courseCode}
                      </Text>
                      {hasClash && (
                        <View
                          style={[
                            styles.clashBadge,
                            {
                              backgroundColor: colors.glassDarkTint,
                              borderColor: colors.borderStrong,
                            },
                          ]}>
                          <MaterialIcons
                            name="warning-amber"
                            size={13}
                            color={colors.text}
                          />
                          <Text style={[styles.clashText, { color: colors.text }]}>
                            Clash
                          </Text>
                        </View>
                      )}
                    </View>
                    {!!slot.courseName && (
                      <Text
                        style={[styles.courseName, { color: colors.textSecondary }]}
                        numberOfLines={1}>
                        {slot.courseName}
                      </Text>
                    )}
                    <View style={styles.slotMeta}>
                      <MaterialIcons
                        name="schedule"
                        size={15}
                        color={colors.textSecondary}
                      />
                      <Text style={[styles.slotTime, { color: colors.text }]}>
                        {slot.startTime} – {slot.endTime}
                      </Text>
                    </View>
                    {!!slot.venue && (
                      <View style={styles.slotMeta}>
                        <MaterialIcons
                          name="place"
                          size={15}
                          color={colors.textSecondary}
                        />
                        <Text
                          style={[styles.slotVenue, { color: colors.textSecondary }]}
                          numberOfLines={1}>
                          {slot.venue}
                        </Text>
                      </View>
                    )}
                  </View>
                  <MaterialIcons name="chevron-right" size={21} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        )}

        {classSlots.length > 0 && (
          <Pressable
            accessibilityRole="button"
            onPress={openImport}
            style={({ pressed }) => [
              styles.importButton,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <MaterialIcons name="content-paste" size={18} color={colors.text} />
            <Text style={[styles.importButtonText, { color: colors.text }]}>
              Paste timetable
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    gap: 14,
    paddingBottom: 32,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headingCopy: { gap: 3, flex: 1 },
  eyebrow: { fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  heading: { fontSize: 29, fontWeight: '800', letterSpacing: -0.8 },
  addButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  addButtonText: { fontSize: 13, fontWeight: '800' },
  dayTabs: {
    borderWidth: 1,
    borderRadius: 19,
    padding: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 1,
  },
  dayTabScroller: {
    flexDirection: 'row',
    gap: 4,
  },
  dayTab: {
    width: 44,
    flexShrink: 0,
    minHeight: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dayTabText: { fontSize: 12, fontWeight: '800' },
  dayDot: { width: 4, height: 4, borderRadius: 2 },
  emptyCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 28,
    borderRadius: 25,
    borderWidth: 1,
    gap: 12,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 19, fontWeight: '800', textAlign: 'center' },
  emptySubtitle: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  primaryAction: {
    width: '100%',
    minHeight: 48,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryActionText: { fontSize: 14, fontWeight: '800' },
  secondaryAction: {
    width: '100%',
    minHeight: 46,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryActionText: { fontSize: 13, fontWeight: '700' },
  dayEmpty: {
    minHeight: 120,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  dayEmptyText: { fontSize: 14, fontWeight: '600' },
  dayEmptyLink: { fontSize: 13, fontWeight: '800', padding: 5 },
  slotList: { gap: 10 },
  slotCard: {
    minHeight: 100,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    padding: 13,
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.035,
    shadowRadius: 12,
    elevation: 1,
  },
  slotAccent: { width: 4, borderRadius: 4 },
  slotContent: { flex: 1, gap: 5 },
  slotTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  courseCode: { fontSize: 15, fontWeight: '800' },
  courseName: { fontSize: 13 },
  slotMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  slotTime: { fontSize: 13, fontWeight: '700' },
  slotVenue: { fontSize: 12, flex: 1 },
  clashBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  clashText: { fontSize: 10, fontWeight: '800' },
  importButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 15,
    borderWidth: 1,
  },
  importButtonText: { fontSize: 13, fontWeight: '700' },
});
