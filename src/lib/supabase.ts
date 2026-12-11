import './storage-polyfill';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** false เมื่อยังไม่ได้ใส่ค่าในไฟล์ .env (หน้า login จะบอกวิธีตั้งค่า) */
export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url ?? 'http://localhost', key ?? 'not-configured', {
  auth: {
    // ตอน render ฝั่ง server ของเว็บไม่มี localStorage
    storage: typeof localStorage === 'undefined' ? undefined : localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ต่ออายุ session อัตโนมัติเฉพาะตอนแอปเปิดอยู่
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
