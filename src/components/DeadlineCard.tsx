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
  const typePalette = colors.typeColors[item.type];

  const cardScale = useSharedValue(1);
  const checkScale = useSharedValue(1);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const checkAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const accentColor = isDone
    ? colors.success
    : isOverdue
      ? colors.danger
      : typePalette.accent;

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
            backgroundColor: isOverdue ? colors.dangerBg : colors.backgroundElement,
            borderColor: isOverdue ? colors.dangerBorder : colors.border,
            opacity: isDone ? 0.72 : 1,
          },
        ]}>
        <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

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
                  ? colors.success
                  : isOverdue
                    ? colors.danger
                    : colors.textSecondary,
                backgroundColor: isDone ? colors.success : 'transparent',
              },
            ]}>
            {isDone && <MaterialIcons name="check" size={16} color="#FFFFFF" />}
          </Animated.View>
        </Pressable>

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View
              style={[
                styles.coursePill,
                {
                  backgroundColor: isOverdue
                    ? colors.dangerBorder
                    : colors.backgroundSubtle,
                },
              ]}>
              <Text
                style={[
                  styles.courseCode,
                  { color: isOverdue ? colors.danger : colors.text },
                ]}
                numberOfLines={1}>
                {item.courseCode}
              </Text>
            </View>

            <View
              style={[
                styles.typeBadge,
                {
                  backgroundColor: typePalette.bg,
                },
              ]}>
              <MaterialIcons
                name={TYPE_ICONS[item.type]}
                size={12}
                color={typePalette.text}
              />
              <Text style={[styles.typeText, { color: typePalette.text }]}>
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
                color={
                  isDone
                    ? colors.success
                    : isOverdue
                      ? colors.danger
                      : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.dueText,
                  {
                    color: isDone
                      ? colors.success
                      : isOverdue
                        ? colors.danger
                        : colors.textSecondary,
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
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  accentBar: {
    width: 5,
    alignSelf: 'stretch',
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
    borderRadius: 6,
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
