// [FILE: __tests__/features/player/AudioPlayer.test.tsx]
import React from 'react';
import { render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import playerReducer from '@features/player/store/playerSlice';
import { AudioPlayer } from '@features/player/components/AudioPlayer';

function makeStore(): ReturnType<typeof configureStore> {
  return configureStore({
    reducer: { player: playerReducer },
    middleware: g => g({ thunk: false }),
  });
}

describe('AudioPlayer', () => {
  it('renders null — it is a headless component', () => {
    const store = makeStore();
    const { toJSON } = render(
      <Provider store={store}>
        <AudioPlayer audioUri="file:///cache/test.m4a" />
      </Provider>,
    );
    expect(toJSON()).toBeNull();
  });
});
// ─────────────────────────────────────────────────────────────────────────────
