import './storage-polyfill';

/**
 * Answers from the onboarding questions that only shape the app's tone (focus, age, income).
 * Kept on this device only, never sent to the server.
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
