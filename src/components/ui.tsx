import { useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  CircleDot,
  CloudSun,
  ExternalLink as ExternalLinkIcon,
  LayoutGrid,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
  Waves,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import type { DataKind, Freshness, ProviderMeta } from '../types/domain';
import { FRESHNESS_LABEL_BN } from '../lib/freshness';
import { formatDhakaDateTime } from '../lib/format';
import { subscribeAnnouncements } from '../lib/announce';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ── Kind badge ──────────────────────────────────────────────────────── */
export type KindBadgeKind = 'official' | 'forecast' | 'modeled' | 'reported' | 'signal' | 'observed';

const KIND_META: Record<KindBadgeKind, { label: string; icon: LucideIcon; className: string }> = {
  official: { label: 'সরকারি সতর্কতা', icon: ShieldAlert, className: 'badge badge-official' },
  forecast: { label: 'পূর্বাভাস', icon: CloudSun, className: 'badge' },
  modeled: { label: 'মডেলভিত্তিক', icon: LayoutGrid, className: 'badge' },
  reported: { label: 'জানানো ঘটনা', icon: Activity, className: 'badge' },
  signal: { label: 'মডেল সংকেত', icon: Waves, className: 'badge' },
  observed: { label: 'পর্যবেক্ষণ', icon: CircleDot, className: 'badge' },
};

export function KindBadge({ kind }: { kind: KindBadgeKind }) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  return (
    <span className={meta.className}>
      <Icon aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export const DATA_KIND_BN: Record<DataKind, string> = {
  observed: 'পর্যবেক্ষণ',
  forecast: 'পূর্বাভাস',
  modeled: 'মডেলভিত্তিক',
  reported: 'জানানো ঘটনা',
  derived: 'মডেল সংকেত',
};

export const DATA_KIND_TO_BADGE: Record<DataKind, KindBadgeKind> = {
  observed: 'observed',
  forecast: 'forecast',
  modeled: 'modeled',
  reported: 'reported',
  derived: 'signal',
};

/* ── Freshness pill ──────────────────────────────────────────────────── */
const FRESHNESS_PILL_PREFIX = 'শেষ চেক: ';

export function freshnessPillText(freshness: Freshness, offline = false, label?: string): string {
  if (label) return label;
  if (offline) return 'অফলাইন';
  return `${FRESHNESS_PILL_PREFIX}${FRESHNESS_LABEL_BN[freshness]}`;
}

export function FreshnessPill({
  freshness,
  offline = false,
  label,
}: {
  freshness: Freshness;
  offline?: boolean;
  label?: string;
}) {
  const key = offline ? 'offline' : freshness;
  const text = freshnessPillText(freshness, offline, label);
  return (
    <span className={cx('pill', `pill-${key}`)}>
      <span className={cx('dot', offline ? 'dot-info' : `dot-${freshness}`)} aria-hidden="true" />
      {text}
    </span>
  );
}

/* ── External link ───────────────────────────────────────────────────── */
export function ExternalLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <ExternalLinkIcon className="icon icon-sm" aria-hidden="true" />
      <span className="sr-only"> (নতুন ট্যাবে খুলবে)</span>
    </a>
  );
}

/* ── Source footer ───────────────────────────────────────────────────── */
export function SourceFooter({
  meta,
  note,
  linkLabel = 'মূল সূত্রে দেখুন',
}: {
  meta: ProviderMeta;
  note?: string;
  linkLabel?: string;
}) {
  return (
    <div className="source-footer">
      <div>
        সূত্র: {meta.providerName} · {DATA_KIND_BN[meta.dataKind]}
        {meta.official ? ' · সরকারি' : ''}
        {note ? ` · ${note}` : ''}
      </div>
      <div>
        সূত্রের সময়: {formatDhakaDateTime(meta.sourceUpdatedAt, { compact: true })} · শেষ সংগ্রহ:{' '}
        {formatDhakaDateTime(meta.fetchedAt, { compact: true })} ·{' '}
        <ExternalLink href={meta.sourceUrl}>{linkLabel}</ExternalLink>
      </div>
    </div>
  );
}

