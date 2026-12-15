import { describe, expect, it } from '@jest/globals';

// The app's tsconfig has no Node types, so type the two Node modules this test uses here.
type Fs = { existsSync(path: string): boolean; readFileSync(path: string, encoding: 'utf8'): string };
type Path = { join(...parts: string[]): string };
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { existsSync, readFileSync } = require('fs') as Fs;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as Path;

const FILE = join(__dirname, '..', '..', 'docs', 'index.html');
const html = existsSync(FILE) ? readFileSync(FILE, 'utf8') : '';

/** The only sentences allowed to contain "guarantee" wording: they deny it. */
const DISCLAIMERS = [
  'First Million is a planning tool, not financial advice. It does not promise or guarantee any income or result.',
  'First Million เป็นเครื่องมือวางแผน ไม่ใช่คำแนะนำทางการเงิน และไม่รับรองหรือสัญญาว่าจะได้รายได้หรือผลลัพธ์ใด ๆ',
];

/** Opening tags that carry a translation attribute. */
const translatable = html.match(/<[a-z][^>]*\sdata-(th|en)=[^>]*>/gi) ?? [];

/**
 * The visible copy in one language: drop head, style and script, put each translatable
 * element's text for that language in place, then strip tags. Text separated by tags
 * stays separated by " | " so lookarounds do not jump between unrelated elements.
 */
function visibleText(lang: 'th' | 'en'): string {
  const body = html
    .replace(/<head>[\s\S]*?<\/head>/i, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '');
  const swapped = body.replace(
    /(<[a-z][^>]*\sdata-th="([^"]*)"[^>]*\sdata-en="([^"]*)"[^>]*>)[^<]*/gi,
    (_m, tag: string, th: string, en: string) => tag + (lang === 'th' ? th : en),
  );
  return swapped
    .replace(/<[^>]+>/g, ' | ')
    .replace(/\s+/g, ' ')
    .replace(/(\s*\|\s*)+/g, ' | ');
}
const TH = visibleText('th');
const EN = visibleText('en');

describe('landing page (docs/index.html)', () => {
  it('exists and is Thai first', () => {
    expect(existsSync(FILE)).toBe(true);
    expect(html).toContain('lang="th"');
  });

  it('is self-contained: no external scripts, styles or images', () => {
    expect(html).not.toMatch(/<script[^>]*\ssrc=/i);
    expect(html).not.toMatch(/<link[^>]*rel=["']?stylesheet["']?[^>]*href=["']?http/i);
    expect(html).not.toMatch(/src\s*=\s*["']?http/i);
    expect(html).not.toMatch(/url\(\s*["']?http/i);
    expect(html).not.toMatch(/@import|fonts\.googleapis/i);
  });

  it('every translatable element has both languages, neither empty', () => {
    expect(translatable.length).toBeGreaterThan(20);
    for (const tag of translatable) {
      expect(tag).toMatch(/\sdata-th="[^"]+"/);
      expect(tag).toMatch(/\sdata-en="[^"]+"/);
    }
  });

  it('pricing and limits match the store listing, in both languages', () => {
    expect(EN).toMatch(/1 AI-built plan/);
    expect(TH).toMatch(/แผนที่ AI สร้างให้ 1 ครั้ง/);
    expect(EN).toMatch(/4 coach reviews a month/);
    expect(TH).toMatch(/รีวิวโค้ช 4 ครั้งต่อเดือน/);
    expect(EN).toMatch(/฿99 \| ?\/ month/);
    expect(TH).toMatch(/฿99 \| ?\/ เดือน/);
    expect(EN).toMatch(/฿790[^|]{0,60}7-day free trial/);
    expect(TH).toMatch(/฿790[^|]{0,60}ทดลองใช้ฟรี 7 วัน/);
    expect(EN).toMatch(/renews automatically/);
    expect(TH).toMatch(/ต่ออายุอัตโนมัติ/);
    expect(EN).toMatch(/cancel[^|]{0,40}store account settings/);
    expect(TH).toMatch(/ยกเลิกได้ในการตั้งค่าบัญชีสโตร์/);
  });

  it('the free trial is only ever tied to the yearly price', () => {
    // Every trial mention must have ฿790 shortly before it, never ฿99 alone.
    for (const [text, word] of [[EN, /trial/g], [TH, /ทดลอง/g]] as const) {
      const hits = [...text.matchAll(word)];
      expect(hits.length).toBeGreaterThan(0);
      for (const m of hits) {
        const before = text.slice(Math.max(0, (m.index ?? 0) - 60), m.index);
        expect(before).toContain('฿790');
      }
    }
    expect(EN).not.toMatch(/฿99(?:(?!฿790)[\s\S]){0,60}trial/);
    expect(TH).not.toMatch(/฿99(?:(?!฿790)[\s\S]){0,60}ทดลอง/);
  });

  it('states what goes to the AI, in both languages', () => {
    expect(EN).toMatch(/no name and no email/);
    expect(TH).toMatch(/ไม่ส่งชื่อและอีเมลให้ AI/);
  });

  it('links to the legal pages', () => {
    expect(html).toContain('legal/privacy.html');
    expect(html).toContain('legal/terms.html');
  });

  it('keeps the agreed price patterns (controller ruling)', () => {
    expect(html).toMatch(/฿?99/);
    expect(html).toMatch(/฿?790/);
    expect(html).toMatch(/7[- ]day|7 วัน/);
    expect(html).toMatch(/4\s*(coach|ครั้ง)|โค้ช[^<]{0,40}4/);
  });

  it('says it is not financial advice, in both languages', () => {
    expect(html).toContain('ไม่ใช่คำแนะนำทางการเงิน');
    expect(html).toContain('not financial advice');
    for (const d of DISCLAIMERS) expect(html).toContain(d);
  });

  it('makes no income promises outside the disclaimer sentences', () => {
    const rest = DISCLAIMERS.reduce((s, d) => s.split(d).join(''), html);
    expect(rest).not.toMatch(/guarantee(d)? (income|earnings|profit)/i);
    expect(rest).not.toMatch(/guarantee/i);
    expect(rest).not.toMatch(/รับประกัน/);
    expect(rest).not.toMatch(/get rich/i);
    expect(rest).not.toMatch(/\bearn/i);
    expect(rest).not.toMatch(/earn ฿/i);
    expect(rest).not.toMatch(/รวย/);
  });

  it('respects reduced motion and dark mode, and fits narrow phones', () => {
    expect(html).toContain('prefers-reduced-motion');
    expect(html).toContain('prefers-color-scheme: dark');
    expect(html).toMatch(/max-width:\s*100%/);
    expect(html).toMatch(/@media \(max-width:\s*759px\)/);
  });

  it('is accessible: a real language button and a hidden mockup', () => {
    expect(html).toMatch(/<button[^>]*id="lang"/);
    expect(html).toContain('aria-pressed');
    expect(html).toMatch(/#lang \{[^}]*min-height: 44px/);
    expect(html).toMatch(/class="phone"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*class="phone"/);
  });

  it('has the CTA constants and a fallback while the waitlist URL is a placeholder', () => {
    expect(html).toContain("WAITLIST_URL = '#waitlist-form-url'");
    expect(html).toMatch(/APP_STORE_URL = ''/);
    expect(html).toMatch(/PLAY_URL = ''/);
    expect(html).toContain('id="waitlist-soon"');
  });
});
