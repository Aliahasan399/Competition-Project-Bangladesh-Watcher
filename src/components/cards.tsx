import { Link } from 'react-router';
import {
  Activity,
  ArrowRight,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Droplets,
  Gauge,
  RefreshCw,
  ShieldAlert,
  Sun,
  Thermometer,
  Waves,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { AdminLocation, EarthquakeEvent, ProviderMeta } from '../types/domain';
import type { TimelineItem } from '../types/timeline';
import type { CapResolution } from '../types/cap';
import type { CapMonitoringResult, MonitoringResult } from '../hooks/useMonitoringData';
import type { WeatherData, AirQualityData, EarthquakeFeed } from '../types/domain';
import { AQI_BANDS, classifyAqi } from '../features/air/aqi';
import { CAP_COPY } from '../features/alerts/capCopy';
import { capDisplayTitle, BMD_CAP_LANDING_URL } from '../types/cap';
import { displayName, locationFullLabel } from '../lib/geography';
import { haversineKm } from '../lib/geo';
import { formatBanglaCount, formatDhakaDateTime, formatNumber, weatherCodeInfo } from '../lib/format';
import { MiniWeatherChart } from './MiniWeatherChart';
import { AlertCard } from './AlertCard';
import { CapFeedNotice } from './CapFeedNotice';
import {
  cx,
  ExternalLink,
  FreshnessPill,
  KindBadge,
  MissingValue,
  SkeletonBlock,
  SourceFooter,
  StatePanel,
} from './ui';

/* ── Weather icon ────────────────────────────────────────────────────── */
const WEATHER_ICONS: Record<string, LucideIcon> = {
  sun: Sun,
  'cloud-sun': CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  shower: CloudRainWind,
  snow: CloudSnow,
  storm: CloudLightning,
};

export function WeatherGlyph({ code, size = 'md' }: { code: number | null; size?: 'md' | 'lg' }) {
  const info = weatherCodeInfo(code);
  const Icon = WEATHER_ICONS[info.icon] ?? Cloud;
  if (size === 'lg') {
    return (
      <span className="weather-icon-big" aria-hidden="true">
        <Icon className="icon" />
      </span>
    );
  }
  return <Icon className="icon" aria-hidden="true" />;
}

function FallbackNote({ show, meta }: { show: boolean; meta: ProviderMeta | null }) {
  if (!show || !meta) return null;
  return (
    <p className="t-micro" style={{ color: 'var(--color-warning)', marginTop: 8 }}>
      সংরক্ষিত সর্বশেষ তথ্য দেখানো হচ্ছে — নতুন করে আনা সম্ভব হয়নি। সর্বশেষ সংগ্রহ:{' '}
      {formatDhakaDateTime(meta.fetchedAt, { compact: true })}।
    </p>
  );
}

function CardLoading({ lines = 4 }: { lines?: number }) {
  return (
    <div role="status" aria-label="তথ্য আনা হচ্ছে">
      <SkeletonBlock lines={lines} />
    </div>
  );
}

/* ── Weather hero ────────────────────────────────────────────────────── */
export function WeatherHeroCard({
  location,
  weather,
  now,
}: {
  location: AdminLocation;
  weather: MonitoringResult<WeatherData>;
  now: Date;
}) {
  const { data, meta } = weather;
  const current = data?.current;
  const condition = weatherCodeInfo(current?.weatherCode);
  const stale = meta?.freshness === 'stale' && Boolean(data);
  return (
    <section
      className={cx('card card-pad-lg fade-up', stale && 'card-stale')}
      aria-labelledby="weather-hero-title"
    >
      <div className="card-header">
        <h2 id="weather-hero-title" className="card-title">
          <CloudSun aria-hidden="true" />
          আবহাওয়া
        </h2>
        <div className="row" style={{ gap: 6 }}>
          <KindBadge kind="forecast" />
          {meta ? <FreshnessPill freshness={meta.freshness} /> : null}
        </div>
      </div>

      {weather.isLoading ? (
        <CardLoading lines={5} />
      ) : !data || !current ? (
        <StatePanel
          icon={CloudSun}
          title="আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না"
          actions={
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={weather.refetch}>
                <RefreshCw className="icon icon-sm" aria-hidden="true" />
                আবার চেষ্টা করুন
              </button>
              <ExternalLink href="https://www.bmd.gov.bd/" className="btn btn-ghost btn-sm">
                BMD পূর্বাভাস
              </ExternalLink>
            </>
          }
        >
          <p>Open-Meteo থেকে এই এলাকার পূর্বাভাস আনা যায়নি। সরাসরি সরকারি আবহাওয়া সূত্রেও দেখতে পারেন।</p>
        </StatePanel>
      ) : (
        <>
          <div className="weather-hero-main">
            <WeatherGlyph code={current.weatherCode} size="lg" />
            <div style={{ minWidth: 0, flex: '1 1 140px' }}>
              <div className="t-metric-xl">
                {current.temperatureC === null ? (
                  <MissingValue />
                ) : (
                  <>
                    {formatNumber(current.temperatureC, 1)}
                    <span className="temp-unit">°সে</span>
                  </>
                )}
              </div>
              <div className="t-h3" style={{ lineHeight: 1.4 }}>
                {condition.labelBn}
              </div>
              <div className="t-sm muted">{locationFullLabel(location)}</div>
            </div>
          </div>

          <div className="triad">
            <div className="triad-item">
              <div className="triad-label">
                <Thermometer className="icon icon-sm" aria-hidden="true" />
                অনুভূত
              </div>
              <div className="triad-value">
                {current.apparentTemperatureC === null
                  ? 'তথ্য নেই'
                  : `${formatNumber(current.apparentTemperatureC, 1)}°`}
              </div>
            </div>
            <div className="triad-item">
              <div className="triad-label">
                <Droplets className="icon icon-sm" aria-hidden="true" />
                আর্দ্রতা
              </div>
              <div className="triad-value">
                {current.humidityPct === null ? 'তথ্য নেই' : `${formatNumber(current.humidityPct, 0)}%`}
              </div>
            </div>
            <div className="triad-item">
              <div className="triad-label">
                <Wind className="icon icon-sm" aria-hidden="true" />
                বাতাস
              </div>
              <div className="triad-value">
                {current.windSpeedKmh === null
                  ? 'তথ্য নেই'
                  : `${formatNumber(current.windSpeedKmh, 0)} কিমি/ঘণ্টা`}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <div className="row-between" style={{ marginBottom: 4 }}>
              <span className="eyebrow">আগামী ২৪ ঘণ্টা · তাপমাত্রা ও বৃষ্টির সম্ভাবনা</span>
              <Link to={`/weather?loc=${location.id}`} className="t-sm">
                বিস্তারিত পূর্বাভাস →
              </Link>
            </div>
            <MiniWeatherChart hourly={data.hourly} now={now} hours={24} />
          </div>

          <FallbackNote show={weather.fromFallback} meta={meta} />
          {meta ? <SourceFooter meta={meta} note="মডেল পূর্বাভাস" /> : null}
        </>
      )}
    </section>
  );
}

/* ── Air quality card ────────────────────────────────────────────────── */
export function AqiScaleBar({ aqi }: { aqi: number | null }) {
  const clamped = aqi === null || !Number.isFinite(aqi) ? null : Math.min(500, Math.max(0, aqi));
  const left = clamped === null ? null : (clamped / 500) * 100;
  return (
    <div className="aqi-scale" aria-hidden="true">
      <div className="aqi-scale-bar">
        {AQI_BANDS.map((band, index) => (
          <span key={band.key} className={`aqi-scale-seg-${index}`} />
        ))}
      </div>
      {left !== null ? <span className="aqi-marker" style={{ left: `${left}%` }} /> : null}
      <div className="aqi-scale-labels">
        <span>০</span>
        <span>৫০</span>
        <span>১০০</span>
        <span>১৫০</span>
        <span>২০০</span>
        <span>৩০০</span>
        <span>৫০০+</span>
      </div>
    </div>
  );
}

export function AirQualityCard({ air }: { air: MonitoringResult<AirQualityData> }) {
  const { data, meta } = air;
  const current = data?.current;
  const band = data?.band ?? classifyAqi(current?.usAqi);
  const stale = meta?.freshness === 'stale' && Boolean(data);
  return (
    <section
      className={cx('card card-pad-lg fade-up', stale && 'card-stale')}
      aria-labelledby="air-card-title"
    >
      <div className="card-header">
        <h2 id="air-card-title" className="card-title">
          <Wind aria-hidden="true" />
          বায়ুর গুণমান
        </h2>
        <div className="row" style={{ gap: 6 }}>
          <KindBadge kind="modeled" />
          {meta ? <FreshnessPill freshness={meta.freshness} /> : null}
        </div>
      </div>

      {air.isLoading ? (
        <CardLoading lines={4} />
      ) : !data || !current ? (
        <StatePanel
          icon={Wind}
          title="বায়ুর গুণমানের তথ্য পাওয়া যাচ্ছে না"
          actions={
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={air.refetch}>
                <RefreshCw className="icon icon-sm" aria-hidden="true" />
                আবার চেষ্টা করুন
              </button>
              <ExternalLink href="https://doe.gov.bd/" className="btn btn-ghost btn-sm">
                পরিবেশ অধিদপ্তর
              </ExternalLink>
            </>
          }
        >
          <p>Open-Meteo/CAMS মডেল থেকে এই জেলার বায়ুর গুণমান আনা যায়নি।</p>
        </StatePanel>
      ) : (
        <>
          <div className="row" style={{ alignItems: 'flex-end', gap: 12 }}>
            <div className="t-metric-xl">
              {current.usAqi === null ? <MissingValue /> : formatNumber(current.usAqi, 0)}
            </div>
            <div style={{ paddingBottom: 8 }}>
              <div className="t-micro muted">US AQI</div>
              {band ? (
                <span className="badge" style={{ background: 'var(--color-surface-2)' }}>
                  <span className="dot" style={{ background: band.color }} aria-hidden="true" />
                  {band.labelBn}
                </span>
              ) : (
                <span className="badge badge-muted">শ্রেণি নেই</span>
              )}
            </div>
          </div>
          <AqiScaleBar aqi={current.usAqi} />
          <div className="row-between" style={{ marginTop: 10 }}>
            <span className="t-sm ink-2">
              PM2.5:{' '}
              {current.pm25 === null ? (
                <MissingValue />
              ) : (
                <>
                  <span className="mono">{formatNumber(current.pm25, 1)}</span> µg/m³
                </>
              )}
            </span>
            <Link to="/air-quality" className="t-sm">
              বিস্তারিত →
            </Link>
          </div>
          {band ? (
            <p className="t-sm muted" style={{ marginTop: 6 }}>
              {band.adviceBn}
            </p>
          ) : null}
          <FallbackNote show={air.fromFallback} meta={meta} />
          {meta ? <SourceFooter meta={meta} note="CAMS ~৪৫ কিমি গ্রিড" /> : null}
        </>
      )}
    </section>
  );
}

/* ── Alerts card ─────────────────────────────────────────────────────── */
export function AlertsCard({ cap }: { cap: CapMonitoringResult }) {
  const { resolution } = cap;
  const live = resolution.feedStatus === 'live';
  const topConfirmed = [...resolution.activeConfirmed].sort(
    (a, b) => severityRank(b.info?.severity) - severityRank(a.info?.severity),
  );
  return (
    <section className="card card-pad-lg fade-up" aria-labelledby="alerts-card-title">
      <div className="card-header">
        <h2 id="alerts-card-title" className="card-title">
          <ShieldAlert aria-hidden="true" />
          সরকারি সতর্কতা
        </h2>
        <div className="row" style={{ gap: 6 }}>
          <KindBadge kind="official" />
          <span className="badge badge-muted">BMD CAP</span>
        </div>
      </div>

      <CapFeedNotice cap={cap} includeBulletins={false} />

      {live && topConfirmed.length > 0 ? (
        <ul className="list-reset stack-sm" style={{ marginTop: 12 }}>
          {topConfirmed.slice(0, 2).map((resolved) => (
            <li key={resolved.alert.id} className="stack-sm" style={{ gap: 2 }}>
              <div className="t-sm" style={{ fontWeight: 600 }}>
                {capDisplayTitle(resolved.alert)}
              </div>
              <div className="t-micro muted">
                মেয়াদ শেষ:{' '}
                {resolved.info?.expiresAt
                  ? formatDhakaDateTime(resolved.info.expiresAt, { compact: true })
                  : 'সময় পাওয়া যায়নি'}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {!live && resolution.activeUnverified.length > 0 ? (
        <ul className="list-reset stack-sm" style={{ marginTop: 12 }}>
          {resolution.activeUnverified.slice(0, 2).map((resolved) => (
            <li key={resolved.alert.id} className="row" style={{ gap: 6 }}>
              <span className="badge badge-warning">যাচাইকৃত নয়</span>
              <span className="t-sm" style={{ fontWeight: 600 }}>
                {capDisplayTitle(resolved.alert)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="row" style={{ marginTop: 12, gap: 12 }}>
        <Link to="/alerts" className="btn btn-secondary btn-sm">
          সব সতর্কতা ও হালনাগাদ
          <ArrowRight className="icon icon-sm" aria-hidden="true" />
        </Link>
        <ExternalLink href={BMD_CAP_LANDING_URL} className="t-sm">
          BMD CAP পাতা
        </ExternalLink>
      </div>
    </section>
  );
}

function severityRank(severity: string | undefined): number {
  switch (severity) {
    case 'extreme':
      return 4;
    case 'severe':
      return 3;
    case 'moderate':
      return 2;
    case 'minor':
      return 1;
    default:
      return 0;
  }
}

/* ── Flood source card ───────────────────────────────────────────────── */
export function FloodSourceCard() {
  return (
    <section className="card fade-up" aria-labelledby="flood-card-title">
      <div className="card-header">
        <h2 id="flood-card-title" className="card-title">
          <Waves aria-hidden="true" />
          বন্যা ও নদী
        </h2>
        <span className="badge badge-muted">সংযুক্ত নয়</span>
      </div>
      <p className="t-h3" style={{ marginBottom: 6 }}>
        নদীর পানির স্তর এখন এখানে নেই
      </p>
      <p className="t-sm ink-2">
        FFWC-এর নদীর পানির স্তর ও পূর্বাভাস এই অ্যাপে সরাসরি যুক্ত নেই। GloFAS-এর মডেলভিত্তিক নদীর প্রবাহ যাচাইয়ে ব্যর্থ
        হওয়ায় আমরা সেটিও দেখাই না। সরকারি FFWC সূত্রে সরাসরি দেখুন।
      </p>
      <div className="row" style={{ marginTop: 12 }}>
        <ExternalLink href="https://ffwc.gov.bd/app" className="btn btn-secondary btn-sm">
          FFWC অ্যাপ দেখুন
        </ExternalLink>
        <Link to="/flood" className="btn btn-ghost btn-sm">
          কেন?
        </Link>
      </div>
    </section>
  );
}

/* ── Earthquakes helper + card ───────────────────────────────────────── */
export function recentRegionalQuakes(
  feed: EarthquakeFeed | null,
  location: AdminLocation,
  now: Date,
  maxDistanceKm = 500,
  maxAgeDays = 30,
): Array<{ event: EarthquakeEvent; distanceKm: number }> {
  if (!feed) return [];
  const nowMs = now.getTime();
  const result: Array<{ event: EarthquakeEvent; distanceKm: number }> = [];
  for (const event of feed.events) {
    const time = Date.parse(event.time);
    if (!Number.isFinite(time) || time < nowMs - maxAgeDays * 86_400_000) continue;
    const distanceKm = haversineKm(
      { latitude: location.lat, longitude: location.lon },
      { latitude: event.latitude, longitude: event.longitude },
    );
    if (distanceKm > maxDistanceKm) continue;
    result.push({ event, distanceKm });
  }
  return result;
}

export function EarthquakeCard({
  quakes,
  location,
  now,
}: {
  quakes: MonitoringResult<EarthquakeFeed>;
  location: AdminLocation;
  now: Date;
}) {
  const meta = quakes.meta;
  const nearest = recentRegionalQuakes(quakes.data, location, now).sort(
    (a, b) => a.distanceKm - b.distanceKm,
  );
  const stale = meta?.freshness === 'stale' && Boolean(quakes.data);
  return (
    <section className={cx('card fade-up', stale && 'card-stale')} aria-labelledby="quake-card-title">
      <div className="card-header">
        <h2 id="quake-card-title" className="card-title">
          <Activity aria-hidden="true" />
          ভূমিকম্প
        </h2>
        <div className="row" style={{ gap: 6 }}>
          <KindBadge kind="reported" />
          {meta ? <FreshnessPill freshness={meta.freshness} /> : null}
        </div>
      </div>

      {quakes.isLoading ? (
        <CardLoading lines={3} />
      ) : !quakes.data ? (
        <StatePanel
          icon={Activity}
          title="ভূমিকম্পের তথ্য পাওয়া যাচ্ছে না"
          actions={
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={quakes.refetch}>
                <RefreshCw className="icon icon-sm" aria-hidden="true" />
                আবার চেষ্টা করুন
              </button>
              <ExternalLink href="https://earthquake.usgs.gov/" className="btn btn-ghost btn-sm">
                USGS
              </ExternalLink>
            </>
          }
        >
          <p>USGS-এর আঞ্চলিক ফিড থেকে তথ্য আনা যায়নি।</p>
        </StatePanel>
      ) : nearest.length === 0 ? (
        <>
          <p className="t-sm ink-2">{CAP_COPY.earthquakeEmpty}</p>
          <p className="t-sm muted" style={{ marginTop: 6 }}>
            তালিকায় শুধু M2.5+ ভূমিকম্প আসে; ছোট স্থানীয় কম্পন এই ফিডে নাও থাকতে পারে।
          </p>
          <Link to="/earthquakes" className="t-sm" style={{ display: 'inline-block', marginTop: 8 }}>
            সব ভূমিকম্প দেখুন →
          </Link>
          <FallbackNote show={quakes.fromFallback} meta={meta} />
          {meta ? <SourceFooter meta={meta} /> : null}
        </>
      ) : (
        <>
          <p className="t-sm muted">
            {displayName(location)} থেকে ৫০০ কিমির মধ্যে শেষ ৩০ দিনে {formatBanglaCount(nearest.length)}টি
            M2.5+ ঘটনা
          </p>
          <ul className="list-reset stack-sm" style={{ marginTop: 8 }}>
            {nearest.slice(0, 2).map(({ event, distanceKm }) => (
              <li key={event.id} className="stack-sm" style={{ gap: 2 }}>
                <div className="row" style={{ gap: 8 }}>
                  <span className="badge badge-muted mono">M{formatNumber(event.magnitude, 1)}</span>
                  <span className="t-sm" style={{ fontWeight: 600 }}>
                    {event.place}
                  </span>
                </div>
                <div className="t-micro muted">
                  {formatDhakaDateTime(event.time, { compact: true })} · গভীরতা{' '}
                  {formatNumber(event.depthKm, 1)} কিমি · {formatNumber(distanceKm, 0)} কিমি দূরে
                </div>
              </li>
            ))}
          </ul>
          <Link to="/earthquakes" className="t-sm" style={{ display: 'inline-block', marginTop: 8 }}>
            সব ভূমিকম্প দেখুন →
          </Link>
          <FallbackNote show={quakes.fromFallback} meta={meta} />
          {meta ? <SourceFooter meta={meta} /> : null}
        </>
      )}
    </section>
  );
}

/* ── Source status list ──────────────────────────────────────────────── */
export function SourceStatusList({
  weather,
  air,
  quakes,
  cap,
}: {
  weather: MonitoringResult<WeatherData>;
  air: MonitoringResult<AirQualityData>;
  quakes: MonitoringResult<EarthquakeFeed>;
  cap: CapMonitoringResult;
}) {
  const rows: Array<{ name: string; meta: ProviderMeta | null; loading: boolean; note?: string }> = [
    { name: 'Open-Meteo আবহাওয়া', meta: weather.meta, loading: weather.isLoading },
    { name: 'Open-Meteo / CAMS বায়ু', meta: air.meta, loading: air.isLoading },
    { name: 'USGS ভূমিকম্প', meta: quakes.meta, loading: quakes.isLoading },
    {
      name: 'BMD CAP সতর্কতা',
      meta: cap.response
        ? {
            providerId: 'bmd-cap',
            providerName: 'BMD CAP',
            sourceUrl: BMD_CAP_LANDING_URL,
            fetchedAt: cap.response.fetchedAt,
            sourceUpdatedAt: cap.response.sourceUpdatedAt,
            freshness: cap.feedStatus === 'live' ? 'fresh' : cap.feedStatus === 'aging' ? 'aging' : 'stale',
            dataKind: 'observed',
            official: true,
            attribution: '',
            licenceNote: '',
            warnings: [],
          }
        : null,
      loading: cap.isLoading,
      note:
        cap.feedStatus === 'live'
          ? 'ফিড হালনাগাদ'
          : cap.feedStatus === 'error' || cap.feedStatus === 'unavailable'
            ? 'ফিড পাওয়া যাচ্ছে না'
            : cap.feedStatus === 'empty_feed'
              ? 'ফিড খালি'
              : 'যাচাইকৃত নয়',
    },
  ];
  return (
    <section className="card fade-up" aria-labelledby="source-status-title">
      <div className="card-header">
        <h2 id="source-status-title" className="card-title">
          <Gauge aria-hidden="true" />
          সূত্রের অবস্থা
        </h2>
        <Link to="/sources" className="t-sm">
          সব সূত্র →
        </Link>
      </div>
      <ul className="list-reset stack-sm">
        {rows.map((row) => {
          const fresh = row.meta?.freshness ?? 'stale';
          return (
            <li key={row.name} className="row-between" style={{ gap: 8, paddingBlock: 4 }}>
              <span className="row t-sm" style={{ gap: 6, fontWeight: 500 }}>
                <span className={`dot ${row.loading ? '' : `dot-${fresh}`}`} aria-hidden="true" />
                {row.name}
              </span>
              <span className="t-micro muted">
                {row.loading
                  ? 'যাচাই হচ্ছে…'
                  : (row.note ??
                    (row.meta
                      ? `সংগ্রহ: ${formatDhakaDateTime(row.meta.fetchedAt, { compact: true })}`
                      : 'পাওয়া যায়নি'))}
              </span>
            </li>
          );
        })}
        <li className="row-between" style={{ gap: 8, paddingBlock: 4 }}>
          <span className="row t-sm" style={{ gap: 6, fontWeight: 500 }}>
            <span className="dot" aria-hidden="true" />
            FFWC নদীর তথ্য
          </span>
          <span className="t-micro muted">সংযুক্ত নয় — শুধু সরকারি লিংক</span>
        </li>
      </ul>
    </section>
  );
}

/* ── Timeline preview ────────────────────────────────────────────────── */
export function TimelinePreview({ items }: { items: TimelineItem[] }) {
  const top = items.slice(0, 4);
  return (
    <section className="card fade-up" aria-labelledby="timeline-preview-title">
      <div className="card-header">
        <h2 id="timeline-preview-title" className="card-title">
          <ShieldAlert aria-hidden="true" />
          সর্বশেষ হালনাগাদ
        </h2>
        <Link to="/alerts" className="t-sm">
          সব দেখুন →
        </Link>
      </div>
      {top.length === 0 ? (
        <p className="t-sm ink-2">
          এই সারসংক্ষেপে দেখানোর মতো কোনো বার্তা নেই। সূত্রগুলোর সর্বশেষ অবস্থা “তথ্যসূত্র” পাতায় দেখুন; এর অর্থ এই নয় যে
          কোথাও কোনো ঘটনা ঘটেনি।
        </p>
      ) : (
        <div className="stack">
          {top.map((item) => (
            <AlertCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}

/* ── Lead helpers reused on pages ────────────────────────────────────── */
export function topSeverityTitle(resolution: CapResolution): string | null {
  const first = [...resolution.activeConfirmed].sort(
    (a, b) => severityRank(b.info?.severity) - severityRank(a.info?.severity),
  )[0];
  return first ? capDisplayTitle(first.alert) : null;
}
