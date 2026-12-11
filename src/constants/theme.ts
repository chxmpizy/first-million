import { Platform } from 'react-native';

/**
 * โทนสีสบายตา: เขียวเสจนุ่มๆ บนพื้นเทาอมเขียวอ่อน และสีทรายอุ่นสำหรับจุดที่ต้องการเน้น
 */
export const Colors = {
  light: {
    background: '#F5F7F4',
    surface: '#FFFFFF',
    surfaceMuted: '#EEF2EE',
    text: '#1F2A25',
    textSecondary: '#66746D',
    border: '#E2E7E2',
    primary: '#4E8A6C',
    primarySoft: '#E1EEE6',
    onPrimary: '#FFFFFF',
    accent: '#D9A93F',
    accentSoft: '#F7EDD6',
    danger: '#C0564E',
  },
  dark: {
    background: '#111614',
    surface: '#19201D',
    surfaceMuted: '#202824',
    text: '#E5ECE8',
    textSecondary: '#97A59E',
    border: '#27312C',
    primary: '#7DBE9C',
    primarySoft: '#21332A',
    onPrimary: '#0E1512',
    accent: '#E2B95C',
    accentSoft: '#3A3120',
    danger: '#E58A82',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** ระยะเผื่อด้านล่างไม่ให้เนื้อหาโดนแถบแท็บบัง */
export const BottomTabInset = Platform.select({ ios: 56, android: 88 }) ?? 0;
export const MaxContentWidth = 720;
