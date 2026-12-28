import { describe, expect, it } from 'vitest';
import {
  formatBanglaCount,
  formatDhakaDate,
  formatDhakaDateTime,
  formatDhakaDayShort,
  formatDhakaTime,
  formatNumber,
  formatRelativeAgeBn,
  weatherCodeInfo,
  windDirectionBn,
} from './format';

describe('Bangla date/time formatting (Asia/Dhaka)', () => {
  it('formats a UTC instant in Dhaka local time with the (ঢাকা) suffix', () => {
    const text = formatDhakaDateTime('2026-12-25T05:26:00.000Z');
    expect(text).toContain('২৫ ডিসেম্বর ২০২৬');
    expect(text).toContain('১১:২৬');
    expect(text).toContain('(ঢাকা)');
    expect(text).not.toContain('এ ');
  });

  it('formats compact dates without the year and handles missing/invalid values', () => {
    const compact = formatDhakaDateTime('2026-12-25T05:26:00.000Z', { compact: true });
    expect(compact).toContain('২৫');
    expect(compact).toContain('(ঢাকা)');
    expect(compact.length).toBeLessThan(formatDhakaDateTime('2026-12-25T05:26:00.000Z').length);
    expect(formatDhakaDateTime(null)).toBe('সময় পাওয়া যায়নি');
    expect(formatDhakaDateTime('not-a-date')).toBe('সময় পাওয়া যায়নি');
  });

  it('crosses the midnight boundary correctly for Dhaka (+06:00)', () => {
    expect(formatDhakaTime('2026-12-25T18:30:00.000Z')).toBe('০০:৩০');
    const nextDay = formatDhakaDate('2026-12-25T18:30:00.000Z');
    expect(nextDay).toContain('২৬ ডিসেম্বর');
    expect(nextDay).toContain('২০২৬');
    expect(formatDhakaTime(null)).toBe('—');
  });

  it('formats daily calendar dates at Dhaka noon and falls back for garbage', () => {
    const label = formatDhakaDayShort('2026-12-25');
    expect(label).toContain('২৫');
    expect(label).toContain('ডিসে');
    expect(formatDhakaDayShort('bad-date')).toBe('bad-date');
  });

  it('formats relative ages in Bangla', () => {
    const now = new Date('2026-12-25T08:00:00.000Z');
    expect(formatRelativeAgeBn('2026-12-25T07:59:45.000Z', now)).toBe('এইমাত্র');
    expect(formatRelativeAgeBn('2026-12-25T07:35:00.000Z', now)).toBe('২৫ মিনিট আগে');
    expect(formatRelativeAgeBn('2026-12-25T05:00:00.000Z', now)).toBe('৩ ঘণ্টা আগে');
    expect(formatRelativeAgeBn('2026-12-23T08:00:00.000Z', now)).toBe('২ দিন আগে');
    expect(formatRelativeAgeBn(null, now)).toBe('সময় পাওয়া যায়নি');
    expect(formatRelativeAgeBn('garbage', now)).toBe('সময় পাওয়া যায়নি');
  });

  it('never rounds an out-of-range age into negative values', () => {
    const now = new Date('2026-12-25T08:00:00.000Z');
    expect(formatRelativeAgeBn('2026-12-25T09:00:00.000Z', now)).toBe('এইমাত্র');
  });
});

describe('measurement and weather helpers', () => {
  it('formats numbers with a fixed number of digits and returns তথ্য নেই for missing values', () => {
    expect(formatNumber(23.456, 1)).toBe('23.5');
    expect(formatNumber(20, 1)).toBe('20');
    expect(formatNumber(207, 0)).toBe('207');
    expect(formatNumber(1234.5, 1)).toBe('1,234.5');
    expect(formatNumber(null)).toBe('তথ্য নেই');
    expect(formatNumber(Number.NaN)).toBe('তথ্য নেই');
    expect(formatNumber(undefined, 0)).toBe('তথ্য নেই');
  });

  it('formats Bangla counts with Bangla numerals', () => {
    expect(formatBanglaCount(5)).toBe('৫');
    expect(formatBanglaCount(1234)).toBe('১,২৩৪');
  });

  it.each([
    [0, 'পরিষ্কার আকাশ', 'sun'],
    [1, 'প্রায় পরিষ্কার', 'cloud-sun'],
    [2, 'আংশিক মেঘলা', 'cloud-sun'],
    [3, 'আংশিক মেঘলা', 'cloud-sun'],
    [45, 'কুয়াশা', 'fog'],
    [48, 'কুয়াশা', 'fog'],
    [53, 'গুঁড়ি গুঁড়ি বৃষ্টি', 'drizzle'],
    [63, 'বৃষ্টি', 'rain'],
    [73, 'তুষারপাত', 'snow'],
    [81, 'বৃষ্টির ঝাপটা', 'shower'],
    [86, 'তুষার ঝাপটা', 'snow'],
    [95, 'বজ্রসহ বৃষ্টি', 'storm'],
    [99, 'বজ্রসহ শিলাবৃষ্টি', 'storm'],
    [null, 'অজানা অবস্থা', 'cloud'],
    [777, 'অজানা অবস্থা', 'cloud'],
  ] as const)('maps WMO weather code %s', (code, label, icon) => {
    expect(weatherCodeInfo(code)).toEqual({ labelBn: label, icon });
  });

  it('maps wind degrees to eight Bangla compass directions', () => {
    expect(windDirectionBn(0)).toBe('উত্তর');
    expect(windDirectionBn(45)).toBe('উত্তর-পূর্ব');
    expect(windDirectionBn(90)).toBe('পূর্ব');
    expect(windDirectionBn(135)).toBe('দক্ষিণ-পূর্ব');
    expect(windDirectionBn(180)).toBe('দক্ষিণ');
    expect(windDirectionBn(225)).toBe('দক্ষিণ-পশ্চিম');
    expect(windDirectionBn(270)).toBe('পশ্চিম');
    expect(windDirectionBn(315)).toBe('উত্তর-পশ্চিম');
    expect(windDirectionBn(360)).toBe('উত্তর');
    expect(windDirectionBn(-45)).toBe('উত্তর-পশ্চিম');
    expect(windDirectionBn(null)).toBe('তথ্য নেই');
  });
});
