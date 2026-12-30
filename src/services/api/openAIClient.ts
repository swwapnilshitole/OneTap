// [FILE: src/services/api/openAIClient.ts]
// Supports both standard OpenAI and Azure OpenAI.
// Azure is detected when OPENAI_BASE_URL contains ".azure.com".
// ⚠️  POC only — proxy through backend before production.
// ─────────────────────────────────────────────────────────────────────────────
import axios from 'axios';
import type {
  AxiosInstance,
  InternalAxiosRequestConfig,
  AxiosResponse,
  AxiosError,
} from 'axios';
import Config from 'react-native-config';
import { logger } from '@shared/utils/logger';
import { createAppError } from '@shared/utils/errorHandler';
import type { AppError } from '@shared/utils/errorHandler';

// ─── Azure detection ─────────────────────────────────────────────────────────

const rawBaseUrl = (
  Config.OPENAI_BASE_URL ?? 'https://api.openai.com/v1'
).trimEnd();
// Normalise: strip trailing slash so we can safely append paths
const baseURL = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;

export const IS_AZURE = baseURL.includes('.azure.com');

const AZURE_API_VERSION = Config.OPENAI_API_VERSION ?? '2024-06-01';
const AZURE_DEPLOYMENT_CHAT = Config.OPENAI_DEPLOYMENT_CHAT ?? 'gpt-4o';
const AZURE_DEPLOYMENT_WHISPER = Config.OPENAI_DEPLOYMENT_WHISPER ?? 'whisper';

/** Map standard OpenAI paths → Azure deployment paths */
function toAzurePath(path: string): string {
  // /audio/transcriptions → /openai/deployments/whisper/audio/transcriptions
  if (path.includes('/audio/transcriptions')) {
    return `/openai/deployments/${AZURE_DEPLOYMENT_WHISPER}/audio/transcriptions`;
  }
  // /chat/completions → /openai/deployments/gpt-4o/chat/completions
  if (path.includes('/chat/completions')) {
    return `/openai/deployments/${AZURE_DEPLOYMENT_CHAT}/chat/completions`;
  }
  return path;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export function isOpenAIConfigured(): boolean {
  const key = Config.OPENAI_API_KEY ?? '';
  return (
    key.length > 10 &&
    key !== 'YOUR_OPENAI_API_KEY_HERE' &&
    key !== 'sk-replace-with-your-key-here'
  );
}

const openAIClient: AxiosInstance = axios.create({
  baseURL,
  timeout: 180_000, // 3 min — must be ≥ WHISPER_TIMEOUT_MS in config.ts
  headers: { 'Content-Type': 'application/json' },
});

openAIClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (IS_AZURE) {
    // Azure uses api-key header + api-version query param + deployment-based paths
    config.headers['api-key'] = Config.OPENAI_API_KEY ?? '';
    const sep = (config.url ?? '').includes('?') ? '&' : '?';
    config.url = `${toAzurePath(config.url ?? '')}${sep}api-version=${AZURE_API_VERSION}`;
  } else {
    config.headers.Authorization = `Bearer ${Config.OPENAI_API_KEY ?? ''}`;
  }
  logger.debug('[openAIClient] →', {
    method: config.method?.toUpperCase(),
    url: config.url,
    azure: IS_AZURE,
  });
  return config;
});

openAIClient.interceptors.response.use(
  (response: AxiosResponse) => {
    logger.debug('[openAIClient] ←', {
      status: response.status,
      url: response.config.url,
    });
    return response;
  },
  (error: AxiosError) => {
    const status = error.response?.status;
    // Log the full response body so we can see the exact Azure error message
    const responseData = error.response?.data;
    logger.error('[openAIClient] raw error response', {
      status,
      data: JSON.stringify(responseData),
    });

    let appError: AppError;

    if (status === 401) {
      appError = createAppError(
        'OPENAI_AUTH_FAILED',
        'OpenAI authentication failed. Check your API key.',
      );
    } else if (status === 404) {
      const deploymentHint = IS_AZURE
        ? `Azure deployment not found. Check OPENAI_DEPLOYMENT_CHAT / OPENAI_DEPLOYMENT_WHISPER in .env match your Azure AI Studio deployment names.`
        : 'Endpoint not found.';
      appError = createAppError('TRANSCRIPTION_FAILED', deploymentHint);
    } else if (status === 429) {
      appError = createAppError(
        'OPENAI_RATE_LIMIT',
        'OpenAI rate limit reached. Try again later.',
      );
    } else if (error.code === 'ECONNABORTED') {
      appError = createAppError('OPENAI_TIMEOUT', 'OpenAI request timed out.');
    } else {
      appError = createAppError(
        'TRANSCRIPTION_FAILED',
        `${error.message} (status ${status ?? 'unknown'})`,
      );
    }

    logger.error('[openAIClient] error', {
      code: appError.code,
      status,
      message: appError.message,
    });
    return Promise.reject(appError);
  },
);

export default openAIClient;
// ─────────────────────────────────────────────────────────────────────────────
