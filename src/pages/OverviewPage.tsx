import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Map as MapIcon, ShieldAlert } from 'lucide-react';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { usePreferences } from '../hooks/usePreferences';
import { useTimelineData, useWeather } from '../hooks/useMonitoringData';
import { useNow } from '../hooks/useRuntime';
import { displayName } from '../lib/geography';
import { formatNumber, weatherCodeInfo } from '../lib/format';
import { isHazardVisible } from '../lib/storage';
import { canDrawCapPolygons, CAP_COPY } from '../features/alerts/capCopy';
import { getPrimaryInfo, type CapSeverity } from '../types/cap';
import type { WarningOverlay } from '../components/BangladeshMap';
import { MapCanvas } from '../components/MapCanvas';
import {
  AirQualityCard,
  AlertsCard,
  EarthquakeCard,
  FloodSourceCard,
  SourceStatusList,
  TimelinePreview,
  WeatherHeroCard,
  recentRegionalQuakes,
} from '../components/cards';
import { ExternalLink } from '../components/ui';

function severityOf(value: CapSeverity): CapSeverity {
  return value;
}

export function OverviewPage() {
  const { location } = useSelectedLocation();
  const { preferences } = usePreferences();
  const now = useNow(30_000);
  const weather = useWeather(location);
  const timeline = useTimelineData(location);
  const { cap, quakes, air } = timeline;

  const showWeather = isHazardVisible(preferences, 'weather');
  const showAir = isHazardVisible(preferences, 'air_quality');
  const showOfficial = isHazardVisible(preferences, 'official');
  const showQuakes = isHazardVisible(preferences, 'earthquake');
  const showFlood = isHazardVisible(preferences, 'flood');

  const polygonsAllowed = canDrawCapPolygons(cap.resolution);
  const warningOverlays = useMemo<WarningOverlay[]>(() => {
    if (!polygonsAllowed) return [];
    return cap.resolution.activeConfirmed
      .map((resolved) => {
        const info = getPrimaryInfo(resolved.alert) ?? resolved.info;
        const polygons = info?.areas.flatMap((area) => area.polygons) ?? [];
        return {
          id: resolved.alert.id,
          title: resolved.info?.headline ?? resolved.info?.event ?? 'BMD CAP সতর্কতা',
          severity: severityOf(resolved.info?.severity ?? 'unknown'),
          polygons,
        };
      })
      .filter((overlay) => overlay.polygons.length > 0);
  }, [cap.resolution, polygonsAllowed]);

  const regionalQuakeEvents = useMemo(
    () => recentRegionalQuakes(quakes.data, location, now, 500, 90).map((item) => item.event),
    [quakes.data, location, now],
  );

  const nearestQuake = useMemo(() => {
    const list = recentRegionalQuakes(quakes.data, location, now, 500, 30).sort(
      (a, b) => a.distanceKm - b.distanceKm,
    );
    return list[0] ?? null;
  }, [quakes.data, location, now]);

  const situationLines: string[] = [];
  const locationName = displayName(location);
  if (weather.data?.current) {
    const current = weather.data.current;
    const condition = weatherCodeInfo(current.weatherCode).labelBn;
    if (current.temperatureC !== null) {
      situationLines.push(`${locationName}-এ এখন ${formatNumber(current.temperatureC, 1)}°C, ${condition}।`);
    }
  } else if (weather.isLoading) {
    situationLines.push('আবহাওয়ার তথ্য আনা হচ্ছে।');
  } else if (showWeather) {
    situationLines.push('আবহাওয়ার তথ্য এই মুহূর্তে পাওয়া যাচ্ছে না।');
  }
  if (showAir && air.data?.current) {
    const band = air.data.band;
    if (air.data.current.usAqi !== null && band) {
      situationLines.push(
        `বায়ুর মান (US AQI ${formatNumber(air.data.current.usAqi, 0)}, মডেলভিত্তিক) ${band.labelBn}।`,
      );
    }
  }
  if (showOfficial) {
    if (cap.isLoading) {
      situationLines.push('BMD CAP সতর্কতা যাচাই করা হচ্ছে।');
    } else if (cap.feedStatus === 'live') {
      if (cap.resolution.activeConfirmed.length > 0) {
        situationLines.push(
          `BMD CAP ফিডের সর্বশেষ ৫টির মধ্যে ${cap.resolution.activeConfirmed.length.toLocaleString('bn-BD')}টি নিশ্চিত সক্রিয় সতর্কতা রয়েছে।`,
        );
      } else {
        situationLines.push(
          'BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি — এটি পুরো দেশে সতর্কতা নেই এমন নিশ্চয়তা নয়।',
        );
      }
    } else {
      situationLines.push('BMD CAP ফিড এখন যাচাইকৃত নয়, তাই সক্রিয় সতর্কতার সংখ্যা দেখানো হচ্ছে না।');
    }
  }
  if (showQuakes && nearestQuake) {
    situationLines.push(
      `নিকটতম M${formatNumber(nearestQuake.event.magnitude, 1)} ভূমিকম্প (${nearestQuake.event.place}), ${locationName} থেকে প্রায় ${formatNumber(nearestQuake.distanceKm, 0)} কিমি দূরে (USGS)।`,
    );
  }

  return (
    <div className="page">
      <div className="stack" style={{ gap: 16 }}>
        <section className="situation-strip fade-up" aria-labelledby="situation-title">
          <div className="row-between" style={{ marginBottom: 6 }}>
            <h1
              id="situation-title"
              className="t-h1"
              style={{ fontSize: 'clamp(1.25rem, 1.15rem + 0.4vw, 1.5rem)' }}
            >
              আজকের সারসংক্ষেপ
            </h1>
            <span className="badge badge-muted">{locationName}</span>
          </div>
          {situationLines.length === 0 ? (
            <p className="t-lead">
              তথ্য আনা হচ্ছে… সূত্রগুলোর সঙ্গে সংযোগ না থাকলে কোনো সংখ্যা বা সতর্কতা দেখানো হবে না।
            </p>
          ) : (
            <p className="t-lead" style={{ color: 'var(--color-ink)' }}>
              {situationLines.join(' ')}
            </p>
          )}
        </section>

        <div className="grid-hero">
          {showWeather ? (
            <div className="span-5">
              <WeatherHeroCard location={location} weather={weather} now={now} />
            </div>
          ) : null}
          {showAir ? (
            <div className={showWeather ? 'span-3' : 'span-5'}>
              <AirQualityCard air={air} />
            </div>
          ) : null}
          {showOfficial ? (
            <div className={showWeather && showAir ? 'span-4' : 'span-7'}>
              <AlertsCard cap={cap} />
            </div>
          ) : null}
        </div>

        <div className="grid-hero">
          <section className="card span-7" aria-labelledby="overview-map-title" style={{ padding: 12 }}>
            <div className="row-between" style={{ padding: '4px 6px 10px' }}>
              <h2 id="overview-map-title" className="card-title">
                <MapIcon aria-hidden="true" />
                মানচিত্র
              </h2>
              <div className="row" style={{ gap: 10 }}>
                {polygonsAllowed ? (
                  <span className="badge badge-danger">
                    <ShieldAlert aria-hidden="true" />
                    {cap.resolution.activeConfirmed.length.toLocaleString('bn-BD')}টি নিশ্চিত সতর্কতার এলাকা
                  </span>
                ) : (
                  <span className="badge badge-muted">CAP এলাকা দেখানো হচ্ছে না</span>
                )}
                <Link to={`/map?loc=${location.id}`} className="t-sm">
                  মানচিত্র খুলুন
                  <ArrowRight
                    className="icon icon-sm"
                    aria-hidden="true"
                    style={{ display: 'inline', verticalAlign: '-2px' }}
                  />
                </Link>
              </div>
            </div>
            <MapCanvas
              selectedLocationId={location.id}
              height="320px"
              fitSignal={1}
              quakes={showQuakes ? regionalQuakeEvents : []}
              showQuakes={showQuakes}
              warnings={warningOverlays}
              showWarnings={polygonsAllowed}
              ariaLabel={`বাংলাদেশের মানচিত্র — ${locationName} নির্বাচিত; জেলা সীমানা ও সাম্প্রতিক ভূমিকম্প`}
            />
            <p className="t-micro muted" style={{ padding: '8px 6px 2px' }}>
              জেলায় ক্লিক করে এলাকা বদলাতে পারেন। সীমানা: OCHA COD-AB; ভূমিকম্প: USGS (৯০ দিন, M2.5+)।
            </p>
          </section>

          <div className="span-5">
            <TimelinePreview items={timeline.items} />
          </div>
        </div>

        <div className="grid-hero">
          {showFlood ? (
            <div className="span-4">
              <FloodSourceCard />
            </div>
          ) : null}
          {showQuakes ? (
            <div className={showFlood ? 'span-4' : 'span-6'}>
              <EarthquakeCard quakes={quakes} location={location} now={now} />
            </div>
          ) : null}
          <div
            className={showFlood && showQuakes ? 'span-4' : showFlood || showQuakes ? 'span-6' : 'span-12'}
          >
            <SourceStatusList weather={weather} air={air} quakes={quakes} cap={cap} />
          </div>
        </div>

        <footer className="stack-sm" style={{ paddingTop: 8 }}>
          <p className="t-sm muted">{CAP_COPY.disclaimer}</p>
          <p className="t-sm muted">
            জরুরি অবস্থায় <a href="tel:999">৯৯৯</a> বা <a href="tel:1090">১০৯০</a>-এ কল করুন।{' '}
            <ExternalLink href="https://aware.ddm.gov.bd/home" className="t-sm">
              DDM AWARE
            </ExternalLink>
          </p>
        </footer>
      </div>
    </div>
  );
}
