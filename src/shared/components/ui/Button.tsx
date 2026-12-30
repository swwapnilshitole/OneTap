// [FILE: src/shared/components/ui/Button.tsx]
import React from 'react';
import { Button as PaperButton } from 'react-native-paper';
import type { ComponentProps } from 'react';

type Props = ComponentProps<typeof PaperButton>;

export function Button(props: Props): React.JSX.Element {
  return <PaperButton {...props} />;
}
// ─────────────────────────────────────────────────────────────────────────────
