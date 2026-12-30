// [FILE: src/features/player/hooks/useAudioPlayer.ts]
import { useCallback } from 'react';
import { useAppDispatch } from '@shared/hooks/useAppDispatch';
import { useAppSelector } from '@shared/hooks/useAppSelector';
import {
  setIsPlaying,
  setSpeed,
  setPosition,
  closePlayer,
} from '@features/player/store/playerSlice';
import type { PlaybackSpeedValue } from '@shared/constants/config';
import { SEEK_INTERVAL_MS } from '@shared/constants/config';

export function useAudioPlayer() {
  const dispatch = useAppDispatch();
  const { isPlaying, speed, positionMs, durationMs, playerState, viewMode } =
    useAppSelector(s => s.player);

  const togglePlay = useCallback(
    () => dispatch(setIsPlaying(!isPlaying)),
    [dispatch, isPlaying],
  );
  const seekForward = useCallback(
    () =>
      dispatch(
        setPosition(Math.min(durationMs, positionMs + SEEK_INTERVAL_MS)),
      ),
    [dispatch, durationMs, positionMs],
  );
  const seekBack = useCallback(
    () => dispatch(setPosition(Math.max(0, positionMs - SEEK_INTERVAL_MS))),
    [dispatch, positionMs],
  );
  const changeSpeed = useCallback(
    (s: PlaybackSpeedValue) => dispatch(setSpeed(s)),
    [dispatch],
  );
  const close = useCallback(() => dispatch(closePlayer()), [dispatch]);

  return {
    isPlaying,
    speed,
    positionMs,
    durationMs,
    playerState,
    viewMode,
    togglePlay,
    seekForward,
    seekBack,
    changeSpeed,
    close,
  };
}
// ─────────────────────────────────────────────────────────────────────────────
