import { useCallback, useEffect, useMemo, useRef } from 'react';
import { CircleMarker, GeoJSON, MapContainer, Tooltip, ZoomControl, useMap } from 'react-leaflet';
import type { GeoJsonObject } from 'geojson';
import type { Layer, Path, LeafletMouseEvent } from 'leaflet';
import type { CapSeverity, CapPolygon } from '../types/cap';
import type { EarthquakeEvent } from '../types/domain';
import { DISTRICTS_GEOJSON, DIVISIONS_GEOJSON, type GeoFeatureProperties } from '../lib/geographyGeometry';
import { displayName, getLocationById, locationTypeBn } from '../lib/geography';

export interface WarningOverlay {
  id: string;
  title: string;
  severity: CapSeverity;
  polygons: CapPolygon[];
}

export interface BangladeshMapProps {
  selectedLocationId: string;
  onSelectDistrict?: (districtId: string) => void;
  quakes?: EarthquakeEvent[];
  warnings?: WarningOverlay[];
  showWarnings?: boolean;
  showQuakes?: boolean;
  height?: string;
  fitSignal?: number;
  ariaLabel?: string;
}

const BD_BOUNDS: [[number, number], [number, number]] = [
  [20.55, 88.0],
  [26.78, 92.72],
];
const BD_CENTER: [number, number] = [23.72, 90.32];

const SEVERITY_COLOR: Record<CapSeverity, string> = {
  minor: '#3f7a8c',
  moderate: '#8a5200',
  severe: '#c9552a',
  extreme: '#a82e24',
  unknown: '#1f5c8a',
};

