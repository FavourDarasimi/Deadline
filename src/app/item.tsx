import { MaterialIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { format, set } from 'date-fns';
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
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useDeadlines } from '@/context/DeadlinesContext';
import { useTheme } from '@/hooks/use-theme';
import {
  FREQUENCY_LABELS,
  ITEM_TYPE_LABELS,
  type ItemStatus,
  type ItemType,
  type ReminderFrequency,
} from '@/types/deadline';
import { getDefaultDueDate, getDoneStatusLabel } from '@/utils/reminders';

const ITEM_TYPES: ItemType[] = ['assignment', 'presentation', 'exam', 'other'];
const FREQUENCIES: ReminderFrequency[] = ['daily', 'every2days', 'dayBefore'];

const TYPE_ICONS: Record<ItemType, keyof typeof MaterialIcons.glyphMap> = {
  assignment: 'assignment',
  presentation: 'co-present',
  exam: 'school',
  other: 'bookmark',
};

const FREQUENCY_HINTS: Record<ReminderFrequency, string> = {
  daily: 'Every day at your reminder time until due',
  every2days: 'Every 2nd day counted back from the due date',
  dayBefore: 'Single reminder 24 hours before due time',
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, addItem, updateItem, deleteItem } = useDeadlines();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const saveScale = useSharedValue(1);

  const saveAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
  }));

  const existingItem = useMemo(
    () => (id ? items.find((item) => item.id === id) : undefined),
    [id, items]
  );
  const isEditing = Boolean(existingItem);

  const [title, setTitle] = useState(existingItem?.title ?? '');
  const [type, setType] = useState<ItemType>(existingItem?.type ?? 'assignment');
  const [courseCode, setCourseCode] = useState(existingItem?.courseCode ?? '');
  const [dueDate, setDueDate] = useState<Date>(() =>
    existingItem ? new Date(existingItem.dueAt) : getDefaultDueDate()
  );
  const [frequency, setFrequency] = useState<ReminderFrequency>(
    existingItem?.frequency ?? 'dayBefore'
  );
  const [status, setStatus] = useState<ItemStatus>(existingItem?.status ?? 'pending');
  const [isSaving, setIsSaving] = useState(false);

  const isDueInPast = dueDate.getTime() <= Date.now();

  const openDatePicker = () => {
    if (Platform.OS !== 'android') return;
    DateTimePickerAndroid.open({
      value: dueDate,
      mode: 'date',
      onChange: (_event, selected) => {
        if (!selected) return;
        setDueDate((prev) =>
          set(selected, {
            hours: prev.getHours(),
            minutes: prev.getMinutes(),
            seconds: 0,
            milliseconds: 0,
          })
        );
      },
    });
  };

  const openTimePicker = () => {
    if (Platform.OS !== 'android') return;
    DateTimePickerAndroid.open({
      value: dueDate,
      mode: 'time',
      is24Hour: false,
      onChange: (_event, selected) => {
        if (!selected) return;
        setDueDate((prev) =>
          set(prev, {
            hours: selected.getHours(),
            minutes: selected.getMinutes(),
            seconds: 0,
            milliseconds: 0,
          })
        );
      },
    });
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Please enter a title for this deadline.');
      return;
    }
    if (!courseCode.trim()) {
      Alert.alert('Missing course code', 'Please enter a course code (e.g. CSC 301).');
      return;
    }

    setIsSaving(true);
    try {
      if (existingItem) {
        await updateItem(existingItem.id, {
          title: title.trim(),
          type,
          courseCode: courseCode.trim().toUpperCase(),
          dueAt: dueDate.toISOString(),
          frequency,
          status,
        });
      } else {
        await addItem({
          title: title.trim(),
          type,
          courseCode: courseCode.trim().toUpperCase(),
          dueAt: dueDate.toISOString(),
          frequency,
        });
      }
      router.back();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existingItem) return;
    Alert.alert(
      'Delete deadline?',
      `Remove "${existingItem.title}" and cancel its reminders?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteItem(existingItem.id);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <Stack.Screen
        options={{
          title: isEditing ? 'Edit Deadline' : 'New Deadline',
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 36 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled">
        <Animated.View
          entering={FadeInDown.delay(30).springify().damping(18)}
          style={[
            styles.surfaceCard,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              borderTopColor: colors.glassBorder,
            },
          ]}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Lab Report 3"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.glassSurfaceStrong,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              autoFocus={!isEditing}
              returnKeyType="next"
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Course code
            </Text>
            <TextInput
              value={courseCode}
              onChangeText={(text) => setCourseCode(text.toUpperCase())}
              placeholder="e.g. CSC 301"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              style={[
                styles.input,
                {
                  backgroundColor: colors.glassSurfaceStrong,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(80).springify().damping(18)}
          style={[
            styles.surfaceCard,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              borderTopColor: colors.glassBorder,
            },
          ]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
          <View style={styles.chipGrid}>
            {ITEM_TYPES.map((t) => {
              const selected = type === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[
                    styles.typeChip,
                    {
                      backgroundColor: selected
                        ? colors.primary
                        : colors.glassSurfaceStrong,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}>
                  <MaterialIcons
                    name={TYPE_ICONS[t]}
                    size={18}
                    color={selected ? colors.primaryText : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? colors.primaryText : colors.text },
                    ]}>
                    {ITEM_TYPE_LABELS[t]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(130).springify().damping(18)}
          style={[
            styles.surfaceCard,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              borderTopColor: colors.glassBorder,
            },
          ]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Due date & time
          </Text>
          <View style={styles.dateRow}>
            <Pressable
              onPress={openDatePicker}
              style={({ pressed }) => [
                styles.dateBtn,
                {
                  backgroundColor: colors.glassSurfaceStrong,
                  borderColor: colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <MaterialIcons name="calendar-today" size={18} color={colors.text} />
              <Text style={[styles.dateBtnText, { color: colors.text }]}>
                {format(dueDate, 'EEE, MMM d, yyyy')}
              </Text>
            </Pressable>

            <Pressable
              onPress={openTimePicker}
              style={({ pressed }) => [
                styles.timeBtn,
                {
                  backgroundColor: colors.glassSurfaceStrong,
                  borderColor: colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <MaterialIcons name="schedule" size={18} color={colors.text} />
              <Text style={[styles.dateBtnText, { color: colors.text }]}>
                {format(dueDate, 'h:mm a')}
              </Text>
            </Pressable>
          </View>

          {isDueInPast && (
            <View
              style={[
                styles.warningBox,
                {
                  backgroundColor: colors.glassDarkTint,
                  borderColor: colors.borderStrong,
                },
              ]}>
              <MaterialIcons name="warning-amber" size={18} color={colors.text} />
              <Text style={[styles.warningText, { color: colors.text }]}>
                This due time is in the past — no reminders will be scheduled.
              </Text>
            </View>
          )}
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(180).springify().damping(18)}
          style={[
            styles.surfaceCard,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              borderTopColor: colors.glassBorder,
            },
          ]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Reminder frequency
          </Text>
          <View style={styles.freqList}>
            {FREQUENCIES.map((freq) => {
              const selected = frequency === freq;
              return (
                <Pressable
                  key={freq}
                  onPress={() => setFrequency(freq)}
                  style={[
                    styles.freqOption,
                    {
                      backgroundColor: selected
                        ? colors.glassSurfaceStrong
                        : colors.glassSurfaceMuted,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}>
                  <MaterialIcons
                    name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
                    size={20}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                  <View style={styles.freqTextWrap}>
                    <Text style={[styles.freqText, { color: colors.text }]}>
                      {FREQUENCY_LABELS[freq]}
                    </Text>
                    <Text style={[styles.freqHint, { color: colors.textSecondary }]}>
                      {FREQUENCY_HINTS[freq]}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>

        {isEditing && (
          <Animated.View
            entering={FadeInDown.delay(220).springify().damping(18)}
            style={[
              styles.surfaceCard,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                borderTopColor: colors.glassBorder,
              },
            ]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Status</Text>
            <Pressable
              onPress={() => setStatus((s) => (s === 'done' ? 'pending' : 'done'))}
              style={[
                styles.statusOption,
                {
                  backgroundColor:
                    status === 'done' ? colors.primary : colors.glassSurfaceStrong,
                  borderColor: status === 'done' ? colors.primary : colors.border,
                },
              ]}>
              <MaterialIcons
                name={status === 'done' ? 'check-box' : 'check-box-outline-blank'}
                size={22}
                color={status === 'done' ? colors.primaryText : colors.textSecondary}
              />
              <Text
                style={[
                  styles.freqText,
                  { color: status === 'done' ? colors.primaryText : colors.text },
                ]}>
                {status === 'done' ? getDoneStatusLabel(type) : 'Pending'}
              </Text>
            </Pressable>
          </Animated.View>
        )}

        <AnimatedPressable
          onPress={handleSave}
          onPressIn={() => {
            saveScale.value = withSpring(0.97, { damping: 16, stiffness: 320 });
          }}
          onPressOut={() => {
            saveScale.value = withSpring(1, { damping: 16, stiffness: 320 });
          }}
          disabled={isSaving}
          style={[
            styles.saveBtn,
            saveAnimatedStyle,
            {
              backgroundColor: colors.primary,
              opacity: isSaving ? 0.7 : 1,
            },
          ]}>
          <MaterialIcons name="check" size={20} color={colors.primaryText} />
          <Text style={[styles.saveBtnText, { color: colors.primaryText }]}>
            {isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Deadline'}
          </Text>
        </AnimatedPressable>

        {isEditing && (
          <Pressable
            onPress={handleDelete}
            style={({ pressed }) => [
              styles.deleteBtn,
              {
                borderColor: colors.borderStrong,
                backgroundColor: colors.glassSurfaceStrong,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <MaterialIcons name="delete-outline" size={20} color={colors.text} />
            <Text style={[styles.deleteBtnText, { color: colors.text }]}>
              Delete Deadline
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  surfaceCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '500',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    minWidth: '47%',
    flexGrow: 1,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  timeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  dateBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
  },
  freqList: {
    gap: 8,
  },
  freqOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  freqTextWrap: {
    flex: 1,
    gap: 2,
  },
  freqText: {
    fontSize: 15,
    fontWeight: '700',
  },
  freqHint: {
    fontSize: 12,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    paddingVertical: 16,
    borderRadius: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '800',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  deleteBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
