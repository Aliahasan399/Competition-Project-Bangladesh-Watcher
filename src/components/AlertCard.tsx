import { useId, useState, type CSSProperties } from 'react';
import { Activity, ChevronDown, ChevronUp, Clock, MapPin, ShieldAlert, Waves } from 'lucide-react';
import type { CapSeverity } from '../types/cap';
import type { TimelineItem } from '../types/timeline';
import { resolveCapSeverityLabel, resolveTimelineSourceName } from '../features/alerts/buildTimeline';
import { CAP_COPY } from '../features/alerts/capCopy';
import { formatDhakaDateTime } from '../lib/format';
import { cx, ExternalLink, KindBadge } from './ui';

const SEVERITY_COLOR: Record<CapSeverity, string> = {
  minor: '#3f7a8c',
  moderate: 'var(--color-warning)',
  severe: 'var(--color-accent)',
  extreme: 'var(--color-danger)',
  unknown: 'var(--color-line-strong)',
};

type CardKind = 'confirmed' | 'unverified' | 'upcoming' | 'expired' | 'reported' | 'signal';

function cardKind(item: TimelineItem): CardKind {
  if (item.itemType === 'reported_event') return 'reported';
  if (item.itemType === 'monitoring_signal') return 'signal';
  if (item.itemType === 'official_bulletin' || item.status === 'expired') return 'expired';
  if (item.status === 'upcoming') return 'upcoming';
  return item.confirmation === 'confirmed' ? 'confirmed' : 'unverified';
}

function sourceKindBadge(item: TimelineItem) {
  if (item.providerId === 'bmd-cap') {
    return item.itemType === 'official_bulletin' ? (
      <span className="badge">
        <ShieldAlert aria-hidden="true" />
        সরকারি বুলেটিন
      </span>
    ) : (
      <KindBadge kind="official" />
    );
  }
  if (item.providerId === 'usgs') return <KindBadge kind="reported" />;
  return <KindBadge kind="signal" />;
}

