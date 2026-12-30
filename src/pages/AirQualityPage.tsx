import { Link } from 'react-router';
import { ArrowLeft, BookOpen, RefreshCw, Wind } from 'lucide-react';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useAirQuality } from '../hooks/useMonitoringData';
import { useNow } from '../hooks/useRuntime';
import { displayName, locationFullLabel } from '../lib/geography';
import { formatDhakaDateTime, formatNumber } from '../lib/format';
import { AQI_BANDS, classifyAqi } from '../features/air/aqi';
import { CAP_COPY } from '../features/alerts/capCopy';
import { AirChart, ChartCard } from '../components/charts';
import { buildAirSeries } from '../lib/series';
import { AqiScaleBar } from '../components/cards';
import {
  ExternalLink,
  FreshnessPill,
  KindBadge,
  MissingValue,
  SkeletonBlock,
  SourceFooter,
  StatePanel,
} from '../components/ui';

const POLLUTANTS: Array<{
  key: 'pm25' | 'pm10' | 'no2' | 'so2' | 'o3' | 'co';
  label: string;
  helper: string;
}> = [
  { key: 'pm25', label: 'PM2.5', helper: 'সূক্ষ্ম কণা (২.৫ মাইক্রোমিটার বা ছোট) — হৃদয় ও ফুসফুসে গভীরে পৌঁছায়।' },
  { key: 'pm10', label: 'PM10', helper: 'বড় ধুলিকণা — ধুলা, ধোঁয়া ও নির্মাণকাজ থেকে আসে।' },
  { key: 'no2', label: 'NO₂', helper: 'নাইট্রোজেন ডাই-অক্সাইড — যানবাহন ও জ্বালানি পোড়ানো থেকে।' },
  { key: 'so2', label: 'SO₂', helper: 'সালফার ডাই-অক্সাইড — কয়লা/তেল পোড়ানো ও শিল্প থেকে।' },
  { key: 'o3', label: 'O₃', helper: 'ভূ-পৃষ্ঠের ওজোন — রোদে দূষণ থেকে তৈরি হয়।' },
  { key: 'co', label: 'CO', helper: 'কার্বন মনোক্সাইড — অসম্পূর্ণ দহন থেকে।' },
];

