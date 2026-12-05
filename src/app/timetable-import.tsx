import { MaterialIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { GlassBackdrop } from '@/components/GlassBackdrop';
import { useSettings, useTimetable } from '@/context/SemesterContext';
import { useTheme } from '@/hooks/use-theme';
import { chatJson } from '@/services/ai';
import type { ClassSlot } from '@/types/semester';

const MAX_IMAGES = 3;
const MAX_COMPRESSED_IMAGE_BYTES = 4 * 1024 * 1024;
const DAYS = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 7, short: 'Sun' },
];
const TIMETABLE_SYSTEM_PROMPT =
  'Extract the weekly class timetable from the text or image(s). Timetables are often grids with days as rows or columns and time slots on the other axis. A class spanning several slots starts at the first slot and ends at the last. Return JSON only:\n{"classes":[{"courseCode":string,"courseName":string|null,"day":1-7 (Monday=1),"startTime":"HH:mm" 24-hour,"endTime":"HH:mm","venue":string|null,"uncertain":boolean}]}. If a class runs on several days, return one entry per day. Never invent data: use null when missing, and set uncertain to true when text is blurry, a field was guessed, or times have no am/pm.';

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
  .refine((value) => Number(value.slice(0, 2)) <= 23);
const extractedClassSchema = z
  .object({
    courseCode: z.string().trim().min(1),
    courseName: z.string().nullable(),
    day: z.number().int().min(1).max(7),
    startTime: timeSchema,
    endTime: timeSchema,
    venue: z.string().nullable(),
    uncertain: z.boolean(),
  })
  .refine((row) => row.startTime < row.endTime);
const timetableSchema = z.object({ classes: z.array(extractedClassSchema) });

type ExtractedClass = z.infer<typeof extractedClassSchema>;
interface TimetableDraftRow extends Omit<ExtractedClass, 'courseName' | 'venue'> {
  courseName: string;
  venue: string;
  id: string;
}
interface TimetableImage {
  id: string;
  uri: string;
  width: number;
}

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function duplicateKey(row: Pick<ClassSlot, 'courseCode' | 'day' | 'startTime'>): string {
  const day = row.day === 0 ? 7 : row.day;
  return `${row.courseCode.trim().toUpperCase()}|${day}|${row.startTime}`;
}

function removeDuplicateClasses(classes: ExtractedClass[]): ExtractedClass[] {
  const unique = new Map<string, ExtractedClass>();
  for (const row of classes) {
    const key = `${duplicateKey(row)}|${row.endTime}`;
    const previous = unique.get(key);
    if (!previous) {
      unique.set(key, row);
    } else {
      unique.set(key, {
        ...previous,
        courseName: previous.courseName ?? row.courseName,
        venue: previous.venue ?? row.venue,
        uncertain: previous.uncertain || row.uncertain,
      });
    }
  }
  return [...unique.values()];
}

function hasValidTimeRange(row: TimetableDraftRow): boolean {
  return (
    timeSchema.safeParse(row.startTime).success &&
    timeSchema.safeParse(row.endTime).success &&
    row.startTime < row.endTime
  );
}

function imageDataUri(base64: string, mimeType = 'image/png'): string {
  return base64.startsWith('data:') ? base64 : `data:${mimeType};base64,${base64}`;
}

function friendlyError(error: unknown): string {
  if (error instanceof Error && error.message.includes('IMAGE_TOO_LARGE')) {
    return 'This image is still over 4 MB after compression. Try cropping it or choosing a smaller screenshot.';
  }
  if (error instanceof Error && error.message) return error.message;
  return 'We could not read that timetable. Try a clearer image or paste the timetable text.';
}

function friendlyAiError(code: string, message: string): string {
  switch (code) {
    case 'NO_INTERNET':
      return 'Could not connect to your AI provider. Check your internet connection and try again.';
    case 'TIMEOUT':
      return 'The timetable request took too long. Try again with clearer or fewer images.';
    case 'INVALID_RESPONSE':
      return 'The timetable could not be read clearly. Try a sharper screenshot or paste the schedule text.';
    case 'INVALID_KEY':
      return 'Google rejected the API key. Check EXPO_PUBLIC_GEMINI_API_KEY in .env.local.';
    case 'RATE_LIMIT':
      return 'The AI provider is busy. Wait a moment and try again.';
    default:
      return message;
  }
}

