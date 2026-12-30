// [FILE: src/store/rootSaga.ts]
import { all } from 'typed-redux-saga';
import { authSaga } from '@features/auth/store/authSaga';
import { recordingSaga } from '@features/recording/store/recordingSaga';
import { transcriptSaga } from '@features/transcript/store/transcriptSaga';
import { playerSaga } from '@features/player/store/playerSaga';
import { sharingSaga } from '@features/sharing/store/sharingSaga';

export function* rootSaga(): Generator {
  yield* all([
    authSaga(),
    recordingSaga(),
    transcriptSaga(),
    playerSaga(),
    sharingSaga(),
  ]);
}
// ─────────────────────────────────────────────────────────────────────────────
