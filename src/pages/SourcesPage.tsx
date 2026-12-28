import { Link } from 'react-router';
import { BookOpen, ExternalLink as ExternalLinkIcon, RefreshCw } from 'lucide-react';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useAirQuality, useCapData, useEarthquakes, useWeather } from '../hooks/useMonitoringData';
import { useOnlineStatus } from '../hooks/useRuntime';
import { LAST_VERIFIED_DATE, getSourceDescriptor, type SourceDescriptor } from '../lib/providers/registry';
import { displayName } from '../lib/geography';
import { formatDhakaDateTime } from '../lib/format';
import { CAP_COPY } from '../features/alerts/capCopy';
import { ExternalLink, FreshnessPill, StatePanel } from '../components/ui';

const LIVE_IDS = ['open-meteo-weather', 'open-meteo-air', 'usgs', 'bmd-cap'];
const REFERENCE_IDS = ['ocha-cod-ab', 'geoboundaries'];
const LINKOUT_IDS = ['ffwc', 'bmd-main', 'ddm-aware', 'doe'];
const NOT_INTEGRATED_IDS = ['bmd-usf', 'aqibd', 'open-meteo-flood'];

const INTEGRATION_BN: Record<SourceDescriptor['integration'], string> = {
  direct: 'সরাসরি (ব্রাউজার → সূত্র)',
  proxy: 'একই-অরিজিন প্রক্সি',
  link_out: 'লিংক-আউট',
  not_integrated: 'সংযুক্ত নয়',
};

function SourceCard({ source }: { source: SourceDescriptor }) {
  return (
    <article className="card stack-sm" aria-labelledby={`source-${source.id}`}>
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div>
          <h3 id={`source-${source.id}`} className="t-h3">
            {source.nameBn}
          </h3>
          <div className="t-micro muted">{source.name}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {source.official ? (
            <span className="badge badge-official">সরকারি</span>
          ) : (
            <span className="badge badge-muted">বেসরকারি/আন্তর্জাতিক</span>
          )}
          <span className="badge">{INTEGRATION_BN[source.integration]}</span>
        </div>
      </div>
      <dl className="kv t-sm">
        <dt>আমরা কী দেখাই</dt>
        <dd>{source.whatWeShowBn}</dd>
        <dt>তথ্যের ধরন</dt>
        <dd>{source.dataKindBn}</dd>
        <dt>হালনাগাদের ছন্দ</dt>
        <dd>{source.updateCadenceBn}</dd>
        <dt>লাইসেন্স ও শর্ত</dt>
        <dd>{source.licence}</dd>
        <dt>অ্যাট্রিবিউশন</dt>
        <dd lang="en">{source.attribution}</dd>
        <dt>সীমাবদ্ধতা</dt>
        <dd>{source.limitationsBn}</dd>
      </dl>
      <div className="row" style={{ gap: 12 }}>
        <ExternalLink href={source.homepageUrl} className="t-sm">
          মূল সূত্র
        </ExternalLink>
        {source.dataUrl && source.dataUrl !== source.homepageUrl ? (
          <ExternalLink href={source.dataUrl} className="t-sm">
            ডেটা ঠিকানা
          </ExternalLink>
        ) : null}
      </div>
    </article>
  );
}