export default function TimetableImportScreen() {
  const { classSlots, saveClassSlots } = useTimetable();
  const { settings, updateSettings } = useSettings();
  const colors = useTheme();
  const insets = useSafeAreaInsets();

  const [text, setText] = useState('');
  const [images, setImages] = useState<TimetableImage[]>([]);
  const [rows, setRows] = useState<TimetableDraftRow[]>([]);
  const [isPreview, setIsPreview] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fileHint, setFileHint] = useState('');
  const [showSourceImage, setShowSourceImage] = useState(true);
  const [replaceExisting, setReplaceExisting] = useState(false);

  const validRows = useMemo(
    () =>
      rows.filter(
        (row) => row.courseCode.trim().length > 0 && hasValidTimeRange(row)
      ),
    [rows]
  );

  const updateRow = (id: string, patch: Partial<TimetableDraftRow>) => {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const addImage = (image: Omit<TimetableImage, 'id'>) => {
    if (images.length >= MAX_IMAGES) {
      setErrorMessage('You can add up to three timetable images.');
      return;
    }
    setImages((current) => {
      return current.length >= MAX_IMAGES
        ? current
        : [...current, { ...image, id: createId() }];
    });
    setErrorMessage('');
  };

  const pasteText = async () => {
    try {
      const clipboardText = await Clipboard.getStringAsync();
      if (!clipboardText.trim()) {
        setErrorMessage('There is no text in the clipboard to paste.');
        return;
      }
      setText((current) => (current.trim() ? `${current}\n${clipboardText}` : clipboardText));
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(`Could not read text from the clipboard. ${friendlyError(error)}`);
    }
  };

  const chooseImages = async () => {
    if (images.length >= MAX_IMAGES) {
      setErrorMessage('You can add up to three timetable images.');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: MAX_IMAGES - images.length,
        quality: 1,
      });
      if (result.canceled) return;
      const remaining = MAX_IMAGES - images.length;
      const selected = result.assets.slice(0, remaining);
      setImages((current) => [
        ...current,
        ...selected.map((asset) => ({
          id: createId(),
          uri: asset.uri,
          width: asset.width,
        })),
      ]);
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(`Could not open the photo gallery. ${friendlyError(error)}`);
    }
  };

  const takePhoto = async () => {
    if (images.length >= MAX_IMAGES) {
      setErrorMessage('You can add up to three timetable images.');
      return;
    }
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setErrorMessage('Camera access is off. Allow camera access in system settings, or choose an image from your gallery.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ quality: 1 });
      if (result.canceled) return;
      const photo = result.assets[0];
      addImage({ uri: photo.uri, width: photo.width });
    } catch (error) {
      setErrorMessage(`Could not take a photo. ${friendlyError(error)}`);
    }
  };

  const pasteImage = async () => {
    if (images.length >= MAX_IMAGES) {
      setErrorMessage('You can add up to three timetable images.');
      return;
    }
    try {
      const image = await Clipboard.getImageAsync({ format: 'png' });
      if (!image?.data) {
        setErrorMessage('There is no image in the clipboard to paste.');
        return;
      }
      addImage({
        uri: imageDataUri(image.data),
        width: image.size.width,
      });
    } catch (error) {
      setErrorMessage(`Could not paste the clipboard image. ${friendlyError(error)}`);
    }
  };

  const chooseDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: false,
      });
      if (result.canceled) return;
      setFileHint(
        'Open the file, take a screenshot of the timetable, and pick the screenshot here, or copy the text and paste it.'
      );
    } catch (error) {
      setErrorMessage(`Could not open that file. ${friendlyError(error)}`);
    }
  };

  const prepareImages = async (): Promise<string[]> => {
    const prepared: string[] = [];
    for (const image of images) {
      const context = ImageManipulator.manipulate(image.uri);
      try {
        if (image.width > 1600) context.resize({ width: 1600 });
        const imageRef = await context.renderAsync();
        try {
          const result = await imageRef.saveAsync({
            format: SaveFormat.JPEG,
            compress: 0.7,
            base64: true,
          });
          if (!result.base64) {
            throw new Error(
              'Image compression did not return image data. Please try another image.'
            );
          }
          const byteLength = Math.floor((result.base64.length * 3) / 4);
          if (byteLength > MAX_COMPRESSED_IMAGE_BYTES) {
            throw new Error('IMAGE_TOO_LARGE');
          }
          prepared.push(`data:image/jpeg;base64,${result.base64}`);
        } finally {
          imageRef.release();
        }
      } finally {
        context.release();
      }
    }
    return prepared;
  };

  const readTimetable = async () => {
    if (!text.trim() && images.length === 0) return;
    if (images.length > 0 && !settings.aiVisionModel.trim()) {
      setErrorMessage('Add a vision model in Settings > AI to read timetable images.');
      return;
    }
    setIsReading(true);
    setErrorMessage('');
    try {
      const preparedImages = await prepareImages();
      const result = await chatJson({
        system: TIMETABLE_SYSTEM_PROMPT,
        user: text.trim() || 'Read the timetable from the attached image(s).',
        schema: timetableSchema,
        images: preparedImages,
      });
      if (!result.ok) {
        setErrorMessage(friendlyAiError(result.code, result.message));
        return;
      }
      const uniqueRows = removeDuplicateClasses(result.data.classes).map((row) => ({
        ...row,
        courseCode: row.courseCode.trim().toUpperCase(),
        courseName: row.courseName?.trim() ?? '',
        venue: row.venue?.trim() ?? '',
        id: createId(),
      }));
      setRows(uniqueRows);
      setShowSourceImage(true);
      setIsPreview(true);
      if (uniqueRows.length === 0) {
        setErrorMessage('No classes were found. Try a clearer image or paste the timetable text.');
      }
    } catch (error) {
      setErrorMessage(friendlyError(error));
    } finally {
      setIsReading(false);
    }
  };

  const handleReadPress = () => {
    if (settings.aiNoticeDismissed) {
      void readTimetable();
      return;
    }
    Alert.alert(
      'Your timetable is sent to AI',
      'The text and images you provide will be sent to your configured AI provider to extract your classes.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          onPress: () =>
            void updateSettings({ aiNoticeDismissed: true })
              .then(readTimetable)
              .catch((error: unknown) =>
                setErrorMessage(`Could not save your AI privacy choice. ${friendlyError(error)}`)
              ),
        },
      ]
    );
  };

  const saveTimetable = async () => {
    if (validRows.length === 0) {
      setErrorMessage('Add at least one valid class before saving.');
      return;
    }
    if (validRows.length !== rows.length) {
      setErrorMessage('Complete or remove invalid rows before saving.');
      return;
    }

    const slots: ClassSlot[] = rows.map((row) => ({
      id: createId(),
      courseCode: row.courseCode.trim().toUpperCase(),
      courseName: row.courseName.trim(),
      day: row.day,
      startTime: row.startTime,
      endTime: row.endTime,
      venue: row.venue.trim(),
      cancelledDates: [],
      notificationIds: [],
    }));

    const persist = async () => {
      setIsSaving(true);
      setErrorMessage('');
      try {
        await saveClassSlots(slots, replaceExisting);
        router.back();
      } catch (error) {
        setErrorMessage(`Could not save the timetable. ${friendlyError(error)}`);
      } finally {
        setIsSaving(false);
      }
    };

    if (replaceExisting && classSlots.length > 0) {
      Alert.alert(
        'Replace timetable?',
        'This will remove all existing classes and replace them with the reviewed rows.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Replace',
            style: 'destructive',
            onPress: () => void persist(),
          },
        ]
      );
      return;
    }
    await persist();
  };

  const openTimePicker = (
    row: TimetableDraftRow,
    field: 'startTime' | 'endTime'
  ) => {
    if (Platform.OS !== 'android') return;
    const [hours, minutes] = row[field].split(':').map(Number);
    const value = new Date();
    value.setHours(hours, minutes, 0, 0);
    DateTimePickerAndroid.open({
      value,
      mode: 'time',
      is24Hour: true,
      onChange: (_event, selected) => {
        if (!selected) return;
        const time = `${String(selected.getHours()).padStart(2, '0')}:${String(
          selected.getMinutes()
        ).padStart(2, '0')}`;
        updateRow(row.id, { [field]: time });
      },
    });
  };

  const addDraftRow = () => {
    setRows((current) => [
      ...current,
      {
        id: createId(),
        courseCode: '',
        courseName: '',
        day: 1,
        startTime: '09:00',
        endTime: '10:00',
        venue: '',
        uncertain: false,
      },
    ]);
  };

  const draftDuplicateExists = (row: TimetableDraftRow) => {
    const key = duplicateKey(row);
    const peers = rows.filter((other) => other.id !== row.id);
    return (
      peers.some((other) => duplicateKey(other) === key) ||
      (!replaceExisting && classSlots.some((slot) => duplicateKey(slot) === key))
    );
  };

  return (
    <View style={styles.root}>
      <GlassBackdrop />
      <Stack.Screen options={{ title: isPreview ? 'Review classes' : 'Paste timetable' }} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 24 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled">
        {!isPreview ? (
          <>
            <View style={styles.intro}>
              <Text style={[styles.heading, { color: colors.text }]}>
                Add your weekly classes
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Paste schedule text or add up to three timetable photos. You can check
                and edit every detail before saving.
              </Text>
            </View>

            <View style={styles.inputHeading}>
              <Text style={[styles.sectionLabel, { color: colors.text }]}>
                Timetable text
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void pasteText()}
                style={({ pressed }) => [
                  styles.smallAction,
                  {
                    backgroundColor: colors.glassSurfaceStrong,
                    borderColor: colors.border,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}>
                <MaterialIcons name="content-paste" size={16} color={colors.text} />
                <Text style={[styles.smallActionText, { color: colors.text }]}>
                  Paste text
                </Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Paste timetable text"
              value={text}
              onChangeText={(value) => {
                setText(value);
                setErrorMessage('');
              }}
              multiline
              textAlignVertical="top"
              placeholder={'Paste a timetable, for example:\nMon 09:00–10:30 CSC 101, Room A\nWed 14:00–16:00 BIO 202'}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.textArea,
                {
                  backgroundColor: colors.glassSurface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.sectionLabel, { color: colors.text }]}>
              Timetable images
            </Text>
            <View style={styles.imageActions}>
              <ImageAction
                icon="photo-library"
                label="Choose from gallery"
                disabled={images.length >= MAX_IMAGES}
                onPress={() => void chooseImages()}
              />
              <ImageAction
                icon="photo-camera"
                label="Take a photo"
                disabled={images.length >= MAX_IMAGES}
                onPress={() => void takePhoto()}
              />
              <ImageAction
                icon="content-paste"
                label="Paste image"
                disabled={images.length >= MAX_IMAGES}
                onPress={() => void pasteImage()}
              />
            </View>

            {images.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbnailList}>
                {images.map((image, index) => (
                  <View key={image.id} style={styles.thumbnailWrap}>
                    <Image source={{ uri: image.uri }} style={styles.thumbnail} />
                    <Text style={[styles.thumbnailLabel, { color: colors.textSecondary }]}>
                      Image {index + 1}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove image ${index + 1}`}
                      onPress={() =>
                        setImages((current) =>
                          current.filter((entry) => entry.id !== image.id)
                        )
                      }
                      style={({ pressed }) => [
                        styles.removeImage,
                        {
                          backgroundColor: colors.primary,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}>
                      <MaterialIcons name="close" size={16} color={colors.primaryText} />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() => void chooseDocument()}
              style={({ pressed }) => [
                styles.documentButton,
                {
                  backgroundColor: colors.glassSurface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}>
              <MaterialIcons name="description" size={19} color={colors.text} />
              <Text style={[styles.documentButtonText, { color: colors.text }]}>
                Choose a PDF or Word file
              </Text>
            </Pressable>
            {!!fileHint && (
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: colors.glassSurfaceStrong,
                    borderColor: colors.border,
                  },
                ]}>
                <MaterialIcons name="info-outline" size={18} color={colors.text} />
                <Text style={[styles.infoText, { color: colors.text }]}>
                  {fileHint}
                </Text>
              </View>
            )}
            <Text style={[styles.helperText, { color: colors.textSecondary }]}>
              Images are resized to 1600 px and compressed before being sent.
            </Text>
            {!!errorMessage && (
              <ErrorNotice
                message={errorMessage}
                onAddManually={() => router.push('/class-edit')}
              />
            )}
            <Pressable
              accessibilityRole="button"
              disabled={isReading || (!text.trim() && images.length === 0)}
              onPress={handleReadPress}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: colors.primary,
                  opacity:
                    isReading || (!text.trim() && images.length === 0)
                      ? 0.48
                      : pressed
                        ? 0.8
                        : 1,
                },
              ]}>
              <MaterialIcons
                name={isReading ? 'hourglass-top' : 'auto-awesome'}
                size={20}
                color={colors.primaryText}
              />
              <Text style={[styles.primaryButtonText, { color: colors.primaryText }]}>
                {isReading ? 'Reading timetable...' : 'Read timetable'}
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.previewHeading}>
              <Text style={[styles.heading, { color: colors.text }]}>
                Review extracted classes
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Correct anything uncertain. Rows without a venue are marked for review.
              </Text>
            </View>

            {images.length > 0 && (
              <View
                style={[
                  styles.sourceCard,
                  {
                    backgroundColor: colors.glassSurface,
                    borderColor: colors.border,
                  },
                ]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showSourceImage }}
                  onPress={() => setShowSourceImage((shown) => !shown)}
                  style={styles.sourceHeader}>
                  <View style={styles.sourceTitleWrap}>
                    <MaterialIcons name="image" size={18} color={colors.text} />
                    <Text style={[styles.sourceTitle, { color: colors.text }]}>
                      Source image
                    </Text>
                  </View>
                  <MaterialIcons
                    name={showSourceImage ? 'expand-less' : 'expand-more'}
                    size={22}
                    color={colors.textSecondary}
                  />
                </Pressable>
                {showSourceImage && (
                  <Image
                    source={{ uri: images[0].uri }}
                    resizeMode="contain"
                    style={styles.sourceImage}
                  />
                )}
              </View>
            )}

            <View style={styles.reviewSummary}>
              <Text style={[styles.sectionLabel, { color: colors.text }]}>
                {rows.length} {rows.length === 1 ? 'class' : 'classes'}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={addDraftRow}
                style={({ pressed }) => [
                  styles.addRowButton,
                  {
                    backgroundColor: colors.glassSurfaceStrong,
                    borderColor: colors.border,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}>
                <MaterialIcons name="add" size={17} color={colors.text} />
                <Text style={[styles.smallActionText, { color: colors.text }]}>
                  Add row
                </Text>
              </Pressable>
            </View>

            {rows.map((row, index) => {
              const isDuplicate = draftDuplicateExists(row);
              const needsReview = row.uncertain || !row.venue.trim() || isDuplicate;
              return (
                <View
                  key={row.id}
                  style={[
                    styles.draftCard,
                    {
                      backgroundColor: colors.glassSurface,
                      borderColor: needsReview ? colors.borderStrong : colors.border,
                    },
                  ]}>
                  <View style={styles.draftHeader}>
                    <Text style={[styles.draftNumber, { color: colors.textSecondary }]}>
                      CLASS {index + 1}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Delete class ${index + 1}`}
                      onPress={() =>
                        setRows((current) => current.filter((entry) => entry.id !== row.id))
                      }
                      hitSlop={8}
                      style={styles.deleteRow}>
                      <MaterialIcons name="delete-outline" size={21} color={colors.text} />
                    </Pressable>
                  </View>
                  {row.uncertain && (
                    <Text style={[styles.reviewWarning, { color: colors.text }]}>
                      Check uncertain details
                    </Text>
                  )}
                  {!row.venue.trim() && (
                    <Text style={[styles.reviewWarning, { color: colors.text }]}>
                      Venue missing
                    </Text>
                  )}
                  {isDuplicate && (
                    <Text style={[styles.reviewWarning, { color: colors.text }]}>
                      Possible duplicate (same course, day, and start time)
                    </Text>
                  )}

                  <DraftField
                    label="Course code"
                    value={row.courseCode}
                    placeholder="e.g. CSC 301"
                    onChangeText={(value) =>
                      updateRow(row.id, { courseCode: value.toUpperCase() })
                    }
                  />
                  <DraftField
                    label="Course name"
                    value={row.courseName}
                    placeholder="Optional"
                    onChangeText={(value) => updateRow(row.id, { courseName: value })}
                  />

                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    Day
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.dayPicker}>
                    {DAYS.map(({ day, short }) => {
                      const selected = day === row.day;
                      return (
                        <Pressable
                          key={day}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={short}
                          onPress={() => updateRow(row.id, { day })}
                          style={[
                            styles.dayChoice,
                            {
                              backgroundColor: selected
                                ? colors.primary
                                : colors.glassSurfaceStrong,
                              borderColor: selected ? colors.primary : colors.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.dayChoiceText,
                              { color: selected ? colors.primaryText : colors.text },
                            ]}>
                            {short}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <View style={styles.timeFields}>
                    <TimeField
                      label="Start time"
                      value={row.startTime}
                      onChangeText={(value) => updateRow(row.id, { startTime: value })}
                      onPick={() => openTimePicker(row, 'startTime')}
                    />
                    <TimeField
                      label="End time"
                      value={row.endTime}
                      onChangeText={(value) => updateRow(row.id, { endTime: value })}
                      onPick={() => openTimePicker(row, 'endTime')}
                    />
                  </View>
                  {!hasValidTimeRange(row) && (
                    <Text style={[styles.validationText, { color: colors.text }]}>
                      Enter valid 24-hour times, with the end after the start.
                    </Text>
                  )}
                  <DraftField
                    label="Venue"
                    value={row.venue}
                    placeholder="Add room or location"
                    onChangeText={(value) => updateRow(row.id, { venue: value })}
                  />
                </View>
              );
            })}

            <Text style={[styles.sectionLabel, { color: colors.text }]}>
              Save option
            </Text>
            <View style={styles.saveOptions}>
              {[false, true].map((replace) => {
                const selected = replaceExisting === replace;
                return (
                  <Pressable
                    key={String(replace)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setReplaceExisting(replace)}
                    style={[
                      styles.saveOption,
                      {
                        backgroundColor: selected
                          ? colors.glassSurfaceStrong
                          : colors.glassSurface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}>
                    <MaterialIcons
                      name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
                      size={20}
                      color={selected ? colors.primary : colors.textSecondary}
                    />
                    <Text style={[styles.saveOptionText, { color: colors.text }]}>
                      {replace ? 'Replace timetable' : 'Add to existing timetable'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {!!errorMessage && <ErrorNotice message={errorMessage} />}
            <Pressable
              accessibilityRole="button"
              disabled={isSaving || validRows.length === 0}
              onPress={() => void saveTimetable()}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: colors.primary,
                  opacity:
                    isSaving || validRows.length === 0
                      ? 0.48
                      : pressed
                        ? 0.8
                        : 1,
                },
              ]}>
              <MaterialIcons
                name={isSaving ? 'hourglass-top' : 'save'}
                size={20}
                color={colors.primaryText}
              />
              <Text style={[styles.primaryButtonText, { color: colors.primaryText }]}>
                {isSaving ? 'Saving...' : `Save ${validRows.length} classes`}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setIsPreview(false);
                setErrorMessage('');
              }}
              style={({ pressed }) => [
                styles.backButton,
                { opacity: pressed ? 0.7 : 1 },
              ]}>
              <MaterialIcons name="arrow-back" size={17} color={colors.text} />
              <Text style={[styles.manualLinkText, { color: colors.text }]}>
                Back to input
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function ImageAction({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.imageAction,
        {
          backgroundColor: colors.glassSurface,
          borderColor: colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
        },
      ]}>
      <MaterialIcons name={icon} size={20} color={colors.text} />
      <Text style={[styles.imageActionText, { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

function DraftField({
  label,
  value,
  placeholder,
  onChangeText,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
}) {
  const colors = useTheme();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        autoCapitalize={label === 'Course code' ? 'characters' : 'sentences'}
        style={[
          styles.fieldInput,
          {
            backgroundColor: colors.glassSurfaceStrong,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
      />
    </View>
  );
}

function TimeField({
  label,
  value,
  onChangeText,
  onPick,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onPick: () => void;
}) {
  const colors = useTheme();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.timeInputRow}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder="09:00"
          placeholderTextColor={colors.textMuted}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          style={[
            styles.timeInput,
            {
              backgroundColor: colors.glassSurfaceStrong,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />
        {Platform.OS === 'android' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pick ${label.toLowerCase()}`}
            onPress={onPick}
            style={({ pressed }) => [
              styles.timePickerButton,
              {
                backgroundColor: colors.glassSurfaceStrong,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <MaterialIcons name="schedule" size={19} color={colors.text} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function ErrorNotice({
  message,
  onAddManually,
}: {
  message: string;
  onAddManually?: () => void;
}) {
  const colors = useTheme();
  return (
    <View
      style={[
        styles.errorBox,
        {
          backgroundColor: colors.glassSurfaceStrong,
          borderColor: colors.borderStrong,
        },
      ]}>
      <MaterialIcons name="error-outline" size={19} color={colors.text} />
      <Text style={[styles.errorText, { color: colors.text }]}>{message}</Text>
      {onAddManually && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add class manually"
          onPress={onAddManually}
          style={({ pressed }) => [
            styles.errorAction,
            { opacity: pressed ? 0.7 : 1 },
          ]}>
          <MaterialIcons name="edit" size={17} color={colors.text} />
          <Text style={[styles.errorActionText, { color: colors.text }]}>
            Add class manually
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 18, paddingTop: 16, gap: 13 },
  intro: { gap: 7, marginBottom: 5 },
  previewHeading: { gap: 5 },
  heading: { fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, lineHeight: 19 },
  inputHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  smallAction: {
    minHeight: 42,
    paddingHorizontal: 11,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallActionText: { fontSize: 12, fontWeight: '700' },
  textArea: {
    minHeight: 180,
    borderRadius: 17,
    borderWidth: 1,
    padding: 13,
    fontSize: 14,
    lineHeight: 20,
  },
  imageActions: { flexDirection: 'row', gap: 8 },
  imageAction: {
    flex: 1,
    minHeight: 72,
    paddingHorizontal: 6,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  imageActionText: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  thumbnailList: { gap: 10, paddingVertical: 3 },
  thumbnailWrap: { width: 105, gap: 4 },
  thumbnail: { width: 105, height: 82, borderRadius: 11, backgroundColor: '#777' },
  thumbnailLabel: { fontSize: 11, fontWeight: '600' },
  removeImage: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  documentButton: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  documentButtonText: { fontSize: 13, fontWeight: '700' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  infoText: { flex: 1, fontSize: 12, lineHeight: 17 },
  helperText: { fontSize: 11, lineHeight: 16 },
  primaryButton: {
    minHeight: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  primaryButtonText: { fontSize: 15, fontWeight: '800' },
  manualLink: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  manualLinkText: { fontSize: 13, fontWeight: '700' },
  sourceCard: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  sourceHeader: {
    minHeight: 46,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sourceTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sourceTitle: { fontSize: 13, fontWeight: '700' },
  sourceImage: { width: '100%', height: 200, backgroundColor: 'rgba(0,0,0,0.06)' },
  reviewSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addRowButton: {
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  draftCard: {
    padding: 13,
    borderRadius: 20,
    borderWidth: 1.5,
    gap: 10,
  },
  draftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  draftNumber: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  deleteRow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  reviewWarning: { fontSize: 11, fontWeight: '700' },
  fieldGroup: { flex: 1, gap: 4 },
  fieldLabel: { fontSize: 11, fontWeight: '700' },
  fieldInput: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  dayPicker: { flexDirection: 'row', gap: 4 },
  dayChoice: {
    width: 44,
    flexShrink: 0,
    height: 44,
    borderWidth: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChoiceText: { fontSize: 10, fontWeight: '800' },
  timeFields: { flexDirection: 'row', gap: 10 },
  timeInputRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  timeInput: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 9,
    fontSize: 14,
  },
  timePickerButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  validationText: { fontSize: 11, fontWeight: '600' },
  saveOptions: { gap: 8 },
  saveOption: {
    minHeight: 48,
    paddingHorizontal: 11,
    borderWidth: 1.5,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  saveOptionText: { fontSize: 13, fontWeight: '700' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 15,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 12, lineHeight: 17 },
  errorAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 5,
  },
  errorActionText: { fontSize: 11, fontWeight: '700' },
  backButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
});
