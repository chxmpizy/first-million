import { useI18n, type Lang } from '@/lib/i18n';

import { PillOption } from './pill';
import { StepBody } from './step-body';

/** Choose English or Thai (switches the app right away) */
export function LangStep() {
  const { t, lang, setLang } = useI18n();
  return (
    <StepBody title={t('ob_lang_title')} body={t('ob_lang_body')}>
      {(['en', 'th'] as Lang[]).map((l) => (
        <PillOption
          key={l}
          selected={lang === l}
          onPress={() => setLang(l)}
          label={l === 'en' ? 'English' : 'ไทย'}
          detail={l === 'en' ? 'Win today, one task at a time.' : 'ทำวันนี้ให้ดี ทีละอย่าง'}
        />
      ))}
    </StepBody>
  );
}
