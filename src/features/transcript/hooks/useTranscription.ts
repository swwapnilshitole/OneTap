// [FILE: src/features/transcript/hooks/useTranscription.ts]
import { useCallback } from 'react';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import { removeTranscript } from '@features/transcript/store/transcriptSlice';

export function useTranscription(recordingId: string | undefined) {
  const dispatch = useAppDispatch();
  const status = useAppSelector(s => s.transcript.status);
  const transcript = useAppSelector(s =>
    recordingId ? (s.transcript.transcripts[recordingId] ?? null) : null,
  );
  const error = useAppSelector(s =>
    'error' in s.transcript ? s.transcript.error : null,
  );

  const reset = useCallback(
    () => dispatch(removeTranscript(recordingId ?? '')),
    [dispatch, recordingId],
  );

  return { status, transcript, error, reset };
}
// ─────────────────────────────────────────────────────────────────────────────
