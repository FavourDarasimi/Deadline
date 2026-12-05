import { MaterialIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function validTime(value: string): boolean {
  const match = /^([01]\d|2[0-3]):[0-5]\d$/.exec(value);
  return Boolean(match);
}

export default function ClassEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { classSlots, upsertClassSlot, deleteClassSlot } = useTimetable();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const existing = useMemo(
    () => (id ? classSlots.find((slot) => slot.id === id) : undefined),
    [classSlots, id]
  );
  const [courseCode, setCourseCode] = useState(existing?.courseCode ?? '');
  const [courseName, setCourseName] = useState(existing?.courseName ?? '');
  const [day, setDay] = useState(
    existing ? (existing.day === 0 ? 7 : existing.day) : new Date().getDay() || 7
  );
  const [startTime, setStartTime] = useState(existing?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(existing?.endTime ?? '10:00');
  const [venue, setVenue] = useState(existing?.venue ?? '');
  const [isSaving, setIsSaving] = useState(false);

  const openTimePicker = (
    field: 'startTime' | 'endTime',
    current: string,
    setValue: (value: string) => void
  ) => {
    if (Platform.OS !== 'android') return;
    const [hours, minutes] = current.split(':').map(Number);
    const value = new Date();
    value.setHours(hours, minutes, 0, 0);
    DateTimePickerAndroid.open({
      value,
      mode: 'time',
      is24Hour: true,
      onChange: (_event, selected) => {
        if (!selected) return;
        setValue(
          `${String(selected.getHours()).padStart(2, '0')}:${String(
            selected.getMinutes()
          ).padStart(2, '0')}`
        );
      },
    });
  };

  const handleSave = async () => {
    if (!courseCode.trim()) {
      Alert.alert('Course code required', 'Enter a course code to save this class.');
      return;
    }
    if (!validTime(startTime) || !validTime(endTime) || startTime >= endTime) {
      Alert.alert(
        'Check the class times',
        'Enter valid 24-hour times, with the end time after the start time.'
      );
      return;
    }

    const slot: ClassSlot = {
      id: existing?.id ?? createId(),
      courseCode: courseCode.trim().toUpperCase(),
      courseName: courseName.trim(),
      day,
      startTime,
      endTime,
      venue: venue.trim(),
      cancelledDates: existing?.cancelledDates ?? [],
      notificationIds: existing?.notificationIds ?? [],
    };

    setIsSaving(true);
    try {
      await upsertClassSlot(slot);
      router.back();
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Please try again.';
      Alert.alert('Could not save class', detail);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existing) return;
    Alert.alert('Delete class?', `Remove ${existing.courseCode} from your timetable?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteClassSlot(existing.id)
            .then(() => router.back())
            .catch((error: unknown) => {
              const detail =
                error instanceof Error ? error.message : 'Please try again.';
              Alert.alert('Could not delete class', detail);
            });
        },
      },
    ]);
  };

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <Stack.Screen options={{ title: existing ? 'Edit class' : 'Add class' }} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 28 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled">
        <Text style={[styles.heading, { color: colors.text }]}>
          {existing ? 'Edit class details' : 'Add a class'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Add the weekly time and location for this class.
        </Text>

        <Field
          label="Course code"
          value={courseCode}
          placeholder="e.g. CSC 301"
          onChangeText={(value) => setCourseCode(value.toUpperCase())}
        />
        <Field
          label="Course name"
          value={courseName}
          placeholder="Optional"
          onChangeText={setCourseName}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Day</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.days}>
          {DAYS.map(({ day: optionDay, short }) => {
            const selected = day === optionDay;
            return (
              <Pressable
                key={optionDay}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={short}
                onPress={() => setDay(optionDay)}
                style={[
                  styles.dayButton,
                  {
                    backgroundColor: selected
                      ? colors.primary
                      : colors.glassSurfaceStrong,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.dayButtonText,
                    { color: selected ? colors.primaryText : colors.text },
                  ]}>
                  {short}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.times}>
          <TimeInput
            label="Start time"
            value={startTime}
            onChangeText={setStartTime}
            onPick={() => openTimePicker('startTime', startTime, setStartTime)}
          />
          <TimeInput
            label="End time"
            value={endTime}
            onChangeText={setEndTime}
            onPick={() => openTimePicker('endTime', endTime, setEndTime)}
          />
        </View>
        <Field
          label="Venue"
          value={venue}
          placeholder="Optional"
          onChangeText={setVenue}
        />

        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={() => void handleSave()}
          style={({ pressed }) => [
            styles.saveButton,
            {
              backgroundColor: colors.primary,
              opacity: isSaving ? 0.6 : pressed ? 0.8 : 1,
            },
          ]}>
          <MaterialIcons
            name={isSaving ? 'hourglass-top' : 'check'}
            size={20}
            color={colors.primaryText}
          />
          <Text style={[styles.saveText, { color: colors.primaryText }]}>
            {isSaving ? 'Saving...' : existing ? 'Save changes' : 'Add class'}
          </Text>
        </Pressable>

        {existing && (
          <Pressable
            accessibilityRole="button"
            onPress={handleDelete}
            style={({ pressed }) => [
              styles.deleteButton,
              {
                backgroundColor: colors.glassSurfaceStrong,
                borderColor: colors.borderStrong,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <MaterialIcons name="delete-outline" size={20} color={colors.text} />
            <Text style={[styles.deleteText, { color: colors.text }]}>
              Delete class
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

function Field({
  label,
  value,
  placeholder,
  onChangeText,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
}) {
  const colors = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        autoCapitalize={label === 'Course code' ? 'characters' : 'sentences'}
        style={[
          styles.input,
          {
            backgroundColor: colors.glassSurface,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
      />
    </View>
  );
}

function TimeInput({
  label,
  value,
  onChangeText,
  onPick,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onPick: () => void;
}) {
  const colors = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.timeRow}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder="09:00"
          placeholderTextColor={colors.textMuted}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          style={[
            styles.input,
            styles.timeInput,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />
        {Platform.OS === 'android' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pick ${label.toLowerCase()}`}
            onPress={onPick}
            style={({ pressed }) => [
              styles.pickerButton,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <MaterialIcons name="schedule" size={19} color={colors.text} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, paddingTop: 16, gap: 13 },
  heading: { fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: -8 },
  field: { flex: 1, gap: 5 },
  label: { fontSize: 12, fontWeight: '700' },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  days: { flexDirection: 'row', gap: 5 },
  dayButton: {
    width: 44,
    flexShrink: 0,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonText: { fontSize: 11, fontWeight: '800' },
  times: { flexDirection: 'row', gap: 10 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  timeInput: { flex: 1 },
  pickerButton: {
    width: 46,
    height: 46,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    minHeight: 52,
    marginTop: 6,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveText: { fontSize: 15, fontWeight: '800' },
  deleteButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteText: { fontSize: 14, fontWeight: '700' },
});
