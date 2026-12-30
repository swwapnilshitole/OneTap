// [FILE: src/features/sharing/store/sharingSaga.ts]
import { call, put, takeEvery, all, fork } from 'typed-redux-saga';
import {
  shareRequested,
  shareSuccess,
  shareFailed,
} from '@features/sharing/store/sharingSlice';
import * as sharingService from '@features/sharing/services/sharingService';
import { normalizeError } from '@shared/utils/errorHandler';
import { logger } from '@shared/utils/logger';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { SharePayload } from '@features/sharing/types/sharing.types';

function* handleShare(action: PayloadAction<SharePayload>): Generator {
  try {
    const result = yield* call(sharingService.shareRecording, action.payload);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    yield* put(shareSuccess({ destPath: (result as any)?.destPath ?? null }));
    logger.info('[sharingSaga] file ready', {
      recordingId: action.payload.recordingId,
    });
  } catch (error) {
    logger.error('[sharingSaga] share error', { error: String(error) });
    yield* put(shareFailed(normalizeError(error, 'UNKNOWN')));
  }
}

function* watchShare(): Generator {
  yield* takeEvery(shareRequested.type, handleShare);
}

export function* sharingSaga(): Generator {
  yield* all([fork(watchShare)]);
}
// ─────────────────────────────────────────────────────────────────────────────
