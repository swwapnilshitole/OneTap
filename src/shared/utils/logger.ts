// [FILE: src/shared/utils/logger.ts]
import { logger as rnLogger, consoleTransport } from 'react-native-logs';

const SECRET_PATTERN = /sk-[a-zA-Z0-9\-_]+/g;

function redactSecrets(msg: string): string {
  return msg.replace(SECRET_PATTERN, '[REDACTED]');
}

const baseLogger = rnLogger.createLogger({
  transport: consoleTransport,
  severity: __DEV__ ? 'debug' : 'warn',
  transportOptions: {
    colors: {
      info: 'blueBright',
      warn: 'yellowBright',
      error: 'redBright',
      debug: 'white',
    },
  },
});

export const logger = {
  debug: (msg: string, meta?: Record<string, unknown>): void => {
    baseLogger.debug(redactSecrets(msg), meta);
  },
  info: (msg: string, meta?: Record<string, unknown>): void => {
    baseLogger.info(redactSecrets(msg), meta);
  },
  warn: (msg: string, meta?: Record<string, unknown>): void => {
    baseLogger.warn(redactSecrets(msg), meta);
  },
  error: (msg: string, meta?: Record<string, unknown>): void => {
    baseLogger.error(redactSecrets(msg), meta);
  },
};
// ─────────────────────────────────────────────────────────────────────────────