export function SourcesPage() {
  const { location } = useSelectedLocation();
  const online = useOnlineStatus();
  const weather = useWeather(location);
  const air = useAirQuality(location);
  const quakes = useEarthquakes('regional_m25_90d');
  const cap = useCapData();

  const capFreshness = cap.feedStatus === 'live' ? 'fresh' : cap.feedStatus === 'aging' ? 'aging' : 'stale';
  const capStatusText =
    cap.feedStatus === 'live'
      ? 'লাইভ — ফিড হালনাগাদ'
      : cap.feedStatus === 'aging'
        ? 'কিছুটা পুরোনো — যাচাইকৃত নয়'
        : cap.feedStatus === 'stale'
          ? 'পুরোনো — যাচাইকৃত নয়'
          : cap.feedStatus === 'offline'
            ? 'অফলাইন — সংরক্ষিত তথ্য'
            : cap.feedStatus === 'error'
              ? 'ত্রুটি — সংরক্ষিত তথ্য'
              : cap.feedStatus === 'empty_feed'
                ? 'ফিড খালি'
                : 'পাওয়া যাচ্ছে না';

  const statusRows: Array<{
    id: string;
    name: string;
    integration: string;
    status: string;
    freshness: 'fresh' | 'aging' | 'stale' | null;
    sourceTime: string | null;
    fetchTime: string | null;
    href?: string;
    loading: boolean;
  }> = [
    {
      id: 'weather',
      name: 'Open-Meteo আবহাওয়া',
      integration: 'সরাসরি',
      status: weather.isLoading
        ? 'তথ্য আনা হচ্ছে…'
        : weather.meta
          ? weather.fromFallback
            ? 'সংরক্ষিত সর্বশেষ তথ্য'
            : weather.meta.freshness === 'fresh'
              ? 'সক্রিয় — হালনাগাদ'
              : weather.meta.freshness === 'aging'
                ? 'কিছুটা পুরোনো'
                : 'পুরোনো'
          : 'পাওয়া যায়নি',
      freshness: weather.meta?.freshness ?? null,
      sourceTime: weather.meta?.sourceUpdatedAt ?? null,
      fetchTime: weather.meta?.fetchedAt ?? null,
      loading: weather.isLoading,
    },
    {
      id: 'air',
      name: 'Open-Meteo / CAMS বায়ু',
      integration: 'সরাসরি',
      status: air.isLoading
        ? 'তথ্য আনা হচ্ছে…'
        : air.meta
          ? air.fromFallback
            ? 'সংরক্ষিত সর্বশেষ তথ্য'
            : air.meta.freshness === 'fresh'
              ? 'সক্রিয় — হালনাগাদ'
              : air.meta.freshness === 'aging'
                ? 'কিছুটা পুরোনো'
                : 'পুরোনো'
          : 'পাওয়া যায়নি',
      freshness: air.meta?.freshness ?? null,
      sourceTime: air.meta?.sourceUpdatedAt ?? null,
      fetchTime: air.meta?.fetchedAt ?? null,
      loading: air.isLoading,
    },
    {
      id: 'usgs',
      name: 'USGS ভূমিকম্প (আঞ্চলিক)',
      integration: 'সরাসরি',
      status: quakes.isLoading
        ? 'তথ্য আনা হচ্ছে…'
        : quakes.meta
          ? quakes.fromFallback
            ? 'সংরক্ষিত সর্বশেষ তথ্য'
            : quakes.meta.freshness === 'fresh'
              ? 'সক্রিয় — হালনাগাদ'
              : quakes.meta.freshness === 'aging'
                ? 'কিছুটা পুরোনো'
                : 'পুরোনো'
          : 'পাওয়া যায়নি',
      freshness: quakes.meta?.freshness ?? null,
      sourceTime: quakes.meta?.sourceUpdatedAt ?? null,
      fetchTime: quakes.meta?.fetchedAt ?? null,
      loading: quakes.isLoading,
    },
    {
      id: 'cap',
      name: 'BMD CAP সতর্কতা',
      integration: 'প্রক্সি',
      status: capStatusText,
      freshness: cap.response ? capFreshness : null,
      sourceTime: cap.response?.sourceUpdatedAt ?? null,
      fetchTime: cap.response?.fetchedAt ?? null,
      loading: cap.isLoading,
    },
    {
      id: 'ffwc',
      name: 'FFWC নদীর তথ্য',
      integration: 'লিংক-আউট',
      status: 'সংযুক্ত নয় — সরকারি সূত্রে দেখুন',
      freshness: null,
      sourceTime: null,
      fetchTime: null,
      href: 'https://ffwc.gov.bd/app',
      loading: false,
    },
  ];

  const groups: Array<{ title: string; ids: string[]; description: string }> = [
    {
      title: 'সক্রিয় তথ্যসূত্র',
      ids: LIVE_IDS,
      description: 'এই সূত্রগুলোর তথ্য অ্যাপে সরাসরি বা একই-অরিজিন প্রক্সির মাধ্যমে দেখানো হয়।',
    },
    {
      title: 'ভূগোল ও রেফারেন্স',
      ids: REFERENCE_IDS,
      description: 'প্রশাসনিক সীমানা ও তুলনামূলক রেফারেন্স — তথ্য ও পরিচয় মেশানো হয় না।',
    },
    {
      title: 'সরকারি লিংক-আউট',
      ids: LINKOUT_IDS,
      description: 'এগুলো অ্যাপে সরাসরি যুক্ত নয়; সরকারি পাতায় নিয়ে যাওয়া হয়।',
    },
    {
      title: 'সংযুক্ত নয় / বাতিল',
      ids: NOT_INTEGRATED_IDS,
      description: 'যাচাই বা অনুমতির অভাবে যা যোগ করা হয়নি — কারণসহ এখানে তালিকাভুক্ত।',
    },
  ];

  return (
    <div className="page page-narrow">
      <div className="stack" style={{ gap: 16 }}>
        <header className="stack-sm">
          <div className="eyebrow">তথ্যসূত্র ও স্বচ্ছতা</div>
          <h1 className="t-h1">তথ্যসূত্র ও স্বচ্ছতা</h1>
          <p className="t-lead">
            প্রতিটি সংখ্যার পেছনে কোন সূত্র, কোন ধরনের তথ্য (সরকারি সতর্কতা, পূর্বাভাস, মডেল নাকি জানানো ঘটনা), কখন
            সংগ্রহ করা হয়েছে এবং কী কী সীমাবদ্ধতা আছে — সব এখানে খোলাখুলি লেখা আছে।
          </p>
        </header>

        {!online ? (
          <div className="notice notice-info" role="status">
            <div>{CAP_COPY.offlineSnapshot} এই সেশনে সূত্রগুলোর সরাসরি অবস্থা যাচাই করা যাচ্ছে না।</div>
          </div>
        ) : null}

        <section className="card card-pad-lg" aria-labelledby="live-status-title">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <h2 id="live-status-title" className="card-title" style={{ margin: 0 }}>
              <RefreshCw className="icon" aria-hidden="true" />
              এই সেশনের সূত্র-অবস্থা
            </h2>
            <span className="t-micro muted">নির্বাচিত এলাকা: {displayName(location)} · সব সময় ঢাকার সময়ে</span>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <caption className="sr-only">সূত্রগুলোর সংযোগ, বর্তমান অবস্থা ও সময়</caption>
              <thead>
                <tr>
                  <th scope="col">সূত্র</th>
                  <th scope="col">সংযোগ</th>
                  <th scope="col">এই সেশনের অবস্থা</th>
                  <th scope="col">সূত্রের সময়</th>
                  <th scope="col">সংগ্রহের সময়</th>
                </tr>
              </thead>
              <tbody>
                {statusRows.map((row) => (
                  <tr key={row.id}>
                    <td style={{ fontWeight: 600 }}>{row.name}</td>
                    <td>{row.integration}</td>
                    <td>
                      {row.loading ? (
                        <span className="muted">যাচাই হচ্ছে…</span>
                      ) : row.href ? (
                        <ExternalLink href={row.href}>{row.status}</ExternalLink>
                      ) : row.freshness ? (
                        <span className="row" style={{ gap: 6 }}>
                          <FreshnessPill freshness={row.freshness} label={row.status} />
                        </span>
                      ) : (
                        <span className="row" style={{ gap: 6 }}>
                          <span className="dot" aria-hidden="true" />
                          {row.status}
                        </span>
                      )}
                    </td>
                    <td className="mono" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {row.loading
                        ? '—'
                        : row.sourceTime
                          ? formatDhakaDateTime(row.sourceTime, { compact: true })
                          : 'সময় পাওয়া যায়নি'}
                    </td>
                    <td className="mono" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {row.loading
                        ? '—'
                        : row.fetchTime
                          ? formatDhakaDateTime(row.fetchTime, { compact: true })
                          : row.href
                            ? 'প্রযোজ্য নয়'
                            : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="t-micro muted" style={{ marginTop: 8 }}>
            “সূত্রের সময়” হলো সূত্র নিজে যে সময়ের তথ্য দিয়েছে (যেমন মডেলের সময় বা ফিডের শেষ হালনাগাদ); “সংগ্রহের
            সময়” হলো এই ব্রাউজার কখন সেটি এনেছে। জেলা বদলালে আবহাওয়া ও বায়ুর তথ্য নতুন এলাকার জন্য আনা হয়।
          </p>
        </section>

        {groups.map((group) => (
          <section key={group.title} className="stack" aria-labelledby={`group-${group.title}`}>
            <div>
              <h2 id={`group-${group.title}`} className="t-h2">
                {group.title}
              </h2>
              <p className="t-sm muted">{group.description}</p>
            </div>
            <div className="grid-2">
              {group.ids.map((id) => {
                const source = getSourceDescriptor(id);
                return source ? <SourceCard key={id} source={source} /> : null;
              })}
            </div>
          </section>
        ))}

        <section className="card card-pad-lg" aria-labelledby="licence-register-title">
          <h2 id="licence-register-title" className="card-title" style={{ marginBottom: 10 }}>
            <BookOpen aria-hidden="true" />
            অ্যাট্রিবিউশন ও লাইসেন্স নিবন্ধ
          </h2>
          <ul className="list-reset stack-sm t-sm ink-2">
            <li>
              <strong>আবহাওয়া:</strong> “Weather data by Open-Meteo.com” — CC BY 4.0 ডেটা; ফ্রি API শুধু
              বাণিজ্যিক-নয় ব্যবহারের জন্য (সীমা: ৬০০/মিনিট, ৫,০০০/ঘণ্টা, ১০,০০০/দিন)।
            </li>
            <li>
              <strong>বায়ুর গুণমান:</strong> “Air quality: Open-Meteo + CAMS global atmospheric composition
              forecasts (ECMWF/Copernicus)” — CAMS গ্লোবাল মডেল, প্রায় ৪৫ কিমি গ্রিড।
            </li>
            <li>
              <strong>ভূমিকম্প:</strong> USGS Earthquake Hazards Program — USGS-প্রণীত তথ্য পাবলিক ডোমেইনে।
            </li>
            <li>
              <strong>CAP সতর্কতা:</strong> Bangladesh Meteorological Department (BMD) — CAP Alerts; RSS-এ
              copyright “public domain” উল্লেখ আছে; আনুষ্ঠানিক API শর্তপত্র পাওয়া যায়নি।
            </li>
            <li>
              <strong>ভূগোল:</strong> “Administrative boundaries and capitals: OCHA ROAP / Bangladesh Bureau of
              Statistics (BBS), COD-AB Bangladesh v01, CC BY-IGO” — সীমানা ওয়েবের জন্য সরলীকৃত; ৮৩টি ইউনিটে
              প্রতিনিধি পয়েন্ট (point-on-surface) ফলব্যাক।
            </li>
            <li>
              <strong>ফন্ট:</strong> Anek Bangla Variable, Hind Siliguri ও IBM Plex Mono — SIL Open Font
              License 1.1 (Fontsource প্যাকেজের মাধ্যমে স্ব-হোস্টেড)।
            </li>
            <li>
              <strong>মানচিত্র:</strong> Leaflet (BSD-2-Clause); টাইল বেসম্যাপ ব্যবহার করা হয় না।
            </li>
          </ul>
          <p className="t-sm muted" style={{ marginTop: 10 }}>
            {CAP_COPY.disclaimer}
          </p>
          <p className="t-micro muted" style={{ marginTop: 6 }}>
            সূত্র ও এন্ডপয়েন্ট সর্বশেষ যাচাই: {LAST_VERIFIED_DATE} (প্রমাণ: <code>docs/research/evidence/</code>)।
          </p>
        </section>

        <StatePanel
          icon={ExternalLinkIcon}
          title="সূত্র নিয়ে প্রশ্ন বা ভুল দেখতে পেলে"
          actions={
            <Link to="/settings" className="btn btn-secondary btn-sm">
              সেটিংস ও অবস্থান
            </Link>
          }
        >
          <p>
            কোনো সূত্রের তথ্য ভুল বা পুরোনো মনে হলে অনুগ্রহ করে সেই সূত্রের মূল পাতা দেখুন এবং স্থানীয় সরকারি কর্তৃপক্ষের
            তথ্যকে প্রাধান্য দিন। এই অ্যাপের সূত্র-তালিকা ও সীমাবদ্ধতা উপরের কার্ডগুলোতে নথিভুক্ত।
          </p>
        </StatePanel>
      </div>
    </div>
  );
}
