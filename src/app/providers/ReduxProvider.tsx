// [FILE: src/app/providers/ReduxProvider.tsx]
import React from 'react';
import { Provider } from 'react-redux';
import { store } from '@store/index';

interface Props {
  children: React.ReactNode;
}

export function ReduxProvider({ children }: Props): React.JSX.Element {
  return <Provider store={store}>{children}</Provider>;
}
// ─────────────────────────────────────────────────────────────────────────────
