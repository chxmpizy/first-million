import { createContext, createElement, useContext, type ReactNode } from 'react';

import { Colors, type ThemeColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const Override = createContext<'light' | 'dark' | null>(null);

/** บังคับชุดสีให้ส่วนย่อยของหน้า เช่น ปุ่มบนพื้นสีเข้ม */
export function ThemeOverride({ scheme, children }: { scheme: 'light' | 'dark'; children: ReactNode }) {
  return createElement(Override.Provider, { value: scheme }, children);
}

export function useTheme(): ThemeColors {
  const forced = useContext(Override);
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  return Colors[forced ?? system];
}
