const DHAKA_TZ = 'Asia/Dhaka';

export function formatDhakaDateTime(
  iso: string | null | undefined,
  options: { compact?: boolean } = {},
): string {
  if (!iso) return 'সময় পাওয়া যায়নি';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'সময় পাওয়া যায়নি';
  const dateText = new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    day: 'numeric',
    month: options.compact ? 'short' : 'long',
    year: options.compact ? undefined : 'numeric',
  })
    .format(date)
    .replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const timeText = new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return `${dateText}, ${timeText} (ঢাকা)`;
}

export function formatDhakaDate(iso: string | null | undefined): string {
  if (!iso) return 'তারিখ পাওয়া যায়নি';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'তারিখ পাওয়া যায়নি';
  return new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDhakaTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

export function formatDhakaDayLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'অজানা দিন';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: DHAKA_TZ }).format(new Date());
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: DHAKA_TZ }).format(date);
  if (today === day) return 'আজ';
  return new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatDhakaDayShort(dateOnly: string): string {
  // Open-Meteo daily dates are already local calendar dates (YYYY-MM-DD); parse at noon Dhaka.
  const date = new Date(`${dateOnly}T12:00:00+06:00`);
  if (Number.isNaN(date.getTime())) return dateOnly;
  return new Intl.DateTimeFormat('bn-BD', {
    timeZone: DHAKA_TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatRelativeAgeBn(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return 'সময় পাওয়া যায়নি';
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return 'সময় পাওয়া যায়নি';
  const diffMinutes = Math.max(0, Math.round((now.getTime() - time) / 60000));
  const nf = new Intl.NumberFormat('bn-BD');
  if (diffMinutes < 1) return 'এইমাত্র';
  if (diffMinutes < 60) return `${nf.format(diffMinutes)} মিনিট আগে`;
  const hours = Math.floor(diffMinutes / 60);
  if (hours < 24) return `${nf.format(hours)} ঘণ্টা আগে`;
  const days = Math.floor(hours / 24);
  return `${nf.format(days)} দিন আগে`;
}

export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'তথ্য নেই';
  const rounded = Number(value.toFixed(digits));
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits === 0 ? 0 : undefined,
  }).format(rounded);
}

export function formatBanglaCount(value: number): string {
  return new Intl.NumberFormat('bn-BD').format(value);
}

export interface WeatherCodeInfo {
  labelBn: string;
  icon: 'sun' | 'cloud-sun' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'shower' | 'snow' | 'storm';
}

export function weatherCodeInfo(code: number | null | undefined): WeatherCodeInfo {
  if (code === null || code === undefined) return { labelBn: 'অজানা অবস্থা', icon: 'cloud' };
  if (code === 0) return { labelBn: 'পরিষ্কার আকাশ', icon: 'sun' };
  if (code >= 1 && code <= 3)
    return { labelBn: code === 1 ? 'প্রায় পরিষ্কার' : 'আংশিক মেঘলা', icon: 'cloud-sun' };
  if (code === 45 || code === 48) return { labelBn: 'কুয়াশা', icon: 'fog' };
  if (code >= 51 && code <= 57) return { labelBn: 'গুঁড়ি গুঁড়ি বৃষ্টি', icon: 'drizzle' };
  if (code >= 61 && code <= 67) return { labelBn: 'বৃষ্টি', icon: 'rain' };
  if (code >= 71 && code <= 77) return { labelBn: 'তুষারপাত', icon: 'snow' };
  if (code >= 80 && code <= 82) return { labelBn: 'বৃষ্টির ঝাপটা', icon: 'shower' };
  if (code >= 85 && code <= 86) return { labelBn: 'তুষার ঝাপটা', icon: 'snow' };
  if (code === 95) return { labelBn: 'বজ্রসহ বৃষ্টি', icon: 'storm' };
  if (code === 96 || code === 99) return { labelBn: 'বজ্রসহ শিলাবৃষ্টি', icon: 'storm' };
  return { labelBn: 'অজানা অবস্থা', icon: 'cloud' };
}

export function windDirectionBn(degrees: number | null | undefined): string {
  if (degrees === null || degrees === undefined || !Number.isFinite(degrees)) return 'তথ্য নেই';
  const dirs = ['উত্তর', 'উত্তর-পূর্ব', 'পূর্ব', 'দক্ষিণ-পূর্ব', 'দক্ষিণ', 'দক্ষিণ-পশ্চিম', 'পশ্চিম', 'উত্তর-পশ্চিম'];
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return dirs[index] ?? 'তথ্য নেই';
}
