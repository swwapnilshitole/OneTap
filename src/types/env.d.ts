// [FILE: src/types/env.d.ts]
declare module 'react-native-config' {
  interface NativeConfig {
    APP_ENV: string;
    APP_NAME: string;
    APP_VERSION: string;
    OPENAI_API_KEY: string;
    OPENAI_BASE_URL: string;
    OPENAI_API_VERSION: string;
    OPENAI_DEPLOYMENT_CHAT: string;
    OPENAI_DEPLOYMENT_WHISPER: string;
    OPENAI_WHISPER_MODEL: string;
    OPENAI_CHAT_MODEL: string;
    OPENAI_MAX_TOKENS: string;
    OPENAI_TEMPERATURE: string;
    MOCK_JWT_SECRET: string;
    JWT_EXPIRY_HOURS: string;
    ENABLE_BIOMETRIC_LOGIN: string;
    ENABLE_OFFLINE_TRANSCRIPTION: string;
    ENABLE_SHARING_STUB: string;
  }
  const Config: NativeConfig;
  export default Config;
}
// ─────────────────────────────────────────────────────────────────────────────
