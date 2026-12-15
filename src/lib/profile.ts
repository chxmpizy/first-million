import './storage-polyfill';

/**
 * Local copy of the onboarding focus / age / income answers (they pre-fill the setup replay).
 * Age range and income are also saved to Supabase (settings.age_range, settings.monthly_income); focus stays here only.
 */
export type Profile = {
  focus: string[];
  ageRange: string | null;
  income: string | null;
};

const KEY = 'fm.profile';
export const EMPTY_PROFILE: Profile = { focus: [], ageRange: null, income: null };

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY_PROFILE, ...(JSON.parse(raw) as Partial<Profile>) } : EMPTY_PROFILE;
  } catch {
    return EMPTY_PROFILE;
  }
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* not remembered, that's fine */
  }
}

/** Forget the prefill (sign-out / account deletion: the next account starts blank) */
export function clearProfile() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing stored */
  }
}
