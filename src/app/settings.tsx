import { MaterialIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { set } from 'date-fns';
import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GlassBackdrop } from '@/components/GlassBackdrop';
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
    <View style={styles.container}>
      <GlassBackdrop />

      <Animated.View
        entering={FadeInDown.delay(30).springify().damping(18)}
        style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Notifications
        </Text>
        <Pressable
          onPress={openTimePicker}
          style={({ pressed }) => [
            styles.row,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              borderTopColor: colors.glassBorder,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconBadge, { backgroundColor: colors.glassDarkTint }]}>
              <MaterialIcons name="notifications-active" size={20} color={colors.text} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Daily reminder time
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                Used for &quot;Every day&quot; and &quot;Every 2 days&quot;
              </Text>
            </View>
          </View>
          <View style={[styles.timePill, { backgroundColor: colors.primary }]}>
            <Text style={[styles.timeValue, { color: colors.primaryText }]}>
              {formatReminderTimeLabel(settings.reminderTime)}
            </Text>
          </View>
        </Pressable>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(90).springify().damping(18)}
        style={[
          styles.tipCard,
          {
            backgroundColor: colors.glassSurface,
            borderColor: colors.border,
            borderTopColor: colors.glassBorder,
          },
        ]}>
        <View style={styles.tipHeader}>
          <View style={[styles.iconBadge, { backgroundColor: colors.glassDarkTint }]}>
            <MaterialIcons name="battery-alert" size={20} color={colors.text} />
          </View>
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
            {
              backgroundColor: colors.glassSurfaceStrong,
              borderColor: colors.border,
              opacity: pressed ? 0.7 : 1,
            },
          ]}>
          <MaterialIcons name="open-in-new" size={16} color={colors.text} />
          <Text style={[styles.settingsBtnText, { color: colors.text }]}>
            Open App Settings
          </Text>
        </Pressable>
      </Animated.View>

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
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  rowSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  timePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  timeValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  tipCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  tipBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 2,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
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
