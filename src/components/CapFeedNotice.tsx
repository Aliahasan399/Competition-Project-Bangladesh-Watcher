import type { ReactNode } from 'react';
import { RefreshCw, ShieldAlert, TriangleAlert } from 'lucide-react';
import { BMD_CAP_LANDING_URL } from '../types/cap';
import { CAP_COPY, capDataQualityWarnings } from '../features/alerts/capCopy';
import type { CapMonitoringResult } from '../hooks/useMonitoringData';
import { formatDhakaDateTime } from '../lib/format';
import { ExternalLink } from './ui';

/**
 * Feed-level BMD CAP notice. Never renders "0 active" on a failed, offline,
 * stale, aging or empty feed; a live feed with zero confirmed alerts gets the
 * exact scoped latest-five copy with the nationwide caveat.
 */
export function CapFeedNotice({
  cap,
  includeBulletins = true,
  showRetry = true,
}: {
  cap: CapMonitoringResult;
  includeBulletins?: boolean;
  showRetry?: boolean;
}) {
  const { feedStatus, resolution, lastCheckedAt } = cap;
  const warnings = capDataQualityWarnings(resolution);
  const link = (
    <ExternalLink href={BMD_CAP_LANDING_URL} className="link-btn">
      BMD CAP পূর্ণ তালিকা দেখুন
    </ExternalLink>
  );
  const retry = showRetry ? (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={cap.refetch}
      disabled={cap.isFetching}
    >
      <RefreshCw className={cap.isFetching ? 'icon icon-sm spin-slow' : 'icon icon-sm'} aria-hidden="true" />
      আবার চেক করুন
    </button>
  ) : null;

  if (cap.isLoading) {
    return (
      <div className="notice" role="status">
        <ShieldAlert className="icon" aria-hidden="true" />
        <div>BMD CAP সতর্কতা যাচাই করা হচ্ছে…</div>
      </div>
    );
  }

  let tone: 'notice-brand' | 'notice-warning' | 'notice-danger' | 'notice';
  let content: ReactNode;

  if (feedStatus === 'live') {
    if (resolution.activeConfirmed.length > 0) {
      tone = 'notice-brand';
      content = (
        <>
          <div>
            <strong>
              CAP ফিডের সর্বশেষ ৫টির মধ্যে {resolution.activeConfirmed.length.toLocaleString('bn-BD')}টি নিশ্চিত
              সক্রিয় সতর্কতা রয়েছে।
            </strong>{' '}
            তীব্রতা, মেয়াদ ও এলাকা নিচে দেখানো হয়েছে; শুধু নিশ্চিত সক্রিয় সতর্কতার এলাকাই মানচিত্রে আঁকা হয়।
          </div>
          <div className="row">{link}</div>
        </>
      );
    } else {
      tone = 'notice';
      content = (
        <>
          <div>{CAP_COPY.scopedNone(includeBulletins)}</div>
          <div className="row">
            {link}
            {retry}
          </div>
        </>
      );
    }
  } else if (feedStatus === 'empty_feed') {
    tone = 'notice-warning';
    content = (
      <>
        <div>{CAP_COPY.emptyFeed}</div>
        <div className="row">
          {link}
          {retry}
        </div>
      </>
    );
  } else if (feedStatus === 'aging' || feedStatus === 'stale' || feedStatus === 'offline') {
    tone = 'notice-warning';
    content = (
      <>
        <div>{CAP_COPY.agingOrStale(lastCheckedAt)}</div>
        {resolution.activeUnverified.length > 0 ? (
          <div>
            <strong>{CAP_COPY.unverifiedActive}</strong> (
            {resolution.activeUnverified.length.toLocaleString('bn-BD')}
            টি বার্তা মেয়াদের ভিত্তিতে সক্রিয় দেখাচ্ছে)
          </div>
        ) : (
          <div>
            ফিডটি এখন যাচাইকৃত নয়; তাই কোনো সতর্কতাকে নিশ্চিত সক্রিয় হিসেবে গণনা করা হচ্ছে না এবং মানচিত্রে কোনো
            এলাকা আঁকা হচ্ছে না।
          </div>
        )}
        <div className="row">
          {link}
          {retry}
        </div>
      </>
    );
  } else if (feedStatus === 'error') {
    tone = 'notice-danger';
    content = (
      <>
        <div>{CAP_COPY.errorWithSnapshot}</div>
        {resolution.activeUnverified.length > 0 ? <div>{CAP_COPY.unverifiedActive}</div> : null}
        <div className="row">
          {link}
          {retry}
        </div>
      </>
    );
  } else {
    tone = 'notice-danger';
    content = (
      <>
        <div>BMD CAP সতর্কতা এখন পাওয়া যাচ্ছে না। সরাসরি BMD CAP পেজে দেখুন।</div>
        <div className="row">
          {link}
          {retry}
        </div>
      </>
    );
  }

  return (
    <div className="stack-sm">
      <div
        className={`notice ${tone === 'notice' ? '' : tone}`}
        role={tone === 'notice-danger' ? 'alert' : 'status'}
      >
        {tone === 'notice-danger' || tone === 'notice-warning' ? (
          <TriangleAlert className="icon" aria-hidden="true" />
        ) : (
          <ShieldAlert className="icon" aria-hidden="true" />
        )}
        <div className="stack-sm" style={{ flex: 1, minWidth: 0 }}>
          {content}
        </div>
      </div>
      {warnings.length > 0 && feedStatus === 'live' ? (
        <div className="notice notice-warning">
          <TriangleAlert className="icon" aria-hidden="true" />
          <div>{warnings.join(' ')}</div>
        </div>
      ) : null}
      {lastCheckedAt ? (
        <div className="t-micro muted" style={{ paddingInline: 2 }}>
          সর্বশেষ সফল সংগ্রহ: {formatDhakaDateTime(lastCheckedAt, { compact: true })}
          {cap.response?.sourceUpdatedAt
            ? ` · ফিডের শেষ হালনাগাদ: ${formatDhakaDateTime(cap.response.sourceUpdatedAt, { compact: true })}`
            : ' · ফিডের শেষ হালনাগাদের সময় পাওয়া যায়নি'}
        </div>
      ) : null}
    </div>
  );
}
