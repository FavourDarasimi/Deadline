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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, addItem, updateItem, deleteItem } = useDeadlines();
  const colors = useTheme();
  const insets = useSafeAreaInsets();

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
    <>
      <Stack.Screen
        options={{
          title: isEditing ? 'Edit Deadline' : 'New Deadline',
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 32 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Lab Report 3"
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              {
                backgroundColor: colors.backgroundElement,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            autoFocus={!isEditing}
            returnKeyType="next"
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Course code</Text>
          <TextInput
            value={courseCode}
            onChangeText={(text) => setCourseCode(text.toUpperCase())}
            placeholder="e.g. CSC 301"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
            style={[
              styles.input,
              {
                backgroundColor: colors.backgroundElement,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Type</Text>
          <View style={styles.chipRow}>
            {ITEM_TYPES.map((t) => {
              const selected = type === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected
                        ? colors.primary
                        : colors.backgroundElement,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}>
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
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Due date & time
          </Text>
          <View style={styles.dateRow}>
            <Pressable
              onPress={openDatePicker}
              style={[
                styles.dateBtn,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: colors.border,
                },
              ]}>
              <MaterialIcons name="calendar-today" size={18} color={colors.primary} />
              <Text style={[styles.dateBtnText, { color: colors.text }]}>
                {format(dueDate, 'EEE, MMM d, yyyy')}
              </Text>
            </Pressable>

            <Pressable
              onPress={openTimePicker}
              style={[
                styles.timeBtn,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: colors.border,
                },
              ]}>
              <MaterialIcons name="schedule" size={18} color={colors.primary} />
              <Text style={[styles.dateBtnText, { color: colors.text }]}>
                {format(dueDate, 'h:mm a')}
              </Text>
            </Pressable>
          </View>

          {isDueInPast && (
            <View
              style={[
                styles.warningBox,
                { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
              ]}>
              <MaterialIcons name="warning-amber" size={18} color={colors.warning} />
              <Text style={[styles.warningText, { color: colors.text }]}>
                This due time is in the past — no reminders will be scheduled.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.field}>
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
                        ? colors.backgroundSelected
                        : colors.backgroundElement,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}>
                  <MaterialIcons
                    name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
                    size={20}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                  <Text style={[styles.freqText, { color: colors.text }]}>
                    {FREQUENCY_LABELS[freq]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {isEditing && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Status</Text>
            <Pressable
              onPress={() => setStatus((s) => (s === 'done' ? 'pending' : 'done'))}
              style={[
                styles.freqOption,
                {
                  backgroundColor:
                    status === 'done' ? colors.successBg : colors.backgroundElement,
                  borderColor: status === 'done' ? colors.success : colors.border,
                },
              ]}>
              <MaterialIcons
                name={status === 'done' ? 'check-box' : 'check-box-outline-blank'}
                size={22}
                color={status === 'done' ? colors.success : colors.textSecondary}
              />
              <Text style={[styles.freqText, { color: colors.text }]}>
                {status === 'done' ? getDoneStatusLabel(type) : 'Pending'}
              </Text>
            </Pressable>
          </View>
        )}

        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: colors.primary,
              opacity: isSaving || pressed ? 0.8 : 1,
            },
          ]}>
          <Text style={[styles.saveBtnText, { color: colors.primaryText }]}>
            {isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Deadline'}
          </Text>
        </Pressable>

        {isEditing && (
          <Pressable
            onPress={handleDelete}
            style={({ pressed }) => [
              styles.deleteBtn,
              {
                borderColor: colors.dangerBorder,
                backgroundColor: colors.dangerBg,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <MaterialIcons name="delete-outline" size={20} color={colors.danger} />
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
              Delete Deadline
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 18,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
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
    marginTop: 4,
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
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  freqText: {
    fontSize: 15,
    fontWeight: '500',
  },
  saveBtn: {
    marginTop: 8,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  deleteBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
