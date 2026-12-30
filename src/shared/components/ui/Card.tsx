// [FILE: src/shared/components/ui/Card.tsx]
import React from 'react';
import { Card as PaperCard } from 'react-native-paper';
import type { ComponentProps } from 'react';

type Props = ComponentProps<typeof PaperCard>;

export function Card(props: Props): React.JSX.Element {
  return <PaperCard {...props} />;
}
// ─────────────────────────────────────────────────────────────────────────────
