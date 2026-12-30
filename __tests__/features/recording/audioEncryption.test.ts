// [FILE: __tests__/features/recording/audioEncryption.test.ts]
import AesCrypto from 'react-native-aes-crypto';
import * as FileSystem from 'expo-file-system';
import * as secureStorage from '@services/storage/secureStorageService';

jest.mock('@features/recording/utils/fileNaming', () => ({
  encryptedFilePath: (id: string) => `file:///document/recordings/${id}.onetap`,
  recordingsDir: () => 'file:///document/recordings/',
  tempAudioPath: (s: string) => `file:///cache/tmp_${s}.m4a`,
}));

describe('audioEncryption', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (FileSystem.readAsStringAsync as jest.Mock).mockResolvedValue(
      'base64audiodata==',
    );
    (FileSystem.writeAsStringAsync as jest.Mock).mockResolvedValue(undefined);
    (FileSystem.deleteAsync as jest.Mock).mockResolvedValue(undefined);
    (FileSystem.makeDirectoryAsync as jest.Mock).mockResolvedValue(undefined);
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValue({
      exists: true,
      size: 1024,
    });
    (secureStorage.setEncryptionKey as jest.Mock) = jest
      .fn()
      .mockResolvedValue(undefined);
    (AesCrypto.randomKey as jest.Mock)
      .mockResolvedValueOnce('deadbeefdeadbeefdeadbeefdeadbeef')
      .mockResolvedValueOnce('ivbytesivbytes24');
    (AesCrypto.encrypt as jest.Mock).mockResolvedValue(
      'encryptedBase64=='.repeat(4),
    );
  });

  it('generates key and IV then writes .onetap file', async () => {
    const { encryptAudio } =
      await import('@features/recording/utils/audioEncryption');
    const result = await encryptAudio(
      'file:///cache/raw.m4a',
      'test-recording-id',
    );
    expect(result).toContain('.onetap');
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalled();
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(
      'file:///cache/raw.m4a',
      { idempotent: true },
    );
  });

  it('throws ENCRYPTION_FAILED if encrypt returns empty', async () => {
    (AesCrypto.encrypt as jest.Mock).mockResolvedValue('ab'); // too short for header
    const { encryptAudio } =
      await import('@features/recording/utils/audioEncryption');
    await expect(
      encryptAudio('file:///cache/raw.m4a', 'test-id'),
    ).rejects.toMatchObject({
      code: 'ENCRYPTION_FAILED',
    });
  });
});
// ─────────────────────────────────────────────────────────────────────────────
