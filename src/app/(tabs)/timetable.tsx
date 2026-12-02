import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useTimetable } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';

export default function TimetableScreen() {
  const { classSlots } = useTimetable();
  const colors = useTheme();

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <View style={styles.center}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.border,
              borderTopColor: colors.glassBorder,
            },
          ]}>
          <View style={[styles.iconCircle, { backgroundColor: colors.glassDarkTint }]}>
            <MaterialIcons name="calendar-today" size={32} color={colors.text} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Timetable</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {classSlots.length === 0
              ? 'Your weekly class schedule and class reminders will live here.'
              : `${classSlots.length} class slots saved in SQLite.`}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    padding: 28,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
