import { useI18n, type Lang } from '@/lib/i18n';

import { Badge, Option } from './option';
import { StepBody } from './step-body';

/** Step 1: choose English or Thai (switches the app right away) */
export function LangStep() {
  const { t, lang, setLang } = useI18n();
  return (
    <StepBody title={t('ob_lang_title')} body={t('ob_lang_body')}>
      {(['en', 'th'] as Lang[]).map((l) => (
        <Option
          key={l}
          selected={lang === l}
          onPress={() => setLang(l)}
          title={l === 'en' ? 'English' : 'ไทย'}
          sub={l === 'en' ? 'Win today, one task at a time.' : 'ทำวันนี้ให้ดี ทีละอย่าง'}
          badge={<Badge text={l === 'en' ? 'EN' : 'TH'} />}
        />
      ))}
    </StepBody>
  );
}
