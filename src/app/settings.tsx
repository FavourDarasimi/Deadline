import { MaterialIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { set } from 'date-fns';
import React, { useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useSettings } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';
import { chatJson } from '@/services/ai';
import { formatReminderTimeLabel, parseReminderTime } from '@/utils/reminders';

const LEAD_OPTIONS = [10, 15, 30, 45, 60];
const TestConnectionSchema = z.object({ ok: z.boolean() });

export default function SettingsScreen() {
  const { settings, aiApiKey, updateSettings, updateAiApiKey } = useSettings();
  const colors = useTheme();
  const insets = useSafeAreaInsets();

  const [baseUrlInput, setBaseUrlInput] = useState(settings.aiBaseUrl);
  const [modelInput, setModelInput] = useState(settings.aiModel);
  const [visionModelInput, setVisionModelInput] = useState(settings.aiVisionModel);
  const [apiKeyInput, setApiKeyInput] = useState(aiApiKey);
  const [savedAiNotice, setSavedAiNotice] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const openTimePicker = (field: 'reminderTime' | 'studyReminderTime') => {
    if (Platform.OS !== 'android') return;
    const { hours, minutes } = parseReminderTime(settings[field]);
    const current = set(new Date(), { hours, minutes, seconds: 0, milliseconds: 0 });

    DateTimePickerAndroid.open({
      value: current,
      mode: 'time',
      is24Hour: false,
      onChange: (_event, selected) => {
        if (!selected) return;
        const hh = String(selected.getHours()).padStart(2, '0');
        const mm = String(selected.getMinutes()).padStart(2, '0');
        updateSettings({ [field]: `${hh}:${mm}` });
      },
    });
  };

  const handleSaveAiSettings = async () => {
    await updateSettings({
      aiBaseUrl: baseUrlInput.trim(),
      aiModel: modelInput.trim(),
      aiVisionModel: visionModelInput.trim(),
    });
    await updateAiApiKey(apiKeyInput);
    setSavedAiNotice(true);
    setTimeout(() => setSavedAiNotice(false), 2000);
  };

  const handleTestConnection = async () => {
    setTestResult(null);
    setIsTesting(true);
    try {
      await updateSettings({
        aiBaseUrl: baseUrlInput.trim(),
        aiModel: modelInput.trim(),
        aiVisionModel: visionModelInput.trim(),
      });
      await updateAiApiKey(apiKeyInput);

      const [textResult, visionResult] = await Promise.all([
        chatJson({
          system: 'Reply with JSON only.',
          user: 'Return {"ok":true}',
          schema: TestConnectionSchema,
        }),
        chatJson({
          system: 'Reply with JSON only.',
          user: 'Return {"ok":true}',
          schema: TestConnectionSchema,
          useVision: true,
        }),
      ]);
      const textMessage = textResult.ok ? 'Text model: connected.' : `Text model: ${textResult.message}`;
      const visionMessage = visionResult.ok
        ? 'Vision model: connected.'
        : `Vision model: ${visionResult.message}`;
      setTestResult({
        ok: textResult.ok && visionResult.ok,
        text: `${textMessage}\n${visionMessage}`,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not test the AI connection.';
      setTestResult({ ok: false, text: message });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: 32 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled">
        <Animated.View
          entering={FadeInDown.delay(30).springify().damping(18)}
          style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            Reminders
          </Text>

          <Pressable
            onPress={() => openTimePicker('reminderTime')}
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
                <MaterialIcons name="event-note" size={20} color={colors.text} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Deadline reminder time
                </Text>
                <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                  Daily &amp; every-2-days reminders
                </Text>
              </View>
            </View>
            <View style={[styles.timePill, { backgroundColor: colors.primary }]}>
              <Text style={[styles.timeValue, { color: colors.primaryText }]}>
                {formatReminderTimeLabel(settings.reminderTime)}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => openTimePicker('studyReminderTime')}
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
                <MaterialIcons name="school" size={20} color={colors.text} />
              </View>
              <View style={styles.rowTextWrap}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Study reminder time
                </Text>
                <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                  Daily flashcard review prompt
                </Text>
              </View>
            </View>
            <View style={[styles.timePill, { backgroundColor: colors.primary }]}>
              <Text style={[styles.timeValue, { color: colors.primaryText }]}>
                {formatReminderTimeLabel(settings.studyReminderTime)}
              </Text>
            </View>
          </Pressable>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                borderTopColor: colors.glassBorder,
              },
            ]}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              Class lead time
            </Text>
            <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
              Minutes before a scheduled class starts
            </Text>
            <View style={styles.chipRow}>
              {LEAD_OPTIONS.map((mins) => {
                const selected = settings.classLeadMinutes === mins;
                return (
                  <Pressable
                    key={mins}
                    onPress={() => updateSettings({ classLeadMinutes: mins })}
                    style={[
                      styles.leadChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.glassSurfaceStrong,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.leadChipText,
                        { color: selected ? colors.primaryText : colors.text },
                      ]}>
                      {mins}m
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(90).springify().damping(18)}
          style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>AI</Text>

          {!settings.aiNoticeDismissed && (
            <View
              style={[
                styles.noticeCard,
                {
                  backgroundColor: colors.glassSurfaceStrong,
                  borderColor: colors.borderStrong,
                },
              ]}>
              <MaterialIcons name="info-outline" size={18} color={colors.text} />
              <Text style={[styles.noticeText, { color: colors.text }]}>
                When using AI features, pasted text and images are sent to your configured
                AI provider.
              </Text>
              <Pressable
                onPress={() => updateSettings({ aiNoticeDismissed: true })}
                style={[styles.noticeBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.noticeBtnText, { color: colors.primaryText }]}>
                  Got it
                </Text>
              </Pressable>
            </View>
          )}

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.glassSurface,
                borderColor: colors.border,
                borderTopColor: colors.glassBorder,
              },
            ]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Base URL
              </Text>
              <TextInput
                value={baseUrlInput}
                onChangeText={setBaseUrlInput}
                placeholder="https://api.groq.com/openai/v1"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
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

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Model
              </Text>
              <TextInput
                value={modelInput}
                onChangeText={setModelInput}
                placeholder="e.g. llama-3.3-70b-versatile"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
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

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                Vision model
              </Text>
              <TextInput
                value={visionModelInput}
                onChangeText={setVisionModelInput}
                placeholder="e.g. llama-3.2-11b-vision-preview"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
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

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                API Key (stored in Android Keystore)
              </Text>
              <TextInput
                value={apiKeyInput}
                onChangeText={setApiKeyInput}
                placeholder="gsk_... or sk-..."
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                autoCapitalize="none"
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

            <View style={styles.aiActionsRow}>
              <Pressable
                onPress={handleSaveAiSettings}
                style={({ pressed }) => [
                  styles.saveAiBtn,
                  { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
                ]}>
                <Text style={[styles.saveAiBtnText, { color: colors.primaryText }]}>
                  {savedAiNotice ? 'Saved' : 'Save'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleTestConnection}
                disabled={isTesting}
                style={({ pressed }) => [
                  styles.testAiBtn,
                  {
                    backgroundColor: colors.glassSurfaceStrong,
                    borderColor: colors.borderStrong,
                    opacity: isTesting || pressed ? 0.7 : 1,
                  },
                ]}>
                <Text style={[styles.testAiBtnText, { color: colors.text }]}>
                  {isTesting ? 'Testing...' : 'Test connection'}
                </Text>
              </Pressable>
            </View>

            {testResult && (
              <View
                style={[
                  styles.testResultBox,
                  {
                    backgroundColor: colors.glassDarkTint,
                    borderColor: testResult.ok ? colors.border : colors.borderStrong,
                  },
                ]}>
                <MaterialIcons
                  name={testResult.ok ? 'check-circle' : 'error-outline'}
                  size={16}
                  color={colors.text}
                />
                <Text style={[styles.testResultText, { color: colors.text }]}>
                  {testResult.text}
                </Text>
              </View>
            )}
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(140).springify().damping(18)}
          style={[
            styles.card,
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
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              Keep reminders on time
            </Text>
          </View>
          <Text style={[styles.tipBody, { color: colors.textSecondary }]}>
            Some Android phones (Xiaomi, Tecno, Infinix, Samsung) restrict background apps
            and may delay reminders. Turn off battery optimization for Semester in your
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
          All data is stored locally on your phone. Uninstalling Semester removes saved
          data.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    padding: 16,
    gap: 18,
  },
  section: {
    gap: 10,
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
    fontSize: 14,
    fontWeight: '800',
  },
  card: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  leadChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  leadChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  inputGroup: {
    gap: 5,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  noticeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  noticeBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  aiActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  saveAiBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  saveAiBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  testAiBtn: {
    flex: 1.3,
    paddingVertical: 12,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
  },
  testAiBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  testResultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  testResultText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    paddingBottom: 8,
  },
});
