// [FILE: __tests__/features/recording/TapButton.test.tsx]
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { TapButton } from '@features/recording/components/TapButton';

describe('TapButton', () => {
  it('renders mic icon when idle', () => {
    const { getByRole } = render(
      <TapButton isRecording={false} isDisabled={false} onPress={jest.fn()} />,
    );
    expect(getByRole('button')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <TapButton isRecording={false} isDisabled={false} onPress={onPress} />,
    );
    fireEvent.press(getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <TapButton isRecording={false} isDisabled={true} onPress={onPress} />,
    );
    fireEvent.press(getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
// ─────────────────────────────────────────────────────────────────────────────
