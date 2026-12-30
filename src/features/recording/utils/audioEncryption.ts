// [FILE: src/features/recording/utils/audioEncryption.ts]
import AesCrypto from 'react-native-aes-crypto';
import * as secureStorage from '@services/storage/secureStorageService';
import {
  encryptedFilePath,
  recordingsDir,
} from '@features/recording/utils/fileNaming';

function getRNFS(): typeof import('react-native-fs') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const mod = require('react-native-fs') as any;
  return (mod.default ?? mod) as typeof import('react-native-fs');
}

/** Strips file:// scheme and normalises multiple leading slashes → /abs/path */
function toFsPath(uri: string): string {
  return uri.replace(/^file:\/\//, '').replace(/^\/+/, '/');
}

import {
  HEADER_MAGIC_BYTES,
  FILE_VERSION,
  FILE_VERSION_SHAREABLE,
  IV_SIZE_BYTES,
  KEY_SIZE_BYTES,
  HEADER_SIZE_BYTES,
  SHAREABLE_HEADER_SIZE_BYTES,
  ENCRYPTION_ALGORITHM,
} from '@shared/constants/config';
import { createAppError } from '@shared/utils/errorHandler';
import { logger } from '@shared/utils/logger';

// ─── Binary helpers ───────────────────────────────────────────────────────────

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    const slice = hex.substring(i * 2, i * 2 + 2);
    bytes[i] = parseInt(slice, 16);
  }
  return bytes;
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach(b => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

// ─── Encrypt ─────────────────────────────────────────────────────────────────

export async function encryptAudio(
  compressedUri: string,
  recordingId: string,
): Promise<string> {
  try {
    // 1. Generate 256-bit key (32 bytes) and 128-bit IV (16 bytes) for AES-256-CBC
    // react-native-aes-crypto.randomKey() takes BYTES, not bits
    const keyHex = await AesCrypto.randomKey(KEY_SIZE_BYTES); // 32 bytes = 256-bit
    const ivHex = await AesCrypto.randomKey(IV_SIZE_BYTES); // 16 bytes = 128-bit

    // 2. Read audio as base64
    const audioBase64 = await getRNFS().readFile(
      toFsPath(compressedUri),
      'base64',
    );

    // 3. Encrypt — AES-256-CBC
    const encryptedBase64 = await AesCrypto.encrypt(
      audioBase64,
      keyHex,
      ivHex,
      ENCRYPTION_ALGORITHM,
    );

    // 4. Assemble binary: [magic 4][version 1][iv 16][cipher N]
    const ivBytes = hexToBytes(ivHex).slice(0, IV_SIZE_BYTES);
    const cipherBytes = base64ToBytes(encryptedBase64);

    const header = new Uint8Array(HEADER_SIZE_BYTES);
    header.set(HEADER_MAGIC_BYTES, 0);
    header[4] = FILE_VERSION;
    header.set(ivBytes, 5);

    const fileBytes = new Uint8Array(HEADER_SIZE_BYTES + cipherBytes.length);
    fileBytes.set(header, 0);
    fileBytes.set(cipherBytes, HEADER_SIZE_BYTES);

    // 5. Ensure recordings directory exists
    try {
      await getRNFS().mkdir(toFsPath(recordingsDir()));
    } catch {
      /* may already exist */
    }

    // 6. Store key in EncryptedStorage
    await secureStorage.setEncryptionKey(recordingId, keyHex);

    // 7. Write .onetap file
    const outputPath = encryptedFilePath(recordingId);
    await getRNFS().writeFile(
      toFsPath(outputPath),
      bytesToBase64(fileBytes),
      'base64',
    );

    // 8. Delete source file
    try {
      await getRNFS().unlink(toFsPath(compressedUri));
    } catch {
      /* ok */
    }

    logger.debug('[audioEncryption] encrypted', {
      outputPath,
      bytes: fileBytes.length,
    });
    return outputPath;
  } catch (error) {
    logger.error('[audioEncryption] encrypt failed', {
      error: error instanceof Error ? error.message : JSON.stringify(error),
    });
    throw createAppError(
      'ENCRYPTION_FAILED',
      `Encryption error: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// ─── Create shareable (v2) .onetap ──────────────────────────────────────────

/**
 * Creates a v2 .onetap file with the encryption key embedded in the header.
 * This makes the file self-decryptable on ANY device with the OneTap app.
 *
 * v2 header layout: MAGIC(4) + VERSION_2(1) + IV(16) + KEY(32) + ciphertext
 *
 * The original v1 file on this device is unchanged.
 */
export async function createShareableOnetap(
  recordingId: string,
  encryptedPath: string,
): Promise<string> {
  // 1. Read the v1 file
  const fileBase64 = await getRNFS().readFile(
    toFsPath(encryptedPath),
    'base64',
  );
  const fileBytes = base64ToBytes(fileBase64);

  // 2. Validate magic
  for (let i = 0; i < HEADER_MAGIC_BYTES.length; i++) {
    if (fileBytes[i] !== HEADER_MAGIC_BYTES[i]) {
      throw createAppError('ENCRYPTION_FAILED', 'Invalid .onetap file');
    }
  }

  const version = fileBytes[4];

  let ivBytes: Uint8Array;
  let keyHex: string;
  let cipherBytes: Uint8Array;

  if (version === FILE_VERSION_SHAREABLE) {
    // Already v2 — just copy as-is
    const { tempAudioPath: tap } =
      await import('@features/recording/utils/fileNaming');
    const outPath = tap('share_' + String(Date.now()));
    await getRNFS().copyFile(toFsPath(encryptedPath), toFsPath(outPath));
    return outPath;
  }

  // v1: extract IV + ciphertext
  ivBytes = fileBytes.slice(5, 5 + IV_SIZE_BYTES);
  cipherBytes = fileBytes.slice(HEADER_SIZE_BYTES);

  // 3. Get the key from SecureStorage
  const _keyHexOrNull = await secureStorage.getEncryptionKey(recordingId);
  if (!_keyHexOrNull) {
    throw createAppError('ENCRYPTION_FAILED', 'Encryption key not found');
  }
  keyHex = _keyHexOrNull;

  // 4. Assemble v2 header: MAGIC + VERSION_2 + IV + KEY
  const keyBytes = hexToBytes(keyHex).slice(0, KEY_SIZE_BYTES);
  const v2Header = new Uint8Array(SHAREABLE_HEADER_SIZE_BYTES);
  v2Header.set(HEADER_MAGIC_BYTES, 0);
  v2Header[4] = FILE_VERSION_SHAREABLE;
  v2Header.set(ivBytes, 5);
  v2Header.set(keyBytes, 5 + IV_SIZE_BYTES);

  // 5. Write v2 file to a temp path
  const v2Bytes = new Uint8Array(
    SHAREABLE_HEADER_SIZE_BYTES + cipherBytes.length,
  );
  v2Bytes.set(v2Header, 0);
  v2Bytes.set(cipherBytes, SHAREABLE_HEADER_SIZE_BYTES);

  const { tempAudioPath } =
    await import('@features/recording/utils/fileNaming');
  const outPath = tempAudioPath('share_' + String(Date.now()));
  await getRNFS().writeFile(
    toFsPath(outPath),
    bytesToBase64(v2Bytes),
    'base64',
  );

  logger.debug('[audioEncryption] shareable v2 created', { outPath });
  return outPath;
}

// ─── Decrypt ─────────────────────────────────────────────────────────────────

export async function decryptAudio(
  encryptedPath: string,
  recordingId: string,
): Promise<string> {
  try {
    // 1. Read .onetap as base64
    const fileBase64 = await getRNFS().readFile(
      toFsPath(encryptedPath),
      'base64',
    );
    const fileBytes = base64ToBytes(fileBase64);

    // 2. Validate magic bytes
    for (let i = 0; i < HEADER_MAGIC_BYTES.length; i++) {
      if (fileBytes[i] !== HEADER_MAGIC_BYTES[i]) {
        throw createAppError(
          'DECRYPTION_FAILED',
          'Invalid .onetap file: bad magic bytes',
        );
      }
    }

    // 3. Check version and parse header accordingly
    const version = fileBytes[4];
    let ivBytes: Uint8Array;
    let cipherBytes: Uint8Array;
    let keyHex: string;

    if (version === FILE_VERSION_SHAREABLE) {
      // v2: MAGIC(4) + VERSION(1) + IV(16) + KEY(32) + cipher
      ivBytes = fileBytes.slice(5, 5 + IV_SIZE_BYTES);
      const keyBytesFromFile = fileBytes.slice(
        5 + IV_SIZE_BYTES,
        SHAREABLE_HEADER_SIZE_BYTES,
      );
      keyHex = Array.from(keyBytesFromFile)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      cipherBytes = fileBytes.slice(SHAREABLE_HEADER_SIZE_BYTES);
    } else {
      // v1: MAGIC(4) + VERSION(1) + IV(16) + cipher
      ivBytes = fileBytes.slice(5, 5 + IV_SIZE_BYTES);
      cipherBytes = fileBytes.slice(HEADER_SIZE_BYTES);
      // Get key from SecureStorage
      const storedKey = await secureStorage.getEncryptionKey(recordingId);
      if (!storedKey) {
        throw createAppError(
          'DECRYPTION_FAILED',
          'Encryption key not found for this recording',
        );
      }
      keyHex = storedKey;
    }

    // 4. Build IV hex string
    const ivHex = Array.from(ivBytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    // 5. Decrypt AES-256-CBC
    const decryptedBase64 = await AesCrypto.decrypt(
      bytesToBase64(cipherBytes),
      keyHex,
      ivHex,
      ENCRYPTION_ALGORITHM,
    );

    // 6. Write temp .m4a file
    const { tempAudioPath } =
      await import('@features/recording/utils/fileNaming');
    const tmpPath = tempAudioPath(String(Date.now()));
    await getRNFS().writeFile(toFsPath(tmpPath), decryptedBase64, 'base64');

    logger.debug('[audioEncryption] decrypted to', { tmpPath });
    return tmpPath;
  } catch (error) {
    logger.error('[audioEncryption] decrypt failed', {
      error: error instanceof Error ? error.message : JSON.stringify(error),
    });
    throw createAppError(
      'DECRYPTION_FAILED',
      `Decryption error: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
// ─────────────────────────────────────────────────────────────────────────────