export function AirQualityPage() {
  const { location } = useSelectedLocation();
  const air = useAirQuality(location);
  const now = useNow(60_000);
  const { data, meta } = air;
  const current = data?.current;
  const band = data?.band ?? classifyAqi(current?.usAqi);
  const series = data ? buildAirSeries(data.hourly, now, 72) : [];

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
              <div className="eyebrow">বায়ুর গুণমান</div>
              <h1 className="t-h1">বায়ুর গুণমান — {displayName(location)}</h1>
              <p className="t-sm muted">{locationFullLabel(location)}</p>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <KindBadge kind="modeled" />
              {meta ? <FreshnessPill freshness={meta.freshness} /> : null}
            </div>
          </div>
        </header>

        <div className="notice notice-brand">
          <Wind className="icon" aria-hidden="true" />
          <div>
            <strong>{CAP_COPY.airModelNote}</strong> এই পাতার সব সংখ্যা মডেলভিত্তিক পূর্বাভাস — কোনো স্থানীয়
            মনিটরিং স্টেশনের সরাসরি পাঠ নয় এবং সরকারি সতর্কতা নয়।
          </div>
        </div>

        {air.isLoading ? (
          <section className="card card-pad-lg" role="status" aria-label="বায়ুর গুণমানের তথ্য আনা হচ্ছে">
            <SkeletonBlock lines={6} />
          </section>
        ) : !data || !current ? (
          <StatePanel
            icon={Wind}
            title="বায়ুর গুণমানের তথ্য এখন পাওয়া যাচ্ছে না"
            tone="danger"
            actions={
              <>
                <button type="button" className="btn btn-secondary btn-sm" onClick={air.refetch}>
                  <RefreshCw className="icon icon-sm" aria-hidden="true" />
                  আবার চেষ্টা করুন
                </button>
                <ExternalLink href="https://doe.gov.bd/" className="btn btn-ghost btn-sm">
                  পরিবেশ অধিদপ্তরের প্রতিবেদন
                </ExternalLink>
              </>
            }
          >
            <p>Open-Meteo/CAMS থেকে {displayName(location)}-এর বায়ুর গুণমান আনা যায়নি।</p>
          </StatePanel>
        ) : (
          <>
            {air.fromFallback ? (
              <div className="notice notice-warning" role="status">
                <div>
                  {CAP_COPY.staleCard(meta?.fetchedAt ?? null)} নতুন করে আনার চেষ্টা ব্যর্থ হয়েছে; সর্বশেষ সংরক্ষিত
                  তথ্য দেখানো হচ্ছে।
                </div>
              </div>
            ) : null}

            <section className="card card-pad-lg" aria-labelledby="aqi-hero-title">
              <div className="row-between" style={{ marginBottom: 8 }}>
                <h2 id="aqi-hero-title" className="card-title" style={{ margin: 0 }}>
                  <Wind aria-hidden="true" />
                  US AQI (মডেল)
                </h2>
                <span className="t-micro muted">
                  মডেল সময়: {formatDhakaDateTime(current.time, { compact: true })}
                </span>
              </div>
              <div className="row" style={{ alignItems: 'flex-end', gap: 14 }}>
                <div className="t-metric-xl">
                  {current.usAqi === null ? <MissingValue /> : formatNumber(current.usAqi, 0)}
                </div>
                <div style={{ paddingBottom: 8 }}>
                  {band ? (
                    <div className="row" style={{ gap: 6 }}>
                      <span
                        className="dot"
                        style={{ background: band.color, width: 12, height: 12 }}
                        aria-hidden="true"
                      />
                      <span className="t-h3">{band.labelBn}</span>
                    </div>
                  ) : (
                    <span className="t-h3 muted">শ্রেণি নির্ধারণ করা যায়নি</span>
                  )}
                  <div className="t-micro muted">US EPA AQI · {band?.labelEn ?? '—'}</div>
                </div>
              </div>
              <AqiScaleBar aqi={current.usAqi} />
              <p className="t-sm ink-2" style={{ marginTop: 10 }}>
                {band ? band.adviceBn : 'US AQI মান পাওয়া যায়নি, তাই কোনো স্বাস্থ্য পরামর্শ দেখানো হচ্ছে না।'}
              </p>
              <p className="t-micro muted" style={{ marginTop: 6 }}>
                এটি মডেলভিত্তিক সাধারণ তথ্য; চিকিৎসা পরামর্শ নয়। শ্বাসকষ্ট বা অন্য উপসর্গ থাকলে চিকিৎসকের পরামর্শ নিন।
              </p>
              {meta ? <SourceFooter meta={meta} note="CAMS global ~৪৫ কিমি গ্রিড" /> : null}
            </section>

            <section className="card card-pad-lg" aria-labelledby="pollutant-title">
              <div className="row-between" style={{ marginBottom: 10 }}>
                <h2 id="pollutant-title" className="card-title" style={{ margin: 0 }}>
                  দূষণকারী উপাদান (মডেল)
                </h2>
                <span className="t-micro muted">
                  সব মানের একক µg/m³ · মডেল সময়: {formatDhakaDateTime(current.time, { compact: true })}
                </span>
              </div>
              <div className="pollutant-grid">
                {POLLUTANTS.map((pollutant) => {
                  const value = current[pollutant.key];
                  return (
                    <div key={pollutant.key} className="pollutant">
                      <div className="row-between" style={{ gap: 6 }}>
                        <span className="t-sm" style={{ fontWeight: 600 }}>
                          {pollutant.label}
                        </span>
                        <span className="mono" style={{ fontSize: '1.05rem' }}>
                          {value === null ? <MissingValue /> : formatNumber(value, 1)}
                          {value !== null ? <span className="t-micro muted"> µg/m³</span> : null}
                        </span>
                      </div>
                      <p className="t-micro muted" style={{ marginTop: 4, lineHeight: 1.65 }}>
                        {pollutant.helper}
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="t-micro muted" style={{ marginTop: 10 }}>
                মডেল গ্রিড পয়েন্ট:{' '}
                <span className="mono">
                  {formatNumber(data.gridPoint.latitude, 2)}, {formatNumber(data.gridPoint.longitude, 2)}
                </span>{' '}
                · নির্বাচিত পয়েন্ট:{' '}
                <span className="mono">
                  {formatNumber(data.requestedPoint.latitude, 3)},{' '}
                  {formatNumber(data.requestedPoint.longitude, 3)}
                </span>
                {data.elevationM !== null ? ` · মডেল উচ্চতা ${formatNumber(data.elevationM, 0)} মি` : ''}
              </p>
            </section>

            <section className="card card-pad-lg" aria-labelledby="air-chart-title">
              <h2 id="air-chart-title" className="sr-only">
                ৭২ ঘণ্টার মডেল পূর্বাভাস
              </h2>
              <ChartCard
                title="আগামী ৭২ ঘণ্টার মডেল পূর্বাভাস"
                icon={<Wind className="icon" aria-hidden="true" />}
                description="US AQI (মডেল) — অনুভূমিক রেখা: ১০১ (সংবেদনশীলদের জন্য অস্বাস্থ্যকর) ও ১৫১ (অস্বাস্থ্যকর)"
                chart={<AirChart hourly={data.hourly} now={now} hours={72} />}
                tableHeaders={['সময় (ঢাকা)', 'US AQI', 'PM2.5 (µg/m³)']}
                tableRows={series.map((point) => [
                  point.label,
                  point.aqi === null ? 'তথ্য নেই' : formatNumber(point.aqi, 0),
                  point.pm25 === null ? 'তথ্য নেই' : formatNumber(point.pm25, 1),
                ])}
                footnote="উপলব্ধ ঘণ্টাভিত্তিক মডেল ডেটা থেকে বর্তমান ঘণ্টা থেকে ৭২ ঘণ্টা। তালিকাটি চার্টের বিকল্প পাঠযোগ্য রূপ।"
              />
            </section>

            <section className="card card-pad-lg" aria-labelledby="aqi-explainer-title">
              <h2 id="aqi-explainer-title" className="card-title" style={{ marginBottom: 10 }}>
                <BookOpen aria-hidden="true" />
                এই সংখ্যাগুলো কী বোঝায়
              </h2>
              <div className="table-scroll">
                <table className="data-table">
                  <caption className="sr-only">US EPA AQI শ্রেণি ও অর্থ</caption>
                  <thead>
                    <tr>
                      <th scope="col">US AQI</th>
                      <th scope="col">শ্রেণি</th>
                      <th scope="col">সাধারণ পরামর্শ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {AQI_BANDS.map((itemBand) => (
                      <tr key={itemBand.key}>
                        <td className="mono">
                          {itemBand.min}–{itemBand.key === 'hazardous' ? '500+' : itemBand.max}
                        </td>
                        <td>
                          <span className="row" style={{ gap: 6 }}>
                            <span className="dot" style={{ background: itemBand.color }} aria-hidden="true" />
                            {itemBand.labelBn}
                          </span>
                        </td>
                        <td>{itemBand.adviceBn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="list-reset stack-sm t-sm ink-2" style={{ marginTop: 12 }}>
                <li>
                  <strong>মডেল বনাম মনিটর:</strong> CAMS global মডেলের গ্রিড প্রায় ৪৫ কিমি (০.৪°) — পুরো ঢাকা
                  শহরের ভেতরের রাস্তা-ভেদে পার্থক্য এতে ধরা পড়ে না। স্থানীয় মনিটরিং স্টেশনের পাঠের সঙ্গে সংখ্যা আলাদা
                  হতে পারে।
                </li>
                <li>
                  <strong>US বনাম ইউরোপীয় AQI:</strong> আমরা প্রধান সংখ্যা হিসেবে US AQI দেখাই (US EPA
                  ব্রেকপয়েন্ট); মডেল থেকে ইউরোপীয় সূচকও পাওয়া যায়, কিন্তু সেটি আলাদা স্কেল।
                </li>
                <li>
                  <strong>স্থানীয় রেফারেন্স:</strong> <ExternalLink href="https://aqi.bd/">aqi.bd</ExternalLink>{' '}
                  (স্মার্ট এয়ার বাংলাদেশ) সীমিত সংখ্যক লো-কস্ট সেন্সরের তথ্য দেখায়; সেগুলো রেগুলেটরি-গ্রেড নয় এবং আমরা
                  সেখান থেকে তথ্য কপি করি না।
                </li>
                <li>
                  <strong>সরকারি সূত্র:</strong>{' '}
                  <ExternalLink href="https://doe.gov.bd/">পরিবেশ অধিদপ্তর (DoE)</ExternalLink> দৈনিক বায়ুর
                  গুণমান প্রতিবেদন প্রকাশ করে; এই অ্যাপে সেটি স্বয়ংক্রিয়ভাবে যুক্ত নয়।
                </li>
                <li>
                  <strong>লাইসেন্স:</strong> ডেটা CC BY 4.0; Open-Meteo ফ্রি API শুধু বাণিজ্যিক-নয় ব্যবহারের জন্য।
                  অ্যাট্রিবিউশন: “Air quality: Open-Meteo + CAMS global atmospheric composition forecasts
                  (ECMWF/Copernicus)”।
                </li>
              </ul>
              {meta ? <SourceFooter meta={meta} /> : null}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
