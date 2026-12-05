import { MaterialIcons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tabBarWidth = Math.min(width - 32, 540);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700', fontSize: 19 },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          width: tabBarWidth,
          alignSelf: 'center',
          marginBottom: insets.bottom > 0 ? 8 : 14,
          borderRadius: 32,
          borderWidth: 1,
          borderTopColor: colors.glassBorder,
          borderTopWidth: 1,
          borderColor: colors.border,
          backgroundColor: 'rgba(255,255,255,0.88)',
          paddingHorizontal: 10,
          paddingTop: 8,
          paddingBottom: 8,
          shadowColor: colors.text,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.09,
          shadowRadius: 18,
          elevation: 7,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          marginTop: 2,
        },
        tabBarItemStyle: { borderRadius: 22 },
        tabBarHideOnKeyboard: true,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused, size }) => (
            <MaterialIcons
              name="home"
              size={size}
              color={focused ? colors.primary : colors.textMuted}
            />
          ),
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/settings')}
              hitSlop={10}
              accessibilityLabel="Open settings"
              style={({ pressed }) => [
                styles.headerBtn,
                {
                  backgroundColor: colors.glassSurfaceStrong,
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <MaterialIcons name="settings" size={20} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="timetable"
        options={{
          title: 'Timetable',
          tabBarIcon: ({ focused, size }) => (
            <MaterialIcons
              name="calendar-today"
              size={size - 2}
              color={focused ? colors.primary : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="deadlines"
        options={{
          title: 'Deadlines',
          headerShown: false,
          tabBarIcon: ({ focused, size }) => (
            <MaterialIcons
              name="event-note"
              size={size}
              color={focused ? colors.primary : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="study"
        options={{
          title: 'Study',
          tabBarIcon: ({ focused, size }) => (
            <MaterialIcons
              name="school"
              size={size}
              color={focused ? colors.primary : colors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
});
