import type { ZodType } from 'zod';

import { dbGetSettings } from '@/db/database';

export type AiErrorCode =
  | 'NO_INTERNET'
  | 'INVALID_KEY'
  | 'RATE_LIMIT'
  | 'TIMEOUT'
  | 'INVALID_RESPONSE'
  | 'MISSING_CONFIG';

export type AiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: AiErrorCode; message: string };

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
}

type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

function createUserContent(user: string, images: string[]): string | ChatContentPart[] {
  if (images.length === 0) return user;
  return [
    { type: 'text', text: user },
    ...images.map((url) => ({ type: 'image_url' as const, image_url: { url } })),
  ];
}

interface ChatJsonParams<T> {
  system: string;
  user: string;
  schema: ZodType<T>;
  images?: string[];
  useVision?: boolean;
}

const REQUEST_TIMEOUT_MS = 30_000;

/**
 * Strip markdown code fences (```json ... ``` or ``` ... ```) if present.
 */
function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

function tryParseAndValidate<T>(raw: string, schema: ZodType<T>): T | null {
  try {
    const cleaned = stripCodeFences(raw);
    const parsed: unknown = JSON.parse(cleaned);
    const validated = schema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

async function performCompletion(
  url: string,
  apiKey: string,
  model: string,
  messages: ChatMessage[]
): Promise<{ ok: true; content: string } | { ok: false; code: AiErrorCode; message: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages,
      }),
      signal: controller.signal,
    });

    if (response.status === 401) {
      return { ok: false, code: 'INVALID_KEY', message: 'Invalid API key (401).' };
    }
    if (response.status === 429) {
      return { ok: false, code: 'RATE_LIMIT', message: 'Try again in a minute.' };
    }
    if (!response.ok) {
      return {
        ok: false,
        code: 'INVALID_RESPONSE',
        message: `AI provider returned HTTP ${response.status}.`,
      };
    }

    const json = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      return {
        ok: false,
        code: 'INVALID_RESPONSE',
        message: 'AI provider returned an empty response.',
      };
    }

    return { ok: true, content };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        ok: false,
        code: 'TIMEOUT',
        message: 'Request timed out after 30 seconds.',
      };
    }
    return {
      ok: false,
      code: 'NO_INTERNET',
      message: 'No internet connection or unreachable AI provider.',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Call an OpenAI-compatible /chat/completions endpoint and return validated JSON.
 * Retries once if the model's first reply is not valid JSON matching `schema`.
 */
export async function chatJson<T>({
  system,
  user,
  schema,
  images = [],
  useVision = false,
}: ChatJsonParams<T>): Promise<AiResult<T>> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() ?? '';
  const baseUrl = (
    process.env.EXPO_PUBLIC_GEMINI_BASE_URL?.trim() ||
    'https://generativelanguage.googleapis.com/v1beta/openai/'
  ).replace(/\/+$/, '');
  const settings = await dbGetSettings();
  const visionRequest = useVision || images.length > 0;
  const model = (visionRequest ? settings.aiVisionModel : settings.aiModel).trim();

  if (!model || !apiKey) {
    return {
      ok: false,
      code: 'MISSING_CONFIG',
      message: !apiKey
        ? 'Set EXPO_PUBLIC_GEMINI_API_KEY in .env.local and restart Expo.'
        : visionRequest
        ? 'Add a Gemini vision-capable model in Settings > AI to read timetable images.'
        : 'Add a Gemini model in Settings > AI.',
    };
  }

  const endpoint = `${baseUrl}/chat/completions`;
  const messages: ChatMessage[] = [
    { role: 'system', content: system },
    { role: 'user', content: createUserContent(user, images) },
  ];

  const first = await performCompletion(endpoint, apiKey, model, messages);
  if (!first.ok) {
    return first;
  }

  const firstValidated = tryParseAndValidate(first.content, schema);
  if (firstValidated !== null) {
    return { ok: true, data: firstValidated };
  }

  // Retry once on invalid JSON / schema mismatch
  const retryMessages: ChatMessage[] = [
    ...messages,
    { role: 'assistant', content: first.content },
    {
      role: 'user',
      content: createUserContent(
        `${user}\n\nYour last reply was not valid JSON matching the requested schema. Reply with JSON only.`,
        images
      ),
    },
  ];

  const second = await performCompletion(endpoint, apiKey, model, retryMessages);
  if (!second.ok) {
    return second;
  }

  const secondValidated = tryParseAndValidate(second.content, schema);
  if (secondValidated !== null) {
    return { ok: true, data: secondValidated };
  }

  return {
    ok: false,
    code: 'INVALID_RESPONSE',
    message: 'AI did not return valid JSON matching the expected format.',
  };
}
