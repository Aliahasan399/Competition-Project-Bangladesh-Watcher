import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { applyUpdate, onNeedRefresh, onOfflineReady } from '../pwa/register';

/** Non-blocking PWA prompts: new version available or app shell cached offline. */
export function PwaToast() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    const offRefresh = onNeedRefresh(() => setNeedRefresh(true));
    const offReady = onOfflineReady(() => {
      setOfflineReady(true);
      window.setTimeout(() => setOfflineReady(false), 6000);
    });
    return () => {
      offRefresh();
      offReady();
    };
  }, []);

  if (!needRefresh && !offlineReady) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      {needRefresh ? (
        <>
          <span>নতুন সংস্করণ পাওয়া গেছে</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void applyUpdate()}>
            <RefreshCw className="icon icon-sm" aria-hidden="true" />
            হালনাগাদ করুন
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setNeedRefresh(false)}
            aria-label="আপডেট বার্তা বন্ধ করুন"
          >
            <X className="icon icon-sm" aria-hidden="true" />
          </button>
        </>
      ) : (
        <>
          <span>অ্যাপ অফলাইনের জন্য প্রস্তুত — শেল ও সংরক্ষিত তথ্য এখন অফলাইনেও খুলবে</span>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setOfflineReady(false)}
            aria-label="বার্তা বন্ধ করুন"
          >
            <X className="icon icon-sm" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
