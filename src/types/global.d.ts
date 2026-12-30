// [FILE: src/types/global.d.ts]
declare global {
  function btoa(data: string): string;
  function atob(data: string): string;
}

declare module 'react-native-aes-crypto' {
  interface AesCryptoStatic {
    randomKey(length: number): Promise<string>;
    encrypt(
      text: string,
      key: string,
      iv: string,
      algorithm: string,
    ): Promise<string>;
    decrypt(
      ciphertext: string,
      key: string,
      iv: string,
      algorithm: string,
    ): Promise<string>;
    hmac256(text: string, key: string): Promise<string>;
    sha256(text: string): Promise<string>;
    pbkdf2(
      password: string,
      salt: string,
      cost: number,
      length: number,
    ): Promise<string>;
  }
  const AesCrypto: AesCryptoStatic;
  export default AesCrypto;
}

declare module 'react-native-vosk' {
  interface VoskResult {
    text?: string;
    partial?: string;
  }
  interface Subscription {
    remove(): void;
  }
  interface VoskStatic {
    loadModel(modelPath: string): Promise<void>;
    start(): void;
    stop(): Promise<void>;
    onResult(callback: (result: VoskResult) => void): Subscription;
    onPartialResult(callback: (result: VoskResult) => void): Subscription;
    onFinalResult(callback: (result: VoskResult) => void): Subscription;
    onError(callback: (error: string) => void): Subscription;
  }
  const Vosk: VoskStatic;
  export default Vosk;
}

export {};
// ─────────────────────────────────────────────────────────────────────────────
