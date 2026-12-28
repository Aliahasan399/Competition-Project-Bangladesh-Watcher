import { useMemo, useState, type ReactNode } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Table2 } from 'lucide-react';
import type { HourlyAirPoint, HourlyWeatherPoint } from '../types/domain';
import { formatDhakaTime, formatNumber } from '../lib/format';

/* ── Weather: temperature line + rain probability bars ──────────────── */
interface WeatherDatum {
  time: string;
  label: string;
  temp: number | null;
  rainProb: number | null;
  rainMm: number | null;
}

interface WeatherTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: WeatherDatum }>;
}

function WeatherTooltip({ active, payload }: WeatherTooltipProps) {
  const datum = active ? payload?.[0]?.payload : undefined;
  if (!datum) return null;
  return (
    <div className="chart-tooltip">
      <div className="tt-label">{datum.label}</div>
      <div className="tt-row">
        <span className="dot" style={{ background: 'var(--viz-temp)' }} />
        তাপমাত্রা: {datum.temp === null ? 'তথ্য নেই' : `${formatNumber(datum.temp, 1)}°C`}
      </div>
      <div className="tt-row">
        <span className="dot" style={{ background: 'var(--viz-rain)' }} />
        বৃষ্টির সম্ভাবনা: {datum.rainProb === null ? 'তথ্য নেই' : `${formatNumber(datum.rainProb, 0)}%`}
      </div>
      <div className="tt-row">
        বৃষ্টি: {datum.rainMm === null ? 'তথ্য নেই' : `${formatNumber(datum.rainMm, 1)} মিমি`}
      </div>
    </div>
  );
}

export function buildWeatherSeries(hourly: HourlyWeatherPoint[], now: Date, hours: number): WeatherDatum[] {
  const startFloor = new Date(now);
  startFloor.setUTCMinutes(0, 0, 0);
  const startMs = startFloor.getTime();
  const endMs = startMs + hours * 3_600_000;
  return hourly
    .filter((point) => {
      const time = Date.parse(point.time);
      return Number.isFinite(time) && time >= startMs && time < endMs;
    })
    .slice(0, hours)
    .map((point) => ({
      time: point.time,
      label: formatDhakaTime(point.time),
      temp: point.temperatureC,
      rainProb: point.precipitationProbabilityPct,
      rainMm: point.precipitationMm,
    }));
}

export function WeatherChart({
  hourly,
  now,
  hours,
  compact = false,
}: {
  hourly: HourlyWeatherPoint[];
  now: Date;
  hours: number;
  compact?: boolean;
}) {
  const data = useMemo(() => buildWeatherSeries(hourly, now, hours), [hourly, now, hours]);
  if (data.length === 0) {
    return <p className="t-sm muted">এই সময়ের পূর্বাভাসের তথ্য পাওয়া যায়নি।</p>;
  }
  const tickInterval = Math.max(1, Math.floor(data.length / (compact ? 4 : 6)));
  return (
    <div className={compact ? 'chart-box chart-compact' : 'chart-box'}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: compact ? 2 : 6, bottom: 0, left: compact ? -22 : -8 }}
        >
          <CartesianGrid stroke="var(--color-line)" strokeOpacity={0.6} vertical={false} />
          <XAxis
            dataKey="label"
            interval={tickInterval}
            tickLine={false}
            axisLine={{ stroke: 'var(--color-line-strong)' }}
            tick={{ fontSize: 11 }}
            minTickGap={12}
          />
          <YAxis
            yAxisId="temp"
            width={compact ? 40 : 44}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            domain={['auto', 'auto']}
            hide={compact}
            tickFormatter={(value: number) => `${Math.round(value)}°`}
          />
          <YAxis yAxisId="rain" orientation="right" domain={[0, 100]} hide />
          <Tooltip content={<WeatherTooltip />} cursor={{ stroke: 'var(--color-line-strong)' }} />
          <Bar
            yAxisId="rain"
            dataKey="rainProb"
            fill="var(--viz-rain)"
            fillOpacity={0.45}
            radius={[3, 3, 0, 0]}
            maxBarSize={compact ? 5 : 9}
            isAnimationActive={false}
            name="বৃষ্টির সম্ভাবনা (%)"
          />
          <Line
            yAxisId="temp"
            type="monotone"
            dataKey="temp"
            stroke="var(--viz-temp)"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
            name="তাপমাত্রা (°C)"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Air quality: US AQI hourly model forecast ───────────────────────── */
interface AirDatum {
  time: string;
  label: string;
  aqi: number | null;
  pm25: number | null;
}

interface AirTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: AirDatum }>;
}

