import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';

/** Layout shared by every step: big title, explanation, then the step's content */
export function StepBody({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <>
      <AppText variant="display" style={{ marginTop: Spacing.sm }}>
        {title}
      </AppText>
      <AppText muted style={{ marginTop: Spacing.sm, marginBottom: Spacing.xl }}>
        {body}
      </AppText>
      <View style={{ gap: Spacing.sm }}>{children}</View>
    </>
  );
}
