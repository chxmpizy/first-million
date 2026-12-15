import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';

/** Layout shared by every question: centered bold question, small grey subtitle, then the answers */
export function StepBody({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <>
      <AppText variant="title" style={{ textAlign: 'center', marginTop: Spacing.lg, paddingHorizontal: Spacing.md }}>
        {title}
      </AppText>
      {body ? (
        <AppText muted style={{ textAlign: 'center', marginTop: Spacing.sm, paddingHorizontal: Spacing.lg }}>
          {body}
        </AppText>
      ) : null}
      <View style={{ gap: Spacing.sm + 2, marginTop: Spacing.xxl }}>{children}</View>
    </>
  );
}
