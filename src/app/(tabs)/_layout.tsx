import { MaterialIcons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const colors = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused, size }) => (
            <MaterialIcons
              name="home"
              size={size}
              color={focused ? colors.text : colors.textMuted}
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
              color={focused ? colors.text : colors.textMuted}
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
              color={focused ? colors.text : colors.textMuted}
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
              color={focused ? colors.text : colors.textMuted}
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
