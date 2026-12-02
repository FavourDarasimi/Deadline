import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const AI_API_KEY_STORE_KEY = 'semester_ai_api_key';

export async function getAiApiKey(): Promise<string> {
  if (Platform.OS === 'web') return '';
  try {
    return (await SecureStore.getItemAsync(AI_API_KEY_STORE_KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function setAiApiKey(apiKey: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      await SecureStore.deleteItemAsync(AI_API_KEY_STORE_KEY);
    } else {
      await SecureStore.setItemAsync(AI_API_KEY_STORE_KEY, trimmed);
    }
  } catch (error) {
    console.warn('Failed to save AI API key in SecureStore:', error);
  }
}
