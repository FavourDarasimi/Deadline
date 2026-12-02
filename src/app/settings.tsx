import { MaterialIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { set } from 'date-fns';
import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useDeadlines } from '@/context/DeadlinesContext';
import { useTheme } from '@/hooks/use-theme';
import { formatReminderTimeLabel, parseReminderTime } from '@/utils/reminders';

export default function SettingsScreen() {
  const { settings, updateReminderTime } = useDeadlines();
  const colors = useTheme();

  const openTimePicker = () => {
    if (Platform.OS !== 'android') return;
    const { hours, minutes } = parseReminderTime(settings.reminderTime);
    const current = set(new Date(), { hours, minutes, seconds: 0, milliseconds: 0 });

    DateTimePickerAndroid.open({
      value: current,
      mode: 'time',
      is24Hour: false,
      onChange: (_event, selected) => {
        if (!selected) return;
        const hh = String(selected.getHours()).padStart(2, '0');
        const mm = String(selected.getMinutes()).padStart(2, '0');
        updateReminderTime(`${hh}:${mm}`);
      },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Notifications
        </Text>
        <Pressable
          onPress={openTimePicker}
          style={({ pressed }) => [
            styles.row,
            {
              backgroundColor: colors.backgroundElement,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <View style={styles.rowLeft}>
            <MaterialIcons name="notifications-active" size={22} color={colors.primary} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Daily reminder time
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                Used for &quot;Every day&quot; and &quot;Every 2 days&quot;
              </Text>
            </View>
          </View>
          <Text style={[styles.timeValue, { color: colors.primary }]}>
            {formatReminderTimeLabel(settings.reminderTime)}
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.tipCard,
          { backgroundColor: colors.backgroundElement, borderColor: colors.border },
        ]}>
        <View style={styles.tipHeader}>
          <MaterialIcons name="battery-alert" size={20} color={colors.warning} />
          <Text style={[styles.tipTitle, { color: colors.text }]}>
            Keep reminders on time
          </Text>
        </View>
        <Text style={[styles.tipBody, { color: colors.textSecondary }]}>
          Some Android phones (Xiaomi, Tecno, Infinix, Samsung) restrict background apps
          and may delay reminders. Turn off battery optimization for Deadline in your
          phone&apos;s app settings.
        </Text>
        <Pressable
          onPress={() => Linking.openSettings()}
          style={({ pressed }) => [
            styles.settingsBtn,
            { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}>
          <Text style={[styles.settingsBtnText, { color: colors.primary }]}>
            Open App Settings
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.footerNote, { color: colors.textSecondary }]}>
        All deadlines are stored locally on your device. Uninstalling the app removes saved
        data.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 20,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rowSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  tipCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  tipBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  settingsBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  settingsBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  footerNote: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 'auto',
    paddingBottom: 12,
  },
});