/* ── State panels ────────────────────────────────────────────────────── */
export function StatePanel({
  icon: Icon,
  title,
  children,
  actions,
  tone = 'neutral',
}: {
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  tone?: 'neutral' | 'warning' | 'danger';
}) {
  return (
    <div
      className={cx(
        'state-panel',
        tone === 'warning' && 'border-[var(--color-warning)]',
        tone === 'danger' && 'border-[var(--color-danger)]',
      )}
    >
      <div className="row" style={{ gap: 8 }}>
        {Icon ? (
          <Icon
            className="icon"
            aria-hidden="true"
            style={{ color: tone === 'danger' ? 'var(--color-danger)' : 'var(--color-ink-2)' }}
          />
        ) : null}
        <h3>{title}</h3>
      </div>
      {children ? <div className="t-sm ink-2 stack-sm">{children}</div> : null}
      {actions ? <div className="row">{actions}</div> : null}
    </div>
  );
}

export function SkeletonBlock({
  lines = 3,
  height,
  className,
}: {
  lines?: number;
  height?: number;
  className?: string;
}) {
  return (
    <div
      className={cx('stack-sm', className)}
      aria-hidden="true"
      style={height ? { minHeight: height } : undefined}
    >
      {height ? (
        <div className="skeleton" style={{ height }} />
      ) : (
        Array.from({ length: lines }).map((_, index) => (
          <div
            key={index}
            className="skeleton skeleton-line"
            style={{ width: index === lines - 1 ? '62%' : index === 0 ? '48%' : '100%' }}
          />
        ))
      )}
    </div>
  );
}

export function InlineSpinner({ label = 'লোড হচ্ছে' }: { label?: string }) {
  return <RefreshCw className="icon icon-sm spin-slow" aria-label={label} role="img" />;
}

/* ── Notices ─────────────────────────────────────────────────────────── */
export function Notice({
  tone = 'neutral',
  icon,
  children,
}: {
  tone?: 'neutral' | 'brand' | 'warning' | 'danger' | 'info';
  icon?: LucideIcon;
  children: ReactNode;
}) {
  const Icon = icon ?? (tone === 'warning' || tone === 'danger' ? TriangleAlert : undefined);
  const toneClass =
    tone === 'brand' ? 'notice notice-brand' : tone === 'neutral' ? 'notice' : `notice notice-${tone}`;
  return (
    <div className={toneClass} role={tone === 'danger' ? 'alert' : undefined}>
      {Icon ? <Icon className="icon" aria-hidden="true" /> : null}
      <div className="stack-sm" style={{ flex: 1, minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}

export function OfflineNotice() {
  return (
    <div className="notice notice-info" role="status">
      <WifiOff className="icon" aria-hidden="true" />
      <div>আপনি অফলাইনে আছেন — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে, যা পুরোনো হতে পারে।</div>
    </div>
  );
}

/* ── Live region ─────────────────────────────────────────────────────── */
export function LiveRegion() {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let hideTimer: number | undefined;
    let clearTimer: number | undefined;
    const unsubscribe = subscribeAnnouncements((next) => {
      setMessage(next);
      setVisible(true);
      window.clearTimeout(hideTimer);
      window.clearTimeout(clearTimer);
      hideTimer = window.setTimeout(() => setVisible(false), 3200);
      clearTimer = window.setTimeout(() => setMessage(''), 3800);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(hideTimer);
      window.clearTimeout(clearTimer);
    };
  }, []);

  return (
    <div
      className={cx('live-region', visible && message && 'is-visible')}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {message}
    </div>
  );
}

/* ── Small building blocks ───────────────────────────────────────────── */
export function Metric({
  label,
  value,
  unit,
  context,
  size = 'md',
}: {
  label: string;
  value: string;
  unit?: string;
  context?: string;
  size?: 'md' | 'xl';
}) {
  return (
    <div>
      <div className="t-sm muted">{label}</div>
      <div className={size === 'xl' ? 't-metric-xl' : 't-metric'}>
        {value}
        {unit ? <span className="temp-unit">{unit}</span> : null}
      </div>
      {context ? <div className="t-sm ink-2">{context}</div> : null}
    </div>
  );
}

export function MissingValue({ label }: { label?: string }) {
  return (
    <span className="muted" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9em', fontWeight: 400 }}>
      {label ?? 'তথ্য নেই'}
    </span>
  );
}