export function AlertCard({
  item,
  defaultExpanded = false,
}: {
  item: TimelineItem;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const detailId = useId();
  const kind = cardKind(item);
  const summary = item.summary ?? '';
  const isLong = summary.length > 240 || Boolean(item.originalEnglish) || (item.summary?.length ?? 0) > 0;
  const shownSummary = expanded || summary.length <= 240 ? summary : `${summary.slice(0, 240).trimEnd()}…`;
  const style = { '--alert-sev': SEVERITY_COLOR[item.officialSeverity ?? 'unknown'] } as CSSProperties;

  return (
    <article className={cx('alert-card')} data-kind={kind} style={style}>
      <div className="row" style={{ gap: 6 }}>
        {sourceKindBadge(item)}
        {item.providerId === 'bmd-cap' && item.officialSeverity ? (
          <span className="badge">তীব্রতা: {resolveCapSeverityLabel(item.officialSeverity)}</span>
        ) : null}
        {kind === 'confirmed' ? (
          <span className="badge badge-danger">নিশ্চিত সক্রিয়</span>
        ) : kind === 'unverified' ? (
          <span className="badge badge-warning">যাচাইকৃত নয়</span>
        ) : kind === 'upcoming' ? (
          <span className="badge badge-info">শুরু হবে</span>
        ) : kind === 'expired' ? (
          <span className="badge badge-muted">মেয়াদোত্তীর্ণ</span>
        ) : kind === 'reported' ? (
          <span className="badge badge-muted">সরকারি সতর্কতা নয়</span>
        ) : kind === 'signal' ? (
          <span className="badge badge-warning">সরকারি সতর্কতা নয়</span>
        ) : null}
        {item.derivedLevel ? <span className="badge">US AQI শ্রেণি</span> : null}
      </div>

      <h3 className="alert-title">{item.title}</h3>

      {kind === 'unverified' && item.referenceIncomplete ? (
        <div className="notice notice-warning">
          <ShieldAlert className="icon" aria-hidden="true" />
          <div>{CAP_COPY.referenceIncomplete}</div>
        </div>
      ) : kind === 'unverified' ? (
        <div className="notice notice-warning">
          <ShieldAlert className="icon" aria-hidden="true" />
          <div>{CAP_COPY.unverifiedActive}</div>
        </div>
      ) : null}

      {shownSummary ? <p className="alert-summary">{shownSummary}</p> : null}

      {item.instruction ? (
        <div className="alert-instruction">
          <strong>নির্দেশনা:</strong> {item.instruction}
        </div>
      ) : null}

      {item.location.names.length > 0 ? (
        <div className="row" style={{ gap: 6 }}>
          <MapPin className="icon icon-sm muted" aria-hidden="true" />
          {item.location.names.slice(0, 6).map((name) => (
            <span key={name} className="badge badge-muted">
              {name}
            </span>
          ))}
          {item.location.names.length > 6 ? (
            <span className="t-micro muted">+{item.location.names.length - 6} আরও</span>
          ) : null}
        </div>
      ) : null}

      <div className="t-sm muted row" style={{ gap: '4px 14px' }}>
        <span className="row" style={{ gap: 4 }}>
          <Clock className="icon icon-sm" aria-hidden="true" />
          <span>
            {kind === 'reported' ? 'ঘটনার সময়' : 'জারি'}:{' '}
            <time dateTime={item.issuedAt}>{formatDhakaDateTime(item.issuedAt, { compact: true })}</time>
          </span>
        </span>
        {item.effectiveAt && item.effectiveAt !== item.issuedAt ? (
          <span>
            কার্যকর:{' '}
            <time dateTime={item.effectiveAt}>
              {formatDhakaDateTime(item.effectiveAt, { compact: true })}
            </time>
          </span>
        ) : null}
        {item.expiresAt ? (
          <span>
            মেয়াদ শেষ:{' '}
            <time dateTime={item.expiresAt}>{formatDhakaDateTime(item.expiresAt, { compact: true })}</time>
          </span>
        ) : null}
      </div>

      <div className="row-between" style={{ marginTop: 2 }}>
        <span className="t-micro muted">{resolveTimelineSourceName(item)}</span>
        <span className="row" style={{ gap: 10 }}>
          {isLong ? (
            <button
              type="button"
              className="link-btn"
              aria-expanded={expanded}
              aria-controls={detailId}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? 'কম দেখুন' : 'বিস্তারিত পড়ুন'}
              {expanded ? (
                <ChevronUp className="icon icon-sm" aria-hidden="true" />
              ) : (
                <ChevronDown className="icon icon-sm" aria-hidden="true" />
              )}
            </button>
          ) : null}
          <ExternalLink href={item.sourceUrl} className="link-btn">
            মূল সূত্রে দেখুন
          </ExternalLink>
        </span>
      </div>

      <div id={detailId} hidden={!expanded} className="stack-sm">
        {expanded && item.originalEnglish ? (
          <div lang="en" className="alert-instruction">
            <span className="eyebrow">Official English text (original)</span>
            {item.originalEnglish.headline ? (
              <p>
                <strong>{item.originalEnglish.headline}</strong>
              </p>
            ) : null}
            {item.originalEnglish.description ? (
              <p style={{ whiteSpace: 'pre-line' }}>{item.originalEnglish.description}</p>
            ) : null}
            {item.originalEnglish.instruction ? (
              <p style={{ whiteSpace: 'pre-line' }}>
                <strong>Instruction:</strong> {item.originalEnglish.instruction}
              </p>
            ) : null}
          </div>
        ) : null}
        {expanded && !item.originalEnglish && item.providerId === 'bmd-cap' ? (
          <p className="t-micro muted">এই বার্তার মূল ভাষা বাংলা; আলাদা ইংরেজি পাঠ পাওয়া যায়নি।</p>
        ) : null}
      </div>

      {kind === 'reported' ? (
        <span className="sr-only">
          <Activity aria-hidden="true" />
        </span>
      ) : null}
      {kind === 'signal' ? (
        <span className="sr-only">
          <Waves aria-hidden="true" />
        </span>
      ) : null}
    </article>
  );
}
