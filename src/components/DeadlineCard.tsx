import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { ITEM_TYPE_LABELS, type DeadlineItem } from '@/types/deadline';
import { formatRelativeDue, getDoneStatusLabel } from '@/utils/reminders';

interface DeadlineCardProps {
  item: DeadlineItem;
  isOverdue: boolean;
  onPress: () => void;
  onToggleDone: () => void;
}

export function DeadlineCard({
  item,
  isOverdue,
  onPress,
  onToggleDone,
}: DeadlineCardProps) {
  const colors = useTheme();
  const isDone = item.status === 'done';

  const statusText = isDone
    ? getDoneStatusLabel(item.type)
    : formatRelativeDue(item.dueAt);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isOverdue ? colors.dangerBg : colors.backgroundElement,
          borderColor: isOverdue ? colors.dangerBorder : colors.border,
          opacity: pressed ? 0.85 : isDone ? 0.72 : 1,
        },
      ]}>
      <Pressable
        onPress={(e) => {
          e.stopPropagation();
          onToggleDone();
        }}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isDone }}
        accessibilityLabel={`Mark ${item.title} as ${isDone ? 'pending' : 'done'}`}
        style={[
          styles.checkbox,
          {
            borderColor: isDone
              ? colors.success
              : isOverdue
                ? colors.danger
                : colors.textSecondary,
            backgroundColor: isDone ? colors.success : 'transparent',
          },
        ]}>
        {isDone && <MaterialIcons name="check" size={16} color="#FFFFFF" />}
      </Pressable>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[
              styles.courseCode,
              { color: isOverdue ? colors.danger : colors.primary },
            ]}
            numberOfLines={1}>
            {item.courseCode}
          </Text>
          <View
            style={[
              styles.typeBadge,
              {
                backgroundColor: colors.backgroundSelected,
              },
            ]}>
            <Text style={[styles.typeText, { color: colors.textSecondary }]}>
              {ITEM_TYPE_LABELS[item.type]}
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              textDecorationLine: isDone ? 'line-through' : 'none',
            },
          ]}
          numberOfLines={2}>
          {item.title}
        </Text>

        <Text
          style={[
            styles.dueText,
            {
              color: isDone
                ? colors.success
                : isOverdue
                  ? colors.danger
                  : colors.textSecondary,
              fontWeight: isOverdue || isDone ? '600' : '400',
            },
          ]}>
          {statusText}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  courseCode: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  dueText: {
    fontSize: 13,
  },
});