function MapController({ fitSignal }: { fitSignal: number }) {
  const map = useMap();
  useEffect(() => {
    // Wait one frame so the grid/container has its final size before fitting.
    const frame = window.requestAnimationFrame(() => {
      map.invalidateSize();
      map.fitBounds(BD_BOUNDS, { padding: [12, 12], animate: false });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [map, fitSignal]);
  useEffect(() => {
    map.attributionControl?.addAttribution('সীমানা: OCHA COD-AB (CC BY-IGO)');
  }, [map]);
  return null;
}

function normalizeProps(raw: unknown): GeoFeatureProperties | null {
  if (!raw || typeof raw !== 'object') return null;
  const props = raw as Partial<GeoFeatureProperties>;
  if (typeof props.id !== 'string') return null;
  return props as GeoFeatureProperties;
}

export default function BangladeshMap({
  selectedLocationId,
  onSelectDistrict,
  quakes = [],
  warnings = [],
  showWarnings = false,
  showQuakes = true,
  height = '520px',
  fitSignal = 0,
  ariaLabel = 'বাংলাদেশের মানচিত্র — জেলা সীমানা, ভূমিকম্প ও নিশ্চিত সক্রিয় সরকারি সতর্কতা',
}: BangladeshMapProps) {
  const selectedLocation = getLocationById(selectedLocationId);
  const activeDistrictId =
    selectedLocation?.level === 2
      ? selectedLocation.id
      : selectedLocation?.level === 3
        ? selectedLocation.districtId
        : null;
  const activeDivisionId =
    selectedLocation?.level === 1 ? selectedLocation.id : (selectedLocation?.divisionId ?? null);

  const selectRef = useRef(onSelectDistrict);
  const selectedRef = useRef({ districtId: activeDistrictId, divisionId: activeDivisionId });
  useEffect(() => {
    selectRef.current = onSelectDistrict;
  }, [onSelectDistrict]);
  useEffect(() => {
    selectedRef.current = { districtId: activeDistrictId, divisionId: activeDivisionId };
  }, [activeDistrictId, activeDivisionId]);

  const districtStyle = useCallback(
    (feature?: { properties?: unknown }) => {
      const props = normalizeProps(feature?.properties);
      const selected = Boolean(props && props.id === activeDistrictId);
      return {
        fillColor: selected ? 'var(--map-selected-stroke)' : 'var(--map-land)',
        fillOpacity: selected ? 0.24 : 1,
        color: selected ? 'var(--map-selected-stroke)' : 'var(--map-stroke)',
        weight: selected ? 2.4 : 0.8,
      };
    },
    [activeDistrictId],
  );

  const divisionStyle = useCallback(
    (feature?: { properties?: unknown }) => {
      const props = normalizeProps(feature?.properties);
      const selected = Boolean(props && props.id === activeDivisionId);
      return {
        fill: false,
        color: 'var(--map-division-stroke)',
        weight: selected ? 2.6 : 1.2,
        opacity: selected ? 1 : 0.85,
      };
    },
    [activeDivisionId],
  );

  const districtOnEachFeature = useCallback((feature: { properties?: unknown }, layer: Layer) => {
    const props = normalizeProps(feature.properties);
    if (!props) return;
    const path = layer as Path;
    const bn = props.nameBn
      ? `<strong>${props.nameBn}</strong><br/>${props.nameEn}`
      : `<strong>${props.nameEn}</strong>`;
    layer.bindTooltip(bn, { sticky: true, direction: 'top', opacity: 1 });
    layer.on('add', () => {
      const element = path.getElement();
      if (element) {
        element.classList.add('map-district-path');
        element.setAttribute('data-district-id', props.id);
      }
    });
    layer.on('click', () => {
      selectRef.current?.(props.id);
    });
    layer.on('keydown', (event: unknown) => {
      const keyboardEvent = event as { originalEvent?: KeyboardEvent };
      if (keyboardEvent.originalEvent?.key === 'Enter' || keyboardEvent.originalEvent?.key === ' ') {
        selectRef.current?.(props.id);
      }
    });
    layer.on('mouseover', (event: LeafletMouseEvent) => {
      const target = event.target as Path;
      const selected = selectedRef.current.districtId === props.id;
      target.setStyle({
        fillOpacity: selected ? 0.32 : 0.72,
        fillColor: selected ? 'var(--map-selected-stroke)' : 'var(--color-brand-soft)',
      });
    });
    layer.on('mouseout', (event: LeafletMouseEvent) => {
      const target = event.target as Path;
      const selected = selectedRef.current.districtId === props.id;
      target.setStyle({
        fillColor: selected ? 'var(--map-selected-stroke)' : 'var(--map-land)',
        fillOpacity: selected ? 0.24 : 1,
      });
    });
  }, []);

  const warningGeoJson = useMemo<GeoJsonObject | null>(() => {
    if (!showWarnings || warnings.length === 0) return null;
    const features = warnings
      .filter((warning) => warning.polygons.length > 0)
      .map((warning) => ({
        type: 'Feature' as const,
        properties: { id: warning.id, title: warning.title, severity: warning.severity },
        geometry: {
          type: 'MultiPolygon' as const,
          coordinates: warning.polygons.map((polygon) => [polygon.coordinates]),
        },
      }));
    if (features.length === 0) return null;
    return { type: 'FeatureCollection', features } as unknown as GeoJsonObject;
  }, [warnings, showWarnings]);

  const warningStyle = useCallback((feature?: { properties?: unknown }) => {
    const props = (feature?.properties ?? {}) as { severity?: CapSeverity };
    const color = SEVERITY_COLOR[props.severity ?? 'unknown'] ?? SEVERITY_COLOR.unknown;
    return { color, fillColor: color, fillOpacity: 0.16, weight: 2 };
  }, []);

  const divisionsData = useMemo(() => DIVISIONS_GEOJSON as unknown as GeoJsonObject, []);
  const districtsData = useMemo(() => DISTRICTS_GEOJSON as unknown as GeoJsonObject, []);

  const selectedPoint = selectedLocation
    ? ([selectedLocation.lat, selectedLocation.lon] as [number, number])
    : null;

  return (
    <div className="map-shell" style={{ height }}>
      <MapContainer
        center={BD_CENTER}
        zoom={7}
        minZoom={5}
        maxZoom={11}
        zoomSnap={0.25}
        scrollWheelZoom={false}
        zoomControl={false}
        maxBounds={[
          [19.6, 86.6],
          [27.8, 94.4],
        ]}
        maxBoundsViscosity={1.0}
        keyboard
        aria-label={ariaLabel}
        style={{ height: '100%', width: '100%' }}
      >
        <MapController fitSignal={fitSignal} />
        <ZoomControl position="topright" />
        <GeoJSON
          key="districts"
          data={districtsData}
          style={districtStyle}
          onEachFeature={districtOnEachFeature}
        />
        <GeoJSON key="divisions" data={divisionsData} style={divisionStyle} interactive={false} />
        {warningGeoJson ? (
          <GeoJSON
            key={`warnings-${warnings.map((warning) => warning.id).join('-')}`}
            data={warningGeoJson}
            style={warningStyle}
            interactive={false}
          />
        ) : null}
        {showQuakes
          ? quakes.map((event) => (
              <CircleMarker
                key={event.id}
                center={[event.latitude, event.longitude]}
                radius={Math.min(16, Math.max(4, 3 + event.magnitude * 1.6))}
                pathOptions={{
                  color: 'var(--map-quake)',
                  fillColor: 'var(--map-quake)',
                  fillOpacity: 0.28,
                  weight: 1.5,
                }}
              >
                <Tooltip direction="top" opacity={1}>
                  M{event.magnitude.toFixed(1)} · {event.place}
                </Tooltip>
              </CircleMarker>
            ))
          : null}
        {selectedPoint && selectedLocation ? (
          <CircleMarker
            center={selectedPoint}
            radius={7}
            pathOptions={{
              color: 'var(--color-surface)',
              fillColor: 'var(--color-brand)',
              fillOpacity: 1,
              weight: 2.5,
            }}
          >
            <Tooltip direction="top" offset={[0, -6]} permanent opacity={1}>
              {displayName(selectedLocation)} · {locationTypeBn(selectedLocation)}
            </Tooltip>
          </CircleMarker>
        ) : null}
      </MapContainer>
    </div>
  );
}
