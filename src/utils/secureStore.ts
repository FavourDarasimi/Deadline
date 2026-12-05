import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const AI_API_KEY_STORE_KEY = 'semester_ai_api_key';

export async function clearLegacyAiApiKey(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.deleteItemAsync(AI_API_KEY_STORE_KEY);
  } catch (error) {
    console.warn('Failed to remove the legacy AI API key from SecureStore:', error);
  }
}
