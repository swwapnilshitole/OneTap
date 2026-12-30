// [FILE: src/features/player/components/AudioPlayer.tsx]
// Uses react-native-audio-recorder-player for playback (same package as recording)
import React, { useEffect, useRef } from 'react';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  setIsPlaying,
  setPosition,
  setDuration,
  clearSeekTarget,
} from '@features/player/store/playerSlice';
import { logger } from '@shared/utils/logger';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PlayerRef = any;

interface Props {
  audioUri: string;
}

export function AudioPlayer({ audioUri }: Props): null {
  const playerRef = useRef<PlayerRef | null>(null);
  // Tracks whether startPlayer has already been called once for this audioUri.
  // resumePlayer is only valid AFTER the first startPlayer + a pausePlayer cycle.
  const hasStartedRef = useRef(false);
  // Only allow the listener to set duration once — M4A header duration is unreliable on Android
  const durationLockedRef = useRef(false);
  const dispatch = useAppDispatch();
  const { isPlaying, durationMs, speed, seekTarget } = useAppSelector(
    s => s.player,
  );
  // recordingId — needed to write-back duration for imported recordings
  const recordingId = useAppSelector(
    s =>
      (s.player.playerState as { recordingId?: string } | undefined)
        ?.recordingId,
  );
  // Track whether this recording originally had no duration (imported file)
  const needsDurationWriteBack = useRef(false);
  useEffect(() => {
    needsDurationWriteBack.current = durationMs === 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUri]); // reset on new recording, not on every durationMs change

  // ── Setup: create player instance and wire up the progress listener ──────
  // We do NOT call startPlayer here — that is triggered by the isPlaying effect.
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    const AudioRecorderPlayer = (
      require('react-native-audio-recorder-player') as any
    ).default;
    const player: PlayerRef = new AudioRecorderPlayer();
    playerRef.current = player;
    hasStartedRef.current = false;
    // If knownDurationMs was seeded from recording metadata, lock immediately so
    // the unreliable M4A header duration from the listener never overrides it.
    durationLockedRef.current = durationMs > 0;

    player.addPlayBackListener(
      (e: {
        currentPosition: number;
        duration: number;
        isFinished: boolean;
      }) => {
        dispatch(setPosition(e.currentPosition));
        // Only accept the first valid duration reported — the M4A header value is unreliable
        // on Android and can jump. If we already seeded it from metadata it stays locked.
        if (!durationLockedRef.current && e.duration > 0) {
          durationLockedRef.current = true;
          dispatch(setDuration(e.duration));
        }
        if (e.isFinished) {
          hasStartedRef.current = false; // allow startPlayer again on next tap
          dispatch(setIsPlaying(false));
          dispatch(setPosition(0));
        }
      },
    );

    return () => {
      player.stopPlayer().catch(() => {});
      player.removePlayBackListener();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUri, dispatch]);

  // ── Playback control: driven entirely by the isPlaying Redux flag ─────────
  // First tap  → startPlayer  (begins from start, no prior pause needed)
  // Subsequent → resumePlayer / pausePlayer
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;

    if (isPlaying) {
      if (!hasStartedRef.current) {
        // First play: use startPlayer
        hasStartedRef.current = true;
        p.startPlayer(audioUri)
          .then(() => {
            logger.debug('[AudioPlayer] startPlayer ok');
          })
          .catch((e: unknown) => {
            hasStartedRef.current = false;
            logger.error('[AudioPlayer] startPlayer error', {
              error: String(e),
            });
            dispatch(setIsPlaying(false));
          });
      } else {
        // Resume after a pause
        p.resumePlayer().catch((e: unknown) =>
          logger.warn('[AudioPlayer] resumePlayer error', { error: String(e) }),
        );
      }
    } else {
      if (hasStartedRef.current) {
        // Pause only if we ever started
        p.pausePlayer().catch((e: unknown) =>
          logger.warn('[AudioPlayer] pausePlayer error', { error: String(e) }),
        );
      }
    }
  }, [isPlaying, audioUri, dispatch]);

  // ── Duration write-back for imported recordings ───────────────────────────
  // When an imported file (originalDurationMs === 0) is played for the first
  // time, the player resolves the real duration. Persist it back to the library
  // and AsyncStorage so the list shows the correct time on next visit.
  useEffect(() => {
    if (!needsDurationWriteBack.current) return;
    if (durationMs <= 0 || !recordingId) return;
    needsDurationWriteBack.current = false; // run only once per recording

    const { updateRecordingDuration: reduxUpdate } =
      require('@features/library/store/librarySlice') as typeof import('@features/library/store/librarySlice');
    dispatch(reduxUpdate({ id: recordingId, durationMs }));

    import('@services/storage/asyncStorageService')
      .then(({ updateRecordingDuration: storageSave }) =>
        storageSave(recordingId, durationMs),
      )
      .catch(() => undefined);
  }, [durationMs, recordingId, dispatch]);

  // ── Speed control ──────────────────────────────────────────────────────────
  useEffect(() => {
    const p = playerRef.current;
    if (!p || !hasStartedRef.current) return;
    p.setPlaybackSpeed?.(speed).catch((e: unknown) =>
      logger.warn('[AudioPlayer] setPlaybackSpeed error', { error: String(e) }),
    );
  }, [speed]);

  // ── Seek control ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (seekTarget == null) return;
    const p = playerRef.current;
    dispatch(clearSeekTarget());
    if (!p || !hasStartedRef.current) return;
    p.seekToPlayer(seekTarget).catch((e: unknown) =>
      logger.warn('[AudioPlayer] seekToPlayer error', { error: String(e) }),
    );
  }, [seekTarget, dispatch]);

  return null;
}
// ─────────────────────────────────────────────────────────────────────────────
