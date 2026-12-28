import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, Layers, LocateFixed, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useCapData, useEarthquakes } from '../hooks/useMonitoringData';
import { displayName, getDivisionFor, locationFullLabel, locationTypeBn } from '../lib/geography';
import { haversineKm } from '../lib/geo';
import { formatDhakaDateTime, formatNumber } from '../lib/format';
import { canDrawCapPolygons } from '../features/alerts/capCopy';
import { getPrimaryInfo, type CapSeverity } from '../types/cap';
import type { WarningOverlay } from '../components/BangladeshMap';
import { MapCanvas } from '../components/MapCanvas';
import { cx } from '../components/ui';

const SEVERITY_LEGEND: Array<{ key: CapSeverity; label: string; color: string }> = [
  { key: 'extreme', label: 'চরম', color: 'var(--color-danger)' },
  { key: 'severe', label: 'তীব্র', color: 'var(--color-accent)' },
  { key: 'moderate', label: 'মাঝারি', color: 'var(--color-warning)' },
  { key: 'minor', label: 'মৃদু', color: '#3f7a8c' },
];

export function MapPage() {
  const { location, selectLocation } = useSelectedLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const cap = useCapData();
  const quakes = useEarthquakes('regional_m25_90d');
  const [showQuakes, setShowQuakes] = useState(true);
  const [showWarnings, setShowWarnings] = useState(true);
  const [fitSignal, setFitSignal] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);

  const polygonsAllowed = canDrawCapPolygons(cap.resolution);
  const overlayList = useMemo<WarningOverlay[]>(() => {
    if (!polygonsAllowed) return [];
    return cap.resolution.activeConfirmed
      .map((resolved) => {
        const info = resolved.info ?? getPrimaryInfo(resolved.alert);
        const polygons = info?.areas.flatMap((area) => area.polygons) ?? [];
        return {
          id: resolved.alert.id,
          title: info?.headline ?? info?.event ?? 'BMD CAP সতর্কতা',
          severity: info?.severity ?? 'unknown',
          polygons,
        };
      })
      .filter((overlay) => overlay.polygons.length > 0);
  }, [cap.resolution, polygonsAllowed]);

  const events = useMemo(() => {
    const list = quakes.data?.events ?? [];
    return [...list].sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
  }, [quakes.data]);

  const handleSelectDistrict = (districtId: string) => {
    selectLocation(districtId);
    const next = new URLSearchParams(searchParams);
    next.set('loc', districtId);
    setSearchParams(next, { replace: true });
  };

  const division = getDivisionFor(location);

  const warningLayerDescription = polygonsAllowed
    ? `নিশ্চিত সক্রিয় ${cap.resolution.activeConfirmed.length.toLocaleString('bn-BD')}টি সতর্কতা (শুধু লাইভ ফিডে)`
    : cap.isLoading
      ? 'CAP ফিড যাচাই করা হচ্ছে…'
      : cap.feedStatus === 'live'
        ? 'CAP ফিডের সর্বশেষ ৫টির মধ্যে সক্রিয় সতর্কতা নেই (BMD CAP)'
        : cap.feedStatus === 'empty_feed'
          ? 'CAP ফিড খালি এসেছে — যাচাই করা যাচ্ছে না'
          : 'CAP ফিড যাচাইকৃত নয় — সতর্কতার এলাকা দেখানো হচ্ছে না';

  return (
    <div className="page">
      <div className="stack" style={{ gap: 16 }}>
        <header className="stack-sm">
          <div className="eyebrow">মানচিত্র</div>
          <h1 className="t-h1">বাংলাদেশের মানচিত্র</h1>
          <p className="t-lead">জেলা বেছে নিন, স্তর চালু-বন্ধ করুন, সূত্রের সঙ্গে দেখুন।</p>
        </header>

        <div className="row-between">
          <div className="row" style={{ gap: 8 }}>
            <span className="badge badge-brand">
              <LocateFixed aria-hidden="true" />
              {locationFullLabel(location)}
            </span>
            <span className="badge badge-muted">নির্বাচিত জেলা: {displayName(location)}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm map-panel-toggle"
            aria-expanded={panelOpen}
            aria-controls="map-panel"
            onClick={() => setPanelOpen((value) => !value)}
          >
            <SlidersHorizontal className="icon icon-sm" aria-hidden="true" />
            স্তর ও চিহ্ন
          </button>
        </div>

        <div className="map-layout">
          <aside
            id="map-panel"
            className={cx('card map-panel', !panelOpen && 'map-panel-collapsed')}
            aria-label="স্তর, চিহ্ন ও নির্বাচিত এলাকা"
          >
            <div className="card-title" style={{ marginBottom: 8 }}>
              <Layers aria-hidden="true" />
              স্তর
            </div>
            <div role="group" aria-label="মানচিত্রের স্তর">
              <div className="layer-toggle">
                <input id="layer-districts" type="checkbox" checked disabled readOnly />
                <label htmlFor="layer-districts">
                  <span className="t-sm" style={{ fontWeight: 600, display: 'block' }}>
                    জেলা সীমানা
                  </span>
                  <span className="t-micro muted">ভিত্তি স্তর — সবসময় চালু; জেলায় ক্লিক করে নির্বাচন করুন</span>
                </label>
              </div>
              <div className="layer-toggle">
                <input
                  id="layer-warnings"
                  type="checkbox"
                  checked={polygonsAllowed && showWarnings}
                  disabled={!polygonsAllowed}
                  onChange={(event) => setShowWarnings(event.target.checked)}
                />
                <label htmlFor="layer-warnings">
                  <span className="t-sm" style={{ fontWeight: 600, display: 'block' }}>
                    সরকারি সতর্কতার এলাকা
                  </span>
                  <span className="t-micro muted">{warningLayerDescription}</span>
                </label>
              </div>
              <div className="layer-toggle">
                <input
                  id="layer-quakes"
                  type="checkbox"
                  checked={showQuakes}
                  onChange={(event) => setShowQuakes(event.target.checked)}
                />
                <label htmlFor="layer-quakes">
                  <span className="t-sm" style={{ fontWeight: 600, display: 'block' }}>
                    ভূমিকম্প (USGS)
                  </span>
                  <span className="t-micro muted">
                    বাংলাদেশ ও আশপাশের বক্সে শেষ ৯০ দিনের M2.5+ ঘটনা
                    {quakes.data ? ` — ${events.length.toLocaleString('bn-BD')}টি` : ''}
                  </span>
                </label>
              </div>
            </div>

            <hr className="divider" />

            <div className="stack-sm">
              <div className="eyebrow">নির্বাচিত এলাকা</div>
              <div>
                <div className="t-h3">{displayName(location)}</div>
                <div className="t-micro muted">
                  {locationTypeBn(location)}
                  {division ? ` · ${displayName(division)} বিভাগ` : ''} · {location.nameEn}
                </div>
              </div>
              <Link
                to={`/?loc=${location.id}`}
                className="btn btn-secondary btn-sm"
                style={{ alignSelf: 'flex-start' }}
              >
                এই জেলার সারসংক্ষেপ
                <ArrowRight className="icon icon-sm" aria-hidden="true" />
              </Link>
            </div>

            <hr className="divider" />

            <div className="stack-sm">
              <div className="eyebrow">চিহ্ন</div>
              <ul className="list-reset stack-sm t-micro ink-2">
                <li className="row" style={{ gap: 8 }}>
                  <span
                    className="map-legend-swatch"
                    style={{
                      background: 'var(--map-selected-fill)',
                      borderColor: 'var(--map-selected-stroke)',
                    }}
                    aria-hidden="true"
                  />
                  নির্বাচিত জেলা (গাঢ় রেখা)
                </li>
                <li className="row" style={{ gap: 8 }}>
                  <span
                    className="map-legend-swatch"
                    style={{ background: 'var(--map-land)' }}
                    aria-hidden="true"
                  />
                  অন্য জেলা (COD-AB সীমানা)
                </li>
                <li className="row" style={{ gap: 8 }}>
                  <span
                    className="map-legend-swatch"
                    aria-hidden="true"
                    style={{
                      background: 'var(--map-quake-fill)',
                      borderColor: 'var(--map-quake)',
                      borderRadius: '50%',
                    }}
                  />
                  ভূমিকম্প — বৃত্তের আকার মাত্রা অনুযায়ী
                </li>
                {polygonsAllowed
                  ? SEVERITY_LEGEND.map((item) => (
                      <li key={item.key} className="row" style={{ gap: 8 }}>
                        <span
                          className="map-legend-swatch"
                          aria-hidden="true"
                          style={{ background: item.color, opacity: 0.35, borderColor: item.color }}
                        />
                        CAP সতর্কতা — {item.label}
                      </li>
                    ))
                  : null}
              </ul>
              <p className="t-micro muted">
                মেয়াদোত্তীর্ণ, আসন্ন, যাচাইকৃত নয় বা বাতিল CAP বার্তার এলাকা এই মানচিত্রে কখনো আঁকা হয় না।
              </p>
            </div>

            <hr className="divider" />

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setFitSignal((value) => value + 1)}
              style={{ alignSelf: 'flex-start' }}
            >
              বাংলাদেশে ফিরুন
            </button>
          </aside>

          <div className="map-main stack">
            <MapCanvas
              selectedLocationId={location.id}
              onSelectDistrict={handleSelectDistrict}
              height="min(68vh, 720px)"
              fitSignal={fitSignal}
              quakes={showQuakes ? events : []}
              showQuakes={showQuakes}
              warnings={overlayList}
              showWarnings={polygonsAllowed && showWarnings}
              ariaLabel="বাংলাদেশের মানচিত্র — জেলা সীমানা, ভূমিকম্প, নিশ্চিত সক্রিয় সরকারি সতর্কতা। জেলায় ক্লিক বা Enter চেপে নির্বাচন করুন।"
            />
            <p className="t-micro muted">
              কীবোর্ড: মানচিত্রে ফোকাস করে তীর-চিহ্ন দিয়ে সরান, +/− দিয়ে জুম করুন। জেলায় ক্লিক বা ট্যাপ করলে সেটি
              নির্বাচিত হয় এবং ঠিকানা (URL) হালনাগাদ হয়। বেসম্যাপ ছবি ব্যবহার করা হয় না — সব সীমানা COD-AB থেকে
              আঁকা ভেক্টর, তাই বাহ্যিক টাইল অনুপলব্ধ হলেও মানচিত্র কাজ করে।
            </p>
          </div>
        </div>

        <div className="grid-2">
          <section className="card" aria-labelledby="map-warnings-list">
            <h2 id="map-warnings-list" className="card-title" style={{ marginBottom: 10 }}>
              <ShieldAlert aria-hidden="true" />
              মানচিত্রে থাকা সরকারি সতর্কতা
            </h2>
            {!polygonsAllowed || overlayList.length === 0 ? (
              <p className="t-sm ink-2">
                {polygonsAllowed
                  ? 'নিশ্চিত সক্রিয় CAP সতর্কতার এলাকা মানচিত্রে নেই।'
                  : 'CAP ফিড যাচাইকৃত নয় বা সক্রিয় সতর্কতা নেই — তাই মানচিত্রে কোনো সরকারি সতর্কতার এলাকা দেখানো হচ্ছে না। বিস্তারিত সতর্কতা পাতায় দেখুন।'}
              </p>
            ) : (
              <ul className="list-reset stack-sm">
                {overlayList.map((overlay) => (
                  <li key={overlay.id} className="t-sm">
                    <strong>{overlay.title}</strong> — {overlay.polygons.length.toLocaleString('bn-BD')}টি
                    এলাকা
                  </li>
                ))}
              </ul>
            )}
            <p className="t-micro muted" style={{ marginTop: 8 }}>
              CAP ফিডের সর্বশেষ ৫টি আইটেমের বাইরের বার্তা এই অ্যাপ জানে না। বিস্তারিত:{' '}
              <Link to="/alerts">সতর্কতা পাতা</Link>।
            </p>
          </section>

          <section className="card" aria-labelledby="map-quakes-list">
            <h2 id="map-quakes-list" className="card-title" style={{ marginBottom: 10 }}>
              ভূমিকম্পের তালিকা (নির্বাচিত জেলা থেকে দূরত্ব)
            </h2>
            {quakes.isLoading ? (
              <p className="t-sm muted">ভূমিকম্পের তথ্য আনা হচ্ছে…</p>
            ) : events.length === 0 ? (
              <p className="t-sm ink-2">
                {quakes.isError
                  ? 'USGS-এর আঞ্চলিক ফিড এখন পাওয়া যাচ্ছে না।'
                  : 'এই সময়সীমায় নির্বাচিত শর্তে কোনো ভূমিকম্প পাওয়া যায়নি। এর অর্থ এই নয় যে ভূমিকম্প হয়নি।'}
              </p>
            ) : (
              <ul className="list-reset stack-sm">
                {events.slice(0, 8).map((event) => {
                  const distance = haversineKm(
                    { latitude: location.lat, longitude: location.lon },
                    { latitude: event.latitude, longitude: event.longitude },
                  );
                  return (
                    <li key={event.id} className="t-sm row-between" style={{ gap: 8 }}>
                      <span>
                        <span className="mono" style={{ fontWeight: 600 }}>
                          M{formatNumber(event.magnitude, 1)}
                        </span>{' '}
                        — {event.place}
                      </span>
                      <span className="t-micro muted" style={{ whiteSpace: 'nowrap' }}>
                        {formatNumber(distance, 0)} কিমি ·{' '}
                        {formatDhakaDateTime(event.time, { compact: true })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="t-micro muted" style={{ marginTop: 8 }}>
              তালিকায় প্রথম ৮টি সর্বশেষ ঘটনা; মানচিত্রে সব {events.length.toLocaleString('bn-BD')}টি।{' '}
              <Link to="/earthquakes">সব ভূমিকম্প</Link>।
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
