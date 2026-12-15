/**
 * โทนโมโนโครม เทา–ดำ ตัดด้วยฟ้าพาสเทล: พื้นเทาเย็นอ่อน การ์ดขาวนวล
 * การ์ดสีเข้มไว้เน้นข้อมูลสำคัญ และสีฟ้าอ่อนไว้บอกสิ่งที่เลือกหรือทำเสร็จ
 */
export const Colors = {
  light: {
    background: '#E9EAED',
    surface: '#F8F8F9',
    surfaceMuted: '#DEDFE3',
    text: '#161618',
    textSecondary: '#6D6E74',
    border: '#D3D4D9',
    /** ปุ่มหลัก / สิ่งที่ถูกเลือก (ดำ) */
    primary: '#1D1D1F',
    onPrimary: '#FFFFFF',
    /** การ์ดสีเข้ม */
    inverse: '#26262A',
    onInverse: '#FFFFFF',
    inverseMuted: '#A3A4AB',
    inverseSoft: '#38383D',
    /** ฟ้าพาสเทล */
    accent: '#A8CBF3',
    accentSoft: '#D6E6F8',
    onAccent: '#14243A',
    success: '#2F8F4E',
    successSoft: '#D5F3DA',
    danger: '#D9534B',
  },
  dark: {
    background: '#0E0E10',
    surface: '#1B1B1E',
    surfaceMuted: '#2A2A2E',
    text: '#F3F3F5',
    textSecondary: '#9A9BA2',
    border: '#2E2E33',
    primary: '#F3F3F5',
    onPrimary: '#121214',
    inverse: '#26262B',
    onInverse: '#FFFFFF',
    inverseMuted: '#9A9BA2',
    inverseSoft: '#36363C',
    accent: '#A8CBF3',
    accentSoft: '#22303F',
    onAccent: '#14243A',
    success: '#7FD69A',
    successSoft: '#1E3326',
    danger: '#F08A83',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 12, md: 18, lg: 28, pill: 999 } as const;

/** Pastel fill per to-do category (icons on top use onAccent) */
export const CategoryColors = {
  deep: '#A8CBF3',
  client: '#F5C9AE',
  work: '#C8E6B5',
  study: '#D7CCF4',
  health: '#B9E4DD',
  life: '#E7E0D2',
} as const;

/**
 * Pastel tint per answer option in onboarding: one colour per choice, picked by position.
 * Text on a tint uses `OnTint`, which reads well on every pastel in light and dark mode.
 */
export const ChoiceTints = ['#A8CBF3', '#F5C9AE', '#C8E6B5', '#D7CCF4', '#B9E4DD', '#F3DFA2', '#F2C4D6', '#E7E0D2'] as const;
export const OnTint = '#14243A';
export const tintAt = (i: number): string => ChoiceTints[((i % ChoiceTints.length) + ChoiceTints.length) % ChoiceTints.length];

/** Width of the bottom action button in onboarding, as a share of the screen */
export const ActionWidthRatio = 0.8;

/** ระยะเผื่อด้านล่างไม่ให้เนื้อหาโดนแถบเมนูลอยบัง */
export const BottomTabInset = 96;
export const MaxContentWidth = 560;
