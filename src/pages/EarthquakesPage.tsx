import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Activity, ArrowLeft, Globe2, MapPin, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useEarthquakes } from '../hooks/useMonitoringData';
import { useNow } from '../hooks/useRuntime';
import { displayName } from '../lib/geography';
import { haversineKm } from '../lib/geo';
import { formatDhakaDateTime, formatNumber } from '../lib/format';
import { CAP_COPY } from '../features/alerts/capCopy';
import { recentRegionalQuakes } from '../components/cards';
import {
  ExternalLink,
  FreshnessPill,
  KindBadge,
  SkeletonBlock,
  SourceFooter,
  StatePanel,
} from '../components/ui';

type FeedParam = 'regional' | 'global';
type MinParam = '2.5' | '4.5';
type SortParam = 'latest' | 'nearest';

const PAGER_LABEL_BN: Record<string, string> = {
  green: 'সবুজ',
  yellow: 'হলুদ',
  orange: 'কমলা',
  red: 'লাল',
};

export function EarthquakesPage() {
  const { location } = useSelectedLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const now = useNow(60_000);
  const regional = useEarthquakes('regional_m25_90d');
  const globalFeed = useEarthquakes('global_m25_week');

  const feed: FeedParam = searchParams.get('feed') === 'global' ? 'global' : 'regional';
  const min: MinParam = searchParams.get('min') === '4.5' ? '4.5' : '2.5';
  const sort: SortParam = searchParams.get('sort') === 'nearest' ? 'nearest' : 'latest';
  const active = feed === 'regional' ? regional : globalFeed;
  const minMagnitude = Number(min);

  const updateParams = (next: Partial<{ feed: FeedParam; min: MinParam; sort: SortParam }>) => {
    const params = new URLSearchParams(searchParams);
    const nextFeed = next.feed ?? feed;
    const nextMin = next.min ?? min;
    const nextSort = next.sort ?? sort;
    if (nextFeed === 'regional') params.delete('feed');
    else params.set('feed', nextFeed);
    if (nextMin === '2.5') params.delete('min');
    else params.set('min', nextMin);
    if (nextSort === 'latest') params.delete('sort');
    else params.set('sort', nextSort);
    setSearchParams(params, { replace: true });
  };

  const regionalRecent = useMemo(
    () => recentRegionalQuakes(regional.data, location, now, 500, 30),
    [regional.data, location, now],
  );
  const nearest = useMemo(
    () => [...regionalRecent].sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? null,
    [regionalRecent],
  );

  const events = useMemo(() => {
    const source = active.data?.events ?? [];
    const withDistance = source
      .map((event) => ({
        event,
        distanceKm: haversineKm(
          { latitude: location.lat, longitude: location.lon },
          { latitude: event.latitude, longitude: event.longitude },
        ),
      }))
      .filter((item) => item.event.magnitude >= minMagnitude)
      .filter((item) => (feed === 'regional' ? item.distanceKm <= 500 : true));
    withDistance.sort((a, b) =>
      sort === 'nearest'
        ? a.distanceKm - b.distanceKm || Date.parse(b.event.time) - Date.parse(a.event.time)
        : Date.parse(b.event.time) - Date.parse(a.event.time) || a.event.id.localeCompare(b.event.id),
    );
    return withDistance;
  }, [active.data, feed, minMagnitude, sort, location]);

  const shown = events.slice(0, 50);
  const meta = active.meta;

  return (
    <div className="page page-narrow">
      <div className="stack" style={{ gap: 16 }}>
        <header className="stack-sm">
          <Link to={`/?loc=${location.id}`} className="t-sm row" style={{ gap: 4, textDecoration: 'none' }}>
            <ArrowLeft className="icon icon-sm" aria-hidden="true" />
            সারসংক্ষেপে ফিরুন
          </Link>
          <div className="row-between">
            <div>
              <div className="eyebrow">ভূমিকম্প</div>
              <h1 className="t-h1">ভূমিকম্প</h1>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <KindBadge kind="reported" />
              {meta ? <FreshnessPill freshness={meta.freshness} /> : null}
            </div>
          </div>
          <p className="t-lead">
            USGS-এর M2.5+ ফিড ও বাংলাদেশ অঞ্চলের ৯০ দিনের তালিকা; ছোট স্থানীয় কম্পন এই ফিডে নাও থাকতে পারে।
          </p>
        </header>

        <div className="notice notice-brand">
          <Activity className="icon" aria-hidden="true" />
          <div>
            USGS হলো ভূতাত্ত্বিক জরিপ সংস্থার রিপোর্ট করা তথ্য — এটি বাংলাদেশের সরকারি সতর্কতা নয়। বড় ভূমিকম্পে সরকারি
            নির্দেশনা ও <a href="tel:999">৯৯৯</a>-ই প্রাধান্য পাবে।
          </div>
        </div>

        <section className="card card-pad-lg" aria-labelledby="quake-summary-title">
          <h2 id="quake-summary-title" className="card-title" style={{ marginBottom: 10 }}>
            <MapPin aria-hidden="true" />
            {displayName(location)}-এর আশপাশে (৫০০ কিমি, শেষ ৩০ দিন)
          </h2>
          {regional.isLoading ? (
            <SkeletonBlock lines={3} />
          ) : regional.isError && !regional.data ? (
            <p className="t-sm ink-2">USGS-এর আঞ্চলিক ফিড থেকে তথ্য আনা যায়নি।</p>
          ) : nearest ? (
            <div className="stack-sm">
              <p className="t-lead" style={{ color: 'var(--color-ink)' }}>
                নিকটতম ঘটনা: <strong>M{formatNumber(nearest.event.magnitude, 1)}</strong> —{' '}
                {nearest.event.place}, {formatDhakaDateTime(nearest.event.time, { compact: true })}।{' '}
                {displayName(location)} থেকে প্রায় {formatNumber(nearest.distanceKm, 0)} কিমি দূরে, গভীরতা{' '}
                {formatNumber(nearest.event.depthKm, 1)} কিমি।
              </p>
              <p className="t-sm muted">
                শেষ ৩০ দিনে ৫০০ কিমির মধ্যে M2.5+ ঘটনা: {regionalRecent.length.toLocaleString('bn-BD')}টি (USGS
                আঞ্চলিক ফিড থেকে গণনা)।
              </p>
            </div>
          ) : (
            <p className="t-sm ink-2">
              {CAP_COPY.earthquakeEmpty} শেষ ৩০ দিনে {displayName(location)}-এর ৫০০ কিমির মধ্যে M2.5+ কোনো ঘটনা
              এই ফিডে নেই।
            </p>
          )}
          {regional.fromFallback ? (
            <p className="t-micro" style={{ color: 'var(--color-warning)', marginTop: 8 }}>
              সংরক্ষিত সর্বশেষ তথ্য দেখানো হচ্ছে। সর্বশেষ সংগ্রহ:{' '}
              {formatDhakaDateTime(regional.meta?.fetchedAt ?? null, { compact: true })}।
            </p>
          ) : null}
        </section>

        <div className="stack" style={{ gap: 10 }}>
          <div className="chip-row" role="group" aria-label="ফিড নির্বাচন">
            <button
              type="button"
              className="chip"
              aria-pressed={feed === 'regional'}
              onClick={() => updateParams({ feed: 'regional' })}
            >
              বাংলাদেশ ও ৫০০ কিমি
              <span className="chip-count">৯০ দিন</span>
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={feed === 'global'}
              onClick={() => updateParams({ feed: 'global' })}
            >
              <Globe2 className="icon icon-sm" aria-hidden="true" />
              বৈশ্বিক M2.5+ ৭ দিন
            </button>
          </div>
          <div className="row-between">
            <div className="row" style={{ gap: 10 }}>
              <span className="t-micro muted">সর্বনিম্ন মাত্রা</span>
              <div className="segmented" role="group" aria-label="সর্বনিম্ন মাত্রা">
                {(['2.5', '4.5'] as MinParam[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={min === value}
                    onClick={() => updateParams({ min: value })}
                  >
                    M{value}+
                  </button>
                ))}
              </div>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <span className="t-micro muted">সাজান</span>
              <div className="segmented" role="group" aria-label="সাজানোর ক্রম">
                <button
                  type="button"
                  aria-pressed={sort === 'latest'}
                  onClick={() => updateParams({ sort: 'latest' })}
                >
                  সর্বশেষ
                </button>
                <button
                  type="button"
                  aria-pressed={sort === 'nearest'}
                  onClick={() => updateParams({ sort: 'nearest' })}
                >
                  নিকটতম
                </button>
              </div>
            </div>
          </div>
        </div>

        {active.isLoading ? (
          <div className="card" role="status" aria-label="ভূমিকম্পের তথ্য আনা হচ্ছে">
            <SkeletonBlock lines={5} />
          </div>
        ) : active.isError && !active.data ? (
          <StatePanel
            icon={Activity}
            title="USGS ভূমিকম্পের তথ্য এখন পাওয়া যাচ্ছে না"
            tone="danger"
            actions={
              <>
                <button type="button" className="btn btn-secondary btn-sm" onClick={active.refetch}>
                  <RefreshCw className="icon icon-sm" aria-hidden="true" />
                  আবার চেষ্টা করুন
                </button>
                <ExternalLink href="https://earthquake.usgs.gov/" className="btn btn-ghost btn-sm">
                  USGS ভূমিকম্প পাতা
                </ExternalLink>
              </>
            }
          >
            <p>USGS-এর ফিডে সংযোগ করা যায়নি। আপনার ইন্টারনেট সংযোগ বা USGS-এর সাময়িক সমস্যা হতে পারে।</p>
          </StatePanel>
        ) : events.length === 0 ? (
          <StatePanel
            icon={Activity}
            title="এই শর্তে কোনো ভূমিকম্প পাওয়া যায়নি"
            actions={
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => updateParams({ min: '2.5', feed: 'regional', sort: 'latest' })}
              >
                ছাঁকনি রিসেট করুন (M2.5+, বাংলাদেশ ও ৫০০ কিমি)
              </button>
            }
          >
            <p>
              {CAP_COPY.earthquakeEmpty} M4.5+ ছাঁকনি সরিয়ে M2.5+ দেখুন বা বৈশ্বিক ফিডে যান; ছোট কম্পন USGS-এর
              M2.5+ ফিডে নাও থাকতে পারে।
            </p>
          </StatePanel>
        ) : (
          <>
            <div className="row-between">
              <span className="t-sm muted">
                {feed === 'regional' ? 'আঞ্চলিক ফিড' : 'বৈশ্বিক সাপ্তাহিক ফিড'} ·{' '}
                {events.length.toLocaleString('bn-BD')}টি ঘটনা
                {events.length > shown.length ? ` (প্রথম ${shown.length}টি দেখানো হচ্ছে)` : ''}
              </span>
              {active.fromFallback ? <span className="badge badge-warning">সংরক্ষিত সর্বশেষ তথ্য</span> : null}
            </div>
            <ol className="list-reset stack">
              {shown.map(({ event, distanceKm }) => (
                <li key={event.id}>
                  <article className="card" style={{ padding: 14 }}>
                    <div className="row-between" style={{ alignItems: 'flex-start', gap: 10 }}>
                      <div className="row" style={{ gap: 10, alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                        <span
                          className="badge badge-official mono"
                          style={{ fontSize: '0.95rem', padding: '4px 10px', flex: 'none' }}
                          aria-label={`মাত্রা ${formatNumber(event.magnitude, 1)}`}
                        >
                          M{formatNumber(event.magnitude, 1)}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <h3 className="t-h3" style={{ lineHeight: 1.45 }}>
                            {event.place}
                          </h3>
                          <div className="t-micro muted">
                            {formatDhakaDateTime(event.time, { compact: true })} · গভীরতা{' '}
                            {formatNumber(event.depthKm, 1)} কিমি · {formatNumber(distanceKm, 0)} কিমি দূরে
                            {event.depthKm >= 300 ? ' · গভীরতায়' : event.depthKm <= 70 ? ' · অগভীর' : ''}
                          </div>
                        </div>
                      </div>
                      <ExternalLink href={event.url} className="t-sm">
                        USGS-এ দেখুন
                      </ExternalLink>
                    </div>
                    <div className="row" style={{ gap: 6, marginTop: 8 }}>
                      {event.usgsAlertLevel ? (
                        <span className="badge badge-muted">
                          USGS PAGER: {PAGER_LABEL_BN[event.usgsAlertLevel] ?? event.usgsAlertLevel}
                        </span>
                      ) : null}
                      {event.tsunami ? <span className="badge badge-warning">সুনামি পতাকা সক্রিয়</span> : null}
                      {event.feltReports !== null && event.feltReports > 0 ? (
                        <span className="badge badge-muted">
                          অনুভূতির রিপোর্ট: {event.feltReports.toLocaleString('bn-BD')}
                        </span>
                      ) : null}
                      {event.magnitudeType ? (
                        <span className="badge badge-muted mono">{event.magnitudeType}</span>
                      ) : null}
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </>
        )}

        <section className="card" aria-labelledby="quake-provenance-title">
          <h2 id="quake-provenance-title" className="card-title" style={{ marginBottom: 8 }}>
            <Activity aria-hidden="true" />
            সূত্র ও সীমাবদ্ধতা
          </h2>
          <ul className="list-reset stack-sm t-sm ink-2">
            <li>
              <strong>সূত্র:</strong> USGS Earthquake Hazards Program — বৈশ্বিক সাপ্তাহিক M2.5+ সারসংক্ষেপ ফিড এবং
              FDSN ইভেন্ট কোয়েরি (বাংলাদেশ বক্স: ২০.৫–২৬.৭° উ, ৮৮–৯২.৭° পূ, শেষ ৯০ দিন, M2.5+, সর্বোচ্চ ১০০টি)।
            </li>
            <li>
              <strong>দূরত্ব:</strong> {displayName(location)} জেলার প্রতিনিধি পয়েন্ট থেকে হ্যাভারসিন দূরত্ব; আঞ্চলিক
              তালিকায় ৫০০ কিমির বেশি দূরের ঘটনা বাদ দেওয়া হয়।
            </li>
            <li>
              <strong>সীমাবদ্ধতা:</strong> M2.5+ সীমা ও নেটওয়ার্ক কভারেজের কারণে ছোট স্থানীয় কম্পন ফিডে নাও থাকতে
              পারে; তালিকায় অনুপস্থিতি “কোনো ভূমিকম্প হয়নি” বোঝায় না। “USGS PAGER” স্তর USGS-এর নিজস্ব মূল্যায়ন,
              বাংলাদেশের সরকারি সতর্কতা নয়।
            </li>
            <li>
              <strong>লাইসেন্স:</strong> USGS-প্রণীত তথ্য যুক্তরাষ্ট্রের পাবলিক ডোমেইন।
            </li>
          </ul>
          {meta ? <SourceFooter meta={meta} /> : null}
        </section>
      </div>
    </div>
  );
}
