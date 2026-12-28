import { Link } from 'react-router';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="page page-narrow">
      <div className="card card-pad-lg stack" style={{ alignItems: 'flex-start', paddingBlock: 32 }}>
        <span className="eyebrow mono">404</span>
        <h1 className="t-h1">এই পাতাটি খুঁজে পাওয়া যায়নি</h1>
        <p className="t-lead">
          আপনি যে ঠিকানায় এসেছেন সেটি এই অ্যাপে নেই, অথবা ঠিকানাটি বদলে গেছে। নিচের লিংক থেকে যেকোনো পাতায় ফিরে
          যেতে পারেন।
        </p>
        <div className="row">
          <Link to="/" className="btn btn-primary">
            <Compass className="icon icon-sm" aria-hidden="true" />
            সারসংক্ষেপে যান
          </Link>
          <Link to="/map" className="btn btn-secondary">
            মানচিত্র দেখুন
          </Link>
          <Link to="/sources" className="btn btn-ghost">
            তথ্যসূত্র
          </Link>
        </div>
      </div>
    </div>
  );
}
