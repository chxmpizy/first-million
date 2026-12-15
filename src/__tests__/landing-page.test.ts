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

const count = (re: RegExp) => (html.match(re) ?? []).length;

describe('landing page (docs/index.html)', () => {
  it('exists and is Thai first', () => {
    expect(existsSync(FILE)).toBe(true);
    expect(html).toContain('lang="th"');
  });

  it('is self-contained: no external scripts, styles or images', () => {
    expect(html).not.toMatch(/<script[^>]*\ssrc=/i);
    expect(html).not.toMatch(/<link[^>]*rel="stylesheet"[^>]*href="http/i);
    expect(html).not.toMatch(/src="http/i);
    expect(html).not.toMatch(/@import|fonts\.googleapis/i);
  });

  it('every translatable element has both languages', () => {
    const th = count(/\sdata-th=/g);
    expect(th).toBeGreaterThan(20);
    expect(count(/\sdata-en=/g)).toBe(th);
  });

  it('links to the legal pages', () => {
    expect(html).toContain('legal/privacy.html');
    expect(html).toContain('legal/terms.html');
  });

  it('pricing and limits match the store listing', () => {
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
    expect(html).toMatch(/class="phone"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*class="phone"/);
  });

  it('has the CTA constants and a fallback while the waitlist URL is a placeholder', () => {
    expect(html).toContain("WAITLIST_URL = '#waitlist-form-url'");
    expect(html).toMatch(/APP_STORE_URL = ''/);
    expect(html).toMatch(/PLAY_URL = ''/);
    expect(html).toContain('id="waitlist-soon"');
  });
});
