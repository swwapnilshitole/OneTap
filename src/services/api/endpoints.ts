// [FILE: src/services/api/endpoints.ts]

export const OPENAI_ENDPOINTS = {
  TRANSCRIPTIONS: '/audio/transcriptions',
  CHAT_COMPLETIONS: '/chat/completions',
} as const satisfies Record<string, string>;
// ─────────────────────────────────────────────────────────────────────────────
