import type { CapFeedStatus, CapResolution } from '../../types/cap';
import { formatDhakaDateTime } from '../../lib/format';

/**
 * Exact scoped Bangla copy for BMD CAP states.
 * Rules: never claim there are no warnings nationwide, never show a green
 * all-clear, never show a confirmed count on a non-live feed.
 */
export const CAP_COPY = {
  scopedNone: (includeBulletins: boolean): string =>
    'BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি। এটি পুরো দেশে কোনো সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন।' +
    (includeBulletins ? ' সাম্প্রতিক মেয়াদোত্তীর্ণ বুলেটিন নিচে আলাদা করে দেখানো হয়েছে।' : ''),
  agingOrStale: (lastCheckedAt: string | null): string =>
    `সর্বশেষ সফল যাচাই অনুযায়ী সক্রিয় থাকতে পারে, তবে ফিড এখন যাচাইকৃত নয়। CAP ফিডের সর্বশেষ যাচাই: ${formatDhakaDateTime(lastCheckedAt, { compact: true })}।`,
  errorWithSnapshot:
    'BMD CAP সতর্কতা এখন যাচাই করা যাচ্ছে না। সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে, যা পুরোনো হতে পারে; সরাসরি BMD CAP পেজে দেখুন।',
  unavailable: 'BMD CAP সতর্কতা এখন পাওয়া যাচ্ছে না। সরাসরি BMD CAP পেজে দেখুন।',
  unverifiedActive: 'সর্বশেষ যাচাই অনুযায়ী সক্রিয় — ফিড এখন যাচাইকৃত নয়; মানচিত্রে এলাকা দেখানো হচ্ছে না।',
  referenceIncomplete:
    'হালনাগাদ বার্তার আগের রেফারেন্স সম্পূর্ণ যাচাই করা যায়নি — এটি নিশ্চিত সক্রিয় সতর্কতা হিসেবে গণনা করা হচ্ছে না; মানচিত্রে এলাকা দেখানো হচ্ছে না। BMD CAP পেজে দেখুন।',
  emptyFeed: 'BMD CAP ফিড খালি এসেছে — সতর্কতা নেই বলা যাচ্ছে না। সরাসরি BMD CAP পেজে দেখুন।',
  scopedCountLabel: 'CAP ফিডের সর্বশেষ ৫টির মধ্যে',
  ambiguousWarning:
    'একই শনাক্তকরণের পরস্পরবিরোধী CAP বার্তা পাওয়া গেছে — সেগুলো নিশ্চিত সতর্কতা হিসেবে গণনা করা হয়নি।',
  incompleteWarning: 'কিছু CAP বার্তা অসম্পূর্ণ থাকায় নিশ্চিত সতর্কতা হিসেবে গণনা করা হয়নি।',
  offlineSnapshot: 'আপনি অফলাইনে আছেন — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে, যা পুরোনো হতে পারে।',
  weatherModelNote: 'পূর্বাভাস ও বর্তমান মান মডেলভিত্তিক; স্থানীয় স্টেশনের সরাসরি পাঠ নয়।',
  airModelNote: 'CAMS global মডেলের প্রায় ৪৫ কিমি গ্রিড; স্থানীয় মনিটরিং স্টেশনের পাঠ নয়।',
  airSignalNote: 'মডেলভিত্তিক বায়ু মান সংকেত — সরকারি সতর্কতা নয়।',
  floodUnavailable:
    'FFWC-এর নদীর পানির স্তর বা বন্যার পূর্বাভাস এই অ্যাপে সরাসরি যুক্ত নেই। মডেলভিত্তিক নদীর প্রবাহ (GloFAS) প্রদর্শিত হয় না। সরকারি FFWC সূত্রে দেখুন।',
  earthquakeEmpty: 'এই সময়সীমায় নির্বাচিত শর্তে কোনো ভূমিকম্প পাওয়া যায়নি। এর অর্থ এই নয় যে ভূমিকম্প হয়নি।',
  staleCard: (lastFetchedAt: string | null): string =>
    `এই তথ্য পুরোনো হতে পারে। সর্বশেষ সংগ্রহ: ${formatDhakaDateTime(lastFetchedAt, { compact: true })}।`,
  disclaimer:
    'বাংলাদেশ ওয়াচার একটি তথ্য পর্যবেক্ষণ প্ল্যাটফর্ম; এটি সরকারি সতর্কতা কর্তৃপক্ষ নয়। জরুরি অবস্থায় সরকারি সূত্র ও ৯৯৯ / ১০৯০ অনুসরণ করুন।',
  geolocationNote: 'অবস্থান শুধু নিকটতম জেলা বের করতে এই ব্রাউজারেই ব্যবহৃত হয়; কোথাও সংরক্ষণ করা হয় না।',
  resetConfirm: 'স্থানীয় সব পছন্দ ও সংরক্ষিত সর্বশেষ তথ্য মুছে যাবে। চালিয়ে যাবেন?',
  savedToast: 'সেটিংস সংরক্ষিত হয়েছে',
} as const;

export function isCapFeedLive(status: CapFeedStatus): boolean {
  return status === 'live';
}

/** True when active-valid alerts exist but cannot be confirmed (aging, stale, offline, error). */
export function hasUnverifiedActive(resolution: CapResolution): boolean {
  return resolution.activeUnverified.length > 0;
}

/** True only when map polygons may be drawn: live feed AND confirmed active AND Bangla/primary info valid. */
export function canDrawCapPolygons(resolution: CapResolution): boolean {
  return resolution.feedStatus === 'live' && resolution.activeConfirmed.length > 0;
}

export function countConfirmedLabel(resolution: CapResolution): string {
  return `${resolution.activeConfirmed.length.toLocaleString('bn-BD')}টি নিশ্চিত সক্রিয় (${CAP_COPY.scopedCountLabel})`;
}

export function capDataQualityWarnings(resolution: CapResolution): string[] {
  const warnings: string[] = [];
  if (resolution.ambiguousDuplicates.length > 0) warnings.push(CAP_COPY.ambiguousWarning);
  const missing = resolution.dataQuality.filter((issue) => issue.state === 'missing_primary_info').length;
  if (missing > 0) warnings.push(CAP_COPY.incompleteWarning);
  return warnings;
}
