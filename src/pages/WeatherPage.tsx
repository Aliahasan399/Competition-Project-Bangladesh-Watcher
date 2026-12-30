import { Link } from 'react-router';
import {
  ArrowLeft,
  CloudSun,
  Compass,
  Droplets,
  ExternalLink as ExternalLinkIcon,
  Gauge,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useWeather } from '../hooks/useMonitoringData';
import { useNow } from '../hooks/useRuntime';
import { displayName, locationFullLabel } from '../lib/geography';
import {
  formatDhakaDateTime,
  formatDhakaDayShort,
  formatNumber,
  weatherCodeInfo,
  windDirectionBn,
} from '../lib/format';
import { CAP_COPY } from '../features/alerts/capCopy';
import { ChartCard, WeatherChart } from '../components/charts';
import { buildWeatherSeries } from '../lib/series';
import { WeatherGlyph } from '../components/cards';
import {
  ExternalLink,
  FreshnessPill,
  KindBadge,
  MissingValue,
  SkeletonBlock,
  SourceFooter,
  StatePanel,
} from '../components/ui';

export function WeatherPage() {
  const { location } = useSelectedLocation();
  const weather = useWeather(location);
  const now = useNow(60_000);
  const { data, meta } = weather;
  const current = data?.current;

  const series48 = data ? buildWeatherSeries(data.hourly, now, 48) : [];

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
              <div className="eyebrow">আবহাওয়া</div>
              <h1 className="t-h1">আবহাওয়া — {displayName(location)}</h1>
              <p className="t-sm muted">{locationFullLabel(location)}</p>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <KindBadge kind="forecast" />
              {meta ? <FreshnessPill freshness={meta.freshness} /> : null}
            </div>
          </div>
        </header>

        <div className="notice notice-brand">
          <CloudSun className="icon" aria-hidden="true" />
          <div>
            <strong>{CAP_COPY.weatherModelNote}</strong> “বর্তমান” মানটিও মডেলভিত্তিক — স্থানীয় আবহাওয়া স্টেশনের
            সরাসরি পাঠ নয়।
          </div>
        </div>

        {weather.isLoading ? (
          <section className="card card-pad-lg" role="status" aria-label="আবহাওয়ার তথ্য আনা হচ্ছে">
            <SkeletonBlock lines={6} />
          </section>
        ) : !data || !current ? (
          <StatePanel
            icon={CloudSun}
            title="আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না"
            tone="danger"
            actions={
              <>
                <button type="button" className="btn btn-secondary btn-sm" onClick={weather.refetch}>
                  <RefreshCw className="icon icon-sm" aria-hidden="true" />
                  আবার চেষ্টা করুন
                </button>
                <ExternalLink href="https://www.bmd.gov.bd/" className="btn btn-ghost btn-sm">
                  BMD পূর্বাভাস দেখুন
                </ExternalLink>
              </>
            }
          >
            <p>
              Open-Meteo থেকে {displayName(location)}-এর পূর্বাভাস আনা যায়নি। আপনার ইন্টারনেট সংযোগ বা সূত্রের
              সাময়িক সমস্যা হতে পারে; সরকারি পূর্বাভাস সরাসরি BMD-তেও দেখা যায়।
            </p>
          </StatePanel>
        ) : (
          <>
            {weather.fromFallback ? (
              <div className="notice notice-warning" role="status">
                <Gauge className="icon" aria-hidden="true" />
                <div>
                  {CAP_COPY.staleCard(meta?.fetchedAt ?? null)} নতুন করে আনার চেষ্টা ব্যর্থ হয়েছে; নিচে সর্বশেষ
                  সংরক্ষিত তথ্য দেখানো হচ্ছে।
                </div>
              </div>
            ) : null}

            <section className="card card-pad-lg" aria-labelledby="weather-current-title">
              <div className="row-between" style={{ marginBottom: 12 }}>
                <h2 id="weather-current-title" className="card-title" style={{ margin: 0 }}>
                  <Thermometer aria-hidden="true" />
                  বর্তমান অবস্থা (মডেল)
                </h2>
                <span className="t-micro muted">
                  সময়: {formatDhakaDateTime(current.time, { compact: true })}
                </span>
              </div>

              <div className="weather-hero-main">
                <WeatherGlyph code={current.weatherCode} size="lg" />
                <div>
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
                  <div className="t-h2">{weatherCodeInfo(current.weatherCode).labelBn}</div>
                  <div className="t-sm muted">
                    {current.isDay === null ? '' : current.isDay ? 'দিনের বেলা' : 'রাতের বেলা'} · মডেল গ্রিড
                    পয়েন্ট{' '}
                    <span className="mono">
                      {formatNumber(data.gridPoint.latitude, 2)}, {formatNumber(data.gridPoint.longitude, 2)}
                    </span>
                  </div>
                </div>
              </div>

              <dl
                className="kv"
                style={{ marginTop: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}
              >
                <div>
                  <dt>অনুভূত তাপমাত্রা</dt>
                  <dd className="mono">
                    {current.apparentTemperatureC === null
                      ? 'তথ্য নেই'
                      : `${formatNumber(current.apparentTemperatureC, 1)}°C`}
                  </dd>
                </div>
                <div>
                  <dt>আর্দ্রতা</dt>
                  <dd className="mono">
                    {current.humidityPct === null ? 'তথ্য নেই' : `${formatNumber(current.humidityPct, 0)}%`}
                  </dd>
                </div>
                <div>
                  <dt>বাতাসের গতি</dt>
                  <dd className="mono">
                    {current.windSpeedKmh === null
                      ? 'তথ্য নেই'
                      : `${formatNumber(current.windSpeedKmh, 0)} কিমি/ঘণ্টা`}
                  </dd>
                </div>
                <div>
                  <dt>বাতাসের দিক</dt>
                  <dd className="row" style={{ gap: 4 }}>
                    <Compass className="icon icon-sm muted" aria-hidden="true" />
                    {current.windDirectionDeg === null
                      ? 'তথ্য নেই'
                      : `${windDirectionBn(current.windDirectionDeg)} (${formatNumber(current.windDirectionDeg, 0)}°)`}
                  </dd>
                </div>
                <div>
                  <dt>বর্তমান বৃষ্টিপাত</dt>
                  <dd className="mono">
                    {current.precipitationMm === null
                      ? 'তথ্য নেই'
                      : `${formatNumber(current.precipitationMm, 1)} মিমি`}
                  </dd>
                </div>
                <div>
                  <dt>বৃষ্টি</dt>
                  <dd className="mono">
                    {current.rainMm === null ? 'তথ্য নেই' : `${formatNumber(current.rainMm, 1)} মিমি`}
                  </dd>
                </div>
                <div>
                  <dt>মডেল উচ্চতা</dt>
                  <dd className="mono">
                    {data.elevationM === null ? 'তথ্য নেই' : `${formatNumber(data.elevationM, 0)} মি`}
                  </dd>
                </div>
                <div>
                  <dt>নির্বাচিত পয়েন্ট</dt>
                  <dd className="mono">
                    {formatNumber(data.requestedPoint.latitude, 3)},{' '}
                    {formatNumber(data.requestedPoint.longitude, 3)}
                  </dd>
                </div>
              </dl>
              {meta ? <SourceFooter meta={meta} /> : null}
            </section>

            <section className="card card-pad-lg" aria-labelledby="weather-forecast-title">
              <h2 id="weather-forecast-title" className="sr-only">
                ৪৮ ঘণ্টার পূর্বাভাস
              </h2>
              <ChartCard
                title="আগামী ৪৮ ঘণ্টা"
                icon={<CloudSun className="icon" aria-hidden="true" />}
                description="তাপমাত্রা (°C, টেরাকোটা রেখা) ও বৃষ্টির সম্ভাবনা (%, নীল স্তম্ভ) — মডেল পূর্বাভাস"
                chart={<WeatherChart hourly={data.hourly} now={now} hours={48} />}
                tableHeaders={['সময় (ঢাকা)', 'তাপমাত্রা (°C)', 'বৃষ্টির সম্ভাবনা (%)', 'বৃষ্টি (মিমি)']}
                tableRows={series48.map((point) => [
                  point.label,
                  point.temp === null ? 'তথ্য নেই' : formatNumber(point.temp, 1),
                  point.rainProb === null ? 'তথ্য নেই' : formatNumber(point.rainProb, 0),
                  point.rainMm === null ? 'তথ্য নেই' : formatNumber(point.rainMm, 1),
                ])}
                footnote="তালিকাটি একই ৪৮ ঘণ্টার ডেটা দেখায় (ঘণ্টাভিত্তিক)। বৃষ্টির সম্ভাবনা ০–১০০% স্কেলে।"
              />
            </section>

            <section className="card card-pad-lg" aria-labelledby="weather-daily-title">
              <div className="row-between" style={{ marginBottom: 12 }}>
                <h2 id="weather-daily-title" className="card-title" style={{ margin: 0 }}>
                  <Droplets aria-hidden="true" />
                  পাঁচ দিনের পূর্বাভাস
                </h2>
                <span className="t-micro muted">দৈনিক সর্বোচ্চ/সর্বনিম্ন — মডেল পূর্বাভাস</span>
              </div>
              <div className="forecast-grid">
                {data.daily.map((day) => (
                  <div key={day.date} className="forecast-day">
                    <div className="t-sm" style={{ fontWeight: 600 }}>
                      {formatDhakaDayShort(day.date)}
                    </div>
                    <div className="row" style={{ gap: 6, margin: '4px 0' }}>
                      <WeatherGlyph code={day.weatherCode} />
                      <span className="t-sm ink-2">{weatherCodeInfo(day.weatherCode).labelBn}</span>
                    </div>
                    <div className="mono" style={{ fontSize: '1rem' }}>
                      {day.temperatureMaxC === null ? 'তথ্য নেই' : `${formatNumber(day.temperatureMaxC, 1)}°`}{' '}
                      <span className="muted" style={{ fontSize: '0.85rem' }}>
                        /{' '}
                        {day.temperatureMinC === null
                          ? 'তথ্য নেই'
                          : `${formatNumber(day.temperatureMinC, 1)}°`}
                      </span>
                    </div>
                    <div className="t-micro muted" style={{ lineHeight: 1.8, marginTop: 4 }}>
                      <div className="row" style={{ gap: 4 }}>
                        <Droplets className="icon icon-sm" aria-hidden="true" />
                        {day.precipitationProbabilityMaxPct === null
                          ? 'বৃষ্টির সম্ভাবনা: তথ্য নেই'
                          : `বৃষ্টির সম্ভাবনা ${formatNumber(day.precipitationProbabilityMaxPct, 0)}%`}
                      </div>
                      <div>
                        বৃষ্টি:{' '}
                        {day.precipitationSumMm === null
                          ? 'তথ্য নেই'
                          : `${formatNumber(day.precipitationSumMm, 1)} মিমি`}
                      </div>
                      <div className="row" style={{ gap: 4 }}>
                        <Wind className="icon icon-sm" aria-hidden="true" />
                        {day.windSpeedMaxKmh === null
                          ? 'বাতাস: তথ্য নেই'
                          : `সর্বোচ্চ ${formatNumber(day.windSpeedMaxKmh, 0)} কিমি/ঘণ্টা`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card" aria-labelledby="weather-provenance-title">
              <h2 id="weather-provenance-title" className="card-title" style={{ marginBottom: 10 }}>
                <Gauge aria-hidden="true" />
                সূত্র, ধরন ও সীমাবদ্ধতা
              </h2>
              <ul className="list-reset stack-sm t-sm ink-2">
                <li>
                  <strong>সূত্র:</strong> Open-Meteo Weather Forecast API — মডেলভিত্তিক পূর্বাভাস ও “বর্তমান” মান
                  (স্থানীয় স্টেশনের পাঠ নয়)।
                </li>
                <li>
                  <strong>গ্রিড:</strong> আপনার নির্বাচিত পয়েন্ট ({formatNumber(data.requestedPoint.latitude, 3)}
                  , {formatNumber(data.requestedPoint.longitude, 3)}) থেকে নিকটতম মডেল গ্রিড পয়েন্ট (
                  {formatNumber(data.gridPoint.latitude, 2)}, {formatNumber(data.gridPoint.longitude, 2)})
                  ব্যবহার করা হয়েছে; তাই স্থানীয় আবহাওয়া কিছুটা আলাদা হতে পারে।
                </li>
                <li>
                  <strong>লাইসেন্স ও শর্ত:</strong> ডেটা CC BY 4.0; Open-Meteo-র ফ্রি API শুধু বাণিজ্যিক-নয় ব্যবহারের
                  জন্য। অ্যাট্রিবিউশন: “Weather data by Open-Meteo.com”।
                </li>
                <li>
                  <strong>সরকারি পূর্বাভাস:</strong>{' '}
                  <ExternalLink href="https://www.bmd.gov.bd/">বাংলাদেশ আবহাওয়া অধিদপ্তর (BMD)</ExternalLink> —
                  সরকারি সতর্কতার জন্য BMD-ই প্রাথমিক সূত্র।
                </li>
              </ul>
              {meta ? <SourceFooter meta={meta} /> : null}
              <p className="t-micro muted" style={{ marginTop: 8 }}>
                <ExternalLinkIcon className="icon icon-sm" aria-hidden="true" /> তাপমাত্রা, বাতাসের গতি ও
                বৃষ্টিপাতের মান যাচাই করে গ্রহণযোগ্য পরিসরের বাইরে হলে “তথ্য নেই” দেখানো হয়।
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
