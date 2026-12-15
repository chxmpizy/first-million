import { AppText, Card, SectionTitle } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CoachReview } from '@/lib/queries';

import { ChangesCard } from './changes-card';
import { FocusCard } from './focus-card';
import { ReviewSummaryCard } from './review-summary-card';
import { SuggestionCard } from './suggestion-card';
import { WinsCard } from './wins-card';

/** A whole coach review: summary, language note, wins, focus, then plan changes (or, on old reviews, suggested tasks) */
export function ReviewView({ review }: { review: CoachReview }) {
  const { t, lang } = useI18n();
  const { wins, focus } = review.review;
  const suggestions = review.review.suggestions ?? [];
  const changes = review.review.changes ?? [];

  return (
    <>
      <ReviewSummaryCard review={review} />

      {review.lang !== lang ? (
        <Card tone="muted">
          <AppText variant="caption">{t('coach_old_lang')}</AppText>
        </Card>
      ) : null}

      <WinsCard wins={wins} />
      <FocusCard focus={focus} />

      {changes.length ? <SectionTitle title={t('coach_changes')} /> : null}
      {changes.length ? <ChangesCard key={review.id} changes={changes} /> : null}

      {suggestions.length ? <SectionTitle title={t('coach_suggestions')} /> : null}
      {suggestions.map((sug, i) => (
        <SuggestionCard key={`${review.id}-${i}`} s={sug} index={i} />
      ))}
    </>
  );
}
