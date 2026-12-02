import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';
import {
  FREQUENCY_LABELS,
  ITEM_TYPE_LABELS,
  type DeadlineItem,
  type ItemType,
} from '@/types/deadline';
import { formatRelativeDue, getDoneStatusLabel } from '@/utils/reminders';

interface DeadlineCardProps {
  item: DeadlineItem;
  index: number;
  isOverdue: boolean;
  onPress: () => void;
  onToggleDone: () => void;
}

const TYPE_ICONS: Record<ItemType, keyof typeof MaterialIcons.glyphMap> = {
  assignment: 'assignment',
  presentation: 'co-present',
  exam: 'school',
  other: 'bookmark',
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function DeadlineCard({
  item,
  index,
  isOverdue,
  onPress,
  onToggleDone,
}: DeadlineCardProps) {
  const colors = useTheme();
  const isDone = item.status === 'done';

  const cardScale = useSharedValue(1);
  const checkScale = useSharedValue(1);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const checkAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const statusText = isDone
    ? getDoneStatusLabel(item.type)
    : formatRelativeDue(item.dueAt);

  const handleToggle = () => {
    checkScale.value = withSequence(
      withSpring(1.25, { damping: 10, stiffness: 320 }),
      withSpring(1, { damping: 12, stiffness: 260 })
    );
    onToggleDone();
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 45)
        .springify()
        .damping(18)
        .stiffness(160)}
      layout={LinearTransition.springify().damping(18).stiffness(160)}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => {
          cardScale.value = withSpring(0.975, { damping: 16, stiffness: 300 });
        }}
        onPressOut={() => {
          cardScale.value = withSpring(1, { damping: 16, stiffness: 300 });
        }}
        style={[
          styles.card,
          cardAnimatedStyle,
          {
            backgroundColor: isDone
              ? colors.glassSurfaceMuted
              : isOverdue
                ? colors.glassSurfaceStrong
                : colors.glassSurface,
            borderColor: isOverdue ? colors.borderStrong : colors.border,
            borderTopColor: colors.glassBorder,
            opacity: isDone ? 0.68 : 1,
          },
        ]}>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            handleToggle();
          }}
          hitSlop={12}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isDone }}
          accessibilityLabel={`Mark ${item.title} as ${isDone ? 'pending' : 'done'}`}
          style={styles.checkboxHitArea}>
          <Animated.View
            style={[
              styles.checkbox,
              checkAnimatedStyle,
              {
                borderColor: isDone
                  ? colors.primary
                  : isOverdue
                    ? colors.primary
                    : colors.textSecondary,
                backgroundColor: isDone ? colors.primary : 'transparent',
              },
            ]}>
            {isDone && <MaterialIcons name="check" size={16} color={colors.primaryText} />}
          </Animated.View>
        </Pressable>

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View
              style={[
                styles.coursePill,
                {
                  backgroundColor: isOverdue ? colors.primary : colors.glassDarkTint,
                },
              ]}>
              <Text
                style={[
                  styles.courseCode,
                  { color: isOverdue ? colors.primaryText : colors.text },
                ]}
                numberOfLines={1}>
                {item.courseCode}
              </Text>
            </View>

            <View
              style={[
                styles.typeBadge,
                {
                  backgroundColor: colors.glassDarkTint,
                  borderColor: colors.border,
                },
              ]}>
              <MaterialIcons name={TYPE_ICONS[item.type]} size={12} color={colors.text} />
              <Text style={[styles.typeText, { color: colors.text }]}>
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

          <View style={styles.bottomRow}>
            <View style={styles.dueWrap}>
              <MaterialIcons
                name={
                  isDone
                    ? 'check-circle'
                    : isOverdue
                      ? 'error-outline'
                      : 'schedule'
                }
                size={14}
                color={isOverdue ? colors.text : colors.textSecondary}
              />
              <Text
                style={[
                  styles.dueText,
                  {
                    color: isOverdue || isDone ? colors.text : colors.textSecondary,
                    fontWeight: isOverdue || isDone ? '700' : '500',
                  },
                ]}>
                {statusText}
              </Text>
            </View>

            {!isDone && (
              <View style={styles.freqWrap}>
                <MaterialIcons
                  name="notifications-none"
                  size={13}
                  color={colors.textSecondary}
                />
                <Text style={[styles.freqText, { color: colors.textSecondary }]}>
                  {FREQUENCY_LABELS[item.frequency]}
                </Text>
              </View>
            )}
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  checkboxHitArea: {
    paddingLeft: 12,
    paddingVertical: 16,
    paddingRight: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingVertical: 13,
    paddingRight: 14,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  coursePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  courseCode: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 21,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  dueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  dueText: {
    fontSize: 13,
  },
  freqWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  freqText: {
    fontSize: 11,
    fontWeight: '500',
  },
});
