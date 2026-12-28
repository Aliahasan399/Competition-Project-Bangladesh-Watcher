import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { BellRing, Info, Waves } from 'lucide-react';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useTimelineData } from '../hooks/useMonitoringData';
import { countTimelineByType, filterTimeline, getRangeCutoffMs } from '../features/alerts/buildTimeline';
import { CAP_COPY } from '../features/alerts/capCopy';
import type { TimelineFilterType, TimelineRange } from '../types/timeline';
import { formatDhakaDate } from '../lib/format';
import { AlertCard } from '../components/AlertCard';
import { CapFeedNotice } from '../components/CapFeedNotice';
import { ExternalLink, StatePanel } from '../components/ui';

const TYPE_OPTIONS: Array<{ value: TimelineFilterType; label: string }> = [
  { value: 'all', label: 'সব' },
  { value: 'official', label: 'সরকারি' },
  { value: 'weather', label: 'আবহাওয়া' },
  { value: 'earthquake', label: 'ভূমিকম্প' },
  { value: 'air_quality', label: 'বায়ুর গুণমান' },
  { value: 'flood', label: 'বন্যা ও নদী' },
];

const RANGE_OPTIONS: Array<{ value: TimelineRange; label: string }> = [
  { value: '24h', label: '২৪ ঘণ্টা' },
  { value: '7d', label: '৭ দিন' },
  { value: '30d', label: '৩০ দিন' },
  { value: 'all', label: 'সব' },
];

function parseType(value: string | null): TimelineFilterType {
  return TYPE_OPTIONS.some((option) => option.value === value) ? (value as TimelineFilterType) : 'all';
}

function parseRange(value: string | null): TimelineRange {
  return RANGE_OPTIONS.some((option) => option.value === value) ? (value as TimelineRange) : 'all';
}

function dhakaDayKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'unknown';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(date);
}

