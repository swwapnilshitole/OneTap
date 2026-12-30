# GitHub Copilot Instructions — OneTap

## Project Overview
OneTap is a React Native 0.86 (New Architecture / Fabric) mobile app for audio recording,
AI-powered transcription (Azure OpenAI Whisper), and story generation (GPT-4.1-mini).
Target platforms: Android (primary), iOS.

---

## Stack & Key Libraries
- **React Native 0.86** — New Architecture (Fabric + TurboModules) enabled
- **TypeScript** — strict mode, `noUncheckedIndexedAccess` on
- **Redux Toolkit + redux-saga + typed-redux-saga** — all async via sagas
- **react-hook-form + Zod v4** — forms use custom `buildResolver` (NOT `@hookform/resolvers`)
- **react-native-audio-recorder-player** — recording and playback
- **react-native-aes-crypto** — AES-256-CBC encryption of `.onetap` files
- **@react-native-async-storage/async-storage** — local persistence
- **react-native-keychain** — secure key storage (encryption keys only)
- **react-native-fs** — file system (lazy-loaded via `require()`, NOT `import`)
- **@react-native-documents/picker** — file picker (replaces deprecated `react-native-document-picker`)
- **react-native-paper** — Material Design UI components

---

## Architecture Conventions

### File Structure
```
src/
  app/          — AppNavigator, store setup, providers
  features/     — Feature slices: auth, library, player, recording, sharing, transcript
  i18n/         — Language types and SUPPORTED_LANGUAGES constant
  services/     — API clients, storage services
  shared/       — Reusable hooks, components, utils
  types/        — Global TypeScript types (imported as @typings/*)
```

### Path Aliases
- `@typings/*` → `src/types/*`  (**not** `@types` — reserved by TypeScript for DefinitelyTyped)
- `@features/*` → `src/features/*`
- `@shared/*` → `src/shared/*`
- `@services/*` → `src/services/*`
- `@i18n/*` → `src/i18n/*`

### State Management
- All Redux state lives in feature slices under `src/features/*/store/`
- Sagas handle all side effects (API calls, file I/O, encryption)
- Never use `useEffect` for data fetching — use saga watchers
- Selector naming: `s => s.featureName.fieldName`

### Native Modules (lazy loading)
React Native native modules that can crash if evaluated before the bridge is ready
must be loaded lazily:
```typescript
// CORRECT — lazy load
function getRNFS(): typeof import('react-native-fs') {
  const mod = require('react-native-fs') as any;
  return (mod.default ?? mod) as typeof import('react-native-fs');
}

// WRONG — causes NativeEventEmitter crash on cold start
import RNFS from 'react-native-fs';
```
Apply this pattern to: `react-native-fs`, `react-native-audio-recorder-player`, `react-native-vosk`.

---

## Security Rules

### Environment Variables
- **NEVER read, suggest, print, or reference values from `.env`**
- `.env` is gitignored and must never be committed
- All environment variable keys and their purpose are documented in `.env.example`
- For GitHub Actions / CI: use repository secrets, never hardcode values
- When suggesting new env vars, add the key (with placeholder value) to `.env.example` only

### Secrets in Code
- Encryption keys must only be stored via `react-native-keychain` (SecureStorage)
- Never log, print, or expose encryption keys, API keys, or user tokens
- All `.onetap` files are AES-256-CBC encrypted — never store or transmit raw audio
- Azure OpenAI API key must come from `process.env.OPENAI_API_KEY` only

### OWASP Top 10 Compliance
- Validate all user input with Zod schemas before use
- No `eval()`, no dynamic `require()` with user-provided paths
- All API calls go through `src/services/api/openAIClient.ts` — never call Azure endpoints directly
- No sensitive data in Redux state that gets persisted (keys, tokens logged out on sign-out)

---

## Code Quality Standards

### TypeScript
- Strict mode is on — no `any` unless genuinely unavoidable, always add `// eslint-disable-next-line @typescript-eslint/no-explicit-any` comment when used
- No `ts-ignore` — use proper type casts with explanatory comments
- Immer reducers: cast assignments to discriminated union states with `as unknown as TargetType`
- Zod v4: `issues[].path` is `PropertyKey[]` not `(string | number)[]`

### React Native
- Use `StyleSheet.create()` — no inline style objects in render
- All text must be inside `<Text>` — never bare strings in JSX
- Use `useSafeAreaInsets()` or `<SafeAreaView>` — never hardcode padding for notches
- New Architecture: no `findNodeHandle`, no string refs, no legacy `UIManager` calls

### Testing
- Test files live in `__tests__/features/<feature>/`
- Use `@testing-library/react-native` — no Enzyme
- Mock native modules in `jest.config.js` via `moduleNameMapper`
- Minimum coverage target: 70% on business logic (sagas, utils, hooks)

### Naming
- Components: `PascalCase`
- Hooks: `use` prefix, `camelCase`
- Sagas: `*Saga` suffix
- Slices: `*Slice` suffix
- Types/Interfaces: `I` prefix for interfaces (e.g. `IRecording`), plain name for types

---

## CI/CD & GitHub Actions

### What Actions CAN do
- Read `.env.example` to understand required environment variables
- Use GitHub Secrets (set in repo Settings → Secrets) for actual values
- Run `npx tsc --noEmit`, `npm run lint`, `npm test` with secrets injected as env vars

### What Actions MUST NEVER do
- Access, read, or print the `.env` file
- Commit or upload any file containing real credentials
- Bypass `.gitignore` rules

### Secrets Mapping (for CI setup reference)
See `.env.example` for the full list of required keys.
Map each key to a GitHub Secret with the same name:
```yaml
env:
  OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
  OPENAI_BASE_URL: ${{ secrets.OPENAI_BASE_URL }}
  OPENAI_DEPLOYMENT_CHAT: ${{ secrets.OPENAI_DEPLOYMENT_CHAT }}
  OPENAI_DEPLOYMENT_WHISPER: ${{ secrets.OPENAI_DEPLOYMENT_WHISPER }}
  OPENAI_API_VERSION: ${{ secrets.OPENAI_API_VERSION }}
```

---

## Common Patterns

### Adding a new feature
1. Create `src/features/<name>/` with: `store/`, `screens/`, `components/`, `hooks/`, `types/`
2. Add slice to `src/app/store.ts` rootReducer
3. Add saga to `src/app/rootSaga.ts`
4. Add screens to `src/types/navigation.types.ts` `RootStackParamList`

### Adding a new API call
1. Add the method to `src/services/api/openAIClient.ts`
2. Call it from a saga — never directly from a component
3. Handle loading/error states in the relevant slice

### Adding a new env variable
1. Add key with placeholder to `.env.example` with a comment explaining its purpose
2. Add the type declaration to `src/types/env.d.ts`
3. Add to the GitHub Actions secrets mapping section above
4. NEVER add the real value anywhere other than the local `.env` file
