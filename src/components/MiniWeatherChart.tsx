import type { HourlyWeatherPoint } from '../types/domain';
import { buildWeatherSeries } from '../lib/series';
import { formatNumber } from '../lib/format';

/**
 * Lightweight, dependency-free 24h weather spark drawn in SVG so the overview
 * route does not need the charting library. Temperature (line) + rain chance (bars).
 */
export function MiniWeatherChart({
  hourly,
  now,
  hours = 24,
  height = 84,
}: {
  hourly: HourlyWeatherPoint[];
  now: Date;
  hours?: number;
  height?: number;
}) {
  const data = buildWeatherSeries(hourly, now, hours);
  const temps = data.map((point) => point.temp).filter((value): value is number => value !== null);
  if (data.length === 0 || temps.length === 0) {
    return <p className="t-sm muted">এই সময়ের পূর্বাভাসের তথ্য পাওয়া যায়নি।</p>;
  }
  const width = 320;
  const padX = 2;
  const padTop = 8;
  const padBottom = 6;
  const plotHeight = height - padTop - padBottom;
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const span = Math.max(1, max - min);
  const step = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;
  const xFor = (index: number) => padX + index * step;
  const yFor = (temp: number) => padTop + (1 - (temp - min) / span) * plotHeight;

  let linePath = '';
  let penDown = false;
  data.forEach((point, index) => {
    if (point.temp === null) {
      penDown = false;
      return;
    }
    linePath += `${penDown ? 'L' : 'M'}${xFor(index).toFixed(1)},${yFor(point.temp).toFixed(1)} `;
    penDown = true;
  });

  const barWidth = Math.max(1.5, Math.min(5, step * 0.5));
  const middle = data[Math.floor(data.length / 2)];
  const summary = `আগামী ${hours} ঘণ্টার তাপমাত্রা ${formatNumber(min, 1)} থেকে ${formatNumber(max, 1)}°সে ও বৃষ্টির সম্ভাবনার মডেল পূর্বাভাস`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        style={{ display: 'block', width: '100%', height }}
        role="img"
        aria-label={summary}
      >
        <line
          x1={0}
          x2={width}
          y1={padTop + plotHeight}
          y2={padTop + plotHeight}
          stroke="var(--color-line)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
        {data.map((point, index) =>
          point.rainProb !== null && point.rainProb > 0 ? (
            <rect
              key={point.time}
              x={xFor(index) - barWidth / 2}
              y={padTop + plotHeight - (Math.min(100, point.rainProb) / 100) * plotHeight}
              width={barWidth}
              height={(Math.min(100, point.rainProb) / 100) * plotHeight}
              fill="var(--viz-rain)"
              fillOpacity={0.45}
              rx={1}
            />
          ) : null,
        )}
        {linePath ? (
          <path
            d={linePath}
            fill="none"
            stroke="var(--viz-temp)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>
      <div className="t-micro muted mono row-between" style={{ gap: 4, marginTop: 2 }}>
        <span>{data[0]?.label ?? ''}</span>
        <span>{middle?.label ?? ''}</span>
        <span>{data[data.length - 1]?.label ?? ''}</span>
      </div>
    </div>
  );
}