export function AlertsPage() {
  const { location } = useSelectedLocation();
  const timeline = useTimelineData(location);
  const { cap, now } = timeline;
  const [searchParams, setSearchParams] = useSearchParams();
  const type = parseType(searchParams.get('type'));
  const range = parseRange(searchParams.get('range'));

  const updateParams = (next: { type?: TimelineFilterType; range?: TimelineRange }) => {
    const params = new URLSearchParams(searchParams);
    const nextType = next.type ?? type;
    const nextRange = next.range ?? range;
    if (nextType === 'all') params.delete('type');
    else params.set('type', nextType);
    if (nextRange === 'all') params.delete('range');
    else params.set('range', nextRange);
    setSearchParams(params, { replace: true });
  };

  const counts = useMemo(() => countTimelineByType(timeline.items, range, now), [timeline.items, range, now]);

  const rangeItems = useMemo(
    () => filterTimeline(timeline.items, { type: 'all', range }, now),
    [timeline.items, range, now],
  );

  const visibleItems = useMemo(
    () => filterTimeline(timeline.items, { type, range }, now),
    [timeline.items, type, range, now],
  );

  const quakeCount = rangeItems.filter((item) => item.providerId === 'usgs').length;
  const airSignalCount = rangeItems.filter((item) => item.providerId === 'open-meteo-air').length;
  const cutoff = getRangeCutoffMs(range, now);

  const groups = useMemo(() => {
    const map = new Map<string, typeof visibleItems>();
    for (const item of visibleItems) {
      const key = dhakaDayKey(item.issuedAt);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [visibleItems]);

  const live = cap.feedStatus === 'live';
  const typeLabel = TYPE_OPTIONS.find((option) => option.value === type)?.label ?? 'সব';

  return (
    <div className="page page-narrow">
      <div className="stack" style={{ gap: 16 }}>
        <header className="stack-sm">
          <div className="eyebrow">সতর্কতা ও হালনাগাদ</div>
          <h1 className="t-h1">সতর্কতা ও হালনাগাদ</h1>
          <p className="t-lead">
            সরকারি BMD CAP সতর্কতা, USGS-এর জানানো ভূমিকম্প এবং Open-Meteo/CAMS-এর মডেলভিত্তিক বায়ু মান সংকেত — তিন
            ধরনের বার্তা একত্রে, প্রতিটির সূত্র ও ধরন আলাদা করে চিহ্নিত।
          </p>
        </header>

        <div className="summary-counts" aria-label="সংক্ষিপ্ত সংখ্যা">
          <div className="summary-count">
            <span className="t-micro muted">নিশ্চিত সক্রিয় CAP (সর্বশেষ ৫টির মধ্যে)</span>
            <strong>{live ? cap.resolution.activeConfirmed.length.toLocaleString('bn-BD') : '—'}</strong>
          </div>
          <div className="summary-count">
            <span className="t-micro muted">যাচাইকৃত নয় (সক্রিয় দেখাচ্ছে)</span>
            <strong>{cap.resolution.activeUnverified.length.toLocaleString('bn-BD')}</strong>
          </div>
          <div className="summary-count">
            <span className="t-micro muted">সাম্প্রতিক সরকারি বুলেটিন</span>
            <strong>{cap.resolution.expiredRecent.length.toLocaleString('bn-BD')}</strong>
          </div>
          <div className="summary-count">
            <span className="t-micro muted">আঞ্চলিক ভূমিকম্প (নির্বাচিত সময়ে)</span>
            <strong>{quakeCount.toLocaleString('bn-BD')}</strong>
          </div>
          <div className="summary-count">
            <span className="t-micro muted">মডেল বায়ু সংকেত (নির্বাচিত সময়ে)</span>
            <strong>{airSignalCount.toLocaleString('bn-BD')}</strong>
          </div>
        </div>

        <CapFeedNotice cap={cap} includeBulletins />

        <div className="stack" style={{ gap: 10 }}>
          <div className="chip-row" role="group" aria-label="ধরন অনুযায়ী ছাঁকুন">
            {TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="chip"
                aria-pressed={type === option.value}
                onClick={() => updateParams({ type: option.value })}
              >
                {option.label}
                <span className="chip-count">{counts[option.value].toLocaleString('bn-BD')}</span>
              </button>
            ))}
          </div>
          <div className="row-between">
            <div className="segmented" role="group" aria-label="সময়সীমা">
              {RANGE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={range === option.value}
                  onClick={() => updateParams({ range: option.value })}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <span className="t-micro muted">
              {location.nameBn ?? location.nameEn} · ঢাকার সময় অনুযায়ী সাজানো
            </span>
          </div>
        </div>

        <details className="card" style={{ padding: 12 }}>
          <summary className="row t-sm" style={{ cursor: 'pointer', fontWeight: 600 }}>
            <Info className="icon icon-sm" aria-hidden="true" />
            চিহ্ন ও রঙের অর্থ
          </summary>
          <ul className="list-reset stack-sm t-sm ink-2" style={{ marginTop: 10 }}>
            <li>
              <strong>নিশ্চিত সক্রিয়</strong> — CAP ফিড হালনাগাদ, status Actual, scope Public, Alert/Update, বৈধ
              কার্যকর ও মেয়াদের সময়, এবং কোনো Cancel/Update দ্বারা প্রতিস্থাপিত নয়। শুধু এগুলোর এলাকা মানচিত্রে আঁকা
              হয়।
            </li>
            <li>
              <strong>যাচাইকৃত নয়</strong> — নিজস্ব মেয়াদ অনুযায়ী সক্রিয় দেখাচ্ছে, কিন্তু ফিড পুরোনো/অফলাইন/ত্রুটিপূর্ণ
              অথবা Update-এর রেফারেন্স অসম্পূর্ণ। সংখ্যা বা পলিগন দেখানো হয় না।
            </li>
            <li>
              <strong>মেয়াদোত্তীর্ণ</strong> — সাম্প্রতিক সরকারি বুলেটিন; সক্রিয় সতর্কতা নয়।
            </li>
            <li>
              <strong>জানানো ঘটনা</strong> — USGS-এর রিপোর্ট করা ভূমিকম্প; সরকারি সতর্কতা নয়।
            </li>
            <li>
              <strong>মডেল সংকেত</strong> — CAMS মডেল অনুযায়ী ২৪ ঘণ্টায় US AQI ১৫১ বা বেশি হলে একবার সংকেত;
              সরকারি সতর্কতা নয়।
            </li>
          </ul>
        </details>

        {type === 'flood' ? (
          <StatePanel
            icon={Waves}
            title="FFWC-এর নদীর তথ্য এই মুহূর্তে যুক্ত করা যায়নি"
            actions={
              <>
                <ExternalLink href="https://ffwc.gov.bd/app" className="btn btn-secondary btn-sm">
                  FFWC-তে দেখুন
                </ExternalLink>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => updateParams({ type: 'all' })}
                >
                  সব সতর্কতা দেখুন
                </button>
              </>
            }
          >
            <p>{CAP_COPY.floodUnavailable}</p>
            <p>
              FFWC-এর নদীর পানির স্তর বা বন্যার পূর্বাভাসের জন্য কোনো অনুমোদিত, নথিভুক্ত API আমাদের কাছে নেই; তাই এই
              পাতায় নদীর কোনো সংখ্যা বা কাল্পনিক গেজ দেখানো হয় না।
            </p>
          </StatePanel>
        ) : (
          <>
            <div className="row" style={{ gap: 8 }}>
              <BellRing className="icon icon-sm muted" aria-hidden="true" />
              <span className="t-sm muted">
                {typeLabel} · {rangeItems.length.toLocaleString('bn-BD')}টির মধ্যে{' '}
                {visibleItems.length.toLocaleString('bn-BD')}টি দেখানো হচ্ছে
                {cutoff ? ' (নির্বাচিত সময়সীমার মধ্যে)' : ''}
              </span>
            </div>

            {visibleItems.length === 0 ? (
              <StatePanel
                icon={BellRing}
                title={`এই সময়সীমায় কোনো ${type === 'all' ? 'বার্তা' : `“${typeLabel}” ধরনের বার্তা`} নেই`}
                actions={
                  <>
                    {range !== 'all' ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => updateParams({ range: 'all' })}
                      >
                        সব সময় দেখুন
                      </button>
                    ) : null}
                    {type !== 'all' ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => updateParams({ type: 'all' })}
                      >
                        সব ধরন দেখুন
                      </button>
                    ) : null}
                  </>
                }
              >
                <p>
                  নির্বাচিত ধরন ও সময়সীমায় কোনো বার্তা পাওয়া যায়নি। এর অর্থ এই নয় যে কোথাও কিছু ঘটেনি — শুধু এই
                  ফিডগুলোর মধ্যে এটুকুই পাওয়া গেছে। উপরে সতর্কতার ফিড-স্তরের অবস্থা দেখুন।
                </p>
              </StatePanel>
            ) : (
              <div>
                {groups.map(([dayKey, items]) => (
                  <section key={dayKey} aria-label={formatDhakaDate(items[0]?.issuedAt)}>
                    <h2 className="timeline-day">{formatDhakaDate(items[0]?.issuedAt)}</h2>
                    <div className="stack">
                      {items.map((item) => (
                        <AlertCard key={item.id} item={item} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