function AirTooltip({ active, payload }: AirTooltipProps) {
  const datum = active ? payload?.[0]?.payload : undefined;
  if (!datum) return null;
  return (
    <div className="chart-tooltip">
      <div className="tt-label">{datum.label}</div>
      <div className="tt-row">US AQI: {datum.aqi === null ? 'তথ্য নেই' : formatNumber(datum.aqi, 0)}</div>
      <div className="tt-row">
        PM2.5: {datum.pm25 === null ? 'তথ্য নেই' : `${formatNumber(datum.pm25, 1)} µg/m³`}
      </div>
    </div>
  );
}

export function buildAirSeries(hourly: HourlyAirPoint[], now: Date, hours = 72): AirDatum[] {
  const startFloor = new Date(now);
  startFloor.setUTCMinutes(0, 0, 0);
  const startMs = startFloor.getTime();
  const endMs = startMs + hours * 3_600_000;
  return hourly
    .filter((point) => {
      const time = Date.parse(point.time);
      return Number.isFinite(time) && time >= startMs && time < endMs;
    })
    .slice(0, hours)
    .map((point) => ({
      time: point.time,
      label: formatDhakaTime(point.time),
      aqi: point.usAqi,
      pm25: point.pm25,
    }));
}

export function AirChart({
  hourly,
  now,
  hours = 72,
}: {
  hourly: HourlyAirPoint[];
  now: Date;
  hours?: number;
}) {
  const data = useMemo(() => buildAirSeries(hourly, now, hours), [hourly, now, hours]);
  if (data.length === 0) {
    return <p className="t-sm muted">এই সময়ের বায়ুর গুণমান পূর্বাভাসের তথ্য পাওয়া যায়নি।</p>;
  }
  const tickInterval = Math.max(1, Math.floor(data.length / 6));
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -10 }}>
          <CartesianGrid stroke="var(--color-line)" strokeOpacity={0.6} vertical={false} />
          <XAxis
            dataKey="label"
            interval={tickInterval}
            tickLine={false}
            axisLine={{ stroke: 'var(--color-line-strong)' }}
            tick={{ fontSize: 11 }}
            minTickGap={14}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            width={40}
            domain={[0, (dataMax: number) => Math.max(200, Math.ceil(dataMax / 50) * 50)]}
          />
          <Tooltip content={<AirTooltip />} cursor={{ stroke: 'var(--color-line-strong)' }} />
          <ReferenceLine
            y={101}
            stroke="var(--color-warning)"
            strokeDasharray="4 4"
            label={{
              value: 'USG 101',
              position: 'insideTopRight',
              fill: 'var(--color-warning)',
              fontSize: 10,
            }}
          />
          <ReferenceLine
            y={151}
            stroke="var(--color-danger)"
            strokeDasharray="4 4"
            label={{
              value: 'অস্বাস্থ্যকর 151',
              position: 'insideTopRight',
              fill: 'var(--color-danger)',
              fontSize: 10,
            }}
          />
          <Line
            type="monotone"
            dataKey="aqi"
            stroke="var(--viz-temp)"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
            name="US AQI"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Chart card with table alternative ───────────────────────────────── */
export function ChartCard({
  title,
  icon,
  description,
  chart,
  tableHeaders,
  tableRows,
  footnote,
  defaultTable = false,
}: {
  title: string;
  icon?: ReactNode;
  description: string;
  chart: ReactNode;
  tableHeaders: string[];
  tableRows: Array<Array<ReactNode>>;
  footnote?: ReactNode;
  defaultTable?: boolean;
}) {
  const [showTable, setShowTable] = useState(defaultTable);
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row-between" style={{ gap: 8 }}>
        <div>
          <div className="card-title" style={{ marginBottom: 2 }}>
            {icon}
            {title}
          </div>
          <p className="t-sm muted">{description}</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-pressed={showTable}
          onClick={() => setShowTable((value) => !value)}
        >
          {showTable ? (
            <>
              <BarChart3 className="icon icon-sm" aria-hidden="true" />
              চার্টে দেখুন
            </>
          ) : (
            <>
              <Table2 className="icon icon-sm" aria-hidden="true" />
              তালিকায় দেখুন
            </>
          )}
        </button>
      </div>
      {showTable ? (
        <div className="table-scroll" style={{ maxHeight: 280, overflowY: 'auto' }}>
          <table className="data-table">
            <caption className="sr-only">{title} — সারণি</caption>
            <thead>
              <tr>
                {tableHeaders.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className={cellIndex === 0 ? 'mono' : undefined}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        chart
      )}
      {footnote ? <div className="t-micro muted">{footnote}</div> : null}
    </div>
  );
}
